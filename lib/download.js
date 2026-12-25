const os = require('os')
const path = require('path')
const { spawn } = require('child_process')
const readline = require('readline')
const chalk = require('chalk')
const youtubedl = require('youtube-dl-exec')
const ffmpegPath = require('ffmpeg-static')
const msg = require('./msg')
const progress = require('./progress')

function resolveFolder(folder) {
  const chosen = folder || process.env.DOWNLOAD_FOLDER
  if (!chosen) return process.cwd()
  const expanded = chosen.replace(/^~(?=$|[\\/])/, os.homedir())
  return path.resolve(expanded)
}

async function download(
  folderOption,
  url,
  outputTemplate,
  nameTemplate,
  isPlaylist
) {
  const folder = resolveFolder(folderOption)
  const reporter = progress.createReporter()
  if (isPlaylist) reporter.waiting('Fetching playlist...')
  else console.log(chalk.gray(`Saving to ${folder}\n`))
  try {
    const subprocess = youtubedl.exec(
      url,
      {
        output: path.join(folder, outputTemplate),
        // yt-dlp needs ffmpeg to merge the separate video and audio streams.
        ffmpegLocation: ffmpegPath,
        // Prefer H.264 video and AAC audio, which merge into an .mp4 that
        // QuickTime and most players can open.
        formatSort: 'vcodec:h264,res,acodec:aac',
        mergeOutputFormat: 'mp4',
        // YouTube needs a JavaScript runtime to solve its challenges; yt-dlp
        // only looks for Deno by default, so use the Node.js running yp.
        jsRuntimes: `node:${process.execPath}`,
        // Print only what yp needs to draw its own progress bar.
        quiet: true,
        progress: true,
        newline: true,
        print: progress.printTemplates(nameTemplate),
        progressTemplate: progress.progressTemplate,
      },
      { stdio: ['ignore', 'pipe', 'pipe'] }
    )
    readline
      .createInterface({ input: subprocess.stdout })
      .on('line', (line) => reporter.line(line) || reporter.passThrough(line))
    readline
      .createInterface({ input: subprocess.stderr })
      .on('line', (line) => reporter.passThrough(line, 'err'))
    await subprocess
    reporter.end()
    console.log(`\n${reporter.summary()}`)
  } catch (error) {
    reporter.end()
    if (isPlaylist && reporter.hasFiles()) {
      console.log(`\n${reporter.summary({ failed: true })}`)
    }
    msg.failureMessage(error)
    process.exitCode = 1
  }
}

exports.playlist = function playlist(playlistId, folder) {
  return download(
    folder,
    `https://www.youtube.com/playlist?list=${playlistId}`,
    '%(playlist_title)s/%(playlist_index)03d - %(title)s [%(id)s].%(ext)s',
    '%(title)s',
    true
  )
}

exports.video = function video(videoId, folder) {
  return download(
    folder,
    `https://www.youtube.com/watch?v=${videoId}`,
    '%(title)s [%(id)s].%(ext)s',
    '%(title)s [%(id)s].%(ext)s',
    false
  )
}

// Update the yt-dlp binary that youtube-dl-exec installed. YouTube changes
// often, so a download that fails may work again after this.
exports.update = function update() {
  const binary = youtubedl.constants.YOUTUBE_DL_PATH
  console.log(`Updating yt-dlp at ${binary}`)
  return new Promise((resolve) => {
    const child = spawn(binary, ['--update'], { stdio: 'inherit' })
    // 'close' also fires after 'error', so only report the first outcome.
    let done = false
    const finish = (report) => {
      if (done) return
      done = true
      report()
      resolve()
    }
    child.on('error', (error) =>
      finish(() => {
        msg.highlightMessage(`Cannot run yt-dlp: ${error.message}`)
        process.exitCode = 1
      })
    )
    child.on('close', (code) =>
      finish(() => {
        if (code === 0) {
          msg.successfulMessage('yt-dlp is up to date.')
        } else {
          msg.highlightMessage(`yt-dlp --update exited with code ${code}.`)
          process.exitCode = code || 1
        }
      })
    )
  })
}
