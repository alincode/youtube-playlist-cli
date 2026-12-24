# Contributing

## Development

```sh
npm test          # offline tests (downloads use a stub yt-dlp)
npm run test:e2e  # real `yp` commands against the YouTube API, needs GOOGLE_API_KEY
npm run lint      # ESLint and Prettier
node cli.js -p PLy_eQQ6VGZFwHULlf-jY3HycTqY25kHty
```

## Release

Bump the version in `package.json` and `package-lock.json` with `npm version <version> --no-git-tag-version`, then create a GitHub release whose tag is that version with a `v` in front (for example `v2.2.0`). The `Publish` workflow checks that the tag matches `package.json`, runs lint and the tests, and publishes the package to npm with [trusted publishing](https://docs.npmjs.com/trusted-publishers).

A release marked as a pre-release is published under the `next` dist-tag, so `npm install -g youtube-playlist-cli` keeps installing the latest stable version. Install a pre-release with `npm install -g youtube-playlist-cli@next`.
