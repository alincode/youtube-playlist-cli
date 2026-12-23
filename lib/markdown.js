const PlaylistMarkdown = require('./playlist-markdown')
const msg = require('./msg')

const createMarkdown = () =>
  new PlaylistMarkdown({ GOOGLE_API_KEY: process.env.GOOGLE_API_KEY })

exports.generatorAll = async function generatorAll(channelId) {
  try {
    const { file, summary } = await createMarkdown().generatorAll(channelId)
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
    const { file, playlist } =
      await createMarkdown().generatorPlaylist(playlistId)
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
