<p align="center">
  <img src="docs/assets/banner.jpg" alt="Bloodpack — 100% 순수 Blood로 만든 React Native 번들러" width="100%" />
</p>

<p align="center">
  <a href="README.md">English</a> · <strong>한국어</strong> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.ja.md">日本語</a>
</p>

<p align="center">
  <strong>100% 순수 <a href="https://blood-lang.org">Blood</a>로 작성한 독립 실행형 React Native 번들러.</strong><br/>
  Node.js도, Babel도, SWC도, C/C++도, <code>unsafe</code>도, <code>extern</code>도 없습니다. <strong>2.4 MB</strong> 네이티브 바이너리 하나면 됩니다.
</p>

<p align="center">
  <a href="https://github.com/ananjaemin/bloodpack/releases/tag/v0.1.0"><img src="https://img.shields.io/badge/release-v0.1.0-dc2626?style=flat-square" alt="Release v0.1.0" /></a>
  <img src="https://img.shields.io/badge/language-100%25%20Pure%20Blood-991b1b?style=flat-square" alt="100% Pure Blood" />
  <img src="https://img.shields.io/badge/binary-2.4%20MB-1e293b?style=flat-square" alt="2.4 MB Binary" />
  <img src="https://img.shields.io/badge/tests-366%20passing-16a34a?style=flat-square" alt="366 Tests Passing" />
  <img src="https://img.shields.io/badge/unsafe%20%2F%20C%20files-0-0f172a?style=flat-square" alt="Zero unsafe or C files" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-475569?style=flat-square" alt="MIT License" /></a>
</p>

<p align="center">
  <a href="#benchmarks">벤치마크</a> •
  <a href="#ecosystem-showdown-7-react-native-bundlers">번들러 7종 비교</a> •
  <a href="#why-pure-blood">왜 순수 Blood인가</a> •
  <a href="#architecture">아키텍처</a> •
  <a href="#quick-start">빠른 시작</a> •
  <a href="#diagnostics">진단</a> •
  <a href="#current-limits--roadmap">로드맵</a>
</p>

---

### 한눈에 보기

| | |
|---|---|
| **압도적인 콜드·웜 빌드 속도** | RN 0.89.1 HelloWorld에서 캐시 없는 콜드 빌드 **68.4 ms**, 웜 빌드 **7.5 ms** · Facebook RNTester에서 콜드 **108 ms** / 웜 **8.9 ms** · Expo 58 + Expo Router에서 콜드 **162 ms** / 웜 **12.0 ms** (**Metro보다 31×–114× 빠름**, **Rollipop(Rolldown) 대비 콜드 5.5×–7.5× / 웜 45×–63×**, **Re.Pack(Rspack + SWC) 대비 콜드 15×–20×**) |
| **실시간 Fast Refresh 서버** | 온디맨드 멀티 플랫폼 HTTP/1.1 + RFC 6455 WebSocket `/hot`(`HMRClient`) + `/symbolicate` 지원. macOS 네이티브 `FSEvents` 기반으로 수정 → 반영 지연 시간 중앙값 **36.1 ms** |
| **완전한 RN·Expo 파이프라인** | 리졸버(`tsconfig.json`의 `paths`/`extends`, 배율 전용 `@2x`/`@3x` 에셋, `try/catch` 선택적 `require`), TS/Flow/JSX/ESM→CJS 트랜스파일러, 단락 평가 DCE, 순수 Blood 지역 식별자 맹글러, `require.context`, Source Map v3 + Hermes `.hbc` 소스맵 합성 |
| **실제 앱에서 검증** | 워크스페이스 릴리스 테스트 **366 / 366** 통과(실제 `hermesc` 포함) + 수정하지 않은 실제 앱 번들 **12 / 12**(`HelloWorld`, `RNTesterApp`, Expo 58 `main`, iOS·Android, prod·dev)를 `hermesc`와 Node VM `AppRegistry` 등록으로 검증 |

---

<a id="benchmarks"></a>

## 벤치마크

<p align="center">
  <img src="docs/assets/benchmarks.svg" alt="Bloodpack vs Rattlepack vs Metro — 수정하지 않은 실제 앱 3종 (iOS, 5회 중앙값)" width="100%" />
</p>

