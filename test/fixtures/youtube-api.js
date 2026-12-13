// Fake YouTube Data API responses for unit tests. The playlists of UC1
// and the items of PL1 come in two pages, to cover pagination. PL3 is empty.
const video = (n, playlistId) => ({
  snippet: {
    title: `Video ${n} | part`,
    description: 'x',
    publishedAt: `2021-0${n}-02T10:00:00Z`,
    channelId: 'UC1',
    channelTitle: 'My Channel',
    resourceId: { videoId: `v${playlistId}${n}` },
  },
})

const playlist = (id, title, publishedAt) => ({
  id,
  snippet: { title, description: `about ${id}`, publishedAt },
})

function respond(resource, query) {
  switch (resource) {
    case 'channels':
      return {
        items: [
          {
            snippet: { title: 'My Channel', description: 'desc' },
            statistics: { videoCount: '3' },
          },
        ],
      }
    case 'playlists':
      if (query.id) {
        const title = query.id === 'PL1' ? 'First' : 'Second | list'
        return { items: [{ snippet: { title } }] }
      }
      return query.pageToken
        ? {
            pageInfo: { totalResults: 3 },
            items: [playlist('PL2', 'Second | list', '2020-05-05T00:00:00Z')],
          }
        : {
            pageInfo: { totalResults: 3 },
            nextPageToken: 'P2',
            items: [
              playlist('PL1', 'First', '2019-01-01T00:00:00Z'),
              playlist('PL3', 'Empty', '2020-06-06T00:00:00Z'),
            ],
          }
    case 'playlistItems':
      if (query.playlistId === 'PL1') {
        return query.pageToken
          ? { pageInfo: { totalResults: 2 }, items: [video(2, 'PL1')] }
          : {
              pageInfo: { totalResults: 2 },
              nextPageToken: 'N',
              items: [video(1, 'PL1')],
            }
      }
      if (query.playlistId === 'PL2') {
        return { pageInfo: { totalResults: 1 }, items: [video(3, 'PL2')] }
      }
      return { pageInfo: { totalResults: 0 }, items: [] }
  }
}

// Replace global fetch; returns the list of requested URLs.
exports.mockFetch = (t, { status = 200, body } = {}) => {
  const requests = []
  t.mock.method(globalThis, 'fetch', async (url) => {
    requests.push(url)
    const resource = url.pathname.split('/').pop()
    const query = Object.fromEntries(url.searchParams)
    return {
      ok: status === 200,
      status,
      statusText: 'Error',
      json: async () => body ?? respond(resource, query),
    }
  })
  return requests
}
