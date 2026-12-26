<p align="center">
  <img src="docs/assets/banner.jpg" alt="Bloodpack — 100% 纯 Blood 编写的 React Native 打包器" width="100%" />
</p>

<p align="center">
  <a href="README.md">English</a> ·
  <a href="README.ko.md">한국어</a> ·
  <strong>简体中文</strong> ·
  <a href="README.ja.md">日本語</a>
</p>

<p align="center">
  <strong>一个完全用 100% 纯 <a href="https://blood-lang.org">Blood</a> 编写的独立 React Native 打包器。</strong><br/>
  没有 Node.js，没有 Babel，没有 SWC，没有 C/C++，没有 <code>unsafe</code>，没有 <code>extern</code>。只有一个 <strong>2.4 MB</strong> 的原生二进制文件。
</p>

<p align="center">
  <a href="https://github.com/ananjaemin/bloodpack/releases/tag/v0.1.0"><img src="https://img.shields.io/badge/release-v0.1.0-dc2626?style=flat-square" alt="Release v0.1.0" /></a>
  <img src="https://img.shields.io/badge/language-100%25%20Pure%20Blood-991b1b?style=flat-square" alt="100% 纯 Blood" />
  <img src="https://img.shields.io/badge/binary-2.4%20MB-1e293b?style=flat-square" alt="2.4 MB 二进制文件" />
  <img src="https://img.shields.io/badge/tests-366%20passing-16a34a?style=flat-square" alt="366 项测试通过" />
  <img src="https://img.shields.io/badge/unsafe%20%2F%20C%20files-0-0f172a?style=flat-square" alt="零 unsafe、零 C 文件" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-475569?style=flat-square" alt="MIT 许可证" /></a>
</p>

<p align="center">
  <a href="#benchmarks">性能基准</a> •
  <a href="#ecosystem-showdown-7-react-native-bundlers">7 款打包器对决</a> •
  <a href="#why-pure-blood">为什么用纯 Blood</a> •
  <a href="#architecture">架构</a> •
  <a href="#quick-start">快速开始</a> •
  <a href="#diagnostics">诊断工具</a> •
  <a href="#current-limits--roadmap">路线图</a>
</p>

---

### 速览

| | |
|---|---|
| **极速冷构建与热构建** | RN 0.89.1 HelloWorld 无缓存冷构建 **68.4 ms**、热构建 **7.5 ms** · Facebook RNTester 冷构建 **108 ms** / 热构建 **8.9 ms** · Expo 58 + Expo Router 冷构建 **162 ms** / 热构建 **12.0 ms**（**比 Metro 快 31×–114×**，**相比 Rollipop（Rolldown）冷构建快 5.5×–7.5×、热构建快 45×–63×**，**相比 Re.Pack（Rspack + SWC）冷构建快 15×–20×**） |
| **实时 Fast Refresh 服务器** | 按需服务多平台的 HTTP/1.1 + RFC 6455 WebSocket `/hot`（`HMRClient`）+ `/symbolicate`，基于 macOS 原生 `FSEvents`，从编辑到更新的延迟中位数为 **36.1 ms** |
| **完整的 RN 与 Expo 流水线** | 模块解析器（`tsconfig.json` 的 `paths`/`extends`、仅含高倍图的 `@2x`/`@3x` 资源、`try/catch` 可选 `require`）、TS/Flow/JSX/ESM→CJS 转译器、短路求值 DCE、纯 Blood 实现的局部标识符混淆器、`require.context`、Source Map v3 + Hermes `.hbc` 映射合成 |
| **经真实应用验证** | **366 / 366** 项工作区 release 测试（含真实的 `hermesc`）全部通过，**12 / 12** 个未经修改的真实应用 bundle（`HelloWorld`、`RNTesterApp`、Expo 58 `main`，涵盖 iOS 与 Android、prod 与 dev）通过 `hermesc` 与 Node VM `AppRegistry` 注册验证 |

---

<a id="benchmarks"></a>

## 性能基准

<p align="center">
  <img src="docs/assets/benchmarks.svg" alt="Bloodpack vs Rattlepack vs Metro — 3 个未经修改的真实应用（iOS，5 次运行中位数）" width="100%" />
</p>