**Apple M1 Max(10코어, macOS arm64)**, Node `v24.22.1`, Metro `0.88.2`, 실제 `hermesc -O -g0 -emit-binary` 환경에서 측정했습니다. 아래의 모든 수치는 다른 부하가 전혀 없는 상태에서 **5회 순차 실행한 중앙값**입니다. 모든 도구가 생성한 모든 번들은 `hermesc`로 정상 컴파일되었고(exit 0), Bloodpack의 prod/dev 번들 12개는 모두 치명적 오류 없이 Node VM 런타임 `AppRegistry` 등록을 통과했습니다.

### 1. HelloWorld (`@react-native-community/template@0.89.1`, prod 모듈 약 512개)

| 지표 (iOS / Android) | Bloodpack (순수 Blood) | Rattlepack (Node + Rust/SWC) | Metro `0.88.2` | Bloodpack 속도 향상 |
|---|---:|---:|---:|---:|
| **콜드 Prod** *(캐시 없음)* | **68.4 / 69.6 ms** | — | — | — |
| **콜드 Prod** *(캐시 사용)* | **77.3 / 75.3 ms** | 579.1 / 586.3 ms | 2,819.9 / 2,825.1 ms | Metro 대비 **36×–38×** · Rattlepack 대비 **7.5×–7.8×** |
| **웜 캐시 Prod** | **7.5 / 7.3 ms** | 78.5 / 82.8 ms | 856.1 / 793.5 ms | Metro 대비 **109×–114×** · Rattlepack 대비 **10.5×–11.3×** |
| **파일 1개 수정 후 캐시 빌드** (`App.tsx`) | **37.5 / 37.2 ms** | 139.8 / 139.6 ms | — | Rattlepack 대비 **3.7×–3.8×** |
| **실시간 HMR** (`App.tsx` → WS `/hot`) | **36.1 ms** *(29.7–45.4 ms)* | — | — | 네이티브 FSEvents + 증분 리빌드 |
| **Prod JS / gzip-9** (iOS) | **1.27 MB / 257 KB** | 727 KB / 210 KB | 1.73 MB / 295 KB | Metro보다 **JS 26% 작음** |
| **Hermes `.hbc`** (iOS / Android) | **970 / 974 KB** | 879 / 882 KB | 934 / 937 KB | Metro와 4% 이내 차이 |

### 2. Facebook RNTester (RN `0.89.1`, 모듈 iOS 778개 / Android 776개 + 에셋 패밀리 45개)

| 지표 (iOS / Android) | Bloodpack (순수 Blood) | Rattlepack (Node + Rust/SWC) | Metro `0.88.2` | Bloodpack 속도 향상 |
|---|---:|---:|---:|---:|
| **콜드 Prod** *(캐시 없음)* | **97.6 / 96.2 ms** | — | — | — |
| **콜드 Prod** *(캐시 사용)* | **108.0 / 107.4 ms** | 882.4 / 958.1 ms | 3,400.2 / 3,485.4 ms | Metro 대비 **31.5×–32.5×** · Rattlepack 대비 **8.2×–8.9×** |
| **웜 캐시 Prod** | **8.9 / 8.8 ms** | 85.9 / 89.9 ms | 886.3 / 856.4 ms | Metro 대비 **97×–100×** · Rattlepack 대비 **9.7×–10.2×** |
| **파일 1개 수정 후 캐시 빌드** (`RNTesterAppShared.js`) | **58.1 / 59.3 ms** | 198.1 / 196.1 ms | — | Rattlepack 대비 **3.3×–3.4×** |
| **Prod JS / gzip-9** (iOS) | **2.24 MB / 448 KB** | 1.48 MB / 382 KB | 3.27 MB / 506 KB | Metro보다 **JS 31% 작음** |
| **Hermes `.hbc`** (iOS / Android) | **1.77 / 1.78 MB** | 1.66 / 1.65 MB | 1.73 / 1.73 MB | Metro와 3% 이내 차이 |

### 3. Expo 58 + Expo Router (`expo-template-default@58.0.41`, 모듈 iOS 1,570개 / Android 1,675개 + 에셋 20–23개)

