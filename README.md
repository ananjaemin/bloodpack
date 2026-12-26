# Bloodpack

**A React Native bundler written in 100% pure [Blood](https://blood-lang.org).**

- **2.4 MB** single native executable — zero Node.js, zero Babel, zero SWC, zero C/C++ files, zero `unsafe`, zero `extern`
- **21.6× faster than Metro** on cold React Native 0.89.1 production builds (**184 ms** vs **3,979 ms** on Apple M1 Max)
- **Full end-to-end React Native 0.89.1 pipeline**: resolver (`tsconfig.json` `paths`/`extends`), TS/Flow/JSX/ESM→CJS transpiler, constant-branch DCE & compactor, `require.context`, React Fast Refresh, Source Map v3 + Hermes map composition, native FSEvents watcher, on-demand multi-platform HTTP/WebSocket HMR server, and diagnostic CLI (`doctor`, `trace`, `cycles`, `impact`)
- **320 / 320** workspace tests passing in release mode (including real `hermesc` bytecode compilation)

---

## Benchmarks (Real React Native 0.89.1)

Measured on **`@react-native-community/template@0.89.1`** (real React Native `0.89.1`, React 19, Hermes `260318099.0.9`, Metro `0.88.2`, Node `v24.22.1`, Apple M1 Max 10-core, macOS arm64). Every bundler produced a bundle that compiled cleanly with real `hermesc -O -g0 -emit-binary` and passed runtime `AppRegistry.registerComponent('HelloWorld', ...)` execution verification. All timings are **5-run interleaved medians**.

### Build Speed

| Scenario (RN 0.89.1 Prod, `index.js`) | Bloodpack (Pure Blood) | Rattlepack (Node + Rust/SWC) | Metro `0.88.2` | Speedup vs Metro |
|---|---:|---:|---:|---:|
| **iOS Cold Prod** *(one-shot, no cache)* | **184 ms** *(299 ms serial)* | — | — | **21.6×** *(vs Metro cold)* |
| **Android Cold Prod** *(one-shot, no cache)* | **175 ms** *(293 ms serial)* | — | — | **21.2×** *(vs Metro cold)* |
| **iOS Cold Prod** *(with disk cache write)* | **349 ms** | 683 ms | 3,979 ms | **11.4×** *(2.0× vs Rattlepack)* |
| **Android Cold Prod** *(with disk cache write)* | **329 ms** | 638 ms | 3,701 ms | **11.3×** *(1.9× vs Rattlepack)* |
| **iOS Warm Cached Prod** | **137 ms** | 79 ms | 500 ms | **3.6×** |
| **Android Warm Cached Prod** | **132 ms** | 76 ms | 478 ms | **3.6×** |
| **Live HMR Edit → WS `/hot` update** (`App.tsx`) | **148 ms** | — | — | Native FSEvents + WS |

### Binary & Output Footprint

| Metric (iOS / Android) | Bloodpack | Rattlepack | Metro `0.88.2` |
|---|---:|---:|---:|
| **Runtime Binary** | **2.4 MB** *(0 runtime deps)* | Node.js + SWC + Rust addon | Node.js + Babel + Metro |
| **Prod JS Size** | 2.06 MB / 2.07 MB | 727 KB / 731 KB | 812 KB / 816 KB |
| **Prod JS (gzip-9)** | 405 KB / 406 KB | 210 KB / 212 KB | 206 KB / 207 KB |
| **Hermes `.hbc` Bytecode** | 1.36 MB / 1.36 MB | 879 KB / 882 KB | 922 KB / 924 KB |
| **Runtime `AppRegistry` (`HelloWorld`)** | **PASS** | PASS | PASS |

> **Honest note on output size:** Bloodpack's pure-Blood minifier currently performs whitespace/comment compaction, constant-branch dead-code elimination (`__DEV__`, `Platform.OS`, `process.env.NODE_ENV`), and dead-branch dependency pruning (cutting RN 0.89.1 dev bundles from 4.69 MB / 607 modules down to 2.06 MB / 573 modules), but does **not** yet perform AST identifier mangling like Terser or SWC. Adding local identifier mangling is next on the roadmap.

Reproduce on your own machine with [`bench/rn89.mjs`](bench/rn89.mjs):

```sh
blood build app --release -o ./bloodpack
node bench/rn89.mjs --bin ./bloodpack --runs 5
```

---

## Architecture

Bloodpack is a 9-package Blood workspace designed around **strict algebraic capability boundaries**. All four core compiler/graph packages declare `caps: []` — enforced by the Blood compiler — so the bundler can safely fan out extraction, transpilation, and source map encoding across all CPU cores with `std.tasks.PoolTasks` (`par_map_dynamic`) while guaranteeing **byte-for-byte identical output** between parallel and serial runs.

```mermaid
flowchart LR
    CLI["app (bloodpack CLI)<br/>PoolTasks Wave BFS + .env + Diag"]
    RES["pkg/resolver<br/>Node/RN/Metro + tsconfig paths"]
    EXT["pkg/extract [caps: []]<br/>JS/TS/Flow import & context lexer"]
    TRN["pkg/transform [caps: []]<br/>TS/Flow/JSX/ESM + Fast Refresh + DCE"]
    BND["pkg/bundle<br/>Metro Prelude + Assets + NFA Context + hermesc"]
    MAP["pkg/sourcemap [caps: []]<br/>VLQ v3 + Hermes Compose + Symbolicate"]
    GRP["pkg/graph [caps: []]<br/>Kosaraju SCC + Reverse Invalidation"]
    WTC["pkg/watch<br/>Native FSEvents + Unix Socket Daemon"]
    HMR["pkg/hmr<br/>HTTP/1.1 + RFC 6455 WS /hot + On-Demand"]

    CLI --> RES
    CLI --> EXT
    CLI --> TRN
    CLI --> BND
    CLI --> MAP
    CLI --> GRP
    CLI --> WTC
    CLI --> HMR
    BND --> GRP
    HMR --> MAP
```

| Package | Namespace | Caps | What it implements |
|---|---|---|---|
| `pkg/graph` | `bp_graph` | `[]` | Kosaraju SCC cycle detection, deterministic DFS bundle ordering, reverse transitive invalidation |
| `pkg/extract` | `bp_extract` | `[]` | Single-pass lexer for static/dynamic `import`, `require`, `require.resolveWeak`, `require.context` |
| `pkg/sourcemap` | `bp_sourcemap` | `[]` | Base64-VLQ, Source Map v3 & indexed `sections`, Hermes bytecode map composition, `/symbolicate` + code frames |
| `pkg/transform` | `bp_transform` | `[]` | Line-preserving TypeScript, Flow (including `component(...)`, `interface {}`, `match`), JSX/TSX, ESM→Metro CJS, React Fast Refresh (`$RefreshReg$`/`$RefreshSig$`), `env_defines`, DCE & compactor |
| `pkg/resolver` | `bp_resolver` | `Fs` | Package `exports`/`imports`, platform extensions (`.ios.tsx`, `.native.js`), `tsconfig.json`/`jsconfig.json` (`paths`, `baseUrl`, `extends`, `${configDir}`, JSONC) |
| `pkg/bundle` | `bp_bundle` | `Fs, Process, Random` | Metro runtime prelude (`__d`/`__r`/`__s`/`__accept`), RN polyfills + `InitializeCore`, PNG/JPEG/GIF/BMP/WebP asset metadata & iOS/Android copy, ReDoS-safe Thompson NFA regex `require.context` builder, `DiskCache`, `hermesc` |
| `pkg/watch` | `bp_watch` | `Fs, Libc, Net` | O(1)-root native macOS `FSEvents` watcher + exclusive-locked Unix socket delta daemon |
| `pkg/hmr` | `bp_hmr` | `Fs, Net, Clock, Crypto` | Single-thread non-blocking HTTP/1.1 + RFC 6455 WebSocket server, standard RN `HMRClient` `/hot` protocol, `/symbolicate`, on-demand multi-platform serving, strict `Host`/`Origin`/`Sec-Fetch-Site` checks |
| `app` | `bloodpack` | `Host, Libc, Tasks` | Full CLI (`bundle`, `serve`, `doctor`, `trace`, `cycles`, `impact`, plus Rattlepack-compatible plumbing) |

---

## Quick Start

### Build from Source

Requires the [Blood](https://blood-lang.org) toolchain (`v0.0.23+`):

```sh
# macOS: ensure SDKROOT is set
export SDKROOT="$(xcrun --sdk macosx --show-sdk-path)"

# Typecheck and test the full workspace (320 tests)
blood check
blood test --release

# Build the standalone ~2.4 MB native binary
blood build app --release -o ./bloodpack
```

### Bundle a React Native App

```sh
# Production iOS bundle compiled directly to Hermes .hbc + composed Source Map v3
./bloodpack bundle index.js \
  --root /path/to/rn-app \
  --platform ios \
  --prod \
  --hermes \
  --out ./dist/main.jsbundle.hbc \
  --sourcemap-out ./dist/main.jsbundle.hbc.map \
  --assets-dest ./dist/assets

# Development bundle with React Fast Refresh and disk cache
./bloodpack bundle index.js \
  --root /path/to/rn-app \
  --platform android \
  --dev \
  --fast-refresh \
  --cache-dir ./.bloodpack-cache \
  --out ./dist/index.android.bundle
```

Supported `bundle` flags:
`--root DIR`, `--platform ios|android`, `--dev` / `--prod`, `--minify` / `--no-minify` (defaults to `!dev`), `--jsx classic|automatic`, `--fast-refresh`, `--no-polyfills`, `--no-parallel`, `--out FILE`, `--sourcemap-out FILE`, `--sourcemap-url URL`, `--assets-dest DIR`, `--hermes`, `--hermesc PATH`, `--cache-dir DIR`.

### Live Dev Server (On-Demand Multi-Platform + Fast Refresh)

```sh
./bloodpack serve --root /path/to/rn-app --entry index.js --port 8081
```

- Serves `/index.js.bundle?platform=ios` and `/index.js.bundle?platform=android` **on demand** from a single server instance
- Speaks standard React Native `HMRClient` WebSocket protocol on `/hot` (`register-entrypoints`, `bundle-registered`, `update-start` / `update` / `update-done`, `error`, RedBox dismissal) and `/rattle-hot`
- Serves `POST /symbolicate` with real source map lookup and code frames, `/status`, and `/assets/...`
- Automatically reloads `.env*` (`EXPO_PUBLIC_*`, `NODE_ENV`, `EXPO_OS`, `EXPO_ROUTER_APP_ROOT`) and `tsconfig.json` changes
- Flags: `--root DIR`, `--host ADDR`, `--lan`, `--port N`, `--entry FILE`, `--platform ios|android`, `--jsx classic|automatic`, `--no-fast-refresh`, `--no-polyfills`, `--no-parallel`, `--cache-dir DIR`.

### Built-in Diagnostics (Works Even When a Build Is Broken)

```sh
# Inspect project health: RN/Expo detection, tsconfig rules, .env keys (never values), hermesc, watcher
./bloodpack doctor /path/to/rn-app

# Find the shortest import chain from entry to any target file or package
./bloodpack trace index.js FlatList --root /path/to/rn-app --platform ios

# List all circular dependency cycles using Kosaraju SCC
./bloodpack cycles index.js --root /path/to/rn-app --platform ios

# Compute every module transitively impacted by editing one or more files
./bloodpack impact index.js App.tsx --root /path/to/rn-app --platform ios
```

All four diagnostic commands accept `--json` for CI and tooling integration.

### Low-Level Plumbing

Bloodpack also implements the wire-compatible native CLI commands from Rattlepack:
`resolve`, `batch`, `stream`, `observe`, `watch-stream`, `graph-core`, `link`, `check`, `extract`, `watch`, `daemon`.

---

## Current Limits & Roadmap

- **Identifier mangling**: Production builds compact whitespace, fold constants (`__DEV__`, `Platform.OS`, `NODE_ENV`), and prune dead `require()` branches, but do not mangle local variable names yet.
- **Babel/plugin transforms**: Custom Babel plugins (e.g., `react-native-reanimated` worklets, NativeWind) are not implemented yet.
- **OS backends**: Native filesystem watching (`pkg/watch`) uses macOS `FSEvents`; Linux (`inotify`) and Windows (`ReadDirectoryChangesW`) backends are planned.
- **Monorepo symlinks**: On-demand `serve` rejects entrypoints whose resolved realpath escapes `--root` by default.

## License

[MIT](LICENSE)
