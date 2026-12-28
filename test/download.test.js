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

// A stand-in for yt-dlp that prints the arguments it was called with, then
// STUB_OUTPUT.
before(() => {
  stubDir = fs.mkdtempSync(path.join(os.tmpdir(), 'yp-stub-'))
  downloadDir = fs.mkdtempSync(path.join(os.tmpdir(), 'yp-dl-'))
  fs.writeFileSync(
    path.join(stubDir, 'yt-dlp'),
    '#!/bin/sh\nfor a in "$@"; do echo "ARG:$a"; done\n[ -n "$STUB_OUTPUT" ] && printf "%s\\n" "$STUB_OUTPUT"\n[ "$STUB_FAIL" = 1 ] && exit 2\nexit 0\n',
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

function progressArgs(nameTemplate) {
  return [
    '--quiet',
    '--progress',
    '--newline',
    '--print',
    `before_dl:[yp] file\t%(filesize,filesize_approx)s\t%(playlist_index)s\t%(n_entries,playlist_count)s\t%(playlist_title)s\t%(filename)s\t${nameTemplate}`,
    '--print',
    'after_move:[yp] done',
    '--progress-template',
    'download:[yp] progress\t%(info.format_id)s\t%(progress.downloaded_bytes)s\t%(progress.total_bytes,progress.total_bytes_estimate)s\t%(progress.speed)s',
  ]
}

// Builds the tab-separated lines that yt-dlp prints for yp.
const yp = (...fields) => `[yp] ${fields.join('\t')}`
const MB = 1024 * 1024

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
      ...progressArgs('%(title)s [%(id)s].%(ext)s'),
      '--',
      'https://www.youtube.com/watch?v=abc123',
    ])
    assert.match(stdout, /Done\. 0 downloaded/)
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
      ...progressArgs('%(title)s'),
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
  '-o overrides DOWNLOAD_FOLDER, and ~ means the home folder',
  { skip: isWindows },
  () => {
    const folder = runCli(['-D', 'abc123', '-o', '/tmp/videos']).ytArgs[1]
    assert.equal(folder, path.join('/tmp/videos', '%(title)s [%(id)s].%(ext)s'))
    const home = runCli(['-D', 'abc123', '-o', '~/videos']).ytArgs[1]
    assert.equal(
      home,
      path.join(os.homedir(), 'videos', '%(title)s [%(id)s].%(ext)s')
    )
  }
)

test(
  'yp runs every option in the order given, repeated ones too',
  { skip: isWindows },
  () => {
    const { status, ytArgs } = runCli(['-D', 'one', '-d', 'PL2', '-D', 'three'])
    assert.equal(status, 0)
    assert.deepEqual(
      ytArgs.filter((arg) => arg.startsWith('https://')),
      [
        'https://www.youtube.com/watch?v=one',
        'https://www.youtube.com/playlist?list=PL2',
        'https://www.youtube.com/watch?v=three',
      ]
    )
  }
)

test(
  'yp keeps going after an option fails, then exits with 1',
  { skip: isWindows },
  () => {
    const { status, stderr, ytArgs } = runCli(['-P', 'PL1', '-D', 'two'], {
      GOOGLE_API_KEY: '',
    })
    assert.equal(status, 1)
    assert.match(stderr, /GOOGLE_API_KEY is not set/)
    assert.equal(ytArgs.at(-1), 'https://www.youtube.com/watch?v=two')
  }
)

test(
  'exits with a non-zero code when yt-dlp fails',
  { skip: isWindows },
  () => {
    const { status, stderr } = runCli(['-D', 'abc123'], { STUB_FAIL: '1' })
    assert.equal(status, 1)
    assert.match(stderr, /yt-dlp exited with code 2/)
    assert.doesNotMatch(stderr, /ChildProcessError/)
  }
)