测试环境：**Apple M1 Max（10 核，macOS arm64）**、Node `v24.22.1`、Metro `0.88.2`、真实的 `hermesc -O -g0 -emit-binary`。下列所有数字均为无任何其他负载干扰下**连续运行 5 次的中位数**。所有工具生成的每个 bundle 都能被 `hermesc` 顺利编译（exit 0），Bloodpack 的全部 12 个 prod/dev bundle 均通过了 Node VM 运行时 `AppRegistry` 注册验证，没有任何致命错误。

### 1. HelloWorld（`@react-native-community/template@0.89.1`，约 512 个 prod 模块）

| 指标（iOS / Android） | Bloodpack（纯 Blood） | Rattlepack（Node + Rust/SWC） | Metro `0.88.2` | Bloodpack 提速倍数 |
|---|---:|---:|---:|---:|
| **冷构建 Prod** *（无缓存）* | **68.4 / 69.6 ms** | — | — | — |
| **冷构建 Prod** *（写缓存）* | **77.3 / 75.3 ms** | 579.1 / 586.3 ms | 2,819.9 / 2,825.1 ms | 比 Metro 快 **36×–38×** · 比 Rattlepack 快 **7.5×–7.8×** |
| **热构建 Prod**（命中缓存） | **7.5 / 7.3 ms** | 78.5 / 82.8 ms | 856.1 / 793.5 ms | 比 Metro 快 **109×–114×** · 比 Rattlepack 快 **10.5×–11.3×** |
| **修改 1 个文件后的缓存构建**（`App.tsx`） | **37.5 / 37.2 ms** | 139.8 / 139.6 ms | — | 比 Rattlepack 快 **3.7×–3.8×** |
| **实时 HMR**（`App.tsx` → WS `/hot`） | **36.1 ms** *（29.7–45.4 ms）* | — | — | 原生 FSEvents + 增量重建 |
| **Prod JS / gzip-9**（iOS） | **1.27 MB / 257 KB** | 727 KB / 210 KB | 1.73 MB / 295 KB | JS 比 Metro **小 26%** |
| **Hermes `.hbc`**（iOS / Android） | **970 / 974 KB** | 879 / 882 KB | 934 / 937 KB | 与 Metro 相差不超过 4% |

### 2. Facebook RNTester（RN `0.89.1`，iOS 778 个 / Android 776 个模块 + 45 组资源）

| 指标（iOS / Android） | Bloodpack（纯 Blood） | Rattlepack（Node + Rust/SWC） | Metro `0.88.2` | Bloodpack 提速倍数 |
|---|---:|---:|---:|---:|
| **冷构建 Prod** *（无缓存）* | **97.6 / 96.2 ms** | — | — | — |
| **冷构建 Prod** *（写缓存）* | **108.0 / 107.4 ms** | 882.4 / 958.1 ms | 3,400.2 / 3,485.4 ms | 比 Metro 快 **31.5×–32.5×** · 比 Rattlepack 快 **8.2×–8.9×** |
| **热构建 Prod**（命中缓存） | **8.9 / 8.8 ms** | 85.9 / 89.9 ms | 886.3 / 856.4 ms | 比 Metro 快 **97×–100×** · 比 Rattlepack 快 **9.7×–10.2×** |
| **修改 1 个文件后的缓存构建**（`RNTesterAppShared.js`） | **58.1 / 59.3 ms** | 198.1 / 196.1 ms | — | 比 Rattlepack 快 **3.3×–3.4×** |
| **Prod JS / gzip-9**（iOS） | **2.24 MB / 448 KB** | 1.48 MB / 382 KB | 3.27 MB / 506 KB | JS 比 Metro **小 31%** |
| **Hermes `.hbc`**（iOS / Android） | **1.77 / 1.78 MB** | 1.66 / 1.65 MB | 1.73 / 1.73 MB | 与 Metro 相差不超过 3% |

### 3. Expo 58 + Expo Router（`expo-template-default@58.0.41`，iOS 1,570 个 / Android 1,675 个模块 + 20–23 个资源）

