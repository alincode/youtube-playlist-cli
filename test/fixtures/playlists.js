// What youtube-playlist-summary returns, for unit tests.
const video = (n, playlistId) => ({
  publishedAt: `2021-0${n}-02T10:00:00Z`,
  title: `Video ${n} | part`,
  description: 'x',
  videoId: `v${playlistId}${n}`,
  videoUrl: `https://www.youtube.com/watch?v=v${playlistId}${n}`,
})

const playlist = (id, title, items) => ({
  channelId: 'UC1',
  channelTitle: 'My Channel',
  channelUrl: 'https://www.youtube.com/channel/UC1',
  playlistId: id,
  playlistTitle: title,
  playlistUrl: `https://www.youtube.com/playlist?list=${id}`,
  total: items.length,
  items,
})

exports.PL1 = playlist('PL1', 'First', [video(1, 'PL1'), video(2, 'PL1')])
exports.PL2 = playlist('PL2', 'Second | list', [video(3, 'PL2')])

exports.UC1 = {
  channelId: 'UC1',
  channelTitle: 'My Channel',
  channelUrl: 'https://www.youtube.com/channel/UC1',
  channelDescription: 'desc',
  channelVideoCount: 3,
  items: [exports.PL1, exports.PL2],
}

// A stand-in for youtube-playlist-summary's client.
exports.fakeSummary = {
  getPlaylistItems: async (id) => exports[id],
  getSummary: async (id) => exports[id],
}
