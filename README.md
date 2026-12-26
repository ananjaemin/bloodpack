# Bloodpack

Cross-platform React Native bundler, module resolver, dependency graph engine, and HMR dev server written in [Blood](https://github.com/anomalyco/blood).

Inspired by [Rattlepack](https://github.com/ananjaemin/rattlepack), rebuilt on Blood (`v0.0.23+`) for:
- **Cross-platform native binaries** (macOS arm64, Linux x86-64/arm64, experimental Windows) with zero `unsafe`.
- **Executable verification** via Blood contracts (`requires`/`ensures`), `pkg/verify` model checking, and `provide { std.sys.MemFs }` effect isolation.
- **Native-first expansion** from Resolver/Graph/Linker into `pkg/watch` daemon and `pkg/http` WebSocket HMR server.

## Workspace layout

- `pkg/graph` (`bp_graph`) — dense directed multigraph core (iterative DFS, Kosaraju SCC, reverse invalidation), checked bundle linker, watch byte-offset patch planner, and `pkg/verify` invariant checks.
- `pkg/resolver` (`bp_resolver`) — Metro-compatible resolver (`exports`, `react-native`/`browser`/`main` maps, Expo `closest` mode), ordered JSON parser, `FileMap` directory snapshots, and binary disk-input verification.
- `app` (`bloodpack`) — native CLI binary wire-compatible with Rattlepack's native core commands (`resolve`, `batch`, `stream`, `observe`, `watch-stream`, `graph-core`, `link`, `check`).

## Quick start (macOS)

```sh
export PATH="$HOME/.blood/bin:$PATH"
export SDKROOT="$(xcrun --sdk macosx --show-sdk-path)"
blood check
blood test --release
blood build --release bloodpack.main -o ./bloodpack
```