| 指标（iOS / Android） | Bloodpack（纯 Blood） | Rattlepack（独立运行） | Expo Metro（`export:embed`） | Bloodpack 提速倍数 |
|---|---:|---:|---:|---:|
| **冷构建 Prod** *（无缓存）* | **147.3 / 157.0 ms** | — | — | — |
| **冷构建 Prod** *（写缓存）* | **161.8 / 175.1 ms** | 2,366.8 / 2,349.8 ms | 12,398.6 / 12,496.3 ms | 比 Expo Metro 快 **71×–77×** · 比 Rattlepack 快 **13.4×–14.6×** |
| **热构建 Prod**（命中缓存） | **12.0 / 12.4 ms** | 289.1 / 360.1 ms | 1,318.3 / 1,391.9 ms | 比 Expo Metro 快 **110×–112×** · 比 Rattlepack 快 **24×–29×** |
| **修改 1 个文件后的缓存构建**（`src/app/index.tsx`） | **100.7 / 114.0 ms** | 633.3 / 693.2 ms | — | 比 Rattlepack 快 **6.1×–6.3×** |
| **Prod JS / gzip-9**（iOS） | **3.17 MB / 627 KB** | 2.23 MB / 604 KB | 2.46 MB / 573 KB | 通过 `require.context` 处理路由（`_layout`、`explore`、`index`） |
| **Hermes `.hbc`**（iOS / Android） | **2.58 / 2.79 MB** | 2.84 / 3.03 MB | 2.99 / 3.19 MB | **`.hbc` 比 Metro 小 13%–14%** · **比 Rattlepack 小 8%–9%** |

---

<a id="ecosystem-showdown-7-react-native-bundlers"></a>

### 生态横评：7 款 React Native 打包器

在同一个 **`@react-native-community/template@0.89.1`** 应用上，与当今生态中速度最快、使用最广的 React Native 打包器正面对比（iOS / Android prod，Apple M1 Max，按拉丁方轮换顺序交错运行 5 次取中位数）。所有打包器均通过了 `hermesc -O -g0` 与 Node VM `AppRegistry`（`HelloWorld`）验证。

| 打包器 | 引擎 | 冷构建 *（无缓存）* | 冷构建 *（写缓存）* | 热构建 *（命中缓存）* | JS / gzip（iOS） | Hermes `.hbc`（iOS） | Bloodpack 提速倍数 *（冷 / 热）* |
|---|---|---:|---:|---:|---:|---:|---|
| **Bloodpack** | **100% 纯 Blood** | **95.9 / 79.8 ms** | **114.6 / 86.9 ms** | **11.9 / 7.9 ms** | 1.27 MB / 257 KB | **970 KB** | **基准（1×）** |
| **Rollipop `1.0.0-beta.6`** | Rust（**Rolldown**） | 597.3 / 606.9 ms | 634.4 / 652.2 ms | 538.4 / 501.1 ms | 716 KB / 193 KB | 912 KB | 冷 **5.5×–7.5×** · 热 **45×–63×** |
| **Rattlepack `0.8.0-alpha.0`** | Node + Rust/SWC | — | 769.2 / 739.1 ms | 104.0 / 90.1 ms | 727 KB / 210 KB | 879 KB | 冷 **6.7×–8.5×** · 热 **8.7×–11.4×** |
| **Re.Pack `5.5.1` *（SWC 压缩器）*** | Rust（**Rspack `2.3.7`** + SWC） | 1,795.4 / 1,778.6 ms | 1,747.6 / 1,765.2 ms | 538.6 / 497.3 ms | 878 KB / 225 KB | 1,019 KB | 冷 **15×–20×** · 热 **45×–63×** |
| **`react-native-esbuild` `0.6.0`** *（打过补丁）* | Go（**esbuild `0.28.2`**） | 2,084.2 / 1,725.5 ms | — | — | 707 KB / 207 KB | 1,032 KB | 无缓存冷构建 **22×** |
| **Metro `0.88.2`** | Node + Babel（RN 默认） | — | 3,796.6 / 3,423.4 ms | 756.8 / 666.4 ms | 1.73 MB / 295 KB | 934 KB | 冷 **33×–39×** · 热 **64×–84×** |
| **Re.Pack `5.5.1` *（默认 Terser）*** | Rust（**Rspack `2.3.7`** + Terser） | 3,930.2 / 3,717.8 ms | 4,382.4 / 3,712.7 ms | 2,637.0 / 2,622.6 ms | 885 KB / 226 KB | 1,026 KB | 冷 **38×–43×** · 热 **222×–332×** |

> Bloodpack 生成的 Hermes `.hbc`（**970 KB**）比 **Re.Pack + Rspack**（1,019–1,026 KB）和 **`react-native-esbuild`**（1,032 KB）都小，同时冷构建比基于 Rust Rolldown 的 **Rollipop** 快 **5.5×–7.5×**，热构建快 **45×–63×**。

<details>
<summary><strong>测试方法与如实说明</strong></summary>