test(
  'yp -D shows the file name, its size and a summary',
  { skip: isWindows },
  () => {
    const { status, stdout } = runCli(['-D', 'abc123'], {
      STUB_OUTPUT: [
        'WARNING: passed through as is',
        yp('file', 21 * MB, 'NA', 'NA', 'NA', 'NA', 'My Video [abc123].mp4'),
        yp('progress', 137, 0, 19 * MB, 'NA'),
        yp('progress', 137, 19 * MB, 19 * MB, MB),
        yp('progress', 140, 0, 'NA', 'NA'),
        yp('progress', 140, 2 * MB, 2 * MB, MB),
        yp('done'),
      ].join('\n'),
    })
    assert.equal(status, 0)
    const lines = stdout.split('\n').filter((line) => !line.startsWith('ARG:'))
    const start = lines.indexOf('WARNING: passed through as is')
    assert.deepEqual(lines.slice(start, start + 3), [
      'WARNING: passed through as is',
      '✔ My Video [abc123].mp4  21.0 MB',
      '',
    ])
    assert.match(
      lines[start + 3],
      /^✔ Done\. 1 downloaded {2}\(21\.0 MB in \d+:\d\d\)$/
    )
  }
)

test(
  'yp -d numbers the videos and counts the ones already downloaded',
  { skip: isWindows },
  () => {
    const { status, stdout } = runCli(['-d', 'PLxyz'], {
      STUB_OUTPUT: [
        yp(
          'file',
          'NA',
          1,
          2,
          'Learning Solidity',
          '/dl/Learning Solidity/x.mp4',
          'The Basics'
        ),
        yp('progress', 18, 3 * MB, 3 * MB, MB),
        yp('done'),
        yp(
          'file',
          'NA',
          2,
          2,
          'Learning Solidity',
          '/dl/Learning Solidity/x.mp4',
          'Inheritance'
        ),
        yp('progress', 18, 'NA', 4 * MB, 'NA'),
        yp('done'),
      ].join('\n'),
    })
    assert.equal(status, 0)
    const lines = stdout.split('\n').filter((line) => !line.startsWith('ARG:'))
    const start = lines.indexOf(
      'Learning Solidity  2 videos → /dl/Learning Solidity'
    )
    assert.deepEqual(lines.slice(start, start + 6), [
      'Learning Solidity  2 videos → /dl/Learning Solidity',
      '',
      '✔ 1/2  The Basics  3.0 MB',
      '↷ 2/2  Inheritance  already downloaded',
      '',
      lines[start + 5],
    ])
    assert.match(lines[start + 5], /^✔ Done\. 1 downloaded, 1 skipped /)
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

test(
  'yp -d still prints the summary when one video fails',
  { skip: isWindows },
  () => {
    const { status, stdout } = runCli(['-d', 'PL1'], {
      STUB_FAIL: '1',
      STUB_OUTPUT: [
        yp('file', 'NA', 1, 2, 'Course', '/dl/Course/one.mp4', 'One'),
        yp('progress', 18, MB, MB, MB),
        yp('done'),
      ].join('\n'),
    })
    assert.equal(status, 1)
    assert.match(stdout, /✘ Finished with errors\. 1 downloaded/)
  }
)

test(
  'yp -D and -d accept a YouTube address in place of an ID',
  { skip: isWindows },
  () => {
    const { status, ytArgs } = runCli([
      '-D',
      'https://youtu.be/ZEH30xL2vg4',
      '-d',
      'https://www.youtube.com/playlist?list=PLxyz',
    ])
    assert.equal(status, 0)
    assert.deepEqual(
      ytArgs.filter((arg) => arg.startsWith('https://')),
      [
        'https://www.youtube.com/watch?v=ZEH30xL2vg4',
        'https://www.youtube.com/playlist?list=PLxyz',
      ]
    )
  }
)

test(
  'yp skips an address without an ID, runs the rest and exits with 1',
  { skip: isWindows },
  () => {
    const { status, stderr, ytArgs } = runCli([
      '-D',
      'https://www.youtube.com/@alincode',
      '-D',
      'two',
    ])
    assert.equal(status, 1)
    assert.match(stderr, /No video ID found in https:\/\/www\.youtube/)
    assert.deepEqual(
      ytArgs.filter((arg) => arg.startsWith('https://')),
      ['https://www.youtube.com/watch?v=two']
    )
  }
)
