# Bloodpack

Cross-platform React Native bundler, module resolver, dependency extractor, source transformer, incremental graph daemon, and HMR dev server written in pure [Blood](https://github.com/anomalyco/blood) (`v0.0.23+`, zero `unsafe`, zero C files).

Inspired by [Rattlepack](https://github.com/ananjaemin/rattlepack), built on Blood for:
- **Single-binary native core** (macOS arm64, Linux x86-64/arm64, Windows) with zero `unsafe`.
- **Executable verification** via Blood contracts (`requires`/`ensures`), `pkg/verify` model checking, and effect-isolated tests.
- **Native-first architecture** spanning module resolution, JS/TS/JSX/Flow dependency extraction, OS-native recursive watching (`FSEvents`/`inotify`/`ReadDirectoryChangesExW`), Unix-socket delta daemon, TypeScript/Flow/JSX/ESM transforms, bundle assembly, source maps, and HTTP/1.1 + RFC 6455 WebSocket HMR server.

## Workspace layout

- `pkg/graph` (`bp_graph`) — dense directed multigraph core (iterative DFS, Kosaraju SCC, reverse invalidation), checked bundle linker, watch byte-offset patch planner, and `pkg/verify` invariant proofs.
- `pkg/resolver` (`bp_resolver`) — Metro-compatible resolver (`exports`, `react-native`/`browser`/`main` maps, Expo `closest` mode), ordered JSON parser, `FileMap` directory snapshots, and binary disk-input verifier.
- `pkg/extract` (`bp_extract`, `caps: []`) — pure-Blood JS/TS/JSX/TSX/Flow static dependency & `require.context` scanner with lexical `require` shadowing and type-only import/export filtering.
- `pkg/watch` (`bp_watch`) — O(1)-root native recursive file watcher (`watch.Watch`), incremental graph/resolver `DaemonSession`, and exclusive-locked Unix-domain-socket delta IPC daemon.
- `pkg/hmr` (`bp_hmr`) — Metro-compatible HTTP/1.1 + RFC 6455 WebSocket HMR dev server (`/status`, `*.bundle`, `*.map`, `/hot`, `/rattle-hot`, `/message`, `/assets/*`, chunked `POST /symbolicate`) with strict `Host`/`Origin`/`Sec-Fetch-Site` security gates.
- `pkg/transform` (`bp_transform`, `caps: []`) — line-preserving TS/Flow type erasure, classic and automatic JSX, ESM to CommonJS lowering, `Platform.OS`/`__DEV__` folding, and React Fast Refresh registration.
- `pkg/bundle` (`bp_bundle`) — Metro module runtime and bundle assembly, hot module payloads, `require.context` modules, image and font assets with densities, Hermes bytecode, and a checksummed disk cache.
- `pkg/sourcemap` (`bp_sourcemap`, `caps: []`) — Source Map v3 with indexed sections, Hermes map composition, and React Native stack symbolication with code frames.
- `app` (`bloodpack`) — unified native CLI binary:
  - Phase 1 (Rattlepack native core wire-compatible): `resolve`, `batch`, `stream`, `observe`, `watch-stream`, `graph-core`, `link`, `check`
  - Phase 2 (native watcher, extractor, daemon, HMR server): `extract`, `watch`, `daemon serve|build|status|stop`, `serve`
  - Phase 3 (bundler): `bundle`, and real bundles, source maps and module updates in `serve`
  - Phase 4 (React Native development): `require.context` in bundles, Fast Refresh, and `HMRClient` on `/hot`

## Quick start (macOS)

```sh
export PATH="$HOME/.blood/bin:$PATH"
export SDKROOT="$(xcrun --sdk macosx --show-sdk-path)"
blood check
blood test --release
blood build --release bloodpack.main -o ./bloodpack
```

## Bundle an app

```sh
bloodpack bundle index.js --platform ios --prod \
  --out build/main.jsbundle --sourcemap-out build/main.jsbundle.map --assets-dest build
```

| Option | Meaning |
| --- | --- |
| `--platform ios\|android` | Target platform. Default `ios`. |
| `--dev`, `--prod` | Development or production bundle. Default `--dev`. |
| `--jsx classic\|automatic` | `React.createElement`, or the `react/jsx-runtime` functions. Default `classic`. |
| `--fast-refresh` | Registers the app's components with React Fast Refresh. Off by default, and without effect in `--prod`. |
| `--root DIR` | Project root, where a relative `ENTRY` starts. Default: the working directory. |
| `--out FILE` | Output file. Without it, the bundle goes to stdout. |
| `--sourcemap-out FILE` | Writes an indexed Source Map v3. |
| `--sourcemap-url URL` | `sourceMappingURL` of the bundle. Default: the file name of `--sourcemap-out`. |
| `--assets-dest DIR` | Copies assets as iOS files or Android resources. |
| `--hermes` | Writes Hermes bytecode to `--out`, and a map from the bytecode to the sources. |
| `--hermesc PATH` | Hermes compiler. Default: the one in the project's `node_modules`. |
| `--cache-dir DIR` | Keeps transforms and bytecode between runs. |

With `--out`, a JSON summary goes to stderr: `{"ok":true,"modules":11,"assets":1,"bytes":10388,"hermes":false,"ms":41}`. The exit status is 1 for a failed build and 2 for wrong arguments.

### `require.context`

```js
const pages = require.context('./pages', true, /\.tsx$/, 'lazy');
pages.keys();            // ['./about.tsx', './home.tsx']
await pages('./home.tsx');
```

| Mode | A call returns |
| --- | --- |
| `sync` (default) | The module. An unknown key throws `MODULE_NOT_FOUND`. |
| `eager` | A promise of the module's exports. |
| `lazy`, `lazy-once` | A promise of the module's namespace, where a CommonJS module is also the `default`. |

In the promise modes, an unknown key rejects with `MODULE_NOT_FOUND`. All densities of an image are one key: `only@2x.png` is `./only.png`. The arguments must be known at build time.

## Development server

```sh
bloodpack serve --root . --entry index.js --platform ios --port 8081
```

`serve` also takes `--host`, `--lan`, `--jsx`, `--cache-dir` and `--no-fast-refresh`. It builds the entry, watches the project and serves:

- `GET /index.bundle?platform=ios` and `GET /index.map?platform=ios`: the current development bundle and its map.
- `/hot`: updates for React Native's own `HMRClient`. It sends `register-entrypoints`, gets `bundle-registered`, and may send `log` and `log-opt-in`, which are accepted and not printed.
- `/hot?entry=...&revision=...` and `/rattle-hot`: the same updates for clients that name their revision.
- `POST /symbolicate`: stack frames in the original sources, with a code frame.
- `GET /assets/...`: images, fonts and media below the root.

An update has the modules that an edit added, changed or deleted. Module IDs last across edits, so an app can swap modules in place. A file that comes or goes below a `require.context` directory updates `keys()`. Build errors arrive on the same sockets, and clear once fixed.

Fast Refresh is on by default. It instruments the app's components and leaves `node_modules` alone. The app must install the refresh runtime as `__ReactRefresh`, which React Native does in development.

## Current limits

- `import()` and the `lazy` modes of `require.context` load later but do not split the bundle: all modules are in one file.
- `require.context().resolve` throws. Patterns cannot have backreferences, lookbehind, octal escapes, `\p{...}`, inline flags or the `v` flag.
- `serve` bundles one entry for one platform. `HMRClient` gets an error for any other bundle.
