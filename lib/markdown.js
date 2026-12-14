const YoutubePlaylistMarkdown = require('./playlist-markdown')
const msg = require('./msg')

let config = {
  GOOGLE_API_KEY: process.env.GOOGLE_API_KEY,
}

let youtubePlaylistMarkdown

exports.generatorAll = async function generatorAll(channelId) {
  try {
    youtubePlaylistMarkdown = new YoutubePlaylistMarkdown(config)
    await youtubePlaylistMarkdown.generatorAll(channelId)
    msg.successfulMessage('Generate all playlists is done.')
  } catch (error) {
    msg.failureMessage(error)
    process.exitCode = 1
  }
}

exports.generatorPlaylist = async function generatorPlaylist(playlistId) {
  try {
    youtubePlaylistMarkdown = new YoutubePlaylistMarkdown(config)
    await youtubePlaylistMarkdown.generatorPlaylist(playlistId)
    msg.successfulMessage('Generate a playlists is done.')
  } catch (error) {
    msg.failureMessage(error)
    process.exitCode = 1
  }
}
