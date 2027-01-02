// Voyageur Prompt Workshop host service (zero dependencies).
// Owns prompt cards, the user's template store, lightweight stats and the
// auxiliary LLM call used by the composer button. The client UI only displays
// what this module returns and never talks to a model directly.
import {
  existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, unlinkSync, writeFileSync,
} from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { randomUUID } from 'node:crypto'

export const API_PREFIX = '/voyageur-workshop/api'

// Built-in workshop backdrops. Files live under assets/backgrounds/ and are
// streamed by the host so the client never needs a public asset URL.
export const BUILTIN_BACKGROUNDS = [
  { id: 'snow', name: '雪霁松岚', tone: 'light', file: 'snow.jpg', mime: 'image/jpeg' },
  { id: 'mist', name: '云岚剑影', tone: 'light', file: 'mist.jpg', mime: 'image/jpeg' },
  { id: 'night', name: '月夜灯汀', tone: 'dark', file: 'night.jpg', mime: 'image/jpeg' },
]
export const BACKGROUND_MIME = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif',
}
export const MAX_BACKGROUND_BYTES = 5 * 1024 * 1024
export const MAX_CUSTOM_BACKGROUNDS = 12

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

export const OUTPUT_MODES = ['auto', 'simple', 'sheet']

function normalizeOutputMode(value) {
  const candidate = typeof value === 'string' ? value.trim().toLowerCase() : 'auto'
  if (OUTPUT_MODES.includes(candidate)) return candidate
  throw Object.assign(new Error('outputMode 只能是 auto、simple 或 sheet'), { status: 400 })
}

const FULL_SCHEME_TERMS = /(?:角色|人物|场景|武器|卡牌|视频)?设定表|三视图|完整设定|整套设定|完整方案|派生板块|表情\s*(?:8|八)|动作\s*(?:6|六)|服装拆解|多视图|角色卡|分镜|时间轴|storyboard|timeline|character\s+sheet|turnaround|full\s+sheet/i
const NEGATED_FULL_REQUEST = /(?:不要|不用|不需要|无需|别)[^。；\n]{0,24}(?:设定表|三视图|完整设定|完整方案|整套设定|派生板块|表情\s*(?:8|八)|动作\s*(?:6|六)|服装拆解|多视图|分镜|时间轴|storyboard|character\s+sheet|turnaround)/i

export function resolveOutputMode(requested, skill, rawText) {
  const mode = requested === 'simple' || requested === 'sheet' ? requested : 'auto'
  if (mode !== 'auto') return mode
  // Video always keeps the full timeline storyboard unless the user explicitly
  // asks for simple mode. The default for everything else is a simple prompt;
  // full skill documents only happen on an explicit full-sheet request.
  if (skill === 'voyageur-video-director') return 'sheet'
  const text = String(rawText || '')
  if (FULL_SCHEME_TERMS.test(text) && !NEGATED_FULL_REQUEST.test(text)) return 'sheet'
  return 'simple'
}

