const { test, beforeEach } = require('node:test')
const assert = require('node:assert/strict')
const PlaylistSummary = require('../lib/youtube')
const { mockFetch } = require('./fixtures/youtube-api')

beforeEach(() => {
  delete process.env.GOOGLE_API_KEY
  delete process.env.PLAYLIST_ITEM_KEY
})

const client = () => new PlaylistSummary({ GOOGLE_API_KEY: 'test-key' })

test('requires an API key', () => {
  assert.throws(
    () => new PlaylistSummary({}),
    /missing required YouTube API key/
  )
})

test('sends the API key and query to the YouTube Data API', async (t) => {
  const requests = mockFetch(t)
  await client().getChannel('UC1')
  const url = requests[0]
  assert.equal(
    url.origin + url.pathname,
    'https://www.googleapis.com/youtube/v3/channels'
  )
  assert.equal(url.searchParams.get('key'), 'test-key')
  assert.equal(url.searchParams.get('id'), 'UC1')
  assert.equal(url.searchParams.get('part'), 'snippet,statistics')
})

test('getPlaylistItems follows every page', async (t) => {
  mockFetch(t)
  const playlist = await client().getPlaylistItems('PL1')
  assert.deepEqual(playlist, {
    channelId: 'UC1',
    channelTitle: 'My Channel',
    channelUrl: 'https://www.youtube.com/channel/UC1',
    playlistId: 'PL1',
    playlistTitle: 'First',
    playlistUrl: 'https://www.youtube.com/playlist?list=PL1',
    total: 2,
    items: [
      {
        publishedAt: '2021-01-02T10:00:00Z',
        title: 'Video 1 | part',
        description: 'x',
        videoId: 'vPL11',
        videoUrl: 'https://www.youtube.com/watch?v=vPL11',
      },
      {
        publishedAt: '2021-02-02T10:00:00Z',
        title: 'Video 2 | part',
        description: 'x',
        videoId: 'vPL12',
        videoUrl: 'https://www.youtube.com/watch?v=vPL12',
      },
    ],
  })
})

test('getPlaylists returns the channel and its playlists', async (t) => {
  mockFetch(t)
  const playlists = await client().getPlaylists('UC1')
  assert.equal(playlists.channelTitle, 'My Channel')
  assert.equal(playlists.channelVideoCount, 3)
  assert.equal(playlists.total, 3)
  assert.deepEqual(playlists.items[0], {
    publishedAt: '2019-01-01T00:00:00Z',
    title: 'First',
    description: 'about PL1',
    playlistId: 'PL1',
    playlistUrl: 'https://www.youtube.com/playlist?list=PL1',
  })
})

test('getSummary leaves out empty playlists', async (t) => {
  mockFetch(t)
  const summary = await client().getSummary('UC1')
  const titles = summary.items.map((playlist) => playlist.playlistTitle)
  assert.ok(titles.includes('First'))
  assert.ok(!titles.includes('Empty'))
})

test('reports the YouTube API error message', async (t) => {
  mockFetch(t, {
    status: 400,
    body: { error: { message: 'API key not valid.' } },
  })
  await assert.rejects(
    client().getChannel('UC1'),
    /YouTube API error 400: API key not valid\./
  )
})

test('reports an unknown channel ID', async (t) => {
  mockFetch(t, { body: { items: [] } })
  await assert.rejects(client().getChannel('UCX'), /channel not found: UCX/)
})

test('reports an unknown playlist ID', async (t) => {
  mockFetch(t, { body: { pageInfo: { totalResults: 0 }, items: [] } })
  await assert.rejects(
    client().getPlaylistItems('PLX'),
    /playlist not found: PLX/
  )
})