| 지표 (iOS / Android) | Bloodpack (순수 Blood) | Rattlepack (standalone) | Expo Metro (`export:embed`) | Bloodpack 속도 향상 |
|---|---:|---:|---:|---:|
| **콜드 Prod** *(캐시 없음)* | **147.3 / 157.0 ms** | — | — | — |
| **콜드 Prod** *(캐시 사용)* | **161.8 / 175.1 ms** | 2,366.8 / 2,349.8 ms | 12,398.6 / 12,496.3 ms | Expo Metro 대비 **71×–77×** · Rattlepack 대비 **13.4×–14.6×** |
| **웜 캐시 Prod** | **12.0 / 12.4 ms** | 289.1 / 360.1 ms | 1,318.3 / 1,391.9 ms | Expo Metro 대비 **110×–112×** · Rattlepack 대비 **24×–29×** |
| **파일 1개 수정 후 캐시 빌드** (`src/app/index.tsx`) | **100.7 / 114.0 ms** | 633.3 / 693.2 ms | — | Rattlepack 대비 **6.1×–6.3×** |
| **Prod JS / gzip-9** (iOS) | **3.17 MB / 627 KB** | 2.23 MB / 604 KB | 2.46 MB / 573 KB | `require.context`로 라우트(`_layout`, `explore`, `index`) 처리 |
| **Hermes `.hbc`** (iOS / Android) | **2.58 / 2.79 MB** | 2.84 / 3.03 MB | 2.99 / 3.19 MB | **`.hbc`가 Metro보다 13%–14% 작음** · **Rattlepack보다 8%–9% 작음** |

---

<a id="ecosystem-showdown-7-react-native-bundlers"></a>

### 생태계 정면 승부: React Native 번들러 7종

현재 생태계에서 가장 빠르거나 가장 널리 쓰이는 React Native 번들러들을 동일한 **`@react-native-community/template@0.89.1`** 앱으로 직접 비교했습니다(라틴 방진으로 순서를 돌려 가며 교차 실행한 5회 중앙값, iOS / Android prod, Apple M1 Max). 모든 번들러의 결과물은 `hermesc -O -g0`과 Node VM `AppRegistry`(`HelloWorld`) 검증을 통과했습니다.

| 번들러 | 엔진 | 콜드 *(캐시 없음)* | 콜드 *(캐시 사용)* | 웜 *(캐시 사용)* | JS / gzip (iOS) | Hermes `.hbc` (iOS) | Bloodpack 속도 향상 *(콜드 / 웜)* |
|---|---|---:|---:|---:|---:|---:|---|
| **Bloodpack** | **100% 순수 Blood** | **95.9 / 79.8 ms** | **114.6 / 86.9 ms** | **11.9 / 7.9 ms** | 1.27 MB / 257 KB | **970 KB** | **기준 (1×)** |
| **Rollipop `1.0.0-beta.6`** | Rust (**Rolldown**) | 597.3 / 606.9 ms | 634.4 / 652.2 ms | 538.4 / 501.1 ms | 716 KB / 193 KB | 912 KB | 콜드 **5.5×–7.5×** · 웜 **45×–63×** |
| **Rattlepack `0.8.0-alpha.0`** | Node + Rust/SWC | — | 769.2 / 739.1 ms | 104.0 / 90.1 ms | 727 KB / 210 KB | 879 KB | 콜드 **6.7×–8.5×** · 웜 **8.7×–11.4×** |
| **Re.Pack `5.5.1` *(SWC minifier)*** | Rust (**Rspack `2.3.7`** + SWC) | 1,795.4 / 1,778.6 ms | 1,747.6 / 1,765.2 ms | 538.6 / 497.3 ms | 878 KB / 225 KB | 1,019 KB | 콜드 **15×–20×** · 웜 **45×–63×** |
| **`react-native-esbuild` `0.6.0`** *(패치 적용)* | Go (**esbuild `0.28.2`**) | 2,084.2 / 1,725.5 ms | — | — | 707 KB / 207 KB | 1,032 KB | 캐시 없는 콜드 **22×** |
| **Metro `0.88.2`** | Node + Babel (RN 기본) | — | 3,796.6 / 3,423.4 ms | 756.8 / 666.4 ms | 1.73 MB / 295 KB | 934 KB | 콜드 **33×–39×** · 웜 **64×–84×** |
| **Re.Pack `5.5.1` *(기본 Terser)*** | Rust (**Rspack `2.3.7`** + Terser) | 3,930.2 / 3,717.8 ms | 4,382.4 / 3,712.7 ms | 2,637.0 / 2,622.6 ms | 885 KB / 226 KB | 1,026 KB | 콜드 **38×–43×** · 웜 **222×–332×** |

> Bloodpack의 Hermes `.hbc`(**970 KB**)는 **Re.Pack + Rspack**(1,019–1,026 KB)과 **`react-native-esbuild`**(1,032 KB)보다 작습니다. 게다가 Rust Rolldown 기반의 **Rollipop**보다 **콜드 빌드는 5.5×–7.5×**, **웜 빌드는 45×–63×** 빠릅니다.

