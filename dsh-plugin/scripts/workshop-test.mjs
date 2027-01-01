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
  WorkshopStore,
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

  const character = upstream.find((item) => item.name === 'voyageur-character-sheet')
  const expandSystem = buildOptimizerSystem({
    skillEntry: character, skill: character.name, referenceCards: cards.slice(0, 2), language: 'zh', mode: 'expand', threshold: 20,
  })
  assert.ok(expandSystem.includes(character.content))
  assert.ok(expandSystem.includes('骨架扩写'))
  assert.ok(expandSystem.includes('"optimized"'))
  assert.ok(expandSystem.includes('AI 默认补全项'))
  const organizeSystem = buildOptimizerSystem({
    skillEntry: character, skill: character.name, referenceCards: [], language: 'zh', mode: 'organize', threshold: 20,
  })
  assert.ok(organizeSystem.includes('不改变原意'))
  assert.ok(organizeSystem.includes('defaults 应为空数组'))
  assert.ok(organizeSystem.includes('视频'))

  const parsed = parseOptimizerOutput('```json\n{"optimized":"优化结果","anchors":["女性角色"],"defaults":[{"item":"画风","value":"国漫"}],"questions":[]}\n```', '原文')
  assert.equal(parsed.optimized, '优化结果')
  assert.equal(parsed.anchors[0], '女性角色')
  assert.equal(parsed.defaults[0].value, '国漫')
  assert.equal(parsed.parseFallback, false)
  // A real-world truncated JSON response: optimized and defaults are complete,
  // only the trailing questions field is cut off. Complete fields must survive
  // without treating the raw escaped JSON as the prompt itself.
  const truncated = '{"optimized":"【角色设定表】\\n第一段\\n第二段","anchors":["动漫女性角色"],"defaults":[{"item":"画风","value":"国漫"}],"questions":["题材是否确定为古风","是否需要'
  const recoveredTruncated = parseOptimizerOutput(truncated, '一个动漫女性角色')
  assert.equal(recoveredTruncated.parseFallback, false)
  assert.equal(recoveredTruncated.optimized, '【角色设定表】\n第一段\n第二段')
  assert.deepEqual(recoveredTruncated.anchors, ['动漫女性角色'])
  assert.equal(recoveredTruncated.defaults[0].value, '国漫')
  assert.deepEqual(recoveredTruncated.questions, [])
  const missingOptimized = parseOptimizerOutput('{"optimized":"还没有写完', '原文')
  assert.equal(missingOptimized.parseFallback, true)
  const fallback = parseOptimizerOutput('这不是 JSON', '原文')
  assert.equal(fallback.optimized, '这不是 JSON')
  assert.equal(fallback.parseFallback, true)
  assert.equal(fallback.anchors[0], '原文')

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

  // Host optimize: model selection via providerId/modelId, Skill passed verbatim,
  // short input uses expand mode and records usage/duration statistics.
  let captured = null
  const fakeMessages = []
  const fakeLlm = {
    async listProviders() { return [{ id: 'fake-provider' }] },
    async listModels() { return [{ id: 'fake-model' }] },
    async *stream(request) {
      captured = request
      yield { type: 'text-delta', text: JSON.stringify({
        optimized: '【原意】动漫女性角色\n【默认补全】国漫风格、三视图',
        anchors: ['动漫女性角色'],
        defaults: [{ item: '画风', value: '国漫' }],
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
  assert.equal(result.model, 'fake-model')
  assert.equal(result.provider, 'fake-provider')
  assert.equal(result.defaults[0].value, '国漫')
  assert.equal(result.usage.totalTokens, 165)
  assert.equal(result.truncated, false)
  assert.equal(captured.system.includes(character.content), true)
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
  assert.equal(captured.system.includes('骨架扩写'), false)
  assert.equal(captured.system.includes('用户输入较长或已有明确约束'), true)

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
  assert.equal((await call('POST', '/optimize', '{bad json')).status, 400)
  assert.equal((await call('GET', '/missing')).status, 404)

  console.log(`OK: workshop tests passed (${cards.length} cards, ${entries.length} skill entries, ${upstream.length + 1} registered skills, store/API/LLM paths verified).`)
} finally {
  rmSync(tempRoot, { recursive: true, force: true })
}
