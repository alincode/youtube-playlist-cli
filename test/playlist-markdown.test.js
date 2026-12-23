const { test, beforeEach, afterEach } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const PlaylistMarkdown = require('../lib/playlist-markdown')
const { markdownTable } = PlaylistMarkdown
const { fakeSummary } = require('./fixtures/playlists')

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

const generator = () => {
  const markdown = new PlaylistMarkdown({ GOOGLE_API_KEY: 'test-key' })
  markdown.ps = fakeSummary
  return markdown
}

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

test('generatorPlaylist writes playlist-<id>.md', async () => {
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

test('generatorAll writes channel-<id>.md with every playlist', async () => {
  await generator().generatorAll('UC1')
  const md = fs.readFileSync(path.join(cwd, 'channel-UC1.md'), 'utf8')
  assert.match(
    md,
    /^### \[My Channel\]\(https:\/\/www\.youtube\.com\/channel\/UC1\)/
  )
  assert.match(md, /#### \[First\]/)
  assert.match(md, /#### \[Second \| list\]/)
})

test('titles with brackets or backslashes keep their links working', async () => {
  const markdown = generator()
  markdown.ps = {
    getPlaylistItems: async () => ({
      playlistTitle: 'Talks [2022',
      playlistUrl: 'https://playlist.example',
      channelTitle: 'My] Channel',
      channelUrl: 'https://channel.example',
      items: [
        {
          title: 'Part 1] C:\\',
          videoUrl: 'https://video.example',
          publishedAt: '2021-01-02T00:00:00Z',
        },
      ],
    }),
  }
  await markdown.generatorPlaylist('PL1')
  const md = fs.readFileSync(path.join(cwd, 'playlist-PL1.md'), 'utf8')
  assert.ok(md.includes('[Talks \\[2022](https://playlist.example)'))
  assert.ok(md.includes('[My\\] Channel](https://channel.example)'))
  assert.ok(md.includes('[Part 1\\] C:\\\\](https://video.example)'))
})

test('an empty playlist, which has no channel title, is still written', async () => {
  const markdown = generator()
  markdown.ps = {
    getPlaylistItems: async () => ({
      playlistTitle: 'Empty',
      playlistUrl: 'https://playlist.example',
      channelTitle: null,
      channelUrl: 'https://channel.example',
      items: [],
    }),
  }
  await markdown.generatorPlaylist('PL1')
  const md = fs.readFileSync(path.join(cwd, 'playlist-PL1.md'), 'utf8')
  assert.match(md, /\* video count: 0/)
})
