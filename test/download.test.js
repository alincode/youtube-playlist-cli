const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const CLI = path.join(__dirname, '..', 'cli.js')
const FFMPEG = require('ffmpeg-static')
const isWindows = process.platform === 'win32'

let stubDir
let downloadDir

// A stand-in for yt-dlp that prints the arguments it was called with.
before(() => {
  stubDir = fs.mkdtempSync(path.join(os.tmpdir(), 'yp-stub-'))
  downloadDir = fs.mkdtempSync(path.join(os.tmpdir(), 'yp-dl-'))
  fs.writeFileSync(
    path.join(stubDir, 'yt-dlp'),
    '#!/bin/sh\nfor a in "$@"; do echo "ARG:$a"; done\n[ "$STUB_FAIL" = 1 ] && exit 2\nexit 0\n',
    { mode: 0o755 }
  )
})

after(() => {
  fs.rmSync(stubDir, { recursive: true, force: true })
  fs.rmSync(downloadDir, { recursive: true, force: true })
})

function runCli(args, env = {}) {
  const result = spawnSync(process.execPath, [CLI, ...args], {
    encoding: 'utf8',
    env: {
      ...process.env,
      YOUTUBE_DL_DIR: stubDir,
      DOWNLOAD_FOLDER: downloadDir,
      ...env,
    },
  })
  const ytArgs = result.stdout
    .split('\n')
    .filter((line) => line.startsWith('ARG:'))
    .map((line) => line.slice(4))
  return { ...result, ytArgs }
}

test(
  'yp -D downloads one video into DOWNLOAD_FOLDER',
  { skip: isWindows },
  () => {
    const { status, ytArgs, stdout } = runCli(['-D', 'abc123'])
    assert.equal(status, 0)
    assert.deepEqual(ytArgs, [
      '--output',
      path.join(downloadDir, '%(title)s [%(id)s].%(ext)s'),
      '--ffmpeg-location',
      FFMPEG,
      '--format-sort',
      'vcodec:h264,res,acodec:aac',
      '--merge-output-format',
      'mp4',
      '--js-runtimes',
      `node:${process.execPath}`,
      '--',
      'https://www.youtube.com/watch?v=abc123',
    ])
    assert.match(stdout, /Download is done/)
  }
)

test(
  'yp -d downloads a playlist into a folder named after it',
  { skip: isWindows },
  () => {
    const { status, ytArgs } = runCli(['-d', 'PLxyz'])
    assert.equal(status, 0)
    assert.deepEqual(ytArgs, [
      '--output',
      path.join(
        downloadDir,
        '%(playlist_title)s/%(playlist_index)03d - %(title)s [%(id)s].%(ext)s'
      ),
      '--ffmpeg-location',
      FFMPEG,
      '--format-sort',
      'vcodec:h264,res,acodec:aac',
      '--merge-output-format',
      'mp4',
      '--js-runtimes',
      `node:${process.execPath}`,
      '--',
      'https://www.youtube.com/playlist?list=PLxyz',
    ])
  }
)

test(
  'falls back to the current folder when DOWNLOAD_FOLDER is unset',
  { skip: isWindows },
  () => {
    const { ytArgs } = runCli(['-D', 'abc123'], { DOWNLOAD_FOLDER: '' })
    assert.equal(
      ytArgs[1],
      path.join(process.cwd(), '%(title)s [%(id)s].%(ext)s')
    )
  }
)

test(
  'exits with a non-zero code when yt-dlp fails',
  { skip: isWindows },
  () => {
    const { status } = runCli(['-D', 'abc123'], { STUB_FAIL: '1' })
    assert.equal(status, 1)
  }
)

test('yp -u runs yt-dlp --update', { skip: isWindows }, () => {
  const { status, ytArgs, stdout } = runCli(['-u'])
  assert.equal(status, 0)
  assert.deepEqual(ytArgs, ['--update'])
  assert.match(stdout, /yt-dlp is up to date/)
})

test(
  'yp --update exits with the yt-dlp exit code on failure',
  { skip: isWindows },
  () => {
    const { status } = runCli(['--update'], { STUB_FAIL: '1' })
    assert.equal(status, 2)
  }
)

test(
  'yp --update fails clearly when yt-dlp is missing',
  { skip: isWindows },
  () => {
    const { status, stdout } = runCli(['--update'], {
      YOUTUBE_DL_DIR: path.join(stubDir, 'missing'),
    })
    assert.equal(status, 1)
    assert.match(stdout, /Cannot run yt-dlp/)
  }
)

test(
  'npm install puts a working yt-dlp binary in place',
  {
    skip: process.env.YOUTUBE_DL_SKIP_DOWNLOAD
      ? 'yt-dlp download skipped'
      : false,
  },
  () => {
    const { YOUTUBE_DL_PATH } = require('youtube-dl-exec').constants
    const { status, stdout } = spawnSync(YOUTUBE_DL_PATH, ['--version'], {
      encoding: 'utf8',
    })
    assert.equal(status, 0)
    assert.match(stdout.trim(), /^\d{4}\.\d{2}\.\d{2}/)
  }
)

test('npm install puts a working ffmpeg binary in place', () => {
  const { status, stdout } = spawnSync(FFMPEG, ['-version'], {
    encoding: 'utf8',
  })
  assert.equal(status, 0)
  assert.match(stdout, /^ffmpeg version/)
})