<details>
<summary><strong>측정 방법과 솔직한 참고 사항</strong></summary>

- **앱 3종 벤치마크(1–3절)**는 유휴 상태의 M1 Max에서 순차 실행했습니다(Bloodpack 캐시 없음 `68.4 ms` / 웜 `7.5 ms`). **번들러 7종 비교**는 머신에 다른 부하가 걸린 상태(`loadavg ~30–36`)에서 라틴 방진 순서로 5라운드를 돌렸습니다. 7개 번들러 모두 동일한 자원 경합을 겪었으므로 상대 비율은 동일 조건의 비교입니다.
- **CLI 실행 방식**: Bloodpack과 Rattlepack은 직접 실행했고, Rollipop은 자체 CLI를, Metro, Re.Pack, `react-native-esbuild`는 React Native CLI를 통해 실행했습니다. 측정 구간에는 소스맵 생성, 에셋 복사, Hermes 컴파일이 포함되지 않습니다.
- **도구별 참고 사항**:
  - `react-native-esbuild@0.6.0`은 RN 0.89.1에서 설치한 그대로는 동작하지 않습니다(`rn-get-polyfills`, `@react-native/assets-registry`, 최신 Flow 문법 문제). 벤치마크에서는 해당 shim을 패치하고 Flow 로더를 `flow-parser`로 교체해 빌드와 `hermesc` + `HelloWorld` 등록을 통과하도록 했습니다. 영속 디스크 캐시 모드는 제공하지 않습니다.
  - `@callstack/repack@5.5.1` + `@rspack/core@2.3.7`은 기본 Terser minifier와 Rspack 네이티브 SWC minifier로 튜닝한 구성(`enablePackageExports: true`, `ajv@8`) 두 가지로 테스트했습니다. Node VM 등록 검증 시에는 네이티브 `ScriptManager` TurboModule을 테스트 더블로 대체했습니다.
  - Bloodpack과 Rattlepack의 Expo 58 실행은 모두 커스텀 Babel 플러그인 없이 standalone JS/TS/Flow 변환만 사용했습니다(`react-native-reanimated` worklet을 실기기에서 쓰려면 Babel이 필요합니다. *현재 한계* 참고). Metro 쪽의 `expo export:embed`는 Expo Router의 정적 라우트 매니페스트도 함께 생성합니다.
- **출력 크기**: Bloodpack의 순수 Blood minifier는 공백·주석 압축, 단락 평가 boolean 및 상수 분기 DCE(`__DEV__`, `Platform.OS`, `process.env.NODE_ENV`), 죽은 분기의 의존성 제거, 보수적인 모듈 수준 지역 식별자 맹글링(약 3 ms의 오버헤드로 JS 약 11% 감소)을 결합합니다. Hermes 바이트코드는 지역 변수 이름을 이미 제거하므로, `.hbc` 크기는 식별자 길이보다 죽은 코드 제거에 크게 좌우됩니다.
- HelloWorld 벤치마크는 [`bench/rn89.mjs`](bench/rn89.mjs)로 로컬에서 재현할 수 있습니다:
  ```sh
  blood build app --release --opt 3 --lto thin -o ./bloodpack
  node bench/rn89.mjs --bin ./bloodpack --runs 5
  ```

</details>

---

<a id="why-pure-blood"></a>

## 왜 순수 Blood인가?

빠른 JS 번들러 대부분은 Node.js 오케스트레이션 레이어를 내장하거나 C/Rust FFI 브리지를 링크합니다. Bloodpack은 **capability를 검사하는 단일 시스템 언어 컴파일러**만으로 실제 React Native 툴체인 전체를 어디까지 구현할 수 있는지 밀어붙여 본 실험입니다:

