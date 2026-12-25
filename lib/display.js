const PlaylistSummary = require('youtube-playlist-summary')
const msg = require('./msg')

exports.playlistItem = async function (config, playlistId) {
  try {
    const ps = new PlaylistSummary(config)
    let playlist = await ps.getPlaylistItems(playlistId)
    const { channelTitle, playlistTitle } = playlist
    const heading = [channelTitle, playlistTitle].filter(Boolean).join(' : ')
    console.log(`### ${heading}\n`)
    playlist.items.forEach(function (item) {
      console.log(`* ${item.title}`)
    })
  } catch (error) {
    msg.failureMessage(error)
    process.exitCode = 1
  }
}

exports.playlist = async function (config, channelId) {
  try {
    const ps = new PlaylistSummary(config)
    let playlists = await ps.getPlaylists(channelId)
    playlists.items.forEach(function (item) {
      console.log(`* ${item.title}`)
    })
  } catch (error) {
    msg.failureMessage(error)
    process.exitCode = 1
  }
}
