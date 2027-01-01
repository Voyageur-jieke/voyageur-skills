// dsh-voyageur-skills — bundles the Voyageur Skills repository as DSH runtime skills.
// Host-only plugin: registers skills through ctx.skills.register at plugin activation.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { API_PREFIX, createWorkshop, createWorkshopHandler } from './workshop.js'

const PLUGIN_DIR = path.dirname(fileURLToPath(import.meta.url))
// Two supported layouts:
//   1. standalone dev/installed package: <plugin>/content/{skills,prompts}
//   2. repository root (published from Voyageur-jieke/voyageur-skills): <repo>/{skills,prompts}
function resolveContentDir() {
  const candidates = [path.join(PLUGIN_DIR, 'content'), PLUGIN_DIR]
  for (const dir of candidates) {
    if (existsSync(path.join(dir, 'skills')) && existsSync(path.join(dir, 'prompts'))) return dir
  }
  throw new Error(`Voyageur content directory not found (looked for skills/ and prompts/ under: ${candidates.map(toPosix).join(', ')})`)
}
const CONTENT_DIR = resolveContentDir()
const PROVIDER = 'voyageur-skills'
const UPSTREAM = 'https://github.com/Voyageur-jieke/voyageur-skills'
const LIBRARY_SKILL_NAME = 'voyageur-prompt-library'
const LANGUAGES = ['zh', 'en']
const HAS_UPDATE_SCRIPT = existsSync(path.join(PLUGIN_DIR, 'scripts', 'update-content.ps1'))
const UPDATE_HINT = {
  zh: HAS_UPDATE_SCRIPT
    ? '仓库更新后用插件目录下的 scripts/update-content.ps1 重新同步。'
    : '仓库更新后在 DSH 插件管理器里更新本插件并重新启用即可加载新内容。',
  en: HAS_UPDATE_SCRIPT
    ? 'After the upstream repository updates, re-sync with scripts/update-content.ps1 in the plugin directory.'
    : 'After the repository updates, update this plugin in the DSH plugin manager and re-enable it to load the new content.',
}

export const name = 'dsh-voyageur-skills'
export const inject = ['skills']

function toPosix(p) {
  return p.split(path.sep).join('/')
}

function warn(message) {
  try {
    console.warn(`[voyageur-skills] ${message}`)
  } catch {
    // logging must never break activation
  }
}

function unquote(value) {
  const v = value.trim()
  if (v.length >= 2 && ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'")))) {
    return v.slice(1, -1)
  }
  return v
}

/** Parse a SKILL.md with YAML frontmatter into { name, description, content }. */
export function parseSkillMarkdown(raw) {
  const text = String(raw).replace(/^\uFEFF/, '')
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text)
  if (!match) throw new Error('missing YAML frontmatter')
  const fields = {}
  let currentKey = null
  for (const line of match[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z0-9_-]+):\s?(.*)$/.exec(line)
    if (kv) {
      currentKey = kv[1]
      fields[currentKey] = kv[2].trim()
      continue
    }
    if (currentKey && /^\s+\S/.test(line)) {
      fields[currentKey] = `${fields[currentKey]} ${line.trim()}`.trim()
    }
  }
  const skillName = unquote(fields.name ?? '')
  const description = unquote(fields.description ?? '')
  if (!skillName) throw new Error('frontmatter is missing "name"')
  if (!description) throw new Error(`frontmatter is missing "description" for ${skillName}`)
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(skillName)) {
    throw new Error(`invalid kebab-case skill name: ${skillName}`)
  }
  const content = text.slice(match[0].length).trimStart()
  if (!content.trim()) throw new Error(`skill ${skillName} has an empty body`)
  return { name: skillName, description, content }
}

function readSnapshot() {
  try {
    const raw = readFileSync(path.join(PLUGIN_DIR, 'snapshot.json'), 'utf8').replace(/^\uFEFF/, '')
    const data = JSON.parse(raw)
    return {
      source: typeof data.source === 'string' ? data.source : UPSTREAM,
      ref: typeof data.ref === 'string' ? data.ref : 'main',
      fetchedAt: typeof data.fetchedAt === 'string' ? data.fetchedAt : '',
    }
  } catch {
    return { source: UPSTREAM, ref: 'main', fetchedAt: '' }
  }
}

/** Collect the upstream skills for one language directory. */
export function loadUpstreamSkills(language) {
  const skillsRoot = path.join(CONTENT_DIR, 'skills', language)
  if (!existsSync(skillsRoot)) {
    throw new Error(`bundled content is missing skills directory: ${skillsRoot}`)
  }
  const result = []
  for (const entry of readdirSync(skillsRoot, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!entry.isDirectory()) continue
    const dir = path.join(skillsRoot, entry.name)
    const file = path.join(dir, 'SKILL.md')
    if (!existsSync(file)) continue
    try {
      const parsed = parseSkillMarkdown(readFileSync(file, 'utf8'))
      result.push({ ...parsed, dir })
    } catch (error) {
      warn(`skipped ${toPosix(path.relative(CONTENT_DIR, file))}: ${error instanceof Error ? error.message : String(error)}`)
    }
  }
  return result
}

