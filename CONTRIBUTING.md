# Contributing to Bloodpack

Thanks for your interest in contributing to Bloodpack!

## Core Invariants

Every pull request must preserve Bloodpack's foundational design rules:

1. **100% Pure Blood** — No C/C++/Rust/Obj-C source files, no `unsafe`, and no `extern` FFI declarations in `app/` or `pkg/`.
2. **Strict Capability Boundaries** — Pure computation packages (`pkg/graph`, `pkg/extract`, `pkg/sourcemap`, `pkg/transform`) must keep `caps: []` in their `package.blood` manifests.
3. **Deterministic Output** — Parallel builds (`std.tasks.PoolTasks`) and serial builds (`--no-parallel`) must produce byte-for-byte identical bundle JavaScript and source maps.
4. **Honest Verification** — Every bug fix or syntax addition should include a regression test in the owning package.

## Local Development

### Prerequisites

- Blood toolchain (`v0.0.23+`) on `PATH`
- On macOS: Xcode Command Line Tools (`SDKROOT="$(xcrun --sdk macosx --show-sdk-path)"`)

### Build & Test

```sh
# Typecheck the entire 9-package workspace
blood check

# Run the full test suite in release mode
blood test --release

# Run with a real Hermes compiler (enables the end-to-end Hermes bytecode test)
BP_TEST_HERMESC=/path/to/hermesc blood test --release

# Lint workspace packages
blood lint app pkg/bundle pkg/extract pkg/graph pkg/hmr pkg/resolver pkg/sourcemap pkg/transform pkg/watch

# Build the standalone release binary (~2.3 MB)
blood build app --release --opt 3 --lto thin -o ./bloodpack
```

### Benchmark Reproduction

See [`bench/rn89.mjs`](bench/rn89.mjs) to reproduce the React Native 0.89.1 head-to-head benchmark against Metro on your own machine:

```sh
node bench/rn89.mjs --bin ./bloodpack --runs 5
```

## Workspace Layout

| Package | Namespace | Capabilities | Responsibility |
|---|---|---|---|
| `pkg/graph` | `bp_graph` | `caps: []` | Kosaraju SCC cycle analysis, reverse invalidation, bundle ordering |
| `pkg/extract` | `bp_extract` | `caps: []` | Fast lexical import/require/dynamic/`require.context` extractor |
| `pkg/sourcemap` | `bp_sourcemap` | `caps: []` | VLQ Source Map v3, indexed sections, Hermes map composition, symbolication |
| `pkg/transform` | `bp_transform` | `caps: []` | TS/Flow/JSX/ESM→Metro CJS transpiler, Fast Refresh, DCE & compactor |
| `pkg/resolver` | `bp_resolver` | Fs | Node/RN/Metro resolution, `exports`, platform extensions, `tsconfig.json` `paths`/`extends` |
| `pkg/bundle` | `bp_bundle` | Fs, Process, Random | Metro prelude, assets, `require.context` NFA regex virtual modules, DiskCache, `hermesc` |
| `pkg/watch` | `bp_watch` | Fs, Libc, Net | Native macOS FSEvents watcher + Unix socket delta daemon |
| `pkg/hmr` | `bp_hmr` | Fs, Net, Clock, Crypto | HTTP/1.1 + RFC 6455 WebSocket HMR server, RN `HMRClient` `/hot`, `/symbolicate`, on-demand multi-platform serving |
| `app` | `bloodpack` | Host, Libc, Tasks | CLI (`bundle`, `serve`, `doctor`, `trace`, `cycles`, `impact`, plumbing) + `PoolTasks` parallel pipeline |
