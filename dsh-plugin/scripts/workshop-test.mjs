// Offline tests for the Voyageur Prompt Workshop host module.
// Run: node scripts/workshop-test.mjs
import assert from 'node:assert/strict'
import { mkdtempSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const SCRIPTS_DIR = path.dirname(fileURLToPath(import.meta.url))
const PLUGIN_DIR = path.dirname(SCRIPTS_DIR)
const plugin = await import(pathToFileURL(path.join(PLUGIN_DIR, 'index.js')).href)
const workshopModule = await import(pathToFileURL(path.join(PLUGIN_DIR, 'workshop.js')).href)
const {
  API_PREFIX, createWorkshop, createWorkshopHandler, parsePromptCards, buildSkillLibrary,
  matchSkill, buildOptimizerSystem, parseOptimizerOutput, formatStats, resolveStorageDir,
  WorkshopStore, OUTPUT_MODES, resolveOutputMode, BUILTIN_BACKGROUNDS,
} = workshopModule

const tempRoot = mkdtempSync(path.join(os.tmpdir(), 'voyageur-workshop-test-'))
try {
  // Prompt cards: all 73 load with non-empty titles/content and 9 categories.
  const cards = parsePromptCards(path.join(PLUGIN_DIR, 'content', 'prompts'), 'zh')
  assert.equal(cards.length, 73)
  assert.equal(new Set(cards.map((card) => card.category)).size, 9)
  for (const card of cards) {
    assert.match(card.code, /^V-PROMPT-\d{3}$/)
    assert.ok(card.title.length > 0, `${card.code} title`)
    assert.ok(card.titleZh.length > 0, `${card.code} titleZh`)
    assert.ok(card.titleEn.length > 0, `${card.code} titleEn`)
    assert.ok(card.content.length > 20, `${card.code} content`)
    assert.ok(Array.isArray(card.tags))
  }
  assert.ok(cards.some((card) => card.id === 'card-V-PROMPT-004'), 'V-PROMPT-004 should load')
  assert.ok(cards.find((card) => card.code === 'V-PROMPT-001').tags.includes('人物特写'), '归类 tags should be parsed')
  assert.ok(cards.find((card) => card.code === 'V-PROMPT-063').tags.some((tag) => tag.includes('3D')), 'video tags should be parsed')

  const upstream = plugin.loadUpstreamSkills('zh')
  const entries = buildSkillLibrary(upstream, 'zh')
  assert.equal(entries.length, 9)
  assert.ok(entries.every((entry) => entry.kind === 'skill' && entry.content.includes(entry.skill)))

  // Skill routing covers the five acceptance examples and manual clarification.
  assert.equal(matchSkill('一个动漫女性角色').skill, 'voyageur-character-sheet')
  assert.equal(matchSkill('武器').skill, 'voyageur-weapon-poster')
  assert.equal(matchSkill('一个在雪地里起舞的少女').skill, 'original-visual-creation')
  assert.equal(matchSkill('爬山视频10秒').skill, 'voyageur-video-director')
  assert.equal(matchSkill('雨中漫步30秒').skill, 'voyageur-video-director')
  assert.equal(matchSkill('优化一下').needsClarification, true)
  assert.equal(matchSkill('武器', 'voyageur-scene-sheet').skill, 'voyageur-scene-sheet')
  assert.equal(matchSkill('武器', 'generic').skill, 'generic')

  assert.deepEqual(OUTPUT_MODES, ['auto', 'simple', 'sheet'])
  // Auto mode defaults to a simple image prompt. Full sheets only happen for
  // video or an explicit full-sheet request; a negated full-sheet instruction
  // in a simple request must not flip the mode.
  assert.equal(resolveOutputMode('auto', 'voyageur-character-sheet', '一个动漫女性角色'), 'simple')
  assert.equal(resolveOutputMode('auto', 'voyageur-character-sheet', '请生成完整角色设定表：一个动漫女性角色'), 'sheet')
  assert.equal(resolveOutputMode('auto', 'voyageur-character-sheet', '不要调用角色设定表流程，只给我一段简单生图提示词：一个动漫女性角色'), 'simple')
  assert.equal(resolveOutputMode('auto', 'voyageur-video-director', '爬山视频10秒'), 'sheet')
  assert.equal(resolveOutputMode('simple', 'voyageur-video-director', '爬山视频10秒'), 'simple')
  assert.equal(resolveOutputMode('sheet', 'voyageur-character-sheet', '一个动漫女性角色'), 'sheet')
  assert.equal(resolveOutputMode('auto', 'generic', '把这段话理顺'), 'simple')

  const character = upstream.find((item) => item.name === 'voyageur-character-sheet')
  const simpleSystem = buildOptimizerSystem({
    skillEntry: character, skill: character.name, referenceCards: cards.slice(0, 2), language: 'zh', mode: 'expand', threshold: 20, outputMode: 'simple',
  })
  assert.ok(simpleSystem.includes(character.content))
  assert.ok(simpleSystem.includes('简单生图提示词'))
  assert.ok(simpleSystem.includes('"promptZh"'))
  assert.ok(simpleSystem.includes('"document"'))
  assert.ok(simpleSystem.includes('"options"'), 'schema must describe structured question options')
  assert.ok(simpleSystem.includes('用户已确认的回答'), 'schema must explain how confirmed answers are used')
  assert.ok(simpleSystem.includes('不得自行补全人物设定'))
  assert.ok(simpleSystem.includes('defaults 必须是空数组'))
  const sheetSystem = buildOptimizerSystem({
    skillEntry: character, skill: character.name, referenceCards: [], language: 'zh', mode: 'expand', threshold: 20, outputMode: 'sheet',
  })
  assert.ok(sheetSystem.includes('完整设定表／方案'))
  assert.ok(sheetSystem.includes('骨架扩写'))
  assert.ok(sheetSystem.includes('"defaults"'))
  const organizeSystem = buildOptimizerSystem({
    skillEntry: character, skill: character.name, referenceCards: [], language: 'zh', mode: 'organize', threshold: 20, outputMode: 'simple',
  })
  assert.ok(organizeSystem.includes('不改变原意'))
  assert.ok(organizeSystem.includes('视频'))
  const englishSystem = buildOptimizerSystem({
    skillEntry: character, skill: character.name, referenceCards: [], language: 'en', mode: 'expand', threshold: 20, outputMode: 'simple',
  })
  assert.ok(englishSystem.includes('simple image prompt'))
  assert.ok(englishSystem.includes('"promptEn"'))

  const parsed = parseOptimizerOutput('```json\n{"promptZh":"中文提示词","promptEn":"English prompt","negativePrompt":"文字, 水印","keywords":["角色","国风"],"document":"【任务】完整方案","anchors":["女性角色"],"defaults":[{"item":"画风","value":"国漫"}],"questions":[]}\n```', '原文', 'sheet')
  assert.equal(parsed.promptZh, '中文提示词')
  assert.equal(parsed.promptEn, 'English prompt')
  assert.equal(parsed.negativePrompt, '文字, 水印')
  assert.deepEqual(parsed.keywords, ['角色', '国风'])
  assert.equal(parsed.document, '【任务】完整方案')
  assert.equal(parsed.anchors[0], '女性角色')
  assert.equal(parsed.defaults[0].value, '国漫')
  assert.equal(parsed.parseFallback, false)
  assert.equal(parsed.partial, false)
  assert.equal(parsed.promptMetaLeak, false)
  // Simple mode must never ship the full-sheet document to the UI.
  const parsedSimple = parseOptimizerOutput(JSON.stringify({ promptZh: '中文提示词', promptEn: '', negativePrompt: '', keywords: [], document: '【任务】不该出现', anchors: [], defaults: [{ item: '画风', value: '国漫' }], questions: [] }), '原文', 'simple')
  assert.equal(parsedSimple.document, '')
  assert.equal(parsedSimple.promptZh, '中文提示词')
  assert.deepEqual(parsedSimple.defaults, [], 'simple mode never exposes AI defaults')
  // Legacy optimized-only responses still work.
  const legacy = parseOptimizerOutput('```json\n{"optimized":"优化结果","anchors":["女性角色"],"defaults":[{"item":"画风","value":"国漫"}],"questions":[]}\n```', '原文')
  assert.equal(legacy.optimized, '优化结果')
  assert.equal(legacy.promptZh, '优化结果')
  assert.equal(legacy.parseFallback, false)
  // A truncated structured response: all completed fields survive, including
  // keywords, and an unfinished questions array is discarded rather than parsed.
  const truncated = '{"promptZh":"中文提示词","promptEn":"English prompt","negativePrompt":"文字, 水印","keywords":["角色","国风"],"document":"完整方案","anchors":["动漫女性角色"],"defaults":[{"item":"画风","value":"国漫"}],"questions":[{"question":"题材是否确定为古风","options":["古风","现代"]},{"question":"是否需'
  const recoveredTruncated = parseOptimizerOutput(truncated, '一个动漫女性角色', 'sheet')
  assert.equal(recoveredTruncated.parseFallback, false)
  assert.equal(recoveredTruncated.partial, true)
  assert.equal(recoveredTruncated.promptZh, '中文提示词')
  assert.equal(recoveredTruncated.promptEn, 'English prompt')
  assert.equal(recoveredTruncated.negativePrompt, '文字, 水印')
  assert.deepEqual(recoveredTruncated.keywords, ['角色', '国风'])
  assert.equal(recoveredTruncated.document, '完整方案')
  assert.deepEqual(recoveredTruncated.anchors, ['动漫女性角色'])
  assert.equal(recoveredTruncated.defaults[0].value, '国漫')
  assert.deepEqual(recoveredTruncated.questions, [])
  const missingPrompt = parseOptimizerOutput('{"promptZh":"还没有写完', '原文', 'simple')
  assert.equal(missingPrompt.parseFallback, true)
  const fallback = parseOptimizerOutput('这不是 JSON', '原文')
  assert.equal(fallback.optimized, '这不是 JSON')
  assert.equal(fallback.parseFallback, true)
  assert.equal(fallback.anchors[0], '原文')
  // A model that embeds the skill document inside promptZh is cleaned: only the
  // labelled master prompt survives, never task sections or checklists.
  const embedded = parseOptimizerOutput(JSON.stringify({
    promptZh: '【任务】生成一套设定表\n【身份卡】姓名：默认\n【总提示词段落】一名动漫女性角色，白色背景。\n【验收顺序】①剪影 ②左右表',
    promptEn: 'anime female character, white background',
    negativePrompt: '', keywords: [], document: '', anchors: ['动漫女性角色'], defaults: [], questions: [],
  }), '动漫女性角色', 'sheet')
  assert.equal(embedded.promptZh, '一名动漫女性角色，白色背景。')
  assert.equal(embedded.promptMetaLeak, false)
  const stillLeaking = parseOptimizerOutput(JSON.stringify({
    promptZh: '【任务】只写任务说明没有总提示词', promptEn: '', negativePrompt: '', keywords: [], document: '', anchors: [], defaults: [], questions: [],
  }), '原文', 'simple')
  assert.equal(stillLeaking.promptMetaLeak, true)
  // Questions are structured objects with clickable options. Legacy string
  // questions remain supported and are normalized to the same shape.
  const structured = parseOptimizerOutput(JSON.stringify({
    promptZh: '竖幅全身、不单独列出负面提示词',
    anchors: ['动漫女性角色'],
    defaults: [],
    questions: [
      { question: '是否需要单独列出负面提示词？', options: ['不单独列出', '单独列出'] },
      { question: '画面比例是竖幅还是横幅？', options: ['竖幅', '横幅', '方形'] },
      { question: '构图是半身还是全身？', options: [] },
      { question: '画面比例是竖幅还是横幅？', options: ['重复问题应被去重'] },
      { text: '兼容 text 字段', choices: [{ label: '选项 A' }, { value: '选项 B' }, '选项 A'] },
      { question: '' },
    ],
  }), '原文', 'simple')
  assert.equal(structured.parseFallback, false)
  assert.deepEqual(structured.questions, [
    { question: '是否需要单独列出负面提示词？', options: ['不单独列出', '单独列出'] },
    { question: '画面比例是竖幅还是横幅？', options: ['竖幅', '横幅', '方形'] },
    { question: '构图是半身还是全身？', options: [] },
    { question: '兼容 text 字段', options: ['选项 A', '选项 B'] },
  ])
  const legacyQuestions = parseOptimizerOutput('{"optimized":"结果","questions":["只有一个旧式字符串问题"]}', '原文')
  assert.deepEqual(legacyQuestions.questions, [{ question: '只有一个旧式字符串问题', options: [] }])
  const badQuestions = parseOptimizerOutput('{"optimized":"结果","questions":"not-an-array"}', '原文')
  assert.deepEqual(badQuestions.questions, [])

  // Store: corrupt stats keys are discarded, CRUD persists, mutations are serialized.
  assert.equal(resolveStorageDir({ storageDir: path.join(tempRoot, 'custom') }), path.resolve(tempRoot, 'custom'))
  const storeDir = path.join(tempRoot, 'state')
  const store = new WorkshopStore(storeDir)
  await store.load()
  await store.persist()
  writeFileSync(path.join(storeDir, 'state.json'), JSON.stringify({
    version: 1,
    userTemplates: [{ id: 'user-1', name: '旧模板', content: '旧内容' }],
    stats: { optimizations: 3, templateUses: 2, tokensIn: 'oops', tokensOut: 4, totalDurationMs: 10, evil: 123 },
  }))
  const reloaded = new WorkshopStore(storeDir)
  const state = await reloaded.load()
  assert.equal(state.stats.optimizations, 3)
  assert.equal(state.stats.templateUses, 2)
  assert.equal(state.stats.tokensIn, 0)
  assert.equal(state.stats.tokensOut, 4)
  assert.equal(Object.hasOwn(state.stats, 'evil'), false)
  const formatted = formatStats({ optimizations: 2, totalDurationMs: 10, junk: 99 })
  assert.equal(formatted.averageDurationMs, 5)
  assert.equal(Object.hasOwn(formatted, 'junk'), false)

  const saved = await reloaded.saveTemplate({ name: '  我的角色模板  ', content: '  内容  ' })
  assert.equal(saved.name, '我的角色模板')
  assert.equal(saved.content, '内容')
  const edited = await reloaded.saveTemplate({ id: saved.id, name: '改名', content: '新内容' })
  assert.equal(edited.name, '改名')
  const copied = await reloaded.duplicateTemplate(saved.id)
  assert.match(copied.name, /副本/)
  await Promise.all(Array.from({ length: 5 }, () => reloaded.recordTemplateUse()))
  assert.equal((await reloaded.getStats()).templateUses, 7)
  await reloaded.deleteTemplate(copied.id)
  assert.equal((await reloaded.getTemplates()).length, 2)
  await assert.rejects(() => reloaded.deleteTemplate('missing'), /未找到/)
  await assert.rejects(() => reloaded.saveTemplate({ name: '', content: 'x' }), /模板名称/)
  assert.equal(JSON.parse(readFileSync(path.join(storeDir, 'state.json'), 'utf8')).stats.templateUses, 7)

  const corruptDir = path.join(tempRoot, 'corrupt')
  const corruptStore = new WorkshopStore(corruptDir, () => {})
  await corruptStore.load()
  await corruptStore.persist()
  writeFileSync(path.join(corruptDir, 'state.json'), '{not json')
  const recovered = new WorkshopStore(corruptDir, () => {})
  assert.equal((await recovered.load()).userTemplates.length, 0)

  // Backgrounds: built-in defaults, selection persistence, validated image
  // upload (magic bytes, not just the data URL label), custom file lifecycle.
  const bgDir = path.join(tempRoot, 'backgrounds-store')
  const builtinDir = path.join(PLUGIN_DIR, 'assets', 'backgrounds')
  const bgStore = new WorkshopStore(bgDir, () => {}, builtinDir)
  const initialBackgrounds = await bgStore.getBackgroundState()
  assert.equal(BUILTIN_BACKGROUNDS.length, 3)
  assert.equal(initialBackgrounds.current, 'snow')
  assert.equal(initialBackgrounds.items.length, 3)
  assert.deepEqual(initialBackgrounds.items.map((item) => item.id), ['snow', 'mist', 'night'])
  assert.equal(initialBackgrounds.items[0].builtin, true)
  assert.equal(initialBackgrounds.items[0].tone, 'light')
  assert.equal(initialBackgrounds.items[0].url, `${API_PREFIX}/backgrounds/file?id=snow`)
  const snowFile = await bgStore.getBackgroundFile('snow')
  assert.equal(snowFile.mime, 'image/jpeg')
  assert.ok(snowFile.bytes.length > 1000)
  await bgStore.selectBackground('night')
  assert.equal((await bgStore.getBackgroundState()).current, 'night')
  assert.equal(JSON.parse(readFileSync(path.join(bgDir, 'state.json'), 'utf8')).background.current, 'night')
  await assert.rejects(() => bgStore.selectBackground('missing'), (error) => error.status === 404)
  const onePixelPng = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII='
  const uploaded = await bgStore.saveBackground({ name: '  我的雪景.png  ', dataUrl: `data:image/png;base64,${onePixelPng}` })
  assert.match(uploaded.current, /^bg-[0-9a-f-]{36}$/i)
  assert.equal(uploaded.items.length, 4)
  const customBackground = uploaded.items.find((item) => item.id === uploaded.current)
  assert.equal(customBackground.name, '我的雪景')
  assert.equal(customBackground.builtin, false)
  assert.equal(customBackground.tone, 'custom')
  assert.equal(customBackground.url, `${API_PREFIX}/backgrounds/file?id=${uploaded.current}`)
  assert.equal(existsSync(path.join(bgDir, 'backgrounds', `${customBackground.id}.png`)), true)
  const customFile = await bgStore.getBackgroundFile(customBackground.id)
  assert.equal(customFile.mime, 'image/png')
  assert.equal(customFile.bytes.length, Buffer.from(onePixelPng, 'base64').length)
  const bgReloaded = new WorkshopStore(bgDir, () => {}, builtinDir)
  assert.equal((await bgReloaded.getBackgroundState()).current, customBackground.id)
  assert.equal((await bgReloaded.getBackgroundState()).items.length, 4)
  await assert.rejects(() => bgStore.saveBackground({ dataUrl: 'data:image/svg+xml;base64,PHN2Zz4=' }), (error) => error.status === 400)
  await assert.rejects(() => bgStore.saveBackground({ dataUrl: 'data:image/png;base64,AAAA' }), (error) => error.status === 400)
  await assert.rejects(() => bgStore.saveBackground({ dataUrl: `data:image/jpeg;base64,${onePixelPng}` }), (error) => error.status === 400)
  await assert.rejects(() => bgStore.deleteBackground('snow'), (error) => error.status === 400)
  await assert.rejects(() => bgStore.deleteBackground('bg-missing'), (error) => error.status === 404)
  const afterDelete = await bgStore.deleteBackground(customBackground.id)
  assert.equal(afterDelete.current, 'snow')
  assert.equal(afterDelete.items.length, 3)
  assert.equal(existsSync(path.join(bgDir, 'backgrounds', `${customBackground.id}.png`)), false)

  // Host optimize: model selection via providerId/modelId, Skill passed verbatim,
  // short input uses expand mode and records usage/duration statistics.
  let captured = null
  const fakeMessages = []
  const optimizeCalls = []
  const fakeLlm = {
    async listProviders() { return [{ id: 'fake-provider' }] },
    async listModels() { return [{ id: 'fake-model' }] },
    async *stream(request) {
      captured = request
      optimizeCalls.push(request)
      const userText = request.messages && request.messages[0] && request.messages[0].content && request.messages[0].content[0] ? request.messages[0].content[0].text || '' : ''
      if (userText.includes('请生成需要确认的问题') && !userText.includes('用户已确认的回答')) {
        yield { type: 'text-delta', text: JSON.stringify({
          promptZh: '动漫女性角色，待确认画面比例与负面提示词。',
          promptEn: '', negativePrompt: '', keywords: [], document: '',
          anchors: ['动漫女性角色'],
          defaults: [],
          questions: [
            { question: '画面比例是竖幅还是横幅？', options: ['竖幅', '横幅'] },
            { question: '是否需要单独列出负面提示词？', options: ['不单独列出', '单独列出'] },
          ],
        }) }
        yield { type: 'usage', usage: { inputTokens: 100, outputTokens: 50, totalTokens: 150 } }
        yield { type: 'finish', reason: { kind: 'stop' } }
        return
      }
      if (userText.includes('用户已确认的回答')) {
        yield { type: 'text-delta', text: JSON.stringify({
          promptZh: '竖幅全身，动漫女性角色，不单独列出负面提示词，画面干净无水印。',
          promptEn: 'vertical full-body anime female character, clean image, no text, no watermark',
          negativePrompt: '', keywords: ['竖幅', '全身', '动漫女性角色'], document: '',
          anchors: ['动漫女性角色'],
          defaults: [],
          questions: [
            { question: '构图只需要半身还是全身？', options: ['半身', '全身'] },
          ],
        }) }
        yield { type: 'usage', usage: { inputTokens: 150, outputTokens: 55, totalTokens: 205 } }
        yield { type: 'finish', reason: { kind: 'stop' } }
        return
      }
      const fullMode = Boolean(request.system && request.system.includes('输出模式：完整设定表／方案'))
      yield { type: 'text-delta', text: JSON.stringify({
        promptZh: fullMode ? '一名动漫女性角色，全身，浅色背景。' : '一名动漫女性角色，正面站立，浅色背景，高清插画。',
        promptEn: 'an anime female character, standing, plain background, high detail',
        negativePrompt: fullMode ? '' : '文字，水印',
        keywords: fullMode ? ['动漫女性角色', '角色设定表'] : ['动漫女性角色', '全身'],
        document: fullMode ? '【任务】基于骨架生成完整角色设定表。\n【身份卡】姓名：默认。' : '',
        anchors: ['动漫女性角色'],
        defaults: fullMode ? [{ item: '画风', value: '国漫' }] : [],
        questions: [],
      }) }
      yield { type: 'usage', usage: { inputTokens: 120, outputTokens: 45, totalTokens: 165 } }
      yield { type: 'finish', reason: { kind: 'stop' } }
    },
  }
  const fakeDefault = { currentSelection: () => ({ providerId: 'fake-provider', modelId: 'fake-model' }) }
  const webRoutes = []
  const fakeCtx = {
    skills: { register: (skill) => { fakeMessages.push(skill.name); return () => {} } },
    webServer: { register: (route) => { webRoutes.push(route); return () => {} } },
    effect: (fn) => fn(),
    get(name) {
      if (name === 'llm') return fakeLlm
      if (name === 'agentDefaultModel') return fakeDefault
      if (name === 'webServer') return fakeCtx.webServer
      if (name === 'skills') return fakeCtx.skills
      return undefined
    },
  }
  const dataDir = path.join(tempRoot, 'apply')
  plugin.apply(fakeCtx, { language: 'zh', storageDir: dataDir })
  assert.equal(fakeMessages.length, 10)
  assert.equal(webRoutes.length, 1)
  assert.equal(webRoutes[0].kind, 'prefix')
  assert.equal(webRoutes[0].path, API_PREFIX)
  assert.equal(webRoutes[0].auth, 'required')
  assert.equal(typeof webRoutes[0].handler, 'function')

  const workshop = createWorkshop({
    pluginDir: PLUGIN_DIR, contentDir: path.join(PLUGIN_DIR, 'content'), language: 'zh',
    upstreamSkills: upstream, config: { storageDir: dataDir, optimizer: { maxTokens: 1024 } },
    ctx: fakeCtx, log: { warn() {}, error() {} },
  })
  const result = await workshop.optimize({ text: '一个动漫女性角色' })
  assert.equal(result.ok, true)
  assert.equal(result.needsClarification, false)
  assert.equal(result.skill.name, 'voyageur-character-sheet')
  assert.equal(result.mode, 'expand')
  assert.equal(result.outputMode, 'simple')
  assert.equal(result.requestedOutputMode, 'auto')
  assert.equal(result.model, 'fake-model')
  assert.equal(result.provider, 'fake-provider')
  assert.equal(result.promptZh, '一名动漫女性角色，正面站立，浅色背景，高清插画。')
  assert.equal(result.promptEn, 'an anime female character, standing, plain background, high detail')
  assert.equal(result.negativePrompt, '文字，水印')
  assert.deepEqual(result.keywords, ['动漫女性角色', '全身'])
  assert.equal(result.document, '')
  assert.deepEqual(result.defaults, [])
  assert.equal(result.anchors[0], '动漫女性角色')
  assert.equal(result.optimized, result.promptZh)
  assert.equal(result.usage.totalTokens, 165)
  assert.equal(result.truncated, false)
  assert.equal(captured.system.includes(character.content), true)
  assert.equal(captured.system.includes('简单生图提示词'), true)
  assert.equal(captured.maxTokens, 1024)
  assert.equal(result.stats.optimizations, 1)
  assert.equal(result.stats.tokensIn, 120)
  assert.equal(result.stats.tokensOut, 45)
  assert.equal(typeof result.durationMs, 'number')

  // Long draft uses organize mode and keeps defaults empty per prompt contract.
  captured = null
  const longDraft = '请设计一位原创女性角色，黑色长发，蓝色眼睛，穿着深蓝色长袍，站在雪山上，画面需要冷色调侧光，人物占画面三分之一，保留这个构图和所有设定，不要增加其他角色。'
  assert.ok(longDraft.length > 20)
  const longResult = await workshop.optimize({ text: longDraft, skill: 'voyageur-character-sheet' })
  assert.equal(longResult.mode, 'organize')
  assert.equal(longResult.outputMode, 'simple')
  assert.equal(captured.system.includes('原文较长时只做精简与结构整理'), true)
  assert.equal(captured.system.includes('简单生图提示词'), true)
  assert.deepEqual(longResult.defaults, [])
  assert.equal(longResult.document, '')

  // Auto mode still supports the full-sheet task when the user explicitly asks
  // for a complete sheet; document and final prompt are separate.
  const sheetResult = await workshop.optimize({ text: '请生成完整角色设定表：一个动漫女性角色', skill: 'voyageur-character-sheet' })
  assert.equal(sheetResult.outputMode, 'sheet')
  assert.equal(sheetResult.requestedOutputMode, 'auto')
  assert.ok(sheetResult.document.includes('【任务】'))
  assert.ok(sheetResult.promptZh.includes('一名动漫女性角色'))
  assert.equal(sheetResult.promptZh.includes('【任务】'), false)
  assert.equal(sheetResult.defaults[0].value, '国漫')
  assert.ok(captured.system.includes('完整设定表／方案'))
  // Explicit mode overrides auto routing, in both directions.
  const forcedSheet = await workshop.optimize({ text: '一个动漫女性角色', skill: 'voyageur-character-sheet', outputMode: 'sheet' })
  assert.equal(forcedSheet.outputMode, 'sheet')
  assert.equal(forcedSheet.requestedOutputMode, 'sheet')
  assert.ok(forcedSheet.document.length > 0)
  const forcedSimple = await workshop.optimize({ text: '爬山视频10秒', skill: 'voyageur-video-director', outputMode: 'simple' })
  assert.equal(forcedSimple.outputMode, 'simple')
  assert.equal(forcedSimple.document, '')
  assert.ok(forcedSimple.promptZh.length > 0)
  await assert.rejects(
    () => workshop.optimize({ text: '武器', outputMode: 'deep' }),
    (error) => error.status === 400 && /outputMode/.test(error.message),
  )

  // v0.2.1: questions carry clickable options and answers guide a fresh generation.
  const beforeAnswers = (await workshop.getStats()).optimizations
  const questionResult = await workshop.optimize({ text: '请生成需要确认的问题：一个动漫女性角色', skill: 'voyageur-character-sheet' })
  assert.equal(questionResult.ok, true)
  assert.deepEqual(questionResult.questions, [
    { question: '画面比例是竖幅还是横幅？', options: ['竖幅', '横幅'] },
    { question: '是否需要单独列出负面提示词？', options: ['不单独列出', '单独列出'] },
  ])
  assert.deepEqual(questionResult.answers, [])
  const answeredResult = await workshop.optimize({
    text: questionResult.original,
    skill: 'voyageur-character-sheet',
    answers: [
      { question: '画面比例是竖幅还是横幅？', answer: '竖幅' },
      { question: '是否需要单独列出负面提示词？', answer: '不单独列出' },
      { question: '画面比例是竖幅还是横幅？', answer: '竖幅' },
      { question: '空回答应被忽略', answer: '   ' },
    ],
  })
  const answeredUserText = captured.messages[0].content[0].text
  assert.ok(answeredUserText.includes('用户已确认的回答'), 'answers must be sent as binding constraints')
  assert.ok(answeredUserText.includes('Q：画面比例是竖幅还是横幅？\nA：竖幅'))
  assert.ok(answeredUserText.includes('Q：是否需要单独列出负面提示词？\nA：不单独列出'))
  assert.equal(answeredResult.ok, true)
  assert.ok(answeredResult.optimized.includes('竖幅全身'))
  assert.ok(answeredResult.optimized.includes('不单独列出负面提示词'))
  assert.ok(answeredResult.promptEn.includes('vertical full-body'))
  assert.ok(answeredResult.keywords.includes('竖幅'))
  assert.equal(answeredResult.document, '')
  assert.deepEqual(answeredResult.answers, [
    { question: '画面比例是竖幅还是横幅？', answer: '竖幅' },
    { question: '是否需要单独列出负面提示词？', answer: '不单独列出' },
  ])
  assert.deepEqual(answeredResult.questions, [
    { question: '构图只需要半身还是全身？', options: ['半身', '全身'] },
  ], 'already answered questions must not be repeated in the result')
  assert.deepEqual(answeredResult.defaults, [])
  assert.equal((await workshop.getStats()).optimizations, beforeAnswers + 2)
  await assert.rejects(
    () => workshop.optimize({ text: '武器', answers: 'not-an-array' }),
    (error) => error.status === 400 && /answers/.test(error.message),
  )
  await assert.rejects(
    () => workshop.optimize({ text: '武器', answers: [{ question: '问题', answer: 'x'.repeat(2001) }] }),
    (error) => error.status === 400 && /2000/.test(error.message),
  )

  const clarifying = await workshop.optimize({ text: '优化一下' })
  assert.equal(clarifying.needsClarification, true)
  assert.ok(clarifying.options.length >= 9)
  assert.ok(clarifying.options.some((item) => item.skill === 'generic'))
  await assert.rejects(() => workshop.optimize({ text: '   ' }), /请先输入提示词/)
  const unknownForced = await workshop.optimize({ text: '武器', skill: 'not-real' })
  assert.equal(unknownForced.skill.name, 'voyageur-weapon-poster')

  // A failing model call must surface a 502 and must not create a successful optimization stat.
  const before = (await workshop.getStats()).optimizations
  const defaultOptimizer = createWorkshop({
    pluginDir: PLUGIN_DIR, contentDir: path.join(PLUGIN_DIR, 'content'), language: 'zh',
    upstreamSkills: upstream, config: { storageDir: dataDir }, ctx: fakeCtx,
    log: { warn() {}, error() {} },
  })
  await defaultOptimizer.optimize({ text: '武器' })
  assert.equal(captured.maxTokens, 8192)
  const failingCtx = {
    get(name) {
      if (name === 'agentDefaultModel') return { currentSelection: () => ({ provider: 'bad', model: 'bad-model' }) }
      if (name === 'llm') return { async *stream() { yield { type: 'finish', reason: { kind: 'error', failure: { message: '模型离线' } } } } }
      return undefined
    },
  }
  const failing = createWorkshop({
    pluginDir: PLUGIN_DIR, contentDir: path.join(PLUGIN_DIR, 'content'), language: 'zh',
    upstreamSkills: upstream, config: { storageDir: dataDir }, ctx: failingCtx,
    log: { warn() {}, error() {} },
  })
  await assert.rejects(() => failing.optimize({ text: '武器' }), (error) => error.status === 502 && /模型离线/.test(error.message))
  assert.equal((await workshop.getStats()).optimizations, before)

  const noModelCtx = { get: () => undefined }
  const noModel = createWorkshop({
    pluginDir: PLUGIN_DIR, contentDir: path.join(PLUGIN_DIR, 'content'), language: 'zh',
    upstreamSkills: upstream, config: { storageDir: dataDir }, ctx: noModelCtx,
    log: { warn() {}, error() {} },
  })
  await assert.rejects(() => noModel.optimize({ text: '武器' }), (error) => error.status === 503)

  // HTTP API: library payload, template CRUD hooks, and error statuses.
  const handler = createWorkshopHandler(workshop, { warn() {}, error() {} })
  async function call(method, sub, body) {
    const url = `${API_PREFIX}${sub}`
    const req = {
      method,
      url,
      async *[Symbol.asyncIterator]() { if (body !== undefined) yield Buffer.from(typeof body === 'string' ? body : JSON.stringify(body)) },
    }
    let status = 0
    let text = ''
    const res = {
      headersSent: false,
      writeHead(code) { status = code; res.headersSent = true },
      end(chunk) { if (chunk) text += chunk.toString() },
    }
    await handler(req, res)
    return { status, json: text ? JSON.parse(text) : null }
  }
  const library = await call('GET', '/templates')
  assert.equal(library.status, 200)
  assert.equal(library.json.cards.length, 73)
  assert.equal(library.json.skills.length, 9)
  assert.equal(Array.isArray(library.json.userTemplates), true)
  const viaHttp = await call('POST', '/user-templates/save', { name: 'HTTP 模板', content: '内容' })
  assert.equal(viaHttp.status, 200)
  assert.equal(viaHttp.json.item.name, 'HTTP 模板')
  const listed = await call('GET', '/templates')
  assert.ok(listed.json.userTemplates.some((item) => item.id === viaHttp.json.item.id))
  const removed = await call('POST', '/user-templates/delete', { id: viaHttp.json.item.id })
  assert.equal(removed.json.deleted, viaHttp.json.item.id)
  const used = await call('POST', '/template-use', {})
  assert.equal(used.status, 200)
  assert.equal((await call('GET', '/stats')).json.stats.templateUses, 1)
  const viaAnswers = await call('POST', '/optimize', {
    text: '请生成需要确认的问题：一个动漫女性角色',
    skill: 'voyageur-character-sheet',
    answers: [{ question: '画面比例是竖幅还是横幅？', answer: '竖幅' }],
  })
  assert.equal(viaAnswers.status, 200)
  assert.equal(viaAnswers.json.outputMode, 'simple')
  assert.ok(viaAnswers.json.promptZh.includes('竖幅全身'))
  assert.ok(viaAnswers.json.promptEn.includes('vertical full-body'))
  assert.deepEqual(viaAnswers.json.keywords, ['竖幅', '全身', '动漫女性角色'])
  assert.equal(viaAnswers.json.document, '')
  assert.deepEqual(viaAnswers.json.answers, [{ question: '画面比例是竖幅还是横幅？', answer: '竖幅' }])
  assert.deepEqual(viaAnswers.json.questions, [
    { question: '构图只需要半身还是全身？', options: ['半身', '全身'] },
  ])
  assert.equal((await call('POST', '/optimize', { text: '一个动漫女性角色', outputMode: 'bad' })).status, 400)
  const viaSheet = await call('POST', '/optimize', { text: '一个动漫女性角色', skill: 'voyageur-character-sheet', outputMode: 'sheet' })
  assert.equal(viaSheet.status, 200)
  assert.equal(viaSheet.json.outputMode, 'sheet')
  assert.equal(viaSheet.json.promptZh.includes('【任务】'), false)
  assert.ok(viaSheet.json.document.includes('【任务】'))
  assert.equal((await call('POST', '/optimize', { text: '武器', answers: { question: 'q', answer: 'a' } })).status, 400)
  assert.equal((await call('POST', '/optimize', '{bad json')).status, 400)
  assert.equal((await call('GET', '/missing')).status, 404)

  // HTTP backgrounds: metadata, selection, upload/delete lifecycle and binary file responses.
  async function callRaw(method, sub) {
    const req = {
      method,
      url: `${API_PREFIX}${sub}`,
      async *[Symbol.asyncIterator]() {},
    }
    let status = 0
    let headers = {}
    const chunks = []
    const res = {
      headersSent: false,
      writeHead(code, responseHeaders) { status = code; headers = responseHeaders || {}; res.headersSent = true },
      end(chunk) { if (chunk) chunks.push(Buffer.from(chunk)) },
    }
    await handler(req, res)
    return { status, headers, body: Buffer.concat(chunks) }
  }
  const bgList = await call('GET', '/backgrounds')
  assert.equal(bgList.status, 200)
  assert.equal(bgList.json.current, 'snow')
  assert.equal(bgList.json.items.length, 3)
  const bgSelected = await call('POST', '/backgrounds/select', { id: 'night' })
  assert.equal(bgSelected.status, 200)
  assert.equal(bgSelected.json.current, 'night')
  assert.equal((await call('POST', '/backgrounds/select', { id: 'bg-missing' })).status, 404)
  const bgUploaded = await call('POST', '/backgrounds/upload', {
    name: 'HTTP 背景', dataUrl: `data:image/png;base64,${onePixelPng}`,
  })
  assert.equal(bgUploaded.status, 200)
  assert.match(bgUploaded.json.current, /^bg-[0-9a-f-]{36}$/i)
  assert.equal(bgUploaded.json.items.find((item) => item.id === bgUploaded.json.current).name, 'HTTP 背景')
  const bgFile = await callRaw('GET', `/backgrounds/file?id=${bgUploaded.json.current}`)
  assert.equal(bgFile.status, 200)
  assert.equal(bgFile.headers['Content-Type'], 'image/png')
  assert.equal(bgFile.body.length, Buffer.from(onePixelPng, 'base64').length)
  const builtinFile = await callRaw('GET', '/backgrounds/file?id=snow')
  assert.equal(builtinFile.status, 200)
  assert.equal(builtinFile.headers['Content-Type'], 'image/jpeg')
  assert.ok(builtinFile.body.length > 1000)
  assert.equal((await callRaw('GET', '/backgrounds/file?id=bg-missing')).status, 404)
  const bgDeleted = await call('POST', '/backgrounds/delete', { id: bgUploaded.json.current })
  assert.equal(bgDeleted.status, 200)
  assert.equal(bgDeleted.json.current, 'snow')
  assert.equal(bgDeleted.json.items.length, 3)
  assert.equal((await callRaw('GET', `/backgrounds/file?id=${bgUploaded.json.current}`)).status, 404)
  assert.equal((await call('POST', '/backgrounds/upload', { dataUrl: 'data:image/png;base64,AAAA' })).status, 400)

  console.log(`OK: workshop tests passed (${cards.length} cards, ${entries.length} skill entries, ${upstream.length + 1} registered skills, store/API/LLM paths verified).`)
} finally {
  rmSync(tempRoot, { recursive: true, force: true })
}