export function buildOptimizerSystem({ skillEntry, skill, referenceCards, language, mode, threshold, outputMode = 'simple' }) {
  const zh = language !== 'en'
  const simple = outputMode !== 'sheet'
  const lines = []
  if (zh) {
    lines.push('你是 Voyageur 提示词工坊的提示词整理器。你只负责把用户的草稿和已确认回答整理为清晰、可直接使用的提示词或完整技能方案。不要执行创作任务本身，不要声称已经生成图片或视频，不要编造参考来源，不要照抄示例卡的主体内容。')
    lines.push('')
    if (skillEntry && skill !== 'generic') {
      lines.push('【所选 Voyageur Skill 原文（作为规则与知识参考）】')
      lines.push(skillEntry.content)
      lines.push('')
      if (simple) {
        lines.push(`以上是 ${skill} 技能的规则正本。当前是“简单生图提示词”模式：只借用该 Skill 对术语、画面要素和风格的理解来整理提示词；不要输出该 Skill 要求的整套角色设定表、三视图、派生板块、任务说明或验收清单。Skill 的结构要求仅用于理解，不要搬进 promptZh/promptEn。`)
      } else {
        lines.push(`以上是 ${skill} 技能的规则正本。当前是“完整设定表／方案”模式：document 必须完整遵循 ${skill} 的结构、字段、时间轴/分镜、派生板块与验收要求，不要另写一套冲突规则；promptZh / promptEn / negativePrompt / keywords 只保留可直接使用的提示词块，不能把 document 原文、Skill 原文或验收清单一并塞进这些字段。`)
      }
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
    if (simple) {
      lines.push('输出模式：简单生图提示词。只输出用户原文和已确认回答中明确写出的画面内容，不得自行补全人物设定、姓名、年龄、服装、配色、背景、画风、镜头、画幅、光效或负面提示词；用户没有写的就保持未指定。')
      lines.push('只把已有内容整理成通顺、精简、可直接用于生图的提示词。不要调用完整角色设定表流程，不要输出【任务】【身份卡】【主立绘】【脸部设计强辨识点】【派生板块】【服装拆解】【核心武器】【配色卡】【验收顺序】【检查清单】等完整方案板块，也不要写三视图、表情或分镜要求。')
      lines.push('promptZh / promptEn / negativePrompt 只写画面描述本身；不得出现“【任务】”“【验收顺序】”“可替换”“默认补全”“Skill”“以下是提示词”“可直接使用”等元说明。不要把中文、英文和负面提示词混写成一段。')
      lines.push('若缺少会明显影响结果的信息（例如画风、画面比例、景别），可在 questions 中最多问 3 个关键问题，并给出简短可点选项；不要替用户做决定。defaults 必须是空数组 []，document 必须是空字符串 ""。')
      if (mode === 'organize') lines.push('原文较长时只做精简与结构整理，不改变原意，不新增任何设定；不要因为整理而删掉用户写明的硬性约束。')
    } else {
      lines.push('输出模式：完整设定表／方案。按所选 Skill 的完整规则生成 document，可按 Skill 要求包含任务说明、身份/设定栏、派生板块、交付与验收等；document 是给后续 AI 或人执行的任务书，不是单张生图提示词。')
      lines.push('promptZh / promptEn / negativePrompt / keywords 是独立提取的最终生图或视频提示词块，只写提示词本身；不得把【任务】【身份卡】【主立绘】【验收顺序】、任务书正文、Skill 原文、“可替换”标注或“默认补全”说明写进这些字段。')
      if (mode === 'expand') {
        lines.push(`用户输入很短（不超过 ${threshold} 个字符），请按所选 Skill 的规则做完整骨架扩写，并把未指定的具体设定写入 defaults，让用户知道哪些是 AI 默认补全、可直接替换。`)
      } else {
        lines.push('用户输入较长或已有明确约束。完整按 Skill 整理 document 的结构，不改变原意，不新增角色设定、画面设定或需求；defaults 仅列出 Skill 所要求且用户未指定的占位项，没有则为空数组。')
      }
    }
    lines.push('必须保留用户原文中的主体、动作、数量、时长、比例等硬性约束；视频类需求的总时长和分段时长必须严格符合用户要求及 Skill 规则。')
    lines.push('只有在答案会明显影响生成结果、且无法从用户原文推断时才提问；最多 4 个，只问最关键的不确定项。每个问题尽量给出 2 到 4 个简短、互斥、可直接点选的选项；开放问题可给空数组，由用户自行输入。不要把纯风格偏好或低影响细节都变成问题，也不要用问题代替合理补全。')
    lines.push('如果提供了【用户已确认的回答】，这些回答等同于用户原文中的硬性约束：必须据此改写 promptZh / promptEn / negativePrompt / keywords，以及完整模式的 document；已回答的问题不得再次出现在 questions 中。')
    lines.push('anchors 只从“用户原文”提取硬性约束，不要把已确认回答重复写进 anchors；用户回答会由界面单独展示。')
    lines.push('')
    lines.push('【输出格式】只输出一个 JSON 对象，不要输出 Markdown 代码块、解释或 JSON 之外的字。字段如下：')
    lines.push('{')
    lines.push('  "promptZh": "最终可直接用于生图/视频的中文提示词（纯画面描述，字符串）",')
    lines.push('  "promptEn": "对应的 English Prompt（纯提示词；没有则为空字符串）",')
    lines.push('  "negativePrompt": "负面提示词（没有则为空字符串）",')
    lines.push('  "keywords": ["形象关键词或画风关键词，可为空数组"],')
    lines.push('  "document": "完整设定表／方案正文；只在完整设定表／方案模式填写，简单生图提示词模式必须是空字符串",')
    lines.push('  "anchors": ["只从用户原文提取的硬性约束，逐条列出"],')
    lines.push('  "defaults": [{"item": "补全项名称", "value": "AI 默认补全的具体值"}],')
    lines.push('  "questions": [{"question": "仍然无法确定、需要用户确认的问题", "options": ["可直接点选的简短回答", "另一个互斥选项"]}]')
    lines.push('}')
    lines.push('questions 没有问题时为空数组 []。每个问题必须是一个对象：question 是问题文本，options 是 2 到 4 个简短选项；确实无法给出选项的开放问题，options 用空数组。')
    lines.push('字段分层必须严格：promptZh / promptEn / negativePrompt 只放可直接用于生图或视频的纯提示词；document 放完整技能方案（角色设定表、分镜时间轴等）正文。不要把中文、英文、负面提示词互相混写，不要把 document 内容复制进 promptZh，也不要把 promptZh 写成整篇设定表。')
    lines.push('控制篇幅：promptZh / promptEn 只保留可直接使用的最终提示词，不重复整篇 Skill 原文，不输出冗长解释或多余空白；但仍需覆盖用户要求及 Skill 的必要要点。')
  } else {
    lines.push('You are the prompt organiser of the Voyageur Prompt Workshop. Only rewrite the user draft and confirmed answers into clear, ready-to-use prompts or a full skill deliverable. Do not create images or videos, do not invent sources and do not copy example cards.')
    lines.push('')
    if (skillEntry && skill !== 'generic') {
      lines.push('The following Voyageur Skill is provided as rules and domain knowledge:')
      lines.push(skillEntry.content)
      if (simple) {
        lines.push('Mode: simple image prompt. Use this Skill only to understand terminology, visual ingredients and style; do NOT reproduce its full character-sheet/turnaround/derived-board/acceptance structure in promptZh or promptEn.')
      } else {
        lines.push('Mode: full character sheet / full plan. The `document` field must fully follow this Skill structure, fields, timeline/storyboard, derived boards and acceptance rules. The prompt fields must contain only the final reusable prompt, never the document text, the Skill text or acceptance checklists.')
      }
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
    if (simple) {
      lines.push('Output mode: simple image prompt. Use only the visual information explicitly written in the user draft and confirmed answers. Do not invent a character profile, name, age, costume, palette, background, art style, camera, aspect ratio, lighting or negative prompt; leave unspecified things unspecified.')
      lines.push('Write a concise, fluent, ready-to-use prompt. Do NOT run the full character-sheet workflow and do NOT output sections such as 【任务】, 【身份卡】, 【主立绘】, 【派生板块】, 【验收顺序】 or 【检查清单】. Do not write turnaround, expression, pose or storyboard requirements.')
      lines.push('promptZh, promptEn and negativePrompt must contain only visual prompt text. They must never contain meta instructions such as "【任务】", "【验收顺序】", "可替换", "默认补全", "Skill", "以下是提示词" or "可直接使用". Never mix Chinese, English and negative prompts into one paragraph.')
      lines.push('If missing information would materially change the result (art style, aspect ratio, framing), ask at most 3 focused questions with short clickable options. Do not decide for the user. defaults MUST be [] and document MUST be an empty string.')
      if (mode === 'organize') lines.push('For a long draft, only tighten and organise without changing intent or adding any setting; keep every hard constraint the user wrote.')
    } else {
      lines.push('Output mode: full character sheet / full skill plan. Generate the complete document according to the selected Skill: it may contain task instructions, profile, derived boards, delivery and acceptance requirements. document is a brief for a downstream AI or human, not a single image prompt.')
      lines.push('promptZh, promptEn, negativePrompt and keywords are separate final prompt blocks and must contain only prompt text. Never put task instructions, acceptance order, document text, Skill text, "replaceable" labels or "AI default" annotations into these fields.')
      if (mode === 'expand') {
        lines.push(`The user input is short (at most ${threshold} characters). Use the selected Skill to produce the full skeleton deliverable and list every AI-invented concrete value in defaults so the user can replace it.`)
      } else {
        lines.push('The draft is long or already constrained. Follow the Skill structure for document without changing intent or adding new character/scene/requirement details. defaults contains only required placeholders the user did not specify; otherwise [].')
      }
    }
    lines.push('Preserve the subject, action, count, duration, aspect ratio and every hard constraint in the original. For video, total and segment durations must strictly satisfy the request and the Skill rules.')
    lines.push('Only ask a question when the answer materially changes the result and cannot be inferred from the user input. Ask at most 4 of the most important uncertainties. Prefer 2 to 4 short, mutually exclusive options that the user can click; use an empty array only for genuinely open questions. Do not turn every stylistic preference into a question and do not use questions instead of reasonable defaults.')
    lines.push('User-confirmed answers are binding constraints supplied by the user: incorporate them into promptZh, promptEn, negativePrompt, keywords and (in full mode) document; never ask the same question again. anchors must come only from the original user draft; do not copy confirmed answers into anchors.')
    lines.push('')
    lines.push('Return exactly one JSON object and nothing else (no code fences): {"promptZh": string, "promptEn": string, "negativePrompt": string, "keywords": string[], "document": string, "anchors": string[], "defaults": [{"item": string, "value": string}], "questions": [{"question": string, "options": string[]}]}.')
    lines.push('questions is [] when there is nothing to ask. Each question is an object with the question text and 2 to 4 short clickable options; use [] for options only when the answer truly must be free-form.')
    lines.push('Field separation is strict: promptZh / promptEn / negativePrompt contain only ready-to-use visual prompt text; document contains the full skill deliverable (character sheet, storyboard/timeline, etc.). Never mix Chinese, English and negative prompts together and never paste document or Skill text into promptZh.')
    lines.push('Keep the JSON compact: promptZh / promptEn must contain only the final usable prompt, without repeating the whole Skill text, long explanations or unnecessary whitespace, while still covering the user request and the necessary Skill points.')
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

function normalizeKeywords(value) {
  const out = []
  const push = (item) => {
    const text = typeof item === 'string' ? item.trim() : item && typeof item === 'object'
      ? String(item.label !== undefined ? item.label : item.value !== undefined ? item.value : item.text || '').trim()
      : ''
    if (text && !out.includes(text)) out.push(text)
  }
  if (Array.isArray(value)) {
    for (const item of value) { push(item); if (out.length >= 30) break }
  } else if (typeof value === 'string') {
    for (const item of value.split(/[,\n，、;；]+/)) { push(item); if (out.length >= 30) break }
  }
  return out
}

function extractNamedSection(text, labelPattern) {
  const match = new RegExp(`【(?:${labelPattern})[^】]*】[：:]?`).exec(text)
  if (!match) return ''
  const rest = text.slice(match.index + match[0].length)
  const next = rest.search(/\n\s*【[^】]+】/)
  return (next >= 0 ? rest.slice(0, next) : rest).trim()
}

const DOC_META_SECTION = /^(?:任务|角色设定表|角色卡|人物设定|身份卡|身份栏|主立绘|脸部设计强辨识点|脸部辨识点|脸部设计|派生板块|服装拆解|核心武器|配色卡|光影设计|氛围参考|交付与验收|验收顺序|检查清单|三视图|表情|动作)/
const FULL_SHEET_HEADING = /【(?:任务|角色设定表|角色卡|人物设定|身份卡|身份栏|主立绘|脸部设计强辨识点|脸部辨识点|脸部设计|派生板块|服装拆解|核心武器|配色卡|光影设计|氛围参考|交付与验收|验收顺序|检查清单|总提示词段落|形象关键词条目)】/

function stripDocumentSections(text) {
  const lines = text.split('\n')
  const kept = []
  let skipping = false
  for (const line of lines) {
    const heading = /^\s*【([^】]+)】/.exec(line)
    if (heading) skipping = DOC_META_SECTION.test(heading[1])
    if (!skipping) kept.push(line)
  }
  return kept.join('\n').trim()
}

function cleanPromptField(value, outputMode) {
  let text = String(value || '').trim()
  if (!text) return ''
  // Some models still return a whole sheet in promptZh. If it contains a
  // labelled master-prompt section, extract only that section so the UI never
  // presents task instructions, acceptance checklists or document headings as
  // a ready-to-use prompt.
  if (FULL_SHEET_HEADING.test(text)) {
    const master = extractNamedSection(text, '总提示词段落')
    if (master) return master
    const stripped = stripDocumentSections(text)
    if (stripped) return stripped
    if (outputMode === 'simple') return text
  }
  return text
}

export function parseOptimizerOutput(raw, original, outputMode = 'sheet') {
  let text = String(raw || '').trim()
  text = text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim()
  let parsed = null
  let partial = false
  const first = text.indexOf('{')
  const last = text.lastIndexOf('}')
  if (first >= 0 && last > first) {
    try { parsed = JSON.parse(text.slice(first, last + 1)) } catch { parsed = null }
  }
  const hasStructuredFields = (value) => value && typeof value === 'object' && (
    typeof value.promptZh === 'string' || typeof value.promptEn === 'string'
    || typeof value.negativePrompt === 'string' || typeof value.document === 'string'
    || Array.isArray(value.keywords) || typeof value.optimized === 'string'
  )
  if (!hasStructuredFields(parsed)) {
    // A response cut off by maxTokens may still contain a complete optimized
    // string and complete arrays. Recover only complete fields from it.
    const slice = first >= 0 ? text.slice(first) : ''
    const promptZh = extractJsonStringField(slice, 'promptZh')
    const promptEn = extractJsonStringField(slice, 'promptEn')
    const negativePrompt = extractJsonStringField(slice, 'negativePrompt')
    const document = extractJsonStringField(slice, 'document')
    const optimized = extractJsonStringField(slice, 'optimized')
    if ([promptZh, promptEn, negativePrompt, document, optimized].some((value) => typeof value === 'string' && value.trim())) {
      parsed = {
        promptZh, promptEn, negativePrompt, document, optimized,
        keywords: extractJsonArrayField(slice, 'keywords') || undefined,
        anchors: extractJsonArrayField(text.slice(first), 'anchors') || [],
        defaults: extractJsonArrayField(text.slice(first), 'defaults') || [],
        questions: extractJsonArrayField(text.slice(first), 'questions') || [],
      }
      partial = true
    }
  }
  if (!hasStructuredFields(parsed)) {
    return {
      optimized: String(raw || '').trim(),
      promptZh: String(raw || '').trim(),
      promptEn: '',
      negativePrompt: '',
      keywords: [],
      document: '',
      anchors: original ? [original.trim()].filter(Boolean) : [],
      defaults: [],
      questions: [],
      parseFallback: true,
      partial: false,
      promptMetaLeak: false,
    }
  }
  const anchors = Array.isArray(parsed.anchors) ? parsed.anchors.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim()) : []
  const questions = normalizeQuestions(parsed.questions)
  const defaults = outputMode === 'simple' ? [] : Array.isArray(parsed.defaults) ? parsed.defaults.flatMap((item) => {
    if (typeof item === 'string' && item.trim()) return [{ item: '', value: item.trim() }]
    if (item && typeof item === 'object' && typeof item.value === 'string' && item.value.trim()) {
      return [{ item: typeof item.item === 'string' ? item.item.trim() : '', value: item.value.trim() }]
    }
    return []
  }) : []
  let promptZh = cleanPromptField(parsed.promptZh, outputMode)
  let promptEn = cleanPromptField(parsed.promptEn, outputMode)
  const legacy = !parsed.promptZh && !parsed.promptEn && typeof parsed.optimized === 'string' ? parsed.optimized : ''
  if (!promptZh && legacy) promptZh = cleanPromptField(legacy, outputMode)
  let negativePrompt = typeof parsed.negativePrompt === 'string' ? parsed.negativePrompt.trim() : ''
  let keywords = normalizeKeywords(parsed.keywords)
  let document = typeof parsed.document === 'string' ? parsed.document.trim() : ''
  if (outputMode === 'simple') {
    // Simple mode must never hand a full task document to the user as if it
    // were a prompt. The prompts above remain separate and clean.
    document = ''
  }
  if (!promptZh && !promptEn && !document && !negativePrompt && keywords.length === 0) {
    return {
      optimized: String(raw || '').trim(),
      promptZh: String(raw || '').trim(),
      promptEn: '',
      negativePrompt: '',
      keywords: [],
      document: '',
      anchors: original ? [original.trim()].filter(Boolean) : anchors,
      defaults,
      questions,
      parseFallback: true,
      partial,
      promptMetaLeak: false,
    }
  }
  const promptMetaLeak = FULL_SHEET_HEADING.test(promptZh) || FULL_SHEET_HEADING.test(promptEn)
  return {
    optimized: promptZh || promptEn || document || negativePrompt || keywords.join(' / '),
    promptZh, promptEn, negativePrompt, keywords, document,
    anchors, defaults, questions,
    parseFallback: false,
    partial,
    promptMetaLeak,
  }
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

function backgroundItems(background) {
  const builtins = BUILTIN_BACKGROUNDS.map((item) => ({
    id: item.id, name: item.name, builtin: true, tone: item.tone,
    url: `${API_PREFIX}/backgrounds/file?id=${encodeURIComponent(item.id)}`,
  }))
  const custom = background.custom.map((item) => ({
    id: item.id, name: item.name, builtin: false, tone: 'custom',
    size: item.size, createdAt: item.createdAt,
    url: `${API_PREFIX}/backgrounds/file?id=${encodeURIComponent(item.id)}`,
  }))
  return [...builtins, ...custom]
}

function backgroundPayload(background) {
  return { ok: true, current: background.current, items: backgroundItems(background) }
}

function sanitizeBackgroundState(input) {
  const custom = []
  if (input && Array.isArray(input.custom)) {
    for (const item of input.custom) {
      if (!item || typeof item.id !== 'string' || !/^bg-[0-9a-f-]{36}$/i.test(item.id)) continue
      if (typeof item.file !== 'string' || !/^bg-[0-9a-f-]{36}\.(jpg|png|webp|gif)$/i.test(item.file)) continue
      if (custom.some((existing) => existing.id === item.id)) continue
      const mime = typeof item.mime === 'string' && BACKGROUND_MIME[item.mime] ? item.mime : 'image/jpeg'
      custom.push({
        id: item.id,
        name: typeof item.name === 'string' && item.name.trim() ? item.name.trim().slice(0, 80) : '我的背景',
        file: item.file,
        mime,
        size: Number.isFinite(Number(item.size)) && Number(item.size) >= 0 ? Number(item.size) : 0,
        createdAt: typeof item.createdAt === 'string' ? item.createdAt : '',
      })
      if (custom.length >= MAX_CUSTOM_BACKGROUNDS) break
    }
  }
  const valid = new Set([...BUILTIN_BACKGROUNDS.map((item) => item.id), ...custom.map((item) => item.id)])
  const current = typeof input?.current === 'string' && valid.has(input.current) ? input.current : 'snow'
  return { current, custom }
}

function cleanBackgroundName(value) {
  const raw = typeof value === 'string'
    ? value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 80)
    : ''
  const text = raw.replace(/\.(jpe?g|png|webp|gif)$/i, '').trim().slice(0, 80)
  return text || '我的背景'
}

function detectImageMime(bytes) {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg'
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
    && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) return 'image/png'
  if (bytes.length >= 6 && (bytes.subarray(0, 6).toString('ascii') === 'GIF87a' || bytes.subarray(0, 6).toString('ascii') === 'GIF89a')) return 'image/gif'
  if (bytes.length >= 12 && bytes.subarray(0, 4).toString('ascii') === 'RIFF' && bytes.subarray(8, 12).toString('ascii') === 'WEBP') return 'image/webp'
  return ''
}

function decodeBackgroundDataUrl(value) {
  if (typeof value !== 'string') throw Object.assign(new Error('请选择要导入的图片'), { status: 400 })
  const match = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/]+={0,2})$/.exec(value.trim())
  if (!match) throw Object.assign(new Error('仅支持 JPG、PNG、WebP 或 GIF 图片'), { status: 400 })
  const bytes = Buffer.from(match[2], 'base64')
  if (bytes.length === 0) throw Object.assign(new Error('图片内容为空'), { status: 400 })
  if (bytes.length > MAX_BACKGROUND_BYTES) throw Object.assign(new Error('背景图片不能超过 5MB'), { status: 400 })
  const mime = detectImageMime(bytes)
  if (!mime || !BACKGROUND_MIME[mime]) throw Object.assign(new Error('文件内容不是有效的 JPG、PNG、WebP 或 GIF 图片'), { status: 400 })
  if (match[1] !== mime) throw Object.assign(new Error('图片格式与文件内容不一致'), { status: 400 })
  return { bytes, mime, ext: BACKGROUND_MIME[mime] }
}