/** Build a generated router skill for the bundled prompt-card library. */
export function buildPromptLibrarySkill(language) {
  const promptsRoot = path.join(CONTENT_DIR, 'prompts')
  if (!existsSync(promptsRoot)) {
    throw new Error(`bundled content is missing prompts directory: ${promptsRoot}`)
  }
  const catalog = []
  const categories = readdirSync(promptsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b))
  for (const category of categories) {
    const dir = path.join(promptsRoot, category)
    const files = readdirSync(dir)
      .filter((f) => /^V-PROMPT-\d+\.md$/.test(f))
      .sort((a, b) => a.localeCompare(b))
    const entries = files.map((file) => {
      const id = file.replace(/\.md$/, '')
      let title = ''
      try {
        const firstLine = readFileSync(path.join(dir, file), 'utf8').split(/\r?\n/, 1)[0] ?? ''
        title = firstLine.replace(/^#\s*/, '').trim()
        if (title.startsWith(id)) title = title.slice(id.length).trim()
      } catch {
        title = ''
      }
      return { id, title, file: toPosix(path.join(dir, file)) }
    })
    const indexFile = path.join(dir, 'INDEX.md')
    catalog.push({
      category,
      index: existsSync(indexFile) && statSync(indexFile).isFile() ? toPosix(indexFile) : null,
      entries,
    })
  }
  const cardCount = catalog.reduce((sum, c) => sum + c.entries.length, 0)
  const snapshot = readSnapshot()
  const snapshotLine = snapshot.fetchedAt ? snapshot.fetchedAt : (language === 'zh' ? '未知' : 'unknown')

  const lines = []
  if (language === 'zh') {
    lines.push('# Voyageur 提示词库', '', `Voyageur.AJie 原创双语提示词卡库的离线快照，共 ${cardCount} 张卡，按用途分 ${catalog.length} 个分类。每张卡是一个 Markdown 文件，内含英文精简版/详细版与中文精简版/详细版代码块，以及针对性的负面提示词。`, '')
    lines.push('## 何时使用')
    lines.push('- 用户想找一条现成提示词，或按题材/用途浏览、挑选已入库的 Voyageur 提示词卡时，用本技能定位并读取卡片。')
    lines.push('- 用户想把提示词拆解、优化、重写成新的 Voyageur 提示词卡时，改用技能 `voyageur-prompt-workshop`。')
    lines.push('- 用户要做原创角色/场景/武器设定或视频分镜时，配合 `original-visual-creation`、`voyageur-character-sheet`、`voyageur-scene-sheet`、`voyageur-video-director` 等技能。', '')
    lines.push('## 库根目录', `\`${toPosix(promptsRoot)}\``, '', '## 分类与卡片', '')
    for (const cat of catalog) {
      lines.push(`### ${cat.category}/（${cat.entries.length} 张${cat.index ? '' : '，无索引文件'}）${cat.index ? `\n索引：\`${cat.index}\`` : ''}`)
      for (const e of cat.entries) {
        lines.push(`- ${e.id} ${e.title || '(无标题)'} → \`${e.file}\``)
      }
      lines.push('')
    }
    lines.push('## 使用规则')
    lines.push('- 先按上面的分类或标题找到卡片，再读取对应 `.md` 文件；卡片内整块代码块可直接复制使用，英文整块在前、中文整块在后，不中英交错。')
    lines.push('- 卡片内容属于原仓库作者 Voyageur·A Jie 的原创提示词库；向用户引用时保持原文，除非用户明确要求优化改写（那属于 `voyageur-prompt-workshop` 的流程）。')
    lines.push('- 本库不收录涉政内容；参考素材仅作学习参考，版权归原作者所有。')
    lines.push(`- 快照来源：${snapshot.source}（分支 ${snapshot.ref}），快照时间：${snapshotLine}。${UPDATE_HINT.zh}`)
  } else {
    lines.push('# Voyageur prompt library', '', `Offline snapshot of Voyageur.AJie's original bilingual prompt-card library: ${cardCount} cards in ${catalog.length} categories by use case. Each card is a Markdown file with English concise/detailed and Chinese concise/detailed code blocks plus targeted negative prompts.`, '')
    lines.push('## When to use')
    lines.push('- Use this skill to locate and read an existing Voyageur prompt card when the user wants a ready-made prompt or wants to browse cards by subject/use case.')
    lines.push('- When the user wants to deconstruct, optimize and rewrite reference prompts into new Voyageur cards, use the `voyageur-prompt-workshop` skill instead.')
    lines.push('- For original character/scene/weapon design sheets or video storyboards, combine with `original-visual-creation`, `voyageur-character-sheet`, `voyageur-scene-sheet`, `voyageur-video-director` and related skills.', '')
    lines.push('## Library root', `\`${toPosix(promptsRoot)}\``, '', '## Categories and cards', '')
    for (const cat of catalog) {
      lines.push(`### ${cat.category}/ (${cat.entries.length} cards${cat.index ? '' : ', no index file'})${cat.index ? `\nIndex: \`${cat.index}\`` : ''}`)
      for (const e of cat.entries) {
        lines.push(`- ${e.id} ${e.title || '(untitled)'} → \`${e.file}\``)
      }
      lines.push('')
    }
    lines.push('## Rules')
    lines.push('- Find the card by category or title above, then read its `.md` file. Code blocks inside a card can be copied as-is; the English block comes first, then the Chinese block, never interleaved.')
    lines.push('- Card content is the original prompt library of Voyageur·A Jie. Quote it as-is unless the user explicitly asks for optimization/rewriting (that belongs to `voyageur-prompt-workshop`).')
    lines.push('- Political content is not collected in this library; reference material is for study only and copyright belongs to the original creators.')
    lines.push(`- Snapshot source: ${snapshot.source} (ref ${snapshot.ref}), snapshot time: ${snapshotLine}. ${UPDATE_HINT.en}`)
  }

  const description = language === 'zh'
    ? `Voyageur 原创双语提示词卡库（${cardCount} 张，按人物/场景/游戏资产/视频等分类，含中英精简版与详细版）。当用户想要现成提示词、按题材或用途查找提示词卡、参考 Voyageur 提示词写法时使用。`
    : `Voyageur's original bilingual prompt-card library (${cardCount} cards across character, scene, game assets, video and more, each with concise and detailed English/Chinese blocks). Use when the user wants a ready-made prompt, wants to find a card by subject or use case, or wants a reference in Voyageur's prompt style.`

  return {
    name: LIBRARY_SKILL_NAME,
    description,
    content: lines.join('\n'),
    dir: promptsRoot,
    cardCount,
    categories: catalog.length,
  }
}

