// Voyageur Prompt Workshop host service (zero dependencies).
// Owns prompt cards, the user's template store, lightweight stats and the
// auxiliary LLM call used by the composer button. The client UI only displays
// what this module returns and never talks to a model directly.
import {
  existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync,
} from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { randomUUID } from 'node:crypto'

export const API_PREFIX = '/voyageur-workshop/api'

export const SKILL_INFO = {
  'original-visual-creation': {
    zh: '原创视觉创作总纲', en: 'Original visual creation',
    descZh: '角色、场景、武器、插画、视频的总入口与共同原则',
    descEn: 'Shared principles for original characters, scenes, weapons, illustration and video',
    keywords: ['原创', '视觉创作', '设计总纲', 'original', 'illustration', 'concept art'],
  },
  'voyageur-character-sheet': {
    zh: '角色设定表', en: 'Character sheet',
    descZh: '角色档案、三视图、表情、服装、色板与总提示词',
    descEn: 'Character profile, three-view, expressions, costume, palette and master prompt',
    keywords: ['角色', '人物', '女性', '男性', '少女', '少年', '女孩', '男孩', '女主', '男主', '立绘', '三视图', '表情', '服装', 'character', 'portrait', 'oc'],
  },
  'voyageur-scene-sheet': {
    zh: '场景设定表', en: 'Scene sheet',
    descZh: '9 机位网格、空间布局、材质、光影与色彩逻辑',
    descEn: 'Nine-camera grid, layout, materials, lighting and colour logic',
    keywords: ['场景', '环境', '城市', '建筑', '风景', '森林', '雪地', '室内', '室外', 'scene', 'environment', 'landscape'],
  },
  'voyageur-weapon-poster': {
    zh: '武器海报', en: 'Weapon poster',
    descZh: '武器海报、正侧多视图与图鉴',
    descEn: 'Ornate weapon posters, profile turnarounds and catalogues',
    keywords: ['武器', '刀', '剑', '枪', '弓', '锤', '斧', '法杖', 'weapon', 'sword', 'hammer', 'blade'],
  },
  'voyageur-video-director': {
    zh: '视频导演', en: 'Video director',
    descZh: '电影感视频提示词、时间轴分镜、多段系列与串联检查',
    descEn: 'Cinematic video prompts, timeline storyboards, series chaining and join QA',
    keywords: ['视频', '影片', '短片', '分镜', '镜头', '拍摄', '秒', '时间轴', 'storyboard', 'video', 'clip', 'cinematic'],
  },
  'voyageur-card-forge': {
    zh: '卡牌工坊', en: 'Card forge',
    descZh: '原创角色卡、卡牌系统、稀有度、边框与卡牌动画',
    descEn: 'Game character cards, card systems, rarity, frames and card animation',
    keywords: ['卡牌', '卡组', '游戏卡', '稀有度', '星卡', 'card'],
  },
  'voyageur-style-atlas': {
    zh: '画风图鉴', en: 'Style atlas',
    descZh: '选画风、五维拆解并把画风套用到角色或场景',
    descEn: 'Pick an art style, break it into five dimensions and apply it to a subject',
    keywords: ['画风', '风格', 'style', '画风图鉴', 'art style'],
  },
  'voyageur-prompt-workshop': {
    zh: '提示词工坊', en: 'Prompt workshop',
    descZh: '从参考提示词提炼结构，重写成自己的提示词卡',
    descEn: 'Extract prompt structure and rewrite it into your own prompt cards',
    keywords: ['提示词', '词库', 'prompt', '提示词卡', '优化提示词'],
  },
  'voyageur-dev-spec': {
    zh: '开发规范', en: 'Development spec',
    descZh: '项目说明书、工作分卷、回档与跨 AI 交接',
    descEn: 'Project manuals, work chapters, rollback and cross-AI handover',
    keywords: ['开发规范', '说明书', '软件', '游戏开发', '系统设计', '项目规范', 'dev spec'],
  },
}

export const CATEGORY_LABELS = {
  character: { zh: '角色', en: 'Character' },
  scene: { zh: '场景', en: 'Scene' },
  'game-asset': { zh: '游戏资产', en: 'Game asset' },
  video: { zh: '视频', en: 'Video' },
  storyboard: { zh: '分镜', en: 'Storyboard' },
  poster: { zh: '海报', en: 'Poster' },
  product: { zh: '产品', en: 'Product' },
  infographic: { zh: '信息图', en: 'Infographic' },
  others: { zh: '其他', en: 'Others' },
}

const STYLE_SKILL_ORDER = [
  'voyageur-video-director',
  'voyageur-character-sheet',
  'voyageur-weapon-poster',
  'voyageur-scene-sheet',
  'voyageur-card-forge',
  'voyageur-style-atlas',
  'voyageur-prompt-workshop',
  'voyageur-dev-spec',
  'original-visual-creation',
]

const SKILL_CARD_CATEGORIES = {
  'voyageur-video-director': ['video', 'storyboard'],
  'voyageur-character-sheet': ['character'],
  'voyageur-weapon-poster': ['game-asset'],
  'voyageur-scene-sheet': ['scene'],
  'voyageur-card-forge': ['game-asset'],
  'voyageur-style-atlas': ['others', 'character'],
  'voyageur-prompt-workshop': ['others', 'video'],
  'voyageur-dev-spec': ['others', 'product'],
  'original-visual-creation': ['character', 'scene'],
}

