const YoutubePlaylistMarkdown = require('./playlist-markdown')
const msg = require('./msg')

let config = {
  GOOGLE_API_KEY: process.env.GOOGLE_API_KEY,
}

let youtubePlaylistMarkdown

exports.generatorAll = async function generatorAll(channelId) {
  try {
    youtubePlaylistMarkdown = new YoutubePlaylistMarkdown(config)
    const { file, summary } =
      await youtubePlaylistMarkdown.generatorAll(channelId)
    const videos = summary.items.reduce((n, p) => n + p.items.length, 0)
    msg.wroteFile(
      summary.channelTitle,
      `${summary.items.length} playlists, ${videos} videos`,
      file
    )
  } catch (error) {
    msg.failureMessage(error)
    process.exitCode = 1
  }
}

exports.generatorPlaylist = async function generatorPlaylist(playlistId) {
  try {
    youtubePlaylistMarkdown = new YoutubePlaylistMarkdown(config)
    const { file, playlist } =
      await youtubePlaylistMarkdown.generatorPlaylist(playlistId)
    msg.wroteFile(
      playlist.playlistTitle,
      `${playlist.items.length} videos`,
      file
    )
  } catch (error) {
    msg.failureMessage(error)
    process.exitCode = 1
  }
}