export class WorkshopStore {
  constructor(dir, warn = () => {}, builtinDir = null) {
    this.dir = dir
    this.builtinDir = builtinDir
    this.file = path.join(dir, 'state.json')
    this.warn = warn
    this.state = null
    this.queue = Promise.resolve()
  }

  async load() {
    if (this.state) return this.state
    const empty = { version: 1, userTemplates: [], stats: EMPTY_STATS(), background: sanitizeBackgroundState(null) }
    if (!existsSync(this.file)) { this.state = empty; return this.state }
    try {
      const parsed = JSON.parse(readFileSync(this.file, 'utf8'))
      this.state = {
        version: 1,
        userTemplates: Array.isArray(parsed?.userTemplates) ? parsed.userTemplates.filter((t) => t && typeof t.id === 'string' && typeof t.name === 'string' && typeof t.content === 'string') : [],
        stats: sanitizeStats(parsed?.stats),
        background: sanitizeBackgroundState(parsed?.background),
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

  async getBackgroundState() {
    const state = await this.load()
    return backgroundPayload(state.background)
  }

  async selectBackground(id) {
    const clean = typeof id === 'string' ? id.trim() : ''
    return this.mutate((state) => {
      const valid = BUILTIN_BACKGROUNDS.some((item) => item.id === clean) || state.background.custom.some((item) => item.id === clean)
      if (!valid) throw Object.assign(new Error('找不到该背景'), { status: 404 })
      state.background.current = clean
      return backgroundPayload(state.background)
    })
  }

  async saveBackground(input) {
    const name = cleanBackgroundName(input?.name)
    const decoded = decodeBackgroundDataUrl(input?.dataUrl)
    const id = `bg-${randomUUID()}`
    const fileName = `${id}.${decoded.ext}`
    const filePath = path.join(this.dir, 'backgrounds', fileName)
    let written = false
    try {
      return await this.mutate((state) => {
        if (state.background.custom.length >= MAX_CUSTOM_BACKGROUNDS) {
          throw Object.assign(new Error(`最多保存 ${MAX_CUSTOM_BACKGROUNDS} 张自定义背景，请先删除不用的背景`), { status: 400 })
        }
        mkdirSync(path.dirname(filePath), { recursive: true })
        writeFileSync(filePath, decoded.bytes)
        written = true
        state.background.custom.unshift({
          id, name, file: fileName, mime: decoded.mime, size: decoded.bytes.length, createdAt: timestamp(),
        })
        state.background.current = id
        return backgroundPayload(state.background)
      })
    } catch (error) {
      if (written) { try { unlinkSync(filePath) } catch { /* best effort */ } }
      throw error
    }
  }

  async deleteBackground(id) {
    const clean = typeof id === 'string' ? id.trim() : ''
    if (BUILTIN_BACKGROUNDS.some((item) => item.id === clean)) {
      throw Object.assign(new Error('内置背景不能删除'), { status: 400 })
    }
    let removed = null
    const payload = await this.mutate((state) => {
      const index = state.background.custom.findIndex((item) => item.id === clean)
      if (index < 0) throw Object.assign(new Error('找不到该背景'), { status: 404 })
      removed = state.background.custom[index]
      state.background.custom.splice(index, 1)
      if (state.background.current === clean) state.background.current = 'snow'
      return backgroundPayload(state.background)
    })
    if (removed) {
      try { unlinkSync(path.join(this.dir, 'backgrounds', path.basename(removed.file))) } catch { /* best effort */ }
    }
    return payload
  }

  async getBackgroundFile(id) {
    const clean = typeof id === 'string' ? id.trim() : ''
    const builtin = BUILTIN_BACKGROUNDS.find((item) => item.id === clean)
    if (builtin) {
      if (!this.builtinDir) throw Object.assign(new Error('找不到该背景'), { status: 404 })
      const file = path.join(this.builtinDir, builtin.file)
      if (!existsSync(file)) throw Object.assign(new Error('找不到该背景'), { status: 404 })
      return { bytes: readFileSync(file), mime: builtin.mime }
    }
    const state = await this.load()
    const custom = state.background.custom.find((item) => item.id === clean)
    if (!custom) throw Object.assign(new Error('找不到该背景'), { status: 404 })
    const file = path.join(this.dir, 'backgrounds', path.basename(custom.file))
    if (!existsSync(file)) throw Object.assign(new Error('背景文件已丢失，请重新导入'), { status: 404 })
    return { bytes: readFileSync(file), mime: custom.mime }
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
  const store = new WorkshopStore(resolveStorageDir(config), warn, path.join(pluginDir, 'assets', 'backgrounds'))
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
    const requestedOutputMode = normalizeOutputMode(body.outputMode)
    const answers = normalizeAnswers(body.answers)
    const match = matchSkill(original, body.skill)
    if (match.needsClarification) {
      const payload = clarificationPayload()
      return { ok: true, needsClarification: true, original, skill: null, ...payload }
    }
    const skill = match.skill
    const skillEntry = upstreamSkills.find((item) => item.name === skill) || null
    if (skill !== 'generic' && !skillEntry) throw Object.assign(new Error(`找不到技能 ${skill}`), { status: 400 })
    const outputMode = resolveOutputMode(requestedOutputMode, skill, original)
    const mode = original.length <= threshold ? 'expand' : 'organize'
    const referenceCards = pickReferenceCards(cards, skill, original, language)
    const system = buildOptimizerSystem({ skillEntry, skill, referenceCards, language, mode, threshold, outputMode })
    const templateLabel = typeof body.templateName === 'string' && body.templateName.trim() ? body.templateName.trim() : ''
    const templateContent = typeof body.templateContent === 'string' ? body.templateContent : ''
    const answerBlock = answers.length > 0
      ? `${language === 'en' ? 'User-confirmed answers (binding, already decided, must be reflected in the corresponding output fields and not asked again)' : '用户已确认的回答（硬性约束，已确定，必须写入对应输出字段，完整模式下也写入 document，不得再次询问）'}：\n${answers.map((item) => `Q：${item.question}\nA：${item.answer}`).join('\n')}`
      : ''
    const userText = [
      outputMode === 'simple'
        ? (language === 'en' ? 'Output mode: SIMPLE image prompt. Only use what the user wrote; do not produce a full character sheet or task document.' : '输出模式：简单生图提示词。只使用用户写明的信息，不要输出完整角色设定表或任务书。')
        : (language === 'en' ? 'Output mode: FULL character sheet / skill plan. Put the complete skill deliverable in document; keep promptZh / promptEn as separate pure prompt blocks.' : '输出模式：完整设定表／方案。完整方案正文放入 document；promptZh / promptEn 只放独立的纯提示词块。'),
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
    const parsed = parseOptimizerOutput(modelResult.text, original, outputMode)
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
      promptZh: parsed.promptZh,
      promptEn: parsed.promptEn,
      negativePrompt: parsed.negativePrompt,
      keywords: parsed.keywords,
      document: parsed.document,
      anchors: parsed.anchors,
      defaults: parsed.defaults,
      questions,
      answers,
      parseFallback: parsed.parseFallback,
      partial: parsed.partial,
      promptMetaLeak: parsed.promptMetaLeak,
      truncated: modelResult.finish === 'max-tokens',
      skill: { name: skill, title: info[language] || info.zh, titleZh: info.zh, titleEn: info.en },
      mode,
      outputMode,
      requestedOutputMode,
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
    getBackgroundState: () => store.getBackgroundState(),
    selectBackground: (body) => store.selectBackground(typeof body.id === 'string' ? body.id : ''),
    uploadBackground: (body) => store.saveBackground(body),
    deleteBackground: (body) => store.deleteBackground(typeof body.id === 'string' ? body.id : ''),
    getBackgroundFile: (id) => store.getBackgroundFile(id),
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

function sendBinary(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': payload.mime,
    'Content-Length': payload.bytes.length,
    'Cache-Control': 'private, max-age=3600',
    'X-Content-Type-Options': 'nosniff',
  })
  res.end(payload.bytes)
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
      if (method === 'GET' && sub === '/backgrounds') return sendJson(res, 200, await workshop.getBackgroundState())
      if (method === 'GET' && sub === '/backgrounds/file') {
        return sendBinary(res, 200, await workshop.getBackgroundFile(url.searchParams.get('id') || ''))
      }
      if (method === 'POST' && sub === '/backgrounds/select') return sendJson(res, 200, await workshop.selectBackground(await readJson(req)))
      if (method === 'POST' && sub === '/backgrounds/upload') return sendJson(res, 200, await workshop.uploadBackground(await readJson(req, 9_000_000)))
      if (method === 'POST' && sub === '/backgrounds/delete') return sendJson(res, 200, await workshop.deleteBackground(await readJson(req)))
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