1. **컴파일러가 강제하는 순수 패스(`caps: []`)**: 핵심 컴파일러·그래프 패키지 4개(`pkg/graph`, `pkg/extract`, `pkg/sourcemap`, `pkg/transform`)는 모두 빈 대수적 capability(`caps: []`)를 선언합니다. Blood 컴파일러가 이 패키지 안에서의 파일 시스템, 네트워크, 시계, FFI 호출을 정적으로 차단합니다. 덕분에 `app`은 `std.tasks.PoolTasks`로 의존성 추출, 트랜스파일, 소스맵 인코딩을 모든 CPU 코어에 안전하게 분산할 수 있고, 병렬 빌드와 직렬 빌드의 **출력은 바이트 단위까지 동일**합니다.
2. **검증되는 단일 파일 바이너리 스냅샷 캐시**: 캐시 빌드는 매번 작은 바이너리 파일 2개(`snap-*` + `mods-*`)를 기록해 정확한 파일 stat, 심볼릭 링크 대상, 관측한 디렉터리 목록을 추적합니다. 변경 사항이 없으면 Bloodpack은 **7–12 ms** 만에 프로젝트 그래프 전체를 검증하고, JS 파일을 하나도 파싱하지 않은 채 번들을 내보냅니다.
3. **런타임 의존성 제로**: 번들러, 트랜스파일러, 워처, HTTP/WebSocket HMR 서버, 진단 도구 모음까지 전부 Thin LTO로 컴파일되어 **2.4 MB** 실행 파일 하나가 됩니다.

---

<a id="architecture"></a>

## 아키텍처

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
<summary><strong>워크스페이스 9개 패키지 구성</strong></summary>

| 패키지 | 네임스페이스 | Caps | 역할 |
|---|---|---|---|
| [`pkg/graph`](pkg/graph) | `bp_graph` | `[]` | Kosaraju SCC 순환 탐지, 결정적 DFS 번들 순서, 역방향 전이 무효화 |
| [`pkg/extract`](pkg/extract) | `bp_extract` | `[]` | 정적/동적 `import`, `require`, `try/catch` 선택적 `require`, `require.resolveWeak`, `require.context`를 처리하는 단일 패스 렉서 |
| [`pkg/sourcemap`](pkg/sourcemap) | `bp_sourcemap` | `[]` | Base64-VLQ, Source Map v3 및 indexed `sections`, Hermes 바이트코드 맵 합성, `/symbolicate` + 코드 프레임 |
| [`pkg/transform`](pkg/transform) | `bp_transform` | `[]` | 줄 번호를 보존하는 TypeScript(`satisfies`, 인스턴스화 표현식, 꺾쇠괄호 타입 단언, `readonly #field`), Flow(`component(...)`, `interface {}`, `match`, 연쇄 클래스 필드 화살표 타입), JSX/TSX, ESM→Metro CJS, React Fast Refresh(`$RefreshReg$`/`$RefreshSig$`), `env_defines`, 단락 평가 DCE, 컴팩터 및 순수 Blood 지역 식별자 맹글러 |
| [`pkg/resolver`](pkg/resolver) | `bp_resolver` | `Fs` | 패키지 `exports`/`imports`, 플랫폼 확장자(`.ios.tsx`, `.native.js`), `tsconfig.json`/`jsconfig.json`(`paths`, `baseUrl`, `extends`, `${configDir}`, JSONC) |
| [`pkg/bundle`](pkg/bundle) | `bp_bundle` | `Fs, Process, Random` | Metro 런타임 프렐류드(`__d`/`__r`/`__s`/`__accept`), RN 폴리필 + `InitializeCore`, 배율 전용(`@2x`/`@3x`) 및 다중 배율 에셋 메타데이터 + iOS/Android 복사, ReDoS에 안전한 Thompson NFA 정규식 `require.context` 빌더, `DiskCache`, `hermesc` |
| [`pkg/watch`](pkg/watch) | `bp_watch` | `Fs, Libc, Net` | O(1) 루트 macOS 네이티브 `FSEvents` 워처 + 배타적 잠금을 건 Unix 소켓 델타 데몬 |
| [`pkg/hmr`](pkg/hmr) | `bp_hmr` | `Fs, Net, Clock, Crypto` | 단일 스레드 논블로킹 HTTP/1.1 + RFC 6455 WebSocket 서버, 표준 RN `HMRClient` `/hot` 프로토콜, `/symbolicate`, 온디맨드 멀티 플랫폼 서빙, 엄격한 `Host`/`Origin`/`Sec-Fetch-Site` 검사 |
| [`app`](app) | `bloodpack` | `Host, Libc, Tasks` | 전체 CLI(`bundle`, `serve`, `doctor`, `trace`, `cycles`, `impact`, Rattlepack 호환 plumbing), 검증되는 바이너리 스냅샷 + 모듈 디스크 캐시 |

</details>

---

<a id="quick-start"></a>

## 빠른 시작

### 방법 1: 빌드된 바이너리 사용 (macOS Apple Silicon)