- **3 个应用的基准测试（第 1–3 节）** 在空闲的 M1 Max 上串行运行（Bloodpack 无缓存 `68.4 ms` / 热构建 `7.5 ms`）。**7 款打包器横评**则是在机器有其他并发负载（`loadavg ~30–36`）的情况下，按 5 轮拉丁方轮换循环运行的，因此 7 款打包器承受的资源争用完全相同，相对倍数是同等条件下的可比结果。
- **CLI 调用方式**：Bloodpack 和 Rattlepack 直接运行；Rollipop 使用自带的 CLI；Metro、Re.Pack 和 `react-native-esbuild` 通过 React Native CLI 运行。计时区间内不包含 source map 生成、资源复制和 Hermes 编译。
- **各工具的特别说明**：
  - `react-native-esbuild@0.6.0` 在 RN 0.89.1 上开箱即用会失败（`rn-get-polyfills`、`@react-native/assets-registry` 以及现代 Flow 语法）；为了让它能完成构建并通过 `hermesc` + `HelloWorld` 注册验证，我们在基准测试中为这些 shim 打了补丁，并将其 Flow loader 替换为 `flow-parser`。它不提供持久化磁盘缓存模式。
  - `@callstack/repack@5.5.1` + `@rspack/core@2.3.7` 分别测试了默认的 Terser 压缩器，以及改用 Rspack 原生 SWC 压缩器的调优配置（`enablePackageExports: true`、`ajv@8`）；在 Node VM 注册验证阶段，使用测试替身（test double）代替其原生 `ScriptManager` TurboModule。
  - Bloodpack 和 Rattlepack 的所有 Expo 58 测试均使用独立的 JS/TS/Flow 转换，不加载自定义 Babel 插件（`react-native-reanimated` 的 worklet 要在真机上运行仍需要 Babel；见*当前限制*）。`expo export:embed` 在运行 Metro 的同时还会生成 Expo Router 的静态路由清单。
- **产物体积**：Bloodpack 的纯 Blood 压缩器组合了空白/注释压缩、短路布尔运算与常量分支 DCE（`__DEV__`、`Platform.OS`、`process.env.NODE_ENV`）、死分支依赖裁剪，以及保守的模块级局部标识符混淆（以约 3 ms 的开销让 JS 体积减少约 11%）。由于 Hermes 字节码本身就会去除局部变量名，`.hbc` 的大小主要取决于死代码消除，而非标识符长度。
- 可使用 [`bench/rn89.mjs`](bench/rn89.mjs) 在本地复现 HelloWorld 基准测试：
  ```sh
  blood build app --release --opt 3 --lto thin -o ./bloodpack
  node bench/rn89.mjs --bin ./bloodpack --runs 5
  ```

</details>

---

<a id="why-pure-blood"></a>

## 为什么用纯 Blood？

大多数高速 JS 打包器要么内嵌一层 Node.js 编排逻辑，要么链接 C/Rust FFI 桥接层。Bloodpack 是一次实验：尝试用**一门单一语言、带能力（capability）检查的系统级编译器**，从头到尾撑起一套真实的 React Native 工具链：

1. **由编译器强制保证的纯函数 pass（`caps: []`）**：4 个核心的编译器与依赖图包（`pkg/graph`、`pkg/extract`、`pkg/sourcemap`、`pkg/transform`）全部声明了空的代数能力（`caps: []`）。Blood 编译器会静态禁止它们内部的任何文件系统、网络、时钟或 FFI 调用，因此 `app` 可以放心地通过 `std.tasks.PoolTasks` 将依赖提取、转译和 source map 编码分发到所有 CPU 核心上执行，并且并行与串行构建的**产物逐字节一致**。
2. **经过校验的单文件二进制快照缓存**：每次启用缓存的构建都会写入两个紧凑的二进制文件（`snap-*` + `mods-*`），记录精确的文件 stat 信息、符号链接目标以及扫描到的目录列表。当没有任何改动时，Bloodpack 只需 **7–12 ms** 即可校验整个项目依赖图，并在不解析任何 JS 文件的情况下输出 bundle。
3. **零运行时依赖**：整个打包器、转译器、文件监听器、HTTP/WebSocket HMR 服务器和诊断工具集，经 Thin LTO 编译为单个 **2.4 MB** 可执行文件。

---

<a id="architecture"></a>

## 架构

