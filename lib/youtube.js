// A small client for the YouTube Data API v3, using the built-in fetch.
// It replaces the youtube-playlist-summary package.

const API_URL_BASE = 'https://www.googleapis.com/youtube/v3/'
const MAX_RESULTS = 50
const DEFAULT_PLAYLIST_ITEM_KEY = [
  'publishedAt',
  'title',
  'description',
  'videoId',
  'videoUrl',
]

const channelUrl = (id) => `https://www.youtube.com/channel/${id}`
const playlistUrl = (id) => `https://www.youtube.com/playlist?list=${id}`
const videoUrl = (id) => `https://www.youtube.com/watch?v=${id}`

function pick(keys, object) {
  const result = {}
  for (const key of keys) {
    if (key in object) result[key] = object[key]
  }
  return result
}

class PlaylistSummary {
  constructor(config = {}) {
    this.apiKey = process.env.GOOGLE_API_KEY || config.GOOGLE_API_KEY
    if (!this.apiKey) throw new Error('missing required YouTube API key')
    this.itemKeys =
      process.env.PLAYLIST_ITEM_KEY ||
      config.PLAYLIST_ITEM_KEY ||
      DEFAULT_PLAYLIST_ITEM_KEY
  }

  async request(resource, params) {
    const url = new URL(resource, API_URL_BASE)
    const query = { maxResults: MAX_RESULTS, ...params, key: this.apiKey }
    for (const [name, value] of Object.entries(query)) {
      if (value !== undefined) url.searchParams.set(name, value)
    }
    const response = await fetch(url)
    const data = await response.json().catch(() => ({}))
    if (!response.ok) {
      const reason = data.error?.message || response.statusText
      throw new Error(`YouTube API error ${response.status}: ${reason}`)
    }
    return data
  }

  // Fetch every page of a list resource.
  async requestAll(resource, params) {
    const data = await this.request(resource, params)
    let { nextPageToken } = data
    while (nextPageToken) {
      const page = await this.request(resource, {
        ...params,
        pageToken: nextPageToken,
      })
      data.items = data.items.concat(page.items)
      nextPageToken = page.nextPageToken
    }
    return data
  }

  async getChannel(channelId) {
    const { items = [] } = await this.request('channels', {
      part: 'snippet,statistics',
      id: channelId,
    })
    if (items.length === 0) throw new Error(`channel not found: ${channelId}`)
    const { snippet, statistics } = items[0]
    return {
      channelId,
      channelTitle: snippet.title,
      channelUrl: channelUrl(channelId),
      channelDescription: snippet.description,
      channelVideoCount: parseInt(statistics.videoCount),
    }
  }

  async getPlaylistTitle(playlistId, playlistTitle) {
    if (playlistTitle) return playlistTitle
    const { items = [] } = await this.request('playlists', {
      part: 'snippet',
      id: playlistId,
    })
    if (items.length === 0) throw new Error(`playlist not found: ${playlistId}`)
    return items[0].snippet.title
  }

  async getPlaylistItems(playlistId, playlistTitle) {
    const { pageInfo, items } = await this.requestAll('playlistItems', {
      part: 'snippet,contentDetails',
      playlistId,
    })
    const title = await this.getPlaylistTitle(playlistId, playlistTitle)
    const first = items[0]?.snippet
    return {
      channelId: first ? first.channelId : null,
      channelTitle: first ? first.channelTitle : null,
      channelUrl: channelUrl(first ? first.channelId : null),
      playlistId,
      playlistTitle: title,
      playlistUrl: playlistUrl(playlistId),
      total: pageInfo.totalResults,
      items: items.map(({ snippet }) => {
        const item = pick(this.itemKeys, snippet)
        item.videoId = snippet.resourceId.videoId
        item.videoUrl = videoUrl(item.videoId)
        return item
      }),
    }
  }

  async getPlaylists(channelId) {
    const channel = await this.getChannel(channelId)
    const { pageInfo, items } = await this.request('playlists', {
      part: 'snippet,contentDetails',
      channelId,
    })
    return {
      ...channel,
      total: pageInfo.totalResults,
      items: items.map(({ id, snippet }) => {
        const item = pick(this.itemKeys, snippet)
        item.playlistId = id
        item.playlistUrl = playlistUrl(id)
        return item
      }),
    }
  }

  async getSummary(channelId) {
    const playlists = await this.getPlaylists(channelId)
    const withItems = await Promise.all(
      playlists.items.map((item) =>
        this.getPlaylistItems(item.playlistId, item.title)
      )
    )
    const channel = await this.getChannel(channelId)
    return {
      ...channel,
      items: withItems.filter((playlist) => playlist.total != 0),
    }
  }
}

module.exports = PlaylistSummary
