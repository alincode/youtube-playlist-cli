const fs = require('fs')
const PlaylistSummary = require('youtube-playlist-summary')
const msg = require('./msg')

exports.playlistItem = async function (config, playlistId) {
  try {
    const ps = new PlaylistSummary(config)
    const playlist = await ps.getPlaylistItems(playlistId)
    const fileName = playlistId + '.json'
    await fs.promises.writeFile(fileName, JSON.stringify(playlist) + '\n')
    msg.wroteFile(
      playlist.playlistTitle,
      `${playlist.items.length} videos`,
      fileName
    )
  } catch (error) {
    msg.failureMessage(error)
    process.exitCode = 1
  }
}
