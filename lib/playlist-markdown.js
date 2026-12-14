// Markdown output for playlists. It replaces the youtube-playlist-markdown
// package.
const fs = require('fs')
const PlaylistSummary = require('youtube-playlist-summary')

// Render rows as a Markdown table with aligned columns.
function markdownTable(rows) {
  if (rows.length === 0) return ''
  const widths = rows[0].map((_, column) =>
    Math.max(3, ...rows.map((row) => String(row[column]).length))
  )
  const line = (cells) =>
    '| ' +
    cells.map((cell, i) => String(cell).padEnd(widths[i])).join(' | ') +
    ' |'
  return [
    line(rows[0]),
    line(widths.map((width) => '-'.repeat(width))),
    ...rows.slice(1).map(line),
  ].join('\n')
}

function playlistSection(playlist) {
  const rows = [['title', 'Published At']]
  for (const item of playlist.items) {
    rows.push([
      `[${item.title.replace(/\|/g, '-')}](${item.videoUrl})`,
      item.publishedAt.substr(0, 10),
    ])
  }
  return (
    `\n\n#### [${playlist.playlistTitle}](${playlist.playlistUrl}) created by [${playlist.channelTitle}](${playlist.channelUrl})\n\n` +
    `* video count: ${playlist.items.length} \n\n` +
    markdownTable(playlist.items.length ? rows : [])
  )
}

class PlaylistMarkdown {
  constructor(config) {
    this.ps = new PlaylistSummary(config)
  }

  async generatorPlaylist(playlistId) {
    const playlist = await this.ps.getPlaylistItems(playlistId)
    fs.writeFileSync(`playlist-${playlistId}.md`, playlistSection(playlist))
  }

  async generatorAll(channelId) {
    const summary = await this.ps.getSummary(channelId)
    let content = `### [${summary.channelTitle}](${summary.channelUrl})`
    for (const playlist of summary.items) content += playlistSection(playlist)
    fs.writeFileSync(`channel-${channelId}.md`, content)
  }
}

module.exports = PlaylistMarkdown
module.exports.markdownTable = markdownTable
