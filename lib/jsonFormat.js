var jsonfile = require('jsonfile')
const PlaylistSummary = require('youtube-playlist-summary')
const msg = require('./msg')

exports.playlistItem = async function (config, playlistId) {
  const ps = new PlaylistSummary(config)
  let playlist = await ps.getPlaylistItems(playlistId)
  let fileName = playlistId + '.json'
  jsonfile.writeFile(fileName, playlist, function (err) {
    if (err) msg.failureMessage(err)
    else
      msg.wroteFile(
        playlist.playlistTitle,
        `${playlist.items.length} videos`,
        fileName
      )
  })
}