/** Register one skill with the host skills registry. Returns the disposer. */
function registerOne(ctx, skill) {
  return ctx.skills.register({
    name: skill.name,
    description: skill.description,
    content: skill.content,
    source: 'runtime',
    provider: PROVIDER,
    invocation: { modelInvocable: true, userInvocable: true },
    resourceBase: { kind: 'directory', path: skill.dir },
    metadata: { origin: 'voyageur-skills', upstream: UPSTREAM },
  })
}

function optionalService(ctx, serviceName) {
  try {
    if (typeof ctx.get === 'function') {
      const value = ctx.get(serviceName)
      if (value) return value
    }
  } catch { /* optional service */ }
  try { return ctx[serviceName] } catch { return undefined }
}

export function apply(ctx, config = {}) {
  const requested = typeof config?.language === 'string' ? config.language.trim().toLowerCase() : ''
  const language = LANGUAGES.includes(requested) ? requested : 'zh'
  if (requested && !LANGUAGES.includes(requested)) {
    warn(`unsupported language "${requested}", falling back to "zh" (supported: ${LANGUAGES.join(', ')})`)
  }

  const skills = loadUpstreamSkills(language)
  if (skills.length === 0) {
    throw new Error(`no skills found under ${path.join(CONTENT_DIR, 'skills', language)}`)
  }

  const targets = [...skills, buildPromptLibrarySkill(language)]
  let registeredCount = 0
  for (const skill of targets) {
    try {
      // ctx.skills.register registers a Cordis effect on the calling plugin fiber,
      // so every skill is unregistered automatically when this plugin is disposed.
      registerOne(ctx, skill)
      registeredCount += 1
    } catch (error) {
      warn(`failed to register skill "${skill.name}": ${error instanceof Error ? error.message : String(error)}`)
    }
  }
  if (registeredCount === 0) {
    throw new Error('no Voyageur skills could be registered')
  }

  // Prompt Workshop: host API + optional browser route. The skills above stay
  // fully usable even when the web server or an LLM is unavailable.
  try {
    const workshop = createWorkshop({
      pluginDir: PLUGIN_DIR,
      contentDir: CONTENT_DIR,
      language,
      upstreamSkills: skills,
      config,
      ctx,
      log: console,
    })
    const webServer = optionalService(ctx, 'webServer')
    if (!webServer || typeof webServer.register !== 'function') {
      warn('webServer service is unavailable; prompt workshop UI/API is not mounted (skills still work)')
      return
    }
    const registerRoute = () => webServer.register({
      kind: 'prefix',
      path: API_PREFIX,
      handler: createWorkshopHandler(workshop, console),
      auth: 'required',
    })
    if (typeof ctx.effect === 'function') ctx.effect(registerRoute)
    else registerRoute()
  } catch (error) {
    warn(`prompt workshop failed to start: ${error instanceof Error ? error.message : String(error)}`)
  }
}