[Releases](https://github.com/ananjaemin/bloodpack/releases/tag/v0.1.0)에서 `2.4 MB` 독립 실행형 바이너리를 내려받습니다:

```sh
curl -fsSL https://github.com/ananjaemin/bloodpack/releases/download/v0.1.0/bloodpack-darwin-arm64 -o bloodpack
chmod +x bloodpack
./bloodpack doctor /path/to/your-rn-app
```

### 방법 2: 소스에서 빌드

[Blood](https://blood-lang.org) 툴체인(`v0.0.23+`)이 필요합니다:

```sh
export SDKROOT="$(xcrun --sdk macosx --show-sdk-path)"

blood check
blood test --release
blood build app --release --opt 3 --lto thin -o ./bloodpack
```

### 방법 3: React Native CLI에 바로 연결 (`react-native.config.js`)

[`adapters/react-native/commands.cjs`](adapters/react-native/commands.cjs)의 얇은 어댑터를 사용하면 `npx react-native bundle`, `npx react-native start`, Xcode, Gradle에 Bloodpack을 바로 연결할 수 있습니다(코어를 100% 순수 Blood로 유지하기 위해 어댑터는 `app/`과 `pkg/` 바깥에 둡니다):

```js
// react-native.config.js
module.exports = {
  commands: require('/path/to/bloodpack/adapters/react-native/commands.cjs'),
};
```

> 바이너리가 `PATH`에 없다면 `BLOODPACK_BIN=/path/to/bloodpack`을 설정하세요.

### 번들 & 서빙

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
<summary><strong>전체 CLI 플래그와 저수준 plumbing 명령어</strong></summary>

- **`bundle` 플래그**: `--root DIR`, `--platform ios|android`, `--dev` / `--prod`, `--minify` / `--no-minify`(기본값은 `!dev`), `--jsx classic|automatic`, `--fast-refresh`, `--no-polyfills`, `--no-parallel`, `--out FILE`, `--sourcemap-out FILE`, `--sourcemap-url URL`, `--assets-dest DIR`, `--hermes`, `--hermesc PATH`, `--cache-dir DIR`.
- **`serve` 플래그**: `--root DIR`, `--host ADDR`, `--lan`, `--port N`, `--entry FILE`, `--platform ios|android`, `--jsx classic|automatic`, `--no-fast-refresh`, `--no-polyfills`, `--no-parallel`, `--cache-dir DIR`.
  - `/index.js.bundle?platform=ios|android`, `/hot`(`HMRClient` WebSocket), `/rattle-hot`, `POST /symbolicate`, `/status`, `/assets/...`를 제공하며, `.env*`와 `tsconfig.json` 변경은 자동으로 다시 읽습니다.
- **Plumbing 명령어**(Rattlepack 호환): `resolve`, `batch`, `stream`, `observe`, `watch-stream`, `graph-core`, `link`, `check`, `extract`, `watch`, `daemon`.

</details>

---

<a id="diagnostics"></a>

## 진단

Bloodpack에는 **빌드가 깨진 상태에서도** 동작하는 그래프·환경 진단 도구 4가지가 내장되어 있습니다(모두 `--json` 지원):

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

## 현재 한계와 로드맵

- **Babel/플러그인 변환**: 커스텀 Babel 플러그인(예: `react-native-reanimated` worklet, NativeWind)은 아직 구현되지 않았습니다.
- **전체 스코프 AST 맹글링**: `pkg/transform/mangle.blood`는 보수적인 모듈 수준 렉시컬 맹글링을 사용합니다(`eval`/`with`가 있는 모듈은 건너뛰고, 추론되는 함수·클래스 이름은 보존). 스코프별 AST 이름 변경과 표현식 압축을 모두 적용하면 원본 JS 크기를 더 줄일 수 있습니다.
- **OS 백엔드**: 네이티브 파일 시스템 감시(`pkg/watch`)는 현재 macOS `FSEvents`만 지원합니다. Linux(`inotify`)와 Windows(`ReadDirectoryChangesW`) 백엔드는 지원 예정입니다.
- **모노레포 심볼릭 링크**: 온디맨드 `serve`는 기본적으로, 해석된 실제 경로가 `--root`를 벗어나는 엔트리포인트를 거부합니다.

---

## 크레딧 & 라이선스

[Blood](https://blood-lang.org)로 만들었으며 Rattlepack과 Metro에서 영감을 받았습니다. [MIT License](LICENSE)로 배포됩니다.
