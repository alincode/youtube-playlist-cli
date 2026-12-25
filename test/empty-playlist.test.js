const { test } = require('node:test')
const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const CLI = path.join(__dirname, '..', 'cli.js')
const FAKE_FETCH = `globalThis.fetch = async (url) => {
  const items = String(url).includes('/playlists?')
    ? [{ snippet: { title: 'Empty one' } }]
    : []
  return Response.json({ pageInfo: { totalResults: 0 }, items })
}`

test('yp does not print "null" as the channel of an empty playlist', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'yp-empty-'))
  const fakeFetch = path.join(dir, 'fake-fetch.js')
  fs.writeFileSync(fakeFetch, FAKE_FETCH)
  try {
    const { status, stdout } = spawnSync(
      process.execPath,
      ['-r', fakeFetch, CLI, '-P', 'PL1', '-p', 'PL1'],
      {
        cwd: dir,
        encoding: 'utf8',
        env: { ...process.env, GOOGLE_API_KEY: 'test-key' },
      }
    )
    assert.equal(status, 0)
    assert.match(stdout, /^### Empty one$/m)
    const markdown = fs.readFileSync(path.join(dir, 'playlist-PL1.md'), 'utf8')
    assert.doesNotMatch(markdown, /null|created by/)
    assert.match(markdown, /#### \[Empty one\]/)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
