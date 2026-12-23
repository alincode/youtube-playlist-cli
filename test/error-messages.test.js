const { test } = require('node:test')
const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const CLI = path.join(__dirname, '..', 'cli.js')
const GETTING_STARTED =
  'https://developers.google.com/youtube/v3/getting-started'

// Run `yp` with a `fetch` that runs `fetchBody` instead of calling YouTube.
function runCli(args, { apiKey = 'test-key', fetchBody = '' } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'yp-err-'))
  const fakeFetch = path.join(dir, 'fake-fetch.js')
  fs.writeFileSync(fakeFetch, `globalThis.fetch = async () => {${fetchBody}}`)
  try {
    return spawnSync(process.execPath, ['-r', fakeFetch, CLI, ...args], {
      cwd: dir,
      encoding: 'utf8',
      env: { ...process.env, GOOGLE_API_KEY: apiKey },
    })
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

const apiError = (status, message) =>
  `return new Response(${JSON.stringify(JSON.stringify({ error: { message } }))}, { status: ${status} })`

for (const option of ['-P', '-C']) {
  test(`yp ${option} without an API key says so and exits with 1`, () => {
    const { status, stdout, stderr } = runCli([option, 'x'], { apiKey: '' })
    assert.equal(status, 1)
    assert.equal(stdout.trim(), '')
    assert.equal(
      stderr,
      `✖ GOOGLE_API_KEY is not set.\n  Get a key at ${GETTING_STARTED} and set it as an environment variable.\n`
    )
  })
}

const failures = [
  [
    'a rejected API key',
    apiError(400, 'API key not valid. Please pass a valid API key.'),
    '✖ Google rejected the API key.\n  Check the value of GOOGLE_API_KEY.\n',
  ],
  [
    'a used-up quota',
    apiError(
      403,
      'The request cannot be completed because you have exceeded your <a href="/youtube/v3/getting-started#quota">quota</a>.'
    ),
    '✖ The API key has used up its YouTube API quota.\n  The daily quota resets at midnight Pacific Time.\n',
  ],
  [
    'an unknown playlist',
    apiError(404, 'The playlist cannot be found.'),
    '✖ Playlist not found.\n  Check the playlist ID.\n',
  ],
  [
    'no network',
    "throw new TypeError('fetch failed', { cause: { code: 'ENOTFOUND' } })",
    '✖ Cannot reach the YouTube API (ENOTFOUND).\n  Check your internet connection.\n',
  ],
  [
    'any other API error',
    apiError(500, 'Backend error'),
    '✖ Request failed with status code 500: Backend error\n',
  ],
]

for (const [name, fetchBody, expected] of failures) {
  test(`yp -P explains ${name}`, () => {
    const { status, stderr } = runCli(['-P', 'x'], { fetchBody })
    assert.equal(status, 1)
    assert.equal(stderr, expected)
  })
}
