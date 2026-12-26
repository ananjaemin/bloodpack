# Bloodpack

Cross-platform React Native bundler, module resolver, dependency extractor, incremental graph daemon, and HMR dev server written in pure [Blood](https://github.com/anomalyco/blood) (`v0.0.23+`, zero `unsafe`, zero C files).

Inspired by [Rattlepack](https://github.com/ananjaemin/rattlepack), built on Blood for:
- **Single-binary native core** (macOS arm64, Linux x86-64/arm64, Windows) with zero `unsafe`.
- **Executable verification** via Blood contracts (`requires`/`ensures`), `pkg/verify` model checking, and effect-isolated tests.
- **Native-first architecture** spanning module resolution, JS/TS/JSX/Flow dependency extraction, OS-native recursive watching (`FSEvents`/`inotify`/`ReadDirectoryChangesExW`), Unix-socket delta daemon, and HTTP/1.1 + RFC 6455 WebSocket HMR server.

## Workspace layout

- `pkg/graph` (`bp_graph`) — dense directed multigraph core (iterative DFS, Kosaraju SCC, reverse invalidation), checked bundle linker, watch byte-offset patch planner, and `pkg/verify` invariant proofs.
- `pkg/resolver` (`bp_resolver`) — Metro-compatible resolver (`exports`, `react-native`/`browser`/`main` maps, Expo `closest` mode), ordered JSON parser, `FileMap` directory snapshots, and binary disk-input verifier.
- `pkg/extract` (`bp_extract`, `caps: []`) — pure-Blood JS/TS/JSX/TSX/Flow static dependency & `require.context` scanner with lexical `require` shadowing and type-only import/export filtering.
- `pkg/watch` (`bp_watch`) — O(1)-root native recursive file watcher (`watch.Watch`), incremental graph/resolver `DaemonSession`, and exclusive-locked Unix-domain-socket delta IPC daemon.
- `pkg/hmr` (`bp_hmr`) — Metro-compatible HTTP/1.1 + RFC 6455 WebSocket HMR dev server (`/status`, `*.bundle`, `*.map`, `/hot`, `/rattle-hot`, `/message`, `/assets/*`, chunked `POST /symbolicate`) with strict `Host`/`Origin`/`Sec-Fetch-Site` security gates.
- `app` (`bloodpack`) — unified native CLI binary:
  - Phase 1 (Rattlepack native core wire-compatible): `resolve`, `batch`, `stream`, `observe`, `watch-stream`, `graph-core`, `link`, `check`
  - Phase 2 (native watcher, extractor, daemon, HMR server): `extract`, `watch`, `daemon serve|build|status|stop`, `serve`

## Quick start (macOS)

```sh
export PATH="$HOME/.blood/bin:$PATH"
export SDKROOT="$(xcrun --sdk macosx --show-sdk-path)"
blood check
blood test --release
blood build --release bloodpack.main -o ./bloodpack
```