const PURE_REQUEST = /^(请|帮我|麻烦)?\s*(优化|改一下|改改|润色|增强|扩写|整理|提示词|写个提示词|优化提示词|prompt)\s*(一下|下|呗|吧|吗|谢谢)?[。.!！?？]*$/i

function timestamp() { return new Date().toISOString() }
function nonEmpty(value, max) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= max
}
function stripBom(text) { return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text }

function sectionForLanguage(raw, language) {
  const marker = language === 'en' ? '## English' : '## 中文'
  const nextMarker = language === 'en' ? '\n## 中文' : null
  const start = raw.indexOf(marker)
  if (start < 0) return raw
  let body = raw.slice(start + marker.length)
  const reference = body.search(/\n>\s*参考来源/)
  if (reference >= 0) body = body.slice(0, reference)
  if (nextMarker) {
    const next = body.indexOf(nextMarker)
    if (next >= 0) body = body.slice(0, next)
  }
  return body.trim()
}

export function parsePromptCards(promptsDir, language = 'zh', warn = () => {}) {
  const cards = []
  if (!existsSync(promptsDir)) return cards
  const categories = readdirSync(promptsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
  for (const category of categories) {
    const dir = path.join(promptsDir, category)
    const files = readdirSync(dir).filter((name) => /^V-PROMPT-\d+\.md$/i.test(name)).sort()
    for (const file of files) {
      try {
        const raw = stripBom(readFileSync(path.join(dir, file), 'utf8')).replace(/\r\n/g, '\n')
        const firstLine = raw.split('\n', 1)[0]
        const heading = firstLine.match(/^#\s+(V-PROMPT-\d+)\s+(.*)$/i)
        if (!heading) { warn(`prompt card without a V-PROMPT heading skipped: ${category}/${file}`); continue }
        const code = heading[1].toUpperCase()
        const fullTitle = heading[2].trim()
        const slash = fullTitle.lastIndexOf(' / ')
        const enTitle = slash >= 0 ? fullTitle.slice(0, slash).trim() : fullTitle
        const zhTitle = slash >= 0 ? fullTitle.slice(slash + 3).trim() : fullTitle
        const metaLines = []
        for (const line of raw.split('\n').slice(1, 12)) {
          if (/^##\s/.test(line)) break
          if (/^(Tags:|标签[:：]|归类[:：]|Category:)/.test(line)) metaLines.push(line)
        }
        const tags = [...new Set(metaLines
          .flatMap((line) => line.replace(/^(Tags:|标签[:：]|归类[:：]|Category:)\s*/, '')
            .split(/\s*\/\s*|\s*·\s*/))
          .map((tag) => tag.replace(/^(归类|Category)\s*[:：]\s*/i, '').trim())
          .filter(Boolean))]
        const label = CATEGORY_LABELS[category]
        cards.push({
          id: `card-${code}`,
          kind: 'card',
          code,
          category,
          categoryLabel: label ? label[language] || label.zh : category,
          title: language === 'en' ? enTitle : zhTitle,
          titleZh: zhTitle,
          titleEn: enTitle,
          tags,
          content: sectionForLanguage(raw, language),
        })
      } catch (error) {
        warn(`prompt card failed to load (${category}/${file}): ${error instanceof Error ? error.message : String(error)}`)
      }
    }
  }
  return cards
}

export function buildSkillLibrary(upstreamSkills, language = 'zh') {
  return SKILLS_ORDER(upstreamSkills).map((skill) => {
    const info = SKILL_INFO[skill.name] || { zh: skill.name, en: skill.name, descZh: skill.description, descEn: skill.description }
    const prefix = language === 'en'
      ? `Use the ${skill.name} skill and follow its full guidelines to handle the request below:\n\n`
      : `请使用 ${skill.name} 技能，按照该技能完整规范处理下面的需求：\n\n`
    return {
      id: `skill-${skill.name}`,
      kind: 'skill',
      code: skill.name,
      category: 'skill',
      categoryLabel: language === 'en' ? 'Skill entry' : '技能入口',
      title: info[language] || info.zh,
      tags: ['Voyageur Skill'],
      description: language === 'en' ? info.descEn : info.descZh,
      skill: skill.name,
      content: prefix,
    }
  })
}

function SKILLS_ORDER(upstreamSkills) {
  return upstreamSkills.slice().sort((a, b) => {
    const ai = Object.keys(SKILL_INFO).indexOf(a.name)
    const bi = Object.keys(SKILL_INFO).indexOf(b.name)
    return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi)
  })
}

export function matchSkill(rawText, forcedSkill = 'auto') {
  const valid = new Set([...Object.keys(SKILL_INFO), 'generic'])
  const forced = typeof forcedSkill === 'string' ? forcedSkill.trim() : ''
  if (valid.has(forced)) return { skill: forced, reason: 'manual' }
  const text = rawText.trim()
  if (PURE_REQUEST.test(text) || text.length < 2) return { needsClarification: true }
  const lower = text.toLowerCase()
  const scored = STYLE_SKILL_ORDER.map((skill) => ({
    skill,
    score: (SKILL_INFO[skill].keywords || []).reduce((n, keyword) => n + (lower.includes(keyword.toLowerCase()) ? 1 : 0), 0),
  })).filter((entry) => entry.score > 0).sort((a, b) => b.score - a.score)
  if (scored.length > 0) {
    const tied = scored.filter((entry) => entry.score === scored[0].score)
    if (tied.length > 1 && tied.some((entry) => entry.skill !== tied[0].skill)) {
      return { skill: 'original-visual-creation', reason: 'matched-multiple' }
    }
    return { skill: scored[0].skill, reason: 'matched' }
  }
  return { skill: 'original-visual-creation', reason: 'default' }
}

function pickReferenceCards(cards, skill, text, language, limit = 2) {
  const preferred = SKILL_CARD_CATEGORIES[skill] || ['others']
  const haystack = text.toLowerCase()
  const scored = cards.map((card) => {
    let score = preferred.includes(card.category) ? 2 : 0
    for (const tag of card.tags) {
      const token = tag.toLowerCase().trim()
      if (token.length >= 2 && haystack.includes(token)) score += 2
    }
    for (const token of card.title.toLowerCase().match(/[a-z\u4e00-\u9fff]{2,}/g) || []) {
      if (token.length >= 2 && haystack.includes(token)) score += 1
    }
    return { card, score }
  }).filter((entry) => entry.score > 0)
  scored.sort((a, b) => b.score - a.score || a.card.code.localeCompare(b.card.code))
  return scored.slice(0, limit).map((entry) => entry.card)
}

export function buildOptimizerSystem({ skillEntry, skill, referenceCards, language, mode, threshold }) {
  const zh = language !== 'en'
  const lines = []
  if (zh) {
    lines.push('你是 Voyageur 提示词工坊的提示词改写器。你只负责把用户的草稿整理、补全为可直接用于创作或交给其他 AI 使用的提示词。不要执行创作任务本身，不要声称已经生成图片或视频，不要编造参考来源，不要照抄示例卡的主体内容。')
    lines.push('')
    if (skillEntry && skill !== 'generic') {
      lines.push('【必须遵守的 Voyageur Skill 原文】')
      lines.push(skillEntry.content)
      lines.push('')
      lines.push(`以上是 ${skill} 技能的规则正本。输出必须遵循它，不要另写一套与之冲突的规则；Skill 中的时间轴、分镜、字段、检查清单或默认值按原文执行。`)
    } else {
      lines.push('【模式：通用整理】没有指定 Voyageur Skill。只做通用结构整理，不套用任何未指定的创作规则。')
    }
    lines.push('')
    if (referenceCards.length > 0) {
      lines.push('【提示词卡参考（仅用于学习结构与写法，不要照抄主体）】')
      for (const card of referenceCards) {
        lines.push(`--- ${card.code} ${card.title} ---`)
        lines.push(card.content.slice(0, 2800))
      }
      lines.push('')
    }
    lines.push('【本次改写规则】')
    if (mode === 'expand') {
      lines.push(`用户输入很短（不超过 ${threshold} 个字符），请按所选 Skill 的规则做骨架扩写：补全必要的风格、题材、配色、镜头、环境、输出格式等骨架信息。未指定的具体内容只能作为“AI 默认补全项”，让用户可替换，不得伪装成用户已经确定的事实。`)
    } else {
      lines.push('用户输入较长或已有明确约束。只整理结构、补全输出格式与验收标准，不改变原意，不新增角色设定、画面设定或需求；无法确定的信息放进 questions 或作为明确的待确认项，不要自行编造。')
    }
    lines.push('必须保留用户原文中的主体、动作、数量、时长、比例等硬性约束；视频类需求的总时长和分段时长必须严格符合用户要求及 Skill 规则。')
    lines.push('只有在答案会明显影响生成结果、且无法从用户原文推断时才提问；最多 4 个，只问最关键的不确定项。每个问题尽量给出 2 到 4 个简短、互斥、可直接点选的选项；开放问题可给空数组，由用户自行输入。不要把纯风格偏好或低影响细节都变成问题，也不要用问题代替合理补全。')
    lines.push('如果提供了【用户已确认的回答】，这些回答等同于用户原文中的硬性约束：必须据此改写 optimized 和 defaults，且已回答的问题不得再次出现在 questions 中。')
    lines.push('')
    lines.push('【输出格式】只输出一个 JSON 对象，不要输出 Markdown 代码块、解释或 JSON 之外的字。字段如下：')
    lines.push('{')
    lines.push('  "optimized": "最终可直接使用的完整提示词（字符串）",')
    lines.push('  "anchors": ["从用户原文提取的原意或硬性约束，逐条列出"],')
    lines.push('  "defaults": [{"item": "补全项名称", "value": "AI 默认补全的具体值"}],')
    lines.push('  "questions": [{"question": "仍然无法确定、需要用户确认的问题", "options": ["可直接点选的简短回答", "另一个互斥选项"]}]')
    lines.push('}')
    lines.push('questions 没有问题时为空数组 []。每个问题必须是一个对象：question 是问题文本，options 是 2 到 4 个简短选项；确实无法给出选项的开放问题，options 用空数组。')
    lines.push('长草稿模式下 defaults 应为空数组，不得凭空添加设定。短句扩写模式下必须把补全的关键设定逐项放入 defaults。')
    lines.push('控制篇幅：optimized 只保留可直接使用的最终提示词，不要重复整篇 Skill 原文，不要输出冗长解释或多余空白，但仍需完整覆盖 Skill 要求的要点。')
  } else {
    lines.push('You are the prompt rewriter of the Voyageur Prompt Workshop. Only rewrite the user draft into a usable prompt. Do not create images or videos, do not invent sources and do not copy example cards.')
    lines.push('')
    if (skillEntry && skill !== 'generic') {
      lines.push('The following Voyageur Skill rules are authoritative. Follow them exactly; do not invent conflicting rules:')
      lines.push(skillEntry.content)
    } else {
      lines.push('Mode: generic cleanup, no Voyageur Skill selected. Only organise structure without adding unspecified creative rules.')
    }
    lines.push('')
    if (referenceCards.length > 0) {
      lines.push('Prompt cards below are style references only; never copy their subject:')
      for (const card of referenceCards) {
        lines.push(`--- ${card.code} ${card.title} ---`)
        lines.push(card.content.slice(0, 2800))
      }
    }
    lines.push('')
    lines.push('Rewrite rules:')
    if (mode === 'expand') {
      lines.push(`The user input is short (at most ${threshold} characters). Use the selected Skill to expand it into a skeleton prompt. Anything not specified by the user (style, palette, camera, environment and similar) is an AI default completion and must be listed in defaults; never present a guess as the user's own fact.`)
    } else {
      lines.push('The input is long or already constrained. Only organise structure and add output format/acceptance criteria. Do not change the user intent or invent new character, scene or requirement details. List uncertain information as questions or explicit pending items.')
    }
    lines.push('Preserve the subject, action, count, duration, aspect ratio and every hard constraint in the original. For video, total and segment durations must strictly satisfy the request and the Skill rules.')
    lines.push('Only ask a question when the answer materially changes the result and cannot be inferred from the user input. Ask at most 4 of the most important uncertainties. Prefer 2 to 4 short, mutually exclusive options that the user can click; use an empty array only for genuinely open questions. Do not turn every stylistic preference into a question and do not use questions instead of reasonable defaults.')
    lines.push('User-confirmed answers are binding constraints supplied by the user: incorporate them into optimized and defaults, and never ask the same question again.')
    lines.push('')
    lines.push('Return exactly one JSON object and nothing else (no code fences): {"optimized": string, "anchors": string[], "defaults": [{"item": string, "value": string}], "questions": [{"question": string, "options": string[]}]}.')
    lines.push('questions is [] when there is nothing to ask. Each question is an object with the question text and 2 to 4 short clickable options; use [] for options only when the answer truly must be free-form.')
    lines.push('In long-draft mode defaults must be empty. In short-expansion mode list every major default completion item in defaults.')
    lines.push('Keep the JSON compact: optimized must contain only the final usable prompt, without repeating the whole Skill text, long explanations or unnecessary whitespace, while still covering the required points.')
  }
  return lines.join('\n')
}

// Recover a complete top-level string field from a response that was cut off
// after that field (for example when the model reaches its output limit while
// writing the trailing arrays). JSON.parse cannot parse a truncated object, so
// scan the literal directly and decode it with JSON.parse once its closing
// quote is found. This never invents content: an incomplete string is rejected.
function extractJsonStringField(text, key) {
  const match = new RegExp(`"${key}"\\s*:\\s*"`).exec(text)
  if (!match) return null
  let literal = ''
  for (let i = match.index + match[0].length; i < text.length; i += 1) {
    const ch = text[i]
    if (ch === '\\') {
      if (i + 1 >= text.length) return null
      literal += ch + text[i + 1]
      i += 1
      continue
    }
    if (ch === '"') {
      try {
        const value = JSON.parse(`"${literal}"`)
        return typeof value === 'string' ? value : null
      } catch {
        return null
      }
    }
    literal += ch
  }
  return null
}

// Recover a complete top-level array field from a truncated JSON object.
function extractJsonArrayField(text, key) {
  const match = new RegExp(`"${key}"\\s*:`).exec(text)
  if (!match) return null
  let start = match.index + match[0].length
  while (start < text.length && /\s/.test(text[start])) start += 1
  if (text[start] !== '[') return null
  let depth = 0
  let inString = false
  let escaped = false
  for (let i = start; i < text.length; i += 1) {
    const ch = text[i]
    if (inString) {
      if (escaped) escaped = false
      else if (ch === '\\') escaped = true
      else if (ch === '"') inString = false
      continue
    }
    if (ch === '"') {
      inString = true
      continue
    }
    if (ch === '[' || ch === '{') depth += 1
    else if (ch === ']' || ch === '}') {
      depth -= 1
      if (depth === 0) {
        if (ch !== ']') return null
        try {
          const value = JSON.parse(text.slice(start, i + 1))
          return Array.isArray(value) ? value : null
        } catch {
          return null
        }
      }
    }
  }
  return null
}

export function normalizeQuestions(items) {
  if (!Array.isArray(items)) return []
  const result = []
  const seen = new Set()
  for (const raw of items) {
    let question = ''
    let rawOptions = []
    if (typeof raw === 'string') {
      question = raw.trim()
    } else if (raw && typeof raw === 'object') {
      const candidate = raw.question !== undefined ? raw.question : raw.text !== undefined ? raw.text : raw.q
      if (typeof candidate === 'string') question = candidate.trim()
      rawOptions = Array.isArray(raw.options) ? raw.options : Array.isArray(raw.choices) ? raw.choices : []
    }
    if (!question || seen.has(question)) continue
    seen.add(question)
    const options = []
    for (const option of rawOptions) {
      const value = typeof option === 'string' ? option : option && typeof option === 'object' ? (option.label !== undefined ? option.label : option.value !== undefined ? option.value : option.text) : ''
      if (typeof value !== 'string') continue
      const trimmed = value.trim()
      if (trimmed && trimmed !== question && !options.includes(trimmed)) options.push(trimmed)
      if (options.length >= 6) break
    }
    result.push({ question, options })
    if (result.length >= 8) break
  }
  return result
}

function normalizeAnswers(input) {
  if (input === undefined || input === null) return []
  if (!Array.isArray(input)) throw Object.assign(new Error('answers 必须是包含 question 和 answer 的数组'), { status: 400 })
  const byQuestion = new Map()
  for (const item of input) {
    if (!item || typeof item !== 'object') continue
    const question = typeof item.question === 'string' ? item.question.trim() : ''
    const answer = typeof item.answer === 'string' ? item.answer.trim() : ''
    if (!question || !answer) continue
    if (question.length > 500) throw Object.assign(new Error('问题文本过长'), { status: 400 })
    if (answer.length > 2000) throw Object.assign(new Error('单个回答最多 2000 字符'), { status: 400 })
    byQuestion.set(question, answer)
  }
  if (byQuestion.size > 20) throw Object.assign(new Error('一次最多提交 20 条回答'), { status: 400 })
  return [...byQuestion.entries()].map(([question, answer]) => ({ question, answer }))
}

export function parseOptimizerOutput(raw, original) {
  let text = String(raw || '').trim()
  text = text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim()
  let parsed = null
  const first = text.indexOf('{')
  const last = text.lastIndexOf('}')
  if (first >= 0 && last > first) {
    try { parsed = JSON.parse(text.slice(first, last + 1)) } catch { parsed = null }
  }
  if (!parsed || typeof parsed.optimized !== 'string' || !parsed.optimized.trim()) {
    // A response cut off by maxTokens may still contain a complete optimized
    // string and complete arrays. Recover only complete fields from it.
    const recovered = first >= 0 ? extractJsonStringField(text.slice(first), 'optimized') : null
    if (recovered && recovered.trim()) {
      parsed = {
        optimized: recovered,
        anchors: extractJsonArrayField(text.slice(first), 'anchors') || [],
        defaults: extractJsonArrayField(text.slice(first), 'defaults') || [],
        questions: extractJsonArrayField(text.slice(first), 'questions') || [],
      }
    }
  }
  if (!parsed || typeof parsed.optimized !== 'string' || !parsed.optimized.trim()) {
    return {
      optimized: String(raw || '').trim(),
      anchors: original ? [original.trim()].filter(Boolean) : [],
      defaults: [],
      questions: [],
      parseFallback: true,
    }
  }
  const anchors = Array.isArray(parsed.anchors) ? parsed.anchors.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim()) : []
  const questions = normalizeQuestions(parsed.questions)
  const defaults = Array.isArray(parsed.defaults) ? parsed.defaults.flatMap((item) => {
    if (typeof item === 'string' && item.trim()) return [{ item: '', value: item.trim() }]
    if (item && typeof item === 'object' && typeof item.value === 'string' && item.value.trim()) {
      return [{ item: typeof item.item === 'string' ? item.item.trim() : '', value: item.value.trim() }]
    }
    return []
  }) : []
  return { optimized: parsed.optimized.trim(), anchors, defaults, questions, parseFallback: false }
}

export function resolveStorageDir(config = {}) {
  if (typeof config.storageDir === 'string' && config.storageDir.trim()) return path.resolve(config.storageDir.trim())
  const home = process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
  return path.join(home, 'storage', 'voyageur-prompt-workshop')
}

const EMPTY_STATS = () => ({
  optimizations: 0,
  templateUses: 0,
  tokensIn: 0,
  tokensOut: 0,
  totalDurationMs: 0,
})

function sanitizeStats(input) {
  const clean = EMPTY_STATS()
  if (!input || typeof input !== 'object') return clean
  for (const key of Object.keys(clean)) {
    const value = Number(input[key])
    if (Number.isFinite(value) && value >= 0) clean[key] = value
  }
  return clean
}

export class WorkshopStore {
  constructor(dir, warn = () => {}) {
    this.dir = dir
    this.file = path.join(dir, 'state.json')
    this.warn = warn
    this.state = null
    this.queue = Promise.resolve()
  }

  async load() {
    if (this.state) return this.state
    const empty = { version: 1, userTemplates: [], stats: EMPTY_STATS() }
    if (!existsSync(this.file)) { this.state = empty; return this.state }
    try {
      const parsed = JSON.parse(readFileSync(this.file, 'utf8'))
      this.state = {
        version: 1,
        userTemplates: Array.isArray(parsed?.userTemplates) ? parsed.userTemplates.filter((t) => t && typeof t.id === 'string' && typeof t.name === 'string' && typeof t.content === 'string') : [],
        stats: sanitizeStats(parsed?.stats),
      }
      return this.state
    } catch (error) {
      const backup = `${this.file}.corrupt-${Date.now()}`
      try { renameSync(this.file, backup) } catch { /* best effort */ }
      this.warn(`workshop state was unreadable and moved to ${path.basename(backup)}: ${error instanceof Error ? error.message : String(error)}`)
      this.state = empty
      return this.state
    }
  }

  async persist() {
    mkdirSync(this.dir, { recursive: true })
    const temp = path.join(this.dir, `state.${process.pid}.${randomUUID()}.tmp`)
    writeFileSync(temp, `${JSON.stringify(this.state, null, 2)}\n`, 'utf8')
    renameSync(temp, this.file)
  }

  mutate(fn) {
    const run = this.queue.then(async () => {
      const state = await this.load()
      const result = await fn(state)
      await this.persist()
      return result
    })
    this.queue = run.then(() => undefined, () => undefined)
    return run
  }

  async getTemplates() {
    const state = await this.load()
    return state.userTemplates.map((item) => ({ ...item }))
  }

  async saveTemplate(input) {
    const name = typeof input.name === 'string' ? input.name.trim() : ''
    const content = typeof input.content === 'string' ? input.content.trim() : ''
    if (!nonEmpty(name, 120)) throw Object.assign(new Error('模板名称不能为空，且不超过 120 个字符'), { status: 400 })
    if (!nonEmpty(content, 50000)) throw Object.assign(new Error('模板内容不能为空，且不超过 50000 个字符'), { status: 400 })
    return this.mutate((state) => {
      const now = timestamp()
      const id = typeof input.id === 'string' ? input.id.trim() : ''
      const existing = id ? state.userTemplates.find((item) => item.id === id) : null
      if (existing) {
        existing.name = name
        existing.content = content
        existing.updatedAt = now
        return { ...existing }
      }
      const item = {
        id: `user-${randomUUID()}`,
        kind: 'user',
        name,
        content,
        category: 'my',
        categoryLabel: '我的模板',
        createdAt: now,
        updatedAt: now,
      }
      state.userTemplates.unshift(item)
      return { ...item }
    })
  }

  async deleteTemplate(id) {
    return this.mutate((state) => {
      const index = state.userTemplates.findIndex((item) => item.id === id)
      if (index < 0) throw Object.assign(new Error('未找到该模板'), { status: 404 })
      state.userTemplates.splice(index, 1)
      return { deleted: id }
    })
  }

  async duplicateTemplate(id) {
    return this.mutate((state) => {
      const source = state.userTemplates.find((item) => item.id === id)
      if (!source) throw Object.assign(new Error('未找到该模板'), { status: 404 })
      const now = timestamp()
      const copy = { ...source, id: `user-${randomUUID()}`, name: `${source.name}（副本）`.slice(0, 120), createdAt: now, updatedAt: now }
      state.userTemplates.unshift(copy)
      return { ...copy }
    })
  }

  async recordOptimization({ inputTokens = 0, outputTokens = 0, durationMs = 0 }) {
    return this.mutate((state) => {
      state.stats.optimizations += 1
      state.stats.tokensIn += Number.isFinite(inputTokens) ? inputTokens : 0
      state.stats.tokensOut += Number.isFinite(outputTokens) ? outputTokens : 0
      state.stats.totalDurationMs += Number.isFinite(durationMs) ? durationMs : 0
      return { ...state.stats }
    })
  }

  async recordTemplateUse() {
    return this.mutate((state) => {
      state.stats.templateUses += 1
      return { ...state.stats }
    })
  }

  async getStats() {
    const state = await this.load()
    return formatStats(state.stats)
  }
}

export function formatStats(stats) {
  const s = sanitizeStats(stats)
  return {
    ...s,
    averageDurationMs: s.optimizations > 0 ? Math.round(s.totalDurationMs / s.optimizations) : 0,
  }
}

function getService(ctx, name) {
  try {
    if (typeof ctx.get === 'function') { const value = ctx.get(name); if (value) return value }
  } catch { /* optional */ }
  try { return ctx[name] } catch { return undefined }
}

async function resolveModel(ctx, optimizer, warn) {
  const provider = typeof optimizer.provider === 'string' ? optimizer.provider.trim() : ''
  const model = typeof optimizer.model === 'string' ? optimizer.model.trim() : ''
  if (provider && model) return { provider, model }
  if (provider || model) warn('optimizer.provider and optimizer.model must both be set; falling back to the default selection')
  const defaults = getService(ctx, 'agentDefaultModel')
  try {
    const selection = defaults && typeof defaults.currentSelection === 'function' ? defaults.currentSelection() : null
    const selectedProvider = selection && (selection.provider || selection.providerId)
    const selectedModel = selection && (selection.model || selection.modelId)
    if (typeof selectedProvider === 'string' && typeof selectedModel === 'string') {
      if ((!provider || provider === selectedProvider) && (!model || model === selectedModel)) {
        return { provider: selectedProvider, model: selectedModel }
      }
    }
  } catch { /* fall through */ }
  const llm = getService(ctx, 'llm')
  if (!llm) return null
  let providers = []
  try { providers = typeof llm.listProviders === 'function' ? await llm.listProviders() : [] } catch { providers = [] }
  for (const entry of Array.isArray(providers) ? providers : []) {
    if (provider && entry.id !== provider) continue
    try {
      const models = typeof llm.listModels === 'function' ? await llm.listModels(entry.id) : []
      if (model) {
        const hit = (models || []).find((item) => item.id === model)
        if (hit) return { provider: entry.id, model: hit.id }
      } else if ((models || []).length > 0) {
        return { provider: entry.id, model: models[0].id }
      }
    } catch { /* next provider */ }
  }
  return null
}

async function callModel(ctx, selection, options, warn) {
  const llm = getService(ctx, 'llm')
  if (!llm) throw new Error('LLM 服务不可用')
  const signal = AbortSignal.timeout(options.timeoutMs)
  let text = ''
  let usage = null
  let reason = null
  try {
    for await (const chunk of llm.stream({
      provider: selection.provider,
      model: selection.model,
      system: options.system,
      messages: [{ role: 'user', content: [{ type: 'text', text: options.userText }] }],
      temperature: options.temperature,
      maxTokens: options.maxTokens,
      signal,
    })) {
      if (!chunk || typeof chunk !== 'object') continue
      if (chunk.type === 'text-delta' && typeof chunk.text === 'string') text += chunk.text
      else if (chunk.type === 'usage' && chunk.usage) usage = chunk.usage
      else if (chunk.type === 'finish') reason = chunk.reason
    }
  } catch (error) {
    if (signal.aborted) throw new Error('优化请求超时，请稍后重试')
    throw error
  }
  if (reason && (reason.kind === 'error' || reason.kind === 'aborted')) {
    const message = reason.failure && typeof reason.failure.message === 'string' ? reason.failure.message : '模型调用失败'
    throw new Error(message)
  }
  if (!text.trim()) throw new Error('模型没有返回任何优化结果')
  if (reason && reason.kind === 'max-tokens') warn('optimizer response reached maxTokens; continuing with returned text')
  return { text, usage, finish: reason ? reason.kind : 'stop' }
}

export function createWorkshop(options) {
  const {
    pluginDir, contentDir, language = 'zh', upstreamSkills = [], config = {}, ctx, log = console,
  } = options
  const warn = (message) => { try { log.warn(`[voyageur-skills] ${message}`) } catch { /* ignore */ } }
  const cards = parsePromptCards(path.join(contentDir, 'prompts'), language, warn)
  const skillEntries = buildSkillLibrary(upstreamSkills, language)
  const store = new WorkshopStore(resolveStorageDir(config), warn)
  const optimizer = {
    provider: '',
    model: '',
    maxTokens: 8192,
    temperature: 0.4,
    timeoutMs: 120000,
    shortTextLength: 20,
    ...(config.optimizer && typeof config.optimizer === 'object' ? config.optimizer : {}),
  }
  const maxTokens = Math.min(8192, Math.max(512, Number(optimizer.maxTokens) || 8192))
  const temperature = Math.min(1, Math.max(0, Number.isFinite(Number(optimizer.temperature)) ? Number(optimizer.temperature) : 0.4))
  const timeoutMs = Math.min(300000, Math.max(10000, Number(optimizer.timeoutMs) || 120000))
  const threshold = Math.min(200, Math.max(5, Number(optimizer.shortTextLength) || 20))

  function clarificationPayload() {
    return {
      question: language === 'en' ? 'Which Voyageur skill should handle this prompt?' : '这个需求比较短或比较模糊，请选择由哪个技能来处理：',
      options: [
        ...STYLE_SKILL_ORDER.map((name) => {
          const info = SKILL_INFO[name]
          return { skill: name, label: info[language] || info.zh, description: language === 'en' ? info.descEn : info.descZh }
        }),
        { skill: 'generic', label: language === 'en' ? 'Generic cleanup (no Skill)' : '通用整理（不调用 Skill）', description: language === 'en' ? 'Only tidy structure; no unspecified creative rules.' : '只做结构整理，不套用未指定的创作规则。' },
      ],
    }
  }

  async function optimize(body) {
    const original = typeof body.text === 'string' ? body.text.trim() : ''
    if (!original) throw Object.assign(new Error('请先输入提示词'), { status: 400 })
    if (original.length > 12000) throw Object.assign(new Error('输入内容过长（最多 12000 字符）'), { status: 400 })
    const answers = normalizeAnswers(body.answers)
    const match = matchSkill(original, body.skill)
    if (match.needsClarification) {
      const payload = clarificationPayload()
      return { ok: true, needsClarification: true, original, skill: null, ...payload }
    }
    const skill = match.skill
    const skillEntry = upstreamSkills.find((item) => item.name === skill) || null
    if (skill !== 'generic' && !skillEntry) throw Object.assign(new Error(`找不到技能 ${skill}`), { status: 400 })
    const mode = original.length <= threshold ? 'expand' : 'organize'
    const referenceCards = pickReferenceCards(cards, skill, original, language)
    const system = buildOptimizerSystem({ skillEntry, skill, referenceCards, language, mode, threshold })
    const templateLabel = typeof body.templateName === 'string' && body.templateName.trim() ? body.templateName.trim() : ''
    const templateContent = typeof body.templateContent === 'string' ? body.templateContent : ''
    const answerBlock = answers.length > 0
      ? `${language === 'en' ? 'User-confirmed answers (binding, already decided, must be reflected in optimized and not asked again)' : '用户已确认的回答（硬性约束，已确定，必须写入 optimized，不得再次询问）'}：\n${answers.map((item) => `Q：${item.question}\nA：${item.answer}`).join('\n')}`
      : ''
    const userText = [
      templateLabel ? `${language === 'en' ? 'Template name' : '模板名称'}：${templateLabel}` : '',
      language === 'en'
        ? `User draft (verbatim, hard constraints must be kept):\n${original}`
        : `用户原文（原样保留，硬性约束不得改动）：\n${original}`,
      answerBlock,
      templateContent && templateContent.trim() && templateContent.trim() !== original
        ? `${language === 'en' ? 'Template body for reference' : '模板正文（参考）'}：\n${templateContent.trim()}`
        : '',
    ].filter(Boolean).join('\n\n')
    const selection = await resolveModel(ctx, optimizer, warn)
    if (!selection) throw Object.assign(new Error('没有可用的辅助模型，请先在 DSH 中配置模型'), { status: 503 })
    const started = Date.now()
    let modelResult
    try {
      modelResult = await callModel(ctx, selection, { system, userText, temperature, maxTokens, timeoutMs }, warn)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      throw Object.assign(new Error(`优化失败：${message}`), { status: 502 })
    }
    const durationMs = Date.now() - started
    const parsed = parseOptimizerOutput(modelResult.text, original)
    const answeredQuestions = new Set(answers.map((item) => item.question))
    const questions = parsed.questions.filter((item) => !answeredQuestions.has(item.question))
    const usage = modelResult.usage || {}
    const inputTokens = Number(usage.inputTokens) || 0
    const outputTokens = Number(usage.outputTokens) || 0
    let stats
    try { stats = formatStats(await store.recordOptimization({ inputTokens, outputTokens, durationMs })) } catch (error) { warn(`stats write failed: ${error instanceof Error ? error.message : String(error)}`) ; stats = null }
    const info = SKILL_INFO[skill] || (skill === 'generic' ? { zh: '通用整理', en: 'Generic cleanup' } : { zh: skill, en: skill })
    return {
      ok: true,
      needsClarification: false,
      original,
      optimized: parsed.optimized,
      anchors: parsed.anchors,
      defaults: parsed.defaults,
      questions,
      answers,
      parseFallback: parsed.parseFallback,
      truncated: modelResult.finish === 'max-tokens',
      skill: { name: skill, title: info[language] || info.zh, titleZh: info.zh, titleEn: info.en },
      mode,
      provider: selection.provider,
      model: selection.model,
      usage: { inputTokens, outputTokens, totalTokens: Number(usage.totalTokens) || inputTokens + outputTokens },
      durationMs,
      stats,
    }
  }

  async function libraryPayload() {
    return {
      ok: true,
      language,
      snapshot: readSnapshot(pluginDir),
      cards,
      skills: skillEntries,
      userTemplates: await store.getTemplates(),
    }
  }

  return {
    cards, skillEntries, store, optimize, libraryPayload,
    getStats: () => store.getStats(),
    saveTemplate: (body) => store.saveTemplate(body),
    deleteTemplate: (body) => store.deleteTemplate(typeof body.id === 'string' ? body.id : ''),
    duplicateTemplate: (body) => store.duplicateTemplate(typeof body.id === 'string' ? body.id : ''),
    recordTemplateUse: () => store.recordTemplateUse(),
  }
}

function readSnapshot(pluginDir) {
  try {
    const raw = readFileSync(path.join(pluginDir, 'snapshot.json'), 'utf8')
    return JSON.parse(raw)
  } catch { return null }
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
  })
  res.end(body)
}

