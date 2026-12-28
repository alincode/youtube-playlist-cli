const ADDRESS = /:\/\/|^([\w-]+\.)*(youtube\.com|youtu\.be)\//i
const YOUTUBE_HOST = /^([\w-]+\.)*(youtube\.com|youtu\.be)$/

const finders = {
  video: ({ hostname, pathname, searchParams }) =>
    hostname.endsWith('youtu.be')
      ? pathname.split('/')[1]
      : (searchParams.get('v') ??
        pathname.match(/^\/(?:shorts|live|embed)\/([^/]+)/)?.[1]),
  playlist: ({ searchParams }) => searchParams.get('list'),
  channel: ({ pathname }) => pathname.match(/^\/channel\/([^/]+)/)?.[1],
}

function parseUrl(address) {
  try {
    return new URL(address.includes('://') ? address : `https://${address}`)
  } catch {
    return null
  }
}

module.exports = function youtubeId(kind, input) {
  const text = input.trim()
  if (!ADDRESS.test(text)) return text
  const url = parseUrl(text)
  if (!url || !YOUTUBE_HOST.test(url.hostname)) return null
  return finders[kind](url) || null
}
