// Offline smoke test for dsh-voyageur-skills. Does not touch the DSH profile.
// Run: node scripts/smoke-test.mjs   (or with DSH's Electron runtime: ELECTRON_RUN_AS_NODE=1)
import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const SCRIPTS_DIR = path.dirname(fileURLToPath(import.meta.url))
const PLUGIN_DIR = path.dirname(SCRIPTS_DIR)
const plugin = await import(pathToFileURL(path.join(PLUGIN_DIR, 'index.js')).href)

function fakeContext() {
  const registrations = []
  return {
    registrations,
    ctx: {
      skills: {
        register(skill) {
          registrations.push(skill)
          return () => {}
        },
      },
    },
  }
}

const manifest = JSON.parse(readFileSync(path.join(PLUGIN_DIR, 'package.json'), 'utf8'))
assert.equal(manifest.name, 'dsh-voyageur-skills')
assert.equal(manifest.dsh.bundle.patch, './cordis.patch.yml')
assert.equal(manifest.engines.dsh, '^0.4.0-rc.2')
for (const p of ['index.js', 'workshop.js', 'client.js', 'cordis.patch.yml', 'icon.svg', 'locale/zh.json', 'locale/en.json', 'snapshot.json', 'README.md', 'scripts/workshop-test.mjs']) {
  assert.ok(existsSync(path.join(PLUGIN_DIR, p)), `missing ${p}`)
}
assert.equal(manifest.version, '0.2.2')
assert.equal(manifest.exports['./client'], './client.js')
assert.deepEqual(manifest.dsh.client, {
  platform: 'web',
  immediately: true,
  inject: ['@deepseek-ai/dsh-client-ui-conversation'],
})
for (const p of ['workshop.js', 'client.js']) {
  assert.ok(manifest.files.includes(p), `package.json files must include ${p}`)
}
for (const localeFile of ['locale/zh.json', 'locale/en.json']) {
  const locale = JSON.parse(readFileSync(path.join(PLUGIN_DIR, localeFile), 'utf8'))
  assert.ok(locale.meta.title && locale.meta.description, `${localeFile} needs meta.title and meta.description`)
  assert.equal(locale.meta.detail, undefined, `${localeFile} should rely on the README fallback`)
}
const icon = readFileSync(path.join(PLUGIN_DIR, 'icon.svg'), 'utf8')
assert.ok(/^<svg[^>]*width="36"[^>]*height="36"[^>]*viewBox="0 0 36 36"/.test(icon))
assert.ok(Buffer.byteLength(icon) <= 256 * 1024)
assert.ok(!/<script|<text|<foreignObject|<image|<style/i.test(icon))

const upstreamNames = ['original-visual-creation', 'voyageur-card-forge', 'voyageur-character-sheet', 'voyageur-dev-spec', 'voyageur-prompt-workshop', 'voyageur-scene-sheet', 'voyageur-style-atlas', 'voyageur-video-director', 'voyageur-weapon-poster']

for (const language of ['zh', 'en']) {
  const { ctx, registrations } = fakeContext()
  plugin.apply(ctx, { language })
  assert.equal(registrations.length, 10, `${language}: expected 10 skills`)
  assert.equal(new Set(registrations.map((r) => r.name)).size, 10, `${language}: duplicate skill names`)
  for (const skill of registrations) {
    assert.equal(skill.source, 'runtime')
    assert.equal(skill.provider, 'voyageur-skills')
    assert.deepEqual(skill.invocation, { modelInvocable: true, userInvocable: true })
    assert.equal(skill.resourceBase.kind, 'directory')
    assert.ok(path.isAbsolute(skill.resourceBase.path), 'resourceBase must be absolute')
    assert.ok(statSync(skill.resourceBase.path).isDirectory())
    assert.ok(skill.description.length > 10)
    assert.ok(skill.content.length > 100)
    assert.ok(!skill.content.startsWith('---'), `${skill.name}: frontmatter leaked into content`)
    assert.ok(!/^\s*name:\s/m.test(skill.content.split(/\r?\n/, 1)[0]), `${skill.name}: body should not start with metadata`)
  }
  for (const upstream of upstreamNames) {
    assert.ok(registrations.some((r) => r.name === upstream), `${language}: missing ${upstream}`)
  }
  const library = registrations.find((r) => r.name === 'voyageur-prompt-library')
  assert.ok(library, `${language}: missing prompt library skill`)
  const cardRefs = library.content.match(/V-PROMPT-\d+\.md/g) ?? []
  assert.equal(cardRefs.length, 73, `${language}: expected 73 card paths, got ${cardRefs.length}`)
  // every path listed in the library skill must exist
  for (const m of library.content.matchAll(/`([^`]+\.md)`/g)) {
    assert.ok(existsSync(m[1]), `${language}: library references missing file ${m[1]}`)
  }
  const cardFiles = (library.content.match(/→ `([^`]+)`/g) ?? []).map((s) => s.replace(/^→ `|`$/g, ''))
  assert.equal(cardFiles.length, 73)
  for (const f of cardFiles) assert.ok(existsSync(f), `missing card ${f}`)
  assert.ok(library.description.length > 20)
}

// Default and invalid config both fall back to zh without throwing.
for (const config of [undefined, {}, { language: 'fr' }, { language: '' }]) {
  const { ctx, registrations } = fakeContext()
  plugin.apply(ctx, config)
  assert.equal(registrations.length, 10)
  assert.ok(registrations.find((r) => r.name === 'original-visual-creation').resourceBase.path.includes(`${path.sep}zh${path.sep}`))
}

// Parsing rejects malformed input.
assert.throws(() => plugin.parseSkillMarkdown('# no frontmatter'))
assert.throws(() => plugin.parseSkillMarkdown('---\nname: Bad_Name\ndescription: x\n---\nbody'))
assert.equal(plugin.parseSkillMarkdown('---\nname: ok-skill\ndescription: "quoted: desc"\n---\nBody').description, 'quoted: desc')

// Upstream content counts: 9 skills per language and 73 prompt cards.
for (const language of ['zh', 'en']) {
  assert.equal(plugin.loadUpstreamSkills(language).length, 9)
}
assert.equal(plugin.buildPromptLibrarySkill('zh').cardCount, 73)
assert.equal(plugin.buildPromptLibrarySkill('zh').categories, 9)

console.log(`OK: zh and en each register ${upstreamNames.length + 1} skills; prompt library lists 73 cards in 9 categories.`)