async function readJson(req, maxBytes = 1_000_000) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > maxBytes) throw Object.assign(new Error('请求体过大'), { status: 413 })
    chunks.push(chunk)
  }
  if (chunks.length === 0) return {}
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')) } catch { throw Object.assign(new Error('请求格式不是有效的 JSON'), { status: 400 }) }
}

export function createWorkshopHandler(workshop, log = console) {
  return async (req, res) => {
    try {
      const url = new URL(req.url || '/', 'http://127.0.0.1')
      const sub = url.pathname.slice(API_PREFIX.length) || '/'
      const method = (req.method || 'GET').toUpperCase()
      if (method === 'GET' && sub === '/templates') return sendJson(res, 200, await workshop.libraryPayload())
      if (method === 'GET' && sub === '/stats') return sendJson(res, 200, { ok: true, stats: await workshop.getStats() })
      if (method === 'POST' && sub === '/optimize') return sendJson(res, 200, await workshop.optimize(await readJson(req)))
      if (method === 'POST' && sub === '/template-use') return sendJson(res, 200, { ok: true, stats: await workshop.recordTemplateUse() })
      if (method === 'POST' && sub === '/user-templates/save') return sendJson(res, 200, { ok: true, item: await workshop.saveTemplate(await readJson(req)) })
      if (method === 'POST' && sub === '/user-templates/delete') return sendJson(res, 200, { ok: true, ...(await workshop.deleteTemplate(await readJson(req))) })
      if (method === 'POST' && sub === '/user-templates/duplicate') return sendJson(res, 200, { ok: true, item: await workshop.duplicateTemplate(await readJson(req)) })
      return sendJson(res, 404, { ok: false, error: '未知的接口路径' })
    } catch (error) {
      const status = Number(error && error.status) || 500
      const message = error instanceof Error ? error.message : String(error)
      if (status >= 500) { try { log.error(`[voyageur-skills] workshop API failed: ${message}`) } catch { /* ignore */ } }
      if (!res.headersSent) sendJson(res, status, { ok: false, error: message })
      else { try { res.end() } catch { /* ignore */ } }
    }
  }
}
