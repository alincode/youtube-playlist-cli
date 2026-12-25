const path = require('path')
const chalk = require('chalk')

const PREFIX = '[yp] '
const SEP = '\t'

// Lines that yt-dlp prints for us through --print and --progress-template.
exports.FILE = `${PREFIX}file${SEP}`
exports.PROGRESS = `${PREFIX}progress${SEP}`
exports.DONE = `${PREFIX}done`

exports.printTemplates = (nameTemplate) => [
  `before_dl:${exports.FILE}${[
    '%(filesize,filesize_approx)s',
    '%(playlist_index)s',
    '%(n_entries,playlist_count)s',
    '%(playlist_title)s',
    '%(filename)s',
    nameTemplate,
  ].join(SEP)}`,
  `after_move:${exports.DONE}`,
]

exports.progressTemplate = `download:${exports.PROGRESS}${[
  '%(info.format_id)s',
  '%(progress.downloaded_bytes)s',
  '%(progress.total_bytes,progress.total_bytes_estimate)s',
  '%(progress.speed)s',
].join(SEP)}`

function toNumber(text) {
  const value = Number(text)
  return text && Number.isFinite(value) ? value : null
}

function formatBytes(bytes) {
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function formatDuration(seconds) {
  const s = Math.max(0, Math.round(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

// East Asian characters take two columns in a terminal.
function charWidth(char) {
  const code = char.codePointAt(0)
  return (code >= 0x1100 && code <= 0x115f) ||
    (code >= 0x2e80 && code <= 0xa4cf) ||
    (code >= 0xac00 && code <= 0xd7a3) ||
    (code >= 0xf900 && code <= 0xfaff) ||
    (code >= 0xfe30 && code <= 0xfe4f) ||
    (code >= 0xff00 && code <= 0xff60) ||
    (code >= 0xffe0 && code <= 0xffe6) ||
    (code >= 0x1f300 && code <= 0x1faff) ||
    (code >= 0x20000 && code <= 0x3fffd)
    ? 2
    : 1
}

function textWidth(text) {
  let width = 0
  for (const char of text) width += charWidth(char)
  return width
}

function truncate(text, width) {
  if (textWidth(text) <= width) return text
  let result = ''
  let used = 0
  for (const char of text) {
    if (used + charWidth(char) > width - 1) break
    result += char
    used += charWidth(char)
  }
  return `${result}…`
}

function bar(fraction, width) {
  const filled = Math.round(fraction * width)
  return chalk.cyan('█'.repeat(filled)) + chalk.gray('░'.repeat(width - filled))
}

// Draws one line per file. YouTube serves video and audio as separate streams
// that yt-dlp downloads one after the other; the bar covers all of them,
// using yt-dlp's estimate of the merged size until the real sizes are known.
exports.createReporter = function createReporter({
  out = process.stdout,
  err = process.stderr,
  now = Date.now,
} = {}) {
  const startedAt = now()
  const totals = { downloaded: 0, skipped: 0, bytes: 0 }
  let file = null
  let headerShown = false
  let waiting = false
  let activeLines = 0

  const columns = () => out.columns || 80

  function clearActive() {
    if (!out.isTTY || activeLines === 0) return
    out.write(`\r\x1b[2K${'\x1b[1A\x1b[2K'.repeat(activeLines - 1)}`)
    activeLines = 0
  }

  function label() {
    if (!file.index) return file.name
    return `${chalk.gray(`${file.index}/${file.count}`)}  ${file.name}`
  }

  function render() {
    if (!out.isTTY || !file) return
    const percent = `${String(Math.floor(file.fraction * 100)).padStart(3)}%`
    const speed = file.speed ? `${formatBytes(file.speed)}/s` : ''
    clearActive()
    if (file.index) {
      const stats = `  ${percent}  ${speed}`
      const barWidth = 14
      const room = columns() - 4 - barWidth - 2 - textWidth(stats)
      const prefix = `${chalk.gray(`${file.index}/${file.count}`)}  `
      const name = truncate(
        file.name,
        Math.max(room - textWidth(`${file.index}/${file.count}  `), 10)
      )
      out.write(
        `${chalk.cyan('↓')} ${prefix}${chalk.bold(name)}  ${bar(file.fraction, barWidth)}${percent.padStart(6)}  ${chalk.yellow(speed)}`
      )
      activeLines = 1
    } else {
      const total = Math.max(
        file.estimate || 0,
        file.finishedBytes + file.streamTotal
      )
      const soFar = file.soFar
      const eta =
        file.speed && total
          ? `ETA ${formatDuration((total - soFar) / file.speed)}`
          : ''
      const sizes = total
        ? `${(soFar / 1024 / 1024).toFixed(1)} / ${formatBytes(total)}`
        : ''
      out.write(
        `${chalk.cyan('↓')} ${chalk.bold(truncate(file.name, columns() - 3))}\n` +
          `  ${bar(file.fraction, 28)}  ${percent}  ${chalk.gray(sizes)}  ${chalk.yellow(speed)}  ${chalk.gray(eta)}`
      )
      activeLines = 2
    }
  }

  function showHeader(playlistTitle, filename) {
    if (headerShown) return
    headerShown = true
    if (waiting) {
      out.write('\r\x1b[2K')
      waiting = false
    }
    if (playlistTitle && playlistTitle !== 'NA') {
      const where = `${file.count} videos → ${path.dirname(filename)}`
      out.write(`${chalk.bold(playlistTitle)}  ${chalk.gray(where)}\n\n`)
    }
  }

  function endFile(finished) {
    if (!file) return
    clearActive()
    if (finished && file.downloaded) {
      const bytes = file.finishedBytes + file.streamTotal
      totals.downloaded += 1
      totals.bytes += bytes
      out.write(
        `${chalk.green('✔')} ${label()}  ${chalk.gray(formatBytes(bytes))}\n`
      )
    } else if (finished) {
      totals.skipped += 1
      out.write(
        chalk.gray(
          `↷ ${file.index ? `${file.index}/${file.count}  ` : ''}${file.name}  already downloaded`
        ) + '\n'
      )
    } else if (file.downloaded) {
      out.write(`${chalk.red('✘')} ${label()}\n`)
    }
    file = null
  }

  function onFile(text) {
    endFile(false)
    const [estimate, index, count, playlistTitle, filename, ...name] =
      text.split(SEP)
    file = {
      estimate: toNumber(estimate),
      index: toNumber(index),
      count: toNumber(count) || '?',
      name: name.join(SEP),
      finishedBytes: 0,
      streamTotal: 0,
      formatId: null,
      fraction: 0,
      soFar: 0,
      speed: null,
      downloaded: false,
    }
    showHeader(playlistTitle, filename)
    if (out.isTTY) render()
  }

  function onProgress(text) {
    const [formatId, doneText, totalText, speedText] = text.split(SEP)
    const done = toNumber(doneText)
    const total = toNumber(totalText)
    if (!file || done === null || !total) return
    if (file.formatId && file.formatId !== formatId) {
      file.finishedBytes += file.streamTotal
    }
    file.formatId = formatId
    file.streamTotal = total
    file.downloaded = true
    file.speed = toNumber(speedText) || file.speed
    const soFar = file.finishedBytes + done
    file.soFar = soFar
    const fraction =
      soFar / Math.max(file.estimate || 0, file.finishedBytes + total)
    file.fraction = Math.max(file.fraction, Math.min(fraction, 1))
    render()
  }

  return {
    // Returns false for lines that are not ours, so they can be passed on.
    line(text) {
      if (text.startsWith(exports.FILE)) onFile(text.slice(exports.FILE.length))
      else if (text.startsWith(exports.PROGRESS))
        onProgress(text.slice(exports.PROGRESS.length))
      else if (text === exports.DONE) endFile(true)
      else return false
      return true
    },
    // Print a line of yt-dlp's own output (warnings, errors) above the bar.
    passThrough(text, stream = 'out') {
      clearActive()
      ;(stream === 'err' ? err : out).write(`${text}\n`)
      render()
    },
    // A note shown on a terminal until the first file starts.
    waiting(text) {
      if (!out.isTTY) return
      out.write(chalk.gray(text))
      waiting = true
    },
    end: () => endFile(false),
    hasFiles: () => totals.downloaded + totals.skipped > 0,
    summary({ failed = false } = {}) {
      const parts = [`${totals.downloaded} downloaded`]
      if (totals.skipped) parts.push(`${totals.skipped} skipped`)
      const took = formatDuration((now() - startedAt) / 1000)
      const title = failed
        ? chalk.red('✘ Finished with errors.')
        : chalk.green('✔ Done.')
      return `${title} ${parts.join(', ')}  ${chalk.gray(`(${formatBytes(totals.bytes)} in ${took})`)}`
    },
  }
}
