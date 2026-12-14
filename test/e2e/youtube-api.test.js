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
  show,
  shape,
} = require('./helpers')

let cwd

before(() => {
  requireApiKey()
  cwd = makeTempDir()
})

after(() => cwd && fs.rmSync(cwd, { recursive: true, force: true }))

test('yp -P prints the videos of a playlist', async (t) => {
  const { status, stdout } = await yp(['-P', PLAYLIST_ID], { cwd })
  show(t, `yp -P ${PLAYLIST_ID}`, stdout, { render: true })
  assert.equal(status, 0)
  assert.match(stdout, /^### .+ : .+$/m)
  assert.match(stdout, /^\* .+$/m)
})

test('yp -C prints the playlists of a channel', async (t) => {
  const { status, stdout } = await yp(['-C', CHANNEL_ID], { cwd })
  show(t, `yp -C ${CHANNEL_ID}`, stdout, { render: true })
  assert.equal(status, 0)
  assert.match(stdout, /^\* .+$/m)
})

test('yp -j writes the playlist as JSON', async (t) => {
  const { status, stdout } = await yp(['-j', PLAYLIST_ID], { cwd })
  assert.equal(status, 0)
  assert.match(stdout, /^✔ .+ {2}\d+ videos$/m)
  assert.match(stdout, new RegExp(`→ .+${PLAYLIST_ID}\\.json$`, 'm'))
  const json = fs.readFileSync(path.join(cwd, `${PLAYLIST_ID}.json`), 'utf8')
  const playlist = JSON.parse(json)
  show(
    t,
    `yp -j ${PLAYLIST_ID} → ${PLAYLIST_ID}.json`,
    JSON.stringify(playlist, null, 2),
    {
      lang: 'json',
      preview: shape(playlist),
    }
  )
  assert.ok(playlist.playlistTitle)
  assert.ok(playlist.items.length > 0)
  assert.match(playlist.items[0].videoUrl, /^https:\/\/www\.youtube\.com\//)
})

test('yp -p writes the playlist as a Markdown table', async (t) => {
  const { status, stdout } = await yp(['-p', PLAYLIST_ID], { cwd })
  assert.equal(status, 0)
  assert.match(stdout, /^✔ .+ {2}\d+ videos$/m)
  assert.match(stdout, new RegExp(`→ .+playlist-${PLAYLIST_ID}\\.md$`, 'm'))
  const md = fs.readFileSync(
    path.join(cwd, `playlist-${PLAYLIST_ID}.md`),
    'utf8'
  )
  show(t, `yp -p ${PLAYLIST_ID} → playlist-${PLAYLIST_ID}.md`, md, {
    render: true,
  })
  assert.match(md, /^#### \[.+\]\(.+\) created by \[.+\]\(.+\)$/m)
  assert.match(md, /^\| title +\| Published At \|$/m)
  assert.match(
    md,
    /^\| \[.+\]\(https:\/\/www\.youtube\.com\/.+\) \| \d{4}-\d{2}-\d{2} +\|$/m
  )
})

test('yp -c writes every playlist of a channel as Markdown', async (t) => {
  const { status, stdout } = await yp(['-c', CHANNEL_ID], { cwd })
  assert.equal(status, 0)
  assert.match(stdout, /^✔ .+ {2}\d+ playlists, \d+ videos$/m)
  assert.match(stdout, new RegExp(`→ .+channel-${CHANNEL_ID}\\.md$`, 'm'))
  const md = fs.readFileSync(path.join(cwd, `channel-${CHANNEL_ID}.md`), 'utf8')
  show(t, `yp -c ${CHANNEL_ID} → channel-${CHANNEL_ID}.md`, md, {
    render: true,
  })
  assert.match(md, /^### \[.+\]\(.+\)/)
  assert.match(md, /^#### \[.+\]\(.+\) created by/m)
})
