# Bloodpack

**A React Native bundler written in 100% pure [Blood](https://blood-lang.org).**

- **2.4 MB** single native executable (`--opt 3 --lto thin`) — zero Node.js, zero Babel, zero SWC, zero C/C++ files in `app/` & `pkg/`, zero `unsafe`, zero `extern`
- **68.4 ms** cold no-cache & **7.5 ms** verified warm cached production bundle on React Native 0.89.1 HelloWorld; **108 ms** cold / **8.9 ms** warm on Facebook RNTester (~778 modules + 45 asset families); **162 ms** cold / **12.0 ms** warm on Expo 58 + Expo Router (1,570–1,675 modules) — **31×–114× faster than Metro** and **7.5×–29× faster than Rattlepack** (Apple M1 Max, 5-run medians)
- **36.1 ms** live HMR edit → WebSocket `/hot` Fast Refresh update on real React Native 0.89.1 (`App.tsx`, native FSEvents + incremental rebuild)
- **Full end-to-end React Native & Expo pipeline**: resolver (`tsconfig.json` `paths`/`extends`, density-only `@2x`/`@3x` assets, optional `try { require(...) } catch`), TS/Flow/JSX/ESM→CJS transpiler, short-circuit boolean DCE, pure-Blood local identifier mangler, `require.context`, React Fast Refresh, Source Map v3 + Hermes map composition, verified single-file binary snapshot cache, native FSEvents watcher, on-demand multi-platform HTTP/WebSocket HMR server, and diagnostic CLI (`doctor`, `trace`, `cycles`, `impact`)
- **366 / 366** workspace tests passing in release mode (including real `hermesc` bytecode compilation) + **12 / 12** unmodified real-app bundles (`HelloWorld`, `RNTesterApp`, Expo 58 `main` across iOS & Android prod/dev) verified with `hermesc` and Node VM `AppRegistry` registration

---

## Benchmarks (3 Real Unmodified Apps)

Measured on **Apple M1 Max (10-core, macOS arm64)**, Node `v24.22.1`, Metro `0.88.2`, real `hermesc -O -g0 -emit-binary`. All timings are **5-run medians** run sequentially with zero competing load. Every bundle produced by every tool compiled cleanly with `hermesc` (exit 0), and all 12 Bloodpack prod/dev bundles passed Node VM runtime `AppRegistry` registration (`HelloWorld`, `RNTesterApp`, `main`) with zero fatal errors.

### 1. HelloWorld (`@react-native-community/template@0.89.1`, ~512 prod modules)

| Metric (iOS / Android) | Bloodpack (Pure Blood) | Rattlepack (Node + Rust/SWC) | Metro `0.88.2` | Bloodpack Speedup |
|---|---:|---:|---:|---:|
| **Cold Prod** *(no cache)* | **68.4 / 69.6 ms** | — | — | — |
| **Cold Prod** *(cached)* | **77.3 / 75.3 ms** | 579.1 / 586.3 ms | 2,819.9 / 2,825.1 ms | **36×–38×** vs Metro · **7.5×–7.8×** vs Rattlepack |
| **Warm Cached Prod** | **7.5 / 7.3 ms** | 78.5 / 82.8 ms | 856.1 / 793.5 ms | **109×–114×** vs Metro · **10.5×–11.3×** vs Rattlepack |
| **1-File Edit Cached** (`App.tsx`) | **37.5 / 37.2 ms** | 139.8 / 139.6 ms | — | **3.7×–3.8×** vs Rattlepack |
| **Live HMR** (`App.tsx` → WS `/hot`) | **36.1 ms** *(29.7–45.4 ms)* | — | — | Native FSEvents + incremental rebuild |
| **Prod JS / gzip-9** | **1.27 MB / 257 KB** (iOS) | 727 KB / 210 KB | 1.73 MB / 295 KB | **26% smaller JS** than Metro |
| **Hermes `.hbc`** | **970 / 974 KB** | 879 / 882 KB | 934 / 937 KB | Within 4% of Metro |

### 2. Facebook RNTester (RN `0.89.1`, 778 iOS / 776 Android modules + 45 asset families)

| Metric (iOS / Android) | Bloodpack (Pure Blood) | Rattlepack (Node + Rust/SWC) | Metro `0.88.2` | Bloodpack Speedup |
|---|---:|---:|---:|---:|
| **Cold Prod** *(no cache)* | **97.6 / 96.2 ms** | — | — | — |
| **Cold Prod** *(cached)* | **108.0 / 107.4 ms** | 882.4 / 958.1 ms | 3,400.2 / 3,485.4 ms | **31.5×–32.5×** vs Metro · **8.2×–8.9×** vs Rattlepack |
| **Warm Cached Prod** | **8.9 / 8.8 ms** | 85.9 / 89.9 ms | 886.3 / 856.4 ms | **97×–100×** vs Metro · **9.7×–10.2×** vs Rattlepack |
| **1-File Edit Cached** (`RNTesterAppShared.js`) | **58.1 / 59.3 ms** | 198.1 / 196.1 ms | — | **3.3×–3.4×** vs Rattlepack |
| **Prod JS / gzip-9** | **2.24 MB / 448 KB** (iOS) | 1.48 MB / 382 KB | 3.27 MB / 506 KB | **31% smaller JS** than Metro |
| **Hermes `.hbc`** | **1.77 / 1.78 MB** | 1.66 / 1.65 MB | 1.73 / 1.73 MB | Within 3% of Metro |

### 3. Expo 58 + Expo Router (`expo-template-default@58.0.41`, 1,570 iOS / 1,675 Android modules + 20–23 assets)

| Metric (iOS / Android) | Bloodpack (Pure Blood) | Rattlepack (standalone) | Expo Metro (`export:embed`) | Bloodpack Speedup |
|---|---:|---:|---:|---:|
| **Cold Prod** *(no cache)* | **147.3 / 157.0 ms** | — | — | — |
| **Cold Prod** *(cached)* | **161.8 / 175.1 ms** | 2,366.8 / 2,349.8 ms | 12,398.6 / 12,496.3 ms | **71×–77×** vs Expo Metro · **13.4×–14.6×** vs Rattlepack |
| **Warm Cached Prod** | **12.0 / 12.4 ms** | 289.1 / 360.1 ms | 1,318.3 / 1,391.9 ms | **110×–112×** vs Expo Metro · **24×–29×** vs Rattlepack |
| **1-File Edit Cached** (`src/app/index.tsx`) | **100.7 / 114.0 ms** | 633.3 / 693.2 ms | — | **6.1×–6.3×** vs Rattlepack |
| **Prod JS / gzip-9** | **3.17 MB / 627 KB** (iOS) | 2.23 MB / 604 KB | 2.46 MB / 573 KB | Routes (`_layout`, `explore`, `index`) via `require.context` |
| **Hermes `.hbc`** | **2.58 / 2.79 MB** | 2.84 / 3.03 MB | 2.99 / 3.19 MB | **13%–14% smaller `.hbc` than Metro** · **8%–9% smaller than Rattlepack** |

> **Honest methodology notes:**
> - All Bloodpack and Rattlepack Expo 58 runs use standalone JS/TS/Flow transforms without custom Babel plugins (`react-native-reanimated` worklets require Babel on device; see *Current Limits*).
> - `expo export:embed` also generates Expo Router's static route manifest alongside Metro, which contributes to its cold time.
> - Bloodpack's pure-Blood minifier combines whitespace/comment compaction, short-circuit boolean & constant-branch DCE (`__DEV__`, `Platform.OS`, `process.env.NODE_ENV`), dead-branch dependency pruning, and conservative module-level local identifier mangling (~11% JS reduction at ~3 ms overhead). Because Hermes bytecode already strips local variable names, `.hbc` size is driven primarily by dead-code elimination rather than identifier length.

Reproduce HelloWorld benchmarks on your own machine with [`bench/rn89.mjs`](bench/rn89.mjs):

```sh
blood build app --release --opt 3 --lto thin -o ./bloodpack
node bench/rn89.mjs --bin ./bloodpack --runs 5
```

---

## Architecture

Bloodpack is a 9-package Blood workspace designed around **strict algebraic capability boundaries**. All four core compiler/graph packages declare `caps: []` — enforced by the Blood compiler — so the bundler can safely fan out extraction, transpilation, and source map encoding across all CPU cores with `std.tasks.PoolTasks` (`par_map_dynamic`) while guaranteeing **byte-for-byte identical output** between parallel and serial runs.

```mermaid
flowchart LR
    CLI["app (bloodpack CLI)<br/>PoolTasks Wave BFS + .env + Diag"]
    RES["pkg/resolver<br/>Node/RN/Metro + tsconfig paths"]
    EXT["pkg/extract [caps: []]<br/>JS/TS/Flow import, optional & context lexer"]
    TRN["pkg/transform [caps: []]<br/>TS/Flow/JSX/ESM + Fast Refresh + DCE + Mangle"]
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
| `pkg/extract` | `bp_extract` | `[]` | Single-pass lexer for static/dynamic `import`, `require`, `try/catch` optional `require`, `require.resolveWeak`, `require.context` |
| `pkg/sourcemap` | `bp_sourcemap` | `[]` | Base64-VLQ, Source Map v3 & indexed `sections`, Hermes bytecode map composition, `/symbolicate` + code frames |
| `pkg/transform` | `bp_transform` | `[]` | Line-preserving TypeScript (`satisfies`, instantiation expressions, angle-bracket casts, `readonly #field`), Flow (`component(...)`, `interface {}`, `match`, chained class-field arrow types), JSX/TSX, ESM→Metro CJS, React Fast Refresh (`$RefreshReg$`/`$RefreshSig$`), `env_defines`, short-circuit DCE, compactor & pure-Blood local identifier mangler |
| `pkg/resolver` | `bp_resolver` | `Fs` | Package `exports`/`imports`, platform extensions (`.ios.tsx`, `.native.js`), `tsconfig.json`/`jsconfig.json` (`paths`, `baseUrl`, `extends`, `${configDir}`, JSONC) |
| `pkg/bundle` | `bp_bundle` | `Fs, Process, Random` | Metro runtime prelude (`__d`/`__r`/`__s`/`__accept`), RN polyfills + `InitializeCore`, density-only (`@2x`/`@3x`) & multi-scale asset metadata + iOS/Android copy, ReDoS-safe Thompson NFA regex `require.context` builder, `DiskCache`, `hermesc` |
| `pkg/watch` | `bp_watch` | `Fs, Libc, Net` | O(1)-root native macOS `FSEvents` watcher + exclusive-locked Unix socket delta daemon |
| `pkg/hmr` | `bp_hmr` | `Fs, Net, Clock, Crypto` | Single-thread non-blocking HTTP/1.1 + RFC 6455 WebSocket server, standard RN `HMRClient` `/hot` protocol, `/symbolicate`, on-demand multi-platform serving, strict `Host`/`Origin`/`Sec-Fetch-Site` checks |
| `app` | `bloodpack` | `Host, Libc, Tasks` | Full CLI (`bundle`, `serve`, `doctor`, `trace`, `cycles`, `impact`, plus Rattlepack-compatible plumbing), verified binary snapshot + module disk cache |

---

## Quick Start

### Build from Source

Requires the [Blood](https://blood-lang.org) toolchain (`v0.0.23+`):

```sh
# macOS: ensure SDKROOT is set
export SDKROOT="$(xcrun --sdk macosx --show-sdk-path)"

# Typecheck and test the full workspace (366 tests)
blood check
blood test --release

# Build the standalone ~2.4 MB native binary
blood build app --release --opt 3 --lto thin -o ./bloodpack
```

### Drop-in React Native CLI (`react-native.config.js`)

Wire Bloodpack directly into `npx react-native bundle`, `npx react-native start`, Xcode, and Gradle without touching `app/` or `pkg/`:

```js
// react-native.config.js
module.exports = {
  commands: require('/path/to/bloodpack/adapters/react-native/commands.cjs'),
};
```

Set `BLOODPACK_BIN=/path/to/bloodpack` if the built `bloodpack` binary is not on your `PATH`.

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
- Automatically reloads `.env*` (`EXPO_PUBLIC_*`, `NODE_ENV`, `EXPO_OS`, per-file relative `EXPO_ROUTER_APP_ROOT`) and `tsconfig.json` changes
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

- **Babel/plugin transforms**: Custom Babel plugins (e.g., `react-native-reanimated` worklets, NativeWind) are not implemented yet.
- **Full-scope AST mangling**: `pkg/transform/mangle.blood` uses conservative single-module lexical mangling (skipping modules with `eval`/`with` and preserving inferred function/class names). Full per-scope AST renaming and property/expression compression can further reduce raw JS size.
- **OS backends**: Native filesystem watching (`pkg/watch`) uses macOS `FSEvents`; Linux (`inotify`) and Windows (`ReadDirectoryChangesW`) backends are planned.
- **Monorepo symlinks**: On-demand `serve` rejects entrypoints whose resolved realpath escapes `--root` by default.

## License

[MIT](LICENSE)
