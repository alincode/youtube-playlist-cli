// End-to-end tests: run real `yp` commands against the YouTube Data API.
// Needs GOOGLE_API_KEY. Run with `npm run test:e2e`.
const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {
  PLAYLIST_ID,
  CHANNEL_ID,
  makeTempDir,
  yp,
  requireApiKey,
} = require('./helpers')

let cwd

before(() => {
  requireApiKey()
  cwd = makeTempDir()
})

after(() => cwd && fs.rmSync(cwd, { recursive: true, force: true }))

test('yp -P prints the videos of a playlist', async () => {
  const { status, stdout } = await yp(['-P', PLAYLIST_ID], { cwd })
  assert.equal(status, 0)
  assert.match(stdout, /^### .+ : .+$/m)
  assert.match(stdout, /^\* .+$/m)
})

test('yp -C prints the playlists of a channel', async () => {
  const { status, stdout } = await yp(['-C', CHANNEL_ID], { cwd })
  assert.equal(status, 0)
  assert.match(stdout, /^\* .+$/m)
})

test('yp -j writes the playlist as JSON', async () => {
  const { status } = await yp(['-j', PLAYLIST_ID], { cwd })
  assert.equal(status, 0)
  const playlist = JSON.parse(
    fs.readFileSync(path.join(cwd, `${PLAYLIST_ID}.json`), 'utf8')
  )
  assert.ok(playlist.playlistTitle)
  assert.ok(playlist.items.length > 0)
  assert.match(playlist.items[0].videoUrl, /^https:\/\/www\.youtube\.com\//)
})

test('yp -p writes the playlist as a Markdown table', async () => {
  const { status } = await yp(['-p', PLAYLIST_ID], { cwd })
  assert.equal(status, 0)
  const md = fs.readFileSync(path.join(cwd, `playlist-${PLAYLIST_ID}.md`), 'utf8')
  assert.match(md, /^#### \[.+\]\(.+\) created by \[.+\]\(.+\)$/m)
  assert.match(md, /^\| title +\| Published At \|$/m)
  assert.match(md, /^\| \[.+\]\(https:\/\/www\.youtube\.com\/.+\) \| \d{4}-\d{2}-\d{2} +\|$/m)
})

test('yp -c writes every playlist of a channel as Markdown', async () => {
  const { status } = await yp(['-c', CHANNEL_ID], { cwd })
  assert.equal(status, 0)
  const md = fs.readFileSync(path.join(cwd, `channel-${CHANNEL_ID}.md`), 'utf8')
  assert.match(md, /^### \[.+\]\(.+\)/)
  assert.match(md, /^#### \[.+\]\(.+\) created by/m)
})
