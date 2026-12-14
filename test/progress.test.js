const { test } = require('node:test')
const assert = require('node:assert/strict')
const chalk = require('chalk')
const progress = require('../lib/progress')

chalk.level = 0

const yp = (...fields) => `[yp] ${fields.join('\t')}`
const MB = 1024 * 1024

function fakeTerminal(columns = 100) {
  return {
    isTTY: true,
    columns,
    text: '',
    write(chunk) {
      this.text += chunk
    },
  }
}

// The text after the last redraw: what the terminal shows now.
function screen(out) {
  return out.text.split('\x1b[2K').pop()
}

test('shows size, speed and time left while a video downloads', () => {
  const out = fakeTerminal()
  const reporter = progress.createReporter({ out })
  reporter.line(
    yp('file', 20 * MB, 'NA', 'NA', 'NA', 'NA', 'My Video [abc123].mp4')
  )
  reporter.line(yp('progress', 137, 5 * MB, 18 * MB, 2 * MB))
  assert.equal(
    screen(out),
    '↓ My Video [abc123].mp4\n' +
      `  ${'█'.repeat(7)}${'░'.repeat(21)}   25%  5.0 / 20.0 MB  2.0 MB/s  ETA 0:08`
  )
})

test('one bar covers the video and audio streams and never goes back', () => {
  const out = fakeTerminal()
  const reporter = progress.createReporter({ out })
  reporter.line(
    yp('file', 'NA', 'NA', 'NA', 'NA', 'NA', 'My Video [abc123].mp4')
  )
  reporter.line(yp('progress', 137, 8 * MB, 8 * MB, MB))
  reporter.line(yp('progress', 140, MB, 2 * MB, MB))
  assert.match(screen(out), / {2}100% {2}9\.0 \/ 10\.0 MB/)
  reporter.line(yp('done'))
  assert.equal(screen(out), '✔ My Video [abc123].mp4  10.0 MB\n')
})

test('playlist videos get a number and long titles are cut to fit', () => {
  const out = fakeTerminal(60)
  const reporter = progress.createReporter({ out })
  reporter.line(
    yp(
      'file',
      'NA',
      3,
      12,
      'Course',
      '/dl/Course/x.mp4',
      '很長的中文標題'.repeat(5)
    )
  )
  reporter.line(yp('progress', 18, MB, 2 * MB, MB))
  const line = screen(out)
  assert.match(
    line,
    /^↓ 3\/12 {2}很長的中文標題.*… {2}█+░+ {3}50% {2}1\.0 MB\/s$/
  )
})

test('summary counts downloaded and skipped videos', () => {
  let now = 0
  const out = fakeTerminal()
  const reporter = progress.createReporter({ out, now: () => now })
  reporter.line(yp('file', 'NA', 1, 2, 'Course', '/dl/Course/x.mp4', 'One'))
  reporter.line(yp('progress', 18, MB, MB, MB))
  reporter.line(yp('done'))
  reporter.line(yp('file', 'NA', 2, 2, 'Course', '/dl/Course/x.mp4', 'Two'))
  reporter.line(yp('done'))
  now = 65000
  assert.equal(
    reporter.summary(),
    '✔ Done. 1 downloaded, 1 skipped  (1.0 MB in 1:05)'
  )
})

test('leaves lines that are not from yp to the caller', () => {
  const reporter = progress.createReporter({ out: fakeTerminal() })
  assert.equal(reporter.line('ERROR: Video unavailable'), false)
})
