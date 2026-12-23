const { test, beforeEach, afterEach } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const PlaylistMarkdown = require('../lib/playlist-markdown')

process.env.GOOGLE_API_KEY = 'test-key'
const markdown = require('../lib/markdown')

let cwd
let originalCwd
let output

// Make every PlaylistMarkdown use the fake summary client, or fail with
// `error` the way an API error would.
function useFakeSummary(t, error) {
  t.mock.method(
    PlaylistMarkdown.prototype,
    'generatorPlaylist',
    async function (id) {
      if (error) throw error
      await new Promise((resolve) => setTimeout(resolve, 20))
      fs.writeFileSync(`playlist-${id}.md`, 'x')
      return {
        file: `playlist-${id}.md`,
        playlist: { playlistTitle: 'Decipher Dubai 2022', items: [{}, {}, {}] },
      }
    }
  )
  t.mock.method(
    PlaylistMarkdown.prototype,
    'generatorAll',
    async function (id) {
      if (error) throw error
      await new Promise((resolve) => setTimeout(resolve, 20))
      fs.writeFileSync(`channel-${id}.md`, 'x')
      return {
        file: `channel-${id}.md`,
        summary: {
          channelTitle: 'Modern Web',
          items: [{ items: [{}, {}] }, { items: [{}] }],
        },
      }
    }
  )
}

beforeEach((t) => {
  originalCwd = process.cwd()
  cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'yp-md-'))
  process.chdir(cwd)
  output = []
  t.mock.method(console, 'log', (...args) => output.push(args.join(' ')))
  t.mock.method(console, 'error', (...args) => output.push(args.join(' ')))
})

afterEach(() => {
  process.chdir(originalCwd)
  fs.rmSync(cwd, { recursive: true, force: true })
  process.exitCode = undefined
})

test('yp -p says which playlist it wrote, how many videos and where', async (t) => {
  useFakeSummary(t)
  await markdown.generatorPlaylist('PL1')
  assert.ok(fs.existsSync(path.join(cwd, 'playlist-PL1.md')))
  assert.deepEqual(output, [
    '✔ Decipher Dubai 2022  3 videos',
    `  → ${path.join(fs.realpathSync(cwd), 'playlist-PL1.md')}`,
  ])
  assert.equal(process.exitCode, undefined)
})

test('yp -c says which channel it wrote, how many playlists and where', async (t) => {
  useFakeSummary(t)
  await markdown.generatorAll('UC1')
  assert.ok(fs.existsSync(path.join(cwd, 'channel-UC1.md')))
  assert.deepEqual(output, [
    '✔ Modern Web  2 playlists, 3 videos',
    `  → ${path.join(fs.realpathSync(cwd), 'channel-UC1.md')}`,
  ])
})

test('an API error is reported and sets a non-zero exit code', async (t) => {
  useFakeSummary(t, new Error('Request failed with status code 403'))
  await markdown.generatorPlaylist('PL1')
  assert.equal(process.exitCode, 1)
  assert.doesNotMatch(output.join('\n'), /✔/)
  assert.match(output.join('\n'), /status code 403/)
  assert.deepEqual(fs.readdirSync(cwd), [])
})
