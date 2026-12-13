const { test, beforeEach, afterEach } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const PlaylistMarkdown = require('../lib/playlist-markdown')
const { markdownTable } = PlaylistMarkdown
const { mockFetch } = require('./fixtures/youtube-api')

let cwd
let originalCwd

beforeEach(() => {
  originalCwd = process.cwd()
  cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'yp-md-'))
  process.chdir(cwd)
})

afterEach(() => {
  process.chdir(originalCwd)
  fs.rmSync(cwd, { recursive: true, force: true })
})

const generator = () => new PlaylistMarkdown({ GOOGLE_API_KEY: 'test-key' })

test('markdownTable aligns the columns', () => {
  assert.equal(
    markdownTable([
      ['title', 'Published At'],
      ['[A long title](https://example.com)', '2020-01-02'],
      ['x', 'y'],
    ]),
    [
      '| title                               | Published At |',
      '| ----------------------------------- | ------------ |',
      '| [A long title](https://example.com) | 2020-01-02   |',
      '| x                                   | y            |',
    ].join('\n')
  )
})

test('markdownTable of no rows is empty', () => {
  assert.equal(markdownTable([]), '')
})

test('generatorPlaylist writes playlist-<id>.md', async (t) => {
  mockFetch(t)
  await generator().generatorPlaylist('PL1')
  assert.equal(
    fs.readFileSync(path.join(cwd, 'playlist-PL1.md'), 'utf8'),
    [
      '',
      '',
      '#### [First](https://www.youtube.com/playlist?list=PL1) created by [My Channel](https://www.youtube.com/channel/UC1)',
      '',
      '* video count: 2 ',
      '',
      '| title                                                   | Published At |',
      '| ------------------------------------------------------- | ------------ |',
      '| [Video 1 - part](https://www.youtube.com/watch?v=vPL11) | 2021-01-02   |',
      '| [Video 2 - part](https://www.youtube.com/watch?v=vPL12) | 2021-02-02   |',
    ].join('\n')
  )
})

test('generatorAll writes channel-<id>.md without empty playlists', async (t) => {
  mockFetch(t)
  await generator().generatorAll('UC1')
  const md = fs.readFileSync(path.join(cwd, 'channel-UC1.md'), 'utf8')
  assert.match(
    md,
    /^### \[My Channel\]\(https:\/\/www\.youtube\.com\/channel\/UC1\)/
  )
  assert.match(md, /#### \[First\]/)
  assert.match(md, /#### \[Second \| list\]/)
  assert.doesNotMatch(md, /Empty/)
})