```mermaid
flowchart LR
    CLI["app (bloodpack CLI)<br/>PoolTasks Wave BFS + Binary Cache + Diag"]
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

<details>
<summary><strong>工作区的 9 个包</strong></summary>

| 包 | 命名空间 | Caps | 职责 |
|---|---|---|---|
| [`pkg/graph`](pkg/graph) | `bp_graph` | `[]` | Kosaraju SCC 循环检测、确定性的 DFS bundle 排序、反向传递失效 |
| [`pkg/extract`](pkg/extract) | `bp_extract` | `[]` | 单遍词法分析器，处理静态/动态 `import`、`require`、`try/catch` 可选 `require`、`require.resolveWeak`、`require.context` |
| [`pkg/sourcemap`](pkg/sourcemap) | `bp_sourcemap` | `[]` | Base64-VLQ、Source Map v3 与索引式 `sections`、Hermes 字节码映射合成、`/symbolicate` + 代码帧 |
| [`pkg/transform`](pkg/transform) | `bp_transform` | `[]` | 保留行号的 TypeScript（`satisfies`、实例化表达式、尖括号类型断言、`readonly #field`）、Flow（`component(...)`、`interface {}`、`match`、类字段上的链式箭头函数类型）、JSX/TSX、ESM→Metro CJS、React Fast Refresh（`$RefreshReg$`/`$RefreshSig$`）、`env_defines`、短路求值 DCE、代码压缩器与纯 Blood 局部标识符混淆器 |
| [`pkg/resolver`](pkg/resolver) | `bp_resolver` | `Fs` | 包的 `exports`/`imports`、平台扩展名（`.ios.tsx`、`.native.js`）、`tsconfig.json`/`jsconfig.json`（`paths`、`baseUrl`、`extends`、`${configDir}`、JSONC） |
| [`pkg/bundle`](pkg/bundle) | `bp_bundle` | `Fs, Process, Random` | Metro 运行时 prelude（`__d`/`__r`/`__s`/`__accept`）、RN polyfill + `InitializeCore`、仅高倍图（`@2x`/`@3x`）及多倍率资源元数据 + iOS/Android 资源复制、防 ReDoS 的 Thompson NFA 正则 `require.context` 构建器、`DiskCache`、`hermesc` |
| [`pkg/watch`](pkg/watch) | `bp_watch` | `Fs, Libc, Net` | O(1) 根监听的 macOS 原生 `FSEvents` 监听器 + 独占锁定的 Unix socket 增量守护进程 |
| [`pkg/hmr`](pkg/hmr) | `bp_hmr` | `Fs, Net, Clock, Crypto` | 单线程非阻塞 HTTP/1.1 + RFC 6455 WebSocket 服务器、标准 RN `HMRClient` `/hot` 协议、`/symbolicate`、按需多平台服务、严格的 `Host`/`Origin`/`Sec-Fetch-Site` 校验 |
| [`app`](app) | `bloodpack` | `Host, Libc, Tasks` | 完整 CLI（`bundle`、`serve`、`doctor`、`trace`、`cycles`、`impact`，以及兼容 Rattlepack 的底层命令）、经过校验的二进制快照 + 模块磁盘缓存 |

</details>

---

<a id="quick-start"></a>

## 快速开始

### 方式 1：预编译二进制文件（macOS Apple Silicon）

