const { test, beforeEach, afterEach } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const PlaylistSummary = require('youtube-playlist-summary')
const jsonFormat = require('../lib/jsonFormat')

const PLAYLIST_ID = 'PL5F7A2QkIJkoZnmsv4-vvd7KQst6YtJQL'
const CONFIG = { GOOGLE_API_KEY: 'test-key' }
const PLAYLIST = {
  playlistTitle: 'Decipher Dubai 2022',
  items: [{ title: 'Day 1' }, { title: 'Day 2' }, { title: 'Day 3' }],
}

let cwd
let originalCwd
let output

function useFakePlaylist(t, error) {
  t.mock.method(PlaylistSummary.prototype, 'getPlaylistItems', async () => {
    if (error) throw error
    return PLAYLIST
  })
}

beforeEach((t) => {
  originalCwd = process.cwd()
  cwd = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'yp-json-')))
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

test('yp -j reports what it wrote only after the file is written', async (t) => {
  useFakePlaylist(t)
  await jsonFormat.playlistItem(CONFIG, PLAYLIST_ID)
  const file = path.join(cwd, `${PLAYLIST_ID}.json`)
  assert.equal(fs.readFileSync(file, 'utf8'), JSON.stringify(PLAYLIST) + '\n')
  assert.deepEqual(output, ['✔ Decipher Dubai 2022  3 videos', `  → ${file}`])
  assert.equal(process.exitCode, undefined)
})

test('yp -j reports an API error and sets a non-zero exit code', async (t) => {
  useFakePlaylist(t, new Error('Request failed with status code 404'))
  await jsonFormat.playlistItem(CONFIG, PLAYLIST_ID)
  assert.equal(process.exitCode, 1)
  assert.match(output.join('\n'), /Playlist not found/)
  assert.deepEqual(fs.readdirSync(cwd), [])
})

test('yp -j reports a write error and sets a non-zero exit code', async (t) => {
  useFakePlaylist(t)
  fs.mkdirSync(`${PLAYLIST_ID}.json`)
  await jsonFormat.playlistItem(CONFIG, PLAYLIST_ID)
  assert.equal(process.exitCode, 1)
  assert.match(output.join('\n'), /EISDIR/)
  assert.doesNotMatch(output.join('\n'), /✔/)
})