从 [Releases](https://github.com/ananjaemin/bloodpack/releases/tag/v0.1.0) 下载独立的 `2.4 MB` 二进制文件：

```sh
curl -fsSL https://github.com/ananjaemin/bloodpack/releases/download/v0.1.0/bloodpack-darwin-arm64 -o bloodpack
chmod +x bloodpack
./bloodpack doctor /path/to/your-rn-app
```

### 方式 2：从源码构建

需要 [Blood](https://blood-lang.org) 工具链（`v0.0.23+`）：

```sh
export SDKROOT="$(xcrun --sdk macosx --show-sdk-path)"

blood check
blood test --release
blood build app --release --opt 3 --lto thin -o ./bloodpack
```

### 方式 3：无缝接入 React Native CLI（`react-native.config.js`）

借助 [`adapters/react-native/commands.cjs`](adapters/react-native/commands.cjs) 这个轻量适配层，即可将 Bloodpack 直接接入 `npx react-native bundle`、`npx react-native start`、Xcode 和 Gradle（适配层放在 `app/` 与 `pkg/` 之外，因此核心依然是 100% 纯 Blood）：

```js
// react-native.config.js
module.exports = {
  commands: require('/path/to/bloodpack/adapters/react-native/commands.cjs'),
};
```

> 如果二进制文件不在 `PATH` 中，请设置 `BLOODPACK_BIN=/path/to/bloodpack`。

### 打包与启动开发服务器

```sh
# Production iOS bundle compiled directly to Hermes .hbc + composed Source Map v3
./bloodpack bundle index.js \
  --root /path/to/rn-app \
  --platform ios \
  --prod \
  --hermes \
  --cache-dir ./.bloodpack-cache \
  --out ./dist/main.jsbundle.hbc \
  --sourcemap-out ./dist/main.jsbundle.hbc.map \
  --assets-dest ./dist/assets

# Live dev server: serves iOS & Android on demand + React Fast Refresh on /hot
./bloodpack serve --root /path/to/rn-app --entry index.js --port 8081
```

<details>
<summary><strong>全部 CLI 参数与底层命令</strong></summary>

- **`bundle` 参数**：`--root DIR`、`--platform ios|android`、`--dev` / `--prod`、`--minify` / `--no-minify`（默认值为 `!dev`）、`--jsx classic|automatic`、`--fast-refresh`、`--no-polyfills`、`--no-parallel`、`--out FILE`、`--sourcemap-out FILE`、`--sourcemap-url URL`、`--assets-dest DIR`、`--hermes`、`--hermesc PATH`、`--cache-dir DIR`。
- **`serve` 参数**：`--root DIR`、`--host ADDR`、`--lan`、`--port N`、`--entry FILE`、`--platform ios|android`、`--jsx classic|automatic`、`--no-fast-refresh`、`--no-polyfills`、`--no-parallel`、`--cache-dir DIR`。
  - 提供 `/index.js.bundle?platform=ios|android`、`/hot`（`HMRClient` WebSocket）、`/rattle-hot`、`POST /symbolicate`、`/status`、`/assets/...`，并自动重新加载 `.env*` 与 `tsconfig.json`。
- **底层命令**（兼容 Rattlepack）：`resolve`、`batch`、`stream`、`observe`、`watch-stream`、`graph-core`、`link`、`check`、`extract`、`watch`、`daemon`。

</details>

---

<a id="diagnostics"></a>

## 诊断工具

Bloodpack 内置 4 个依赖图与环境诊断命令，**即使构建已经失败**也能正常使用（均支持 `--json`）：

```sh
# 1. Project health check (RN/Expo detection, tsconfig rules, .env keys without values, hermesc, watcher)
./bloodpack doctor /path/to/rn-app

# 2. Shortest import chain from entry to any target file or package
./bloodpack trace index.js FlatList --root /path/to/rn-app --platform ios

# 3. Circular dependency cycles via Kosaraju SCC
./bloodpack cycles index.js --root /path/to/rn-app --platform ios

# 4. Every module transitively impacted by editing one or more files
./bloodpack impact index.js App.tsx --root /path/to/rn-app --platform ios
```

```text
$ ./bloodpack doctor /path/to/expo-app
root:     /path/to/expo-app
stack:    React Native, Expo, Expo Router
tsconfig: tsconfig.json (2 path rules)
env:      NODE_ENV, EXPO_OS, EXPO_ROUTER_APP_ROOT (0 secrets leaked)
hermesc:  ok
watcher:  ok (FSEvents)
```

---

<a id="current-limits--roadmap"></a>

## 当前限制与路线图

- **Babel/插件转换**：暂不支持自定义 Babel 插件（例如 `react-native-reanimated` worklet、NativeWind）。
- **全作用域 AST 混淆**：`pkg/transform/mangle.blood` 采用保守的模块级词法混淆（跳过含 `eval`/`with` 的模块，并保留推断出的函数名/类名）。实现逐作用域的完整 AST 重命名和表达式压缩后，原始 JS 体积还能进一步缩小。
- **操作系统后端**：原生文件系统监听（`pkg/watch`）目前仅支持 macOS `FSEvents`；Linux（`inotify`）和 Windows（`ReadDirectoryChangesW`）后端已在计划中。
- **Monorepo 符号链接**：默认情况下，如果入口文件解析后的 realpath 超出了 `--root` 范围，按需服务的 `serve` 会拒绝该入口。

---

## 致谢与许可证

使用 [Blood](https://blood-lang.org) 构建，灵感来自 Rattlepack 和 Metro。基于 [MIT License](LICENSE) 发布。
