<p align="center">
  <img src="docs/assets/banner.jpg" alt="Bloodpack — 100% Pure Blood 製の React Native バンドラー" width="100%" />
</p>

<p align="center">
  <a href="README.md">English</a> · <a href="README.ko.md">한국어</a> · <a href="README.zh-CN.md">简体中文</a> · <strong>日本語</strong>
</p>

<p align="center">
  <strong>100% pure <a href="https://blood-lang.org">Blood</a> で書かれた、スタンドアロンの React Native バンドラー。</strong><br/>
  Node.js も Babel も SWC も C/C++ も不要。<code>unsafe</code> も <code>extern</code> も一切なし。<strong>2.4 MB</strong> のネイティブバイナリ 1 つだけで動きます。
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
  <a href="#benchmarks">ベンチマーク</a> •
  <a href="#ecosystem-showdown-7-react-native-bundlers">7 バンドラー比較</a> •
  <a href="#why-pure-blood">なぜ Pure Blood か</a> •
  <a href="#architecture">アーキテクチャ</a> •
  <a href="#quick-start">クイックスタート</a> •
  <a href="#diagnostics">診断</a> •
  <a href="#current-limits--roadmap">ロードマップ</a>
</p>

---

### 概要

| | |
|---|---|
| **圧倒的に速いコールド／ウォームビルド** | RN 0.89.1 の HelloWorld でキャッシュなしコールド **68.4 ms**、ウォーム **7.5 ms** · Facebook RNTester でコールド **108 ms**／ウォーム **8.9 ms** · Expo 58 + Expo Router でコールド **162 ms**／ウォーム **12.0 ms**（**Metro より 31×–114× 高速**、**Rollipop (Rolldown) 比でコールド 5.5×–7.5×／ウォーム 45×–63×**、**Re.Pack (Rspack + SWC) 比でコールド 15×–20×**） |
| **Fast Refresh 対応のライブサーバー** | マルチプラットフォームにオンデマンドで対応する HTTP/1.1 + RFC 6455 WebSocket `/hot`（`HMRClient`）+ `/symbolicate`。macOS ネイティブの `FSEvents` を利用し、編集から更新反映までのレイテンシは中央値 **36.1 ms** |
| **RN と Expo のパイプラインを丸ごとカバー** | リゾルバー（`tsconfig.json` の `paths`／`extends`、解像度違い（`@2x`／`@3x`）だけが存在するアセット、`try/catch` によるオプショナルな `require`）、TS/Flow/JSX/ESM→CJS トランスパイラー、short-circuit DCE、pure Blood 製のローカル識別子マングラー、`require.context`、Source Map v3 + Hermes `.hbc` の合成 |
| **実アプリで検証済み** | ワークスペースのリリーステスト **366 / 366** 件（実際の `hermesc` を含む）に加え、無改変の実アプリバンドル **12 / 12** 件（`HelloWorld`、`RNTesterApp`、Expo 58 の `main`、iOS と Android、prod と dev）を `hermesc` と Node VM での `AppRegistry` 登録で検証 |

---

<a id="benchmarks"></a>

## ベンチマーク

<p align="center">
  <img src="docs/assets/benchmarks.svg" alt="Bloodpack vs Rattlepack vs Metro — 無改変の実アプリ 3 種（iOS、5 回実行の中央値）" width="100%" />
</p>

計測環境は **Apple M1 Max（10 コア、macOS arm64）**、Node `v24.22.1`、Metro `0.88.2`、実際の `hermesc -O -g0 -emit-binary` です。以下の数値はすべて、他の負荷がない状態で**順次 5 回実行した中央値**です。どのツールが生成したバンドルも `hermesc` で正常にコンパイルでき（exit 0）、Bloodpack の prod／dev バンドル全 12 件は、Node VM 上のランタイム `AppRegistry` 登録も致命的エラーなしで通過しました。

### 1. HelloWorld（`@react-native-community/template@0.89.1`、prod モジュール約 512 個）

| 指標（iOS / Android） | Bloodpack（Pure Blood） | Rattlepack（Node + Rust/SWC） | Metro `0.88.2` | Bloodpack の高速化率 |
|---|---:|---:|---:|---:|
| **コールド Prod** *（キャッシュなし）* | **68.4 / 69.6 ms** | — | — | — |
| **コールド Prod** *（キャッシュ有効）* | **77.3 / 75.3 ms** | 579.1 / 586.3 ms | 2,819.9 / 2,825.1 ms | Metro 比 **36×–38×** · Rattlepack 比 **7.5×–7.8×** |
| **ウォーム Prod（キャッシュあり）** | **7.5 / 7.3 ms** | 78.5 / 82.8 ms | 856.1 / 793.5 ms | Metro 比 **109×–114×** · Rattlepack 比 **10.5×–11.3×** |
| **1 ファイル編集（キャッシュあり）**（`App.tsx`） | **37.5 / 37.2 ms** | 139.8 / 139.6 ms | — | Rattlepack 比 **3.7×–3.8×** |
| **ライブ HMR**（`App.tsx` → WS `/hot`） | **36.1 ms** *（29.7–45.4 ms）* | — | — | ネイティブ FSEvents + インクリメンタル再ビルド |
| **Prod JS / gzip-9**（iOS） | **1.27 MB / 257 KB** | 727 KB / 210 KB | 1.73 MB / 295 KB | Metro より **JS が 26% 小さい** |
| **Hermes `.hbc`**（iOS / Android） | **970 / 974 KB** | 879 / 882 KB | 934 / 937 KB | Metro との差は 4% 以内 |

### 2. Facebook RNTester（RN `0.89.1`、モジュール数 iOS 778 / Android 776 + アセットファミリー 45 個）

| 指標（iOS / Android） | Bloodpack（Pure Blood） | Rattlepack（Node + Rust/SWC） | Metro `0.88.2` | Bloodpack の高速化率 |
|---|---:|---:|---:|---:|
| **コールド Prod** *（キャッシュなし）* | **97.6 / 96.2 ms** | — | — | — |
| **コールド Prod** *（キャッシュ有効）* | **108.0 / 107.4 ms** | 882.4 / 958.1 ms | 3,400.2 / 3,485.4 ms | Metro 比 **31.5×–32.5×** · Rattlepack 比 **8.2×–8.9×** |
| **ウォーム Prod（キャッシュあり）** | **8.9 / 8.8 ms** | 85.9 / 89.9 ms | 886.3 / 856.4 ms | Metro 比 **97×–100×** · Rattlepack 比 **9.7×–10.2×** |
| **1 ファイル編集（キャッシュあり）**（`RNTesterAppShared.js`） | **58.1 / 59.3 ms** | 198.1 / 196.1 ms | — | Rattlepack 比 **3.3×–3.4×** |
| **Prod JS / gzip-9**（iOS） | **2.24 MB / 448 KB** | 1.48 MB / 382 KB | 3.27 MB / 506 KB | Metro より **JS が 31% 小さい** |
| **Hermes `.hbc`**（iOS / Android） | **1.77 / 1.78 MB** | 1.66 / 1.65 MB | 1.73 / 1.73 MB | Metro との差は 3% 以内 |

### 3. Expo 58 + Expo Router（`expo-template-default@58.0.41`、モジュール数 iOS 1,570 / Android 1,675 + アセット 20–23 個）

| 指標（iOS / Android） | Bloodpack（Pure Blood） | Rattlepack（standalone） | Expo Metro（`export:embed`） | Bloodpack の高速化率 |
|---|---:|---:|---:|---:|
| **コールド Prod** *（キャッシュなし）* | **147.3 / 157.0 ms** | — | — | — |
| **コールド Prod** *（キャッシュ有効）* | **161.8 / 175.1 ms** | 2,366.8 / 2,349.8 ms | 12,398.6 / 12,496.3 ms | Expo Metro 比 **71×–77×** · Rattlepack 比 **13.4×–14.6×** |
| **ウォーム Prod（キャッシュあり）** | **12.0 / 12.4 ms** | 289.1 / 360.1 ms | 1,318.3 / 1,391.9 ms | Expo Metro 比 **110×–112×** · Rattlepack 比 **24×–29×** |
| **1 ファイル編集（キャッシュあり）**（`src/app/index.tsx`） | **100.7 / 114.0 ms** | 633.3 / 693.2 ms | — | Rattlepack 比 **6.1×–6.3×** |
| **Prod JS / gzip-9**（iOS） | **3.17 MB / 627 KB** | 2.23 MB / 604 KB | 2.46 MB / 573 KB | ルート（`_layout`、`explore`、`index`）は `require.context` で解決 |
| **Hermes `.hbc`**（iOS / Android） | **2.58 / 2.79 MB** | 2.84 / 3.03 MB | 2.99 / 3.19 MB | **`.hbc` は Metro より 13%–14% 小さい** · **Rattlepack より 8%–9% 小さい** |

---

<a id="ecosystem-showdown-7-react-native-bundlers"></a>

### エコシステム対決：React Native バンドラー 7 種

現在のエコシステムで特に高速、または広く使われている React Native バンドラーを、同じ **`@react-native-community/template@0.89.1`** アプリで直接比較しました（ラテン方格で実行順をローテーションしながら交互に 5 回実行した中央値、iOS / Android の prod、Apple M1 Max）。すべてのバンドラーが `hermesc -O -g0` と、Node VM での `AppRegistry`（`HelloWorld`）検証を通過しています。

| バンドラー | エンジン | コールド *（キャッシュなし）* | コールド *（キャッシュ有効）* | ウォーム *（キャッシュあり）* | JS / gzip（iOS） | Hermes `.hbc`（iOS） | Bloodpack の高速化率 *（コールド / ウォーム）* |
|---|---|---:|---:|---:|---:|---:|---|
| **Bloodpack** | **100% Pure Blood** | **95.9 / 79.8 ms** | **114.6 / 86.9 ms** | **11.9 / 7.9 ms** | 1.27 MB / 257 KB | **970 KB** | **基準（1×）** |
| **Rollipop `1.0.0-beta.6`** | Rust（**Rolldown**） | 597.3 / 606.9 ms | 634.4 / 652.2 ms | 538.4 / 501.1 ms | 716 KB / 193 KB | 912 KB | コールド **5.5×–7.5×** · ウォーム **45×–63×** |
| **Rattlepack `0.8.0-alpha.0`** | Node + Rust/SWC | — | 769.2 / 739.1 ms | 104.0 / 90.1 ms | 727 KB / 210 KB | 879 KB | コールド **6.7×–8.5×** · ウォーム **8.7×–11.4×** |
| **Re.Pack `5.5.1` *（SWC minifier）*** | Rust（**Rspack `2.3.7`** + SWC） | 1,795.4 / 1,778.6 ms | 1,747.6 / 1,765.2 ms | 538.6 / 497.3 ms | 878 KB / 225 KB | 1,019 KB | コールド **15×–20×** · ウォーム **45×–63×** |
| **`react-native-esbuild` `0.6.0`** *（パッチ適用）* | Go（**esbuild `0.28.2`**） | 2,084.2 / 1,725.5 ms | — | — | 707 KB / 207 KB | 1,032 KB | キャッシュなしコールド **22×** |
| **Metro `0.88.2`** | Node + Babel（RN 標準） | — | 3,796.6 / 3,423.4 ms | 756.8 / 666.4 ms | 1.73 MB / 295 KB | 934 KB | コールド **33×–39×** · ウォーム **64×–84×** |
| **Re.Pack `5.5.1` *（デフォルトの Terser）*** | Rust（**Rspack `2.3.7`** + Terser） | 3,930.2 / 3,717.8 ms | 4,382.4 / 3,712.7 ms | 2,637.0 / 2,622.6 ms | 885 KB / 226 KB | 1,026 KB | コールド **38×–43×** · ウォーム **222×–332×** |

> Bloodpack の Hermes `.hbc`（**970 KB**）は、**Re.Pack + Rspack**（1,019–1,026 KB）と **`react-native-esbuild`**（1,032 KB）のどちらよりも小さく、Rust 製 Rolldown ベースの **Rollipop** と比べてもコールドで **5.5×–7.5×**、ウォームで **45×–63×** 高速です。

<details>
<summary><strong>計測方法と注意点（正直ベース）</strong></summary>

- **3 アプリのベンチマーク（セクション 1–3）**は、アイドル状態の M1 Max で順次実行しました（Bloodpack はキャッシュなし `68.4 ms` / ウォーム `7.5 ms`）。一方、**7 バンドラー比較**は、マシンに他の負荷がかかった状態（`loadavg ~30–36`）で、ラテン方格で順序をローテーションしながら 5 ラウンド実行しました。7 つすべてが同じ競合条件に置かれているため、相対比は公平に比較できます。
- **CLI の呼び出し方法**：Bloodpack と Rattlepack は直接実行し、Rollipop は独自の CLI を、Metro、Re.Pack、`react-native-esbuild` は React Native CLI を経由して実行しています。ソースマップ生成、アセットのコピー、Hermes コンパイルは、いずれも計測区間に含めていません。
- **ツールごとの補足**：
  - `react-native-esbuild@0.6.0` は、RN 0.89.1 ではそのままだと失敗します（`rn-get-polyfills`、`@react-native/assets-registry`、新しい Flow 構文が原因）。本ベンチマークではこれらの shim にパッチを当て、Flow ローダーを `flow-parser` に置き換えることで、ビルドして `hermesc` + `HelloWorld` の登録を通過できるようにしました。なお、このツールには永続ディスクキャッシュのモードがありません。
  - `@callstack/repack@5.5.1` + `@rspack/core@2.3.7` は、デフォルトの Terser minifier と、Rspack ネイティブの SWC minifier を使うチューニング構成（`enablePackageExports: true`、`ajv@8`）の両方で計測しました。Node VM での登録検証では、ネイティブの `ScriptManager` TurboModule をテストダブルで代替しています。
  - Bloodpack と Rattlepack の Expo 58 の計測は、いずれもカスタム Babel プラグインを使わず、スタンドアロンの JS/TS/Flow 変換で実行しています（`react-native-reanimated` の worklet は実機では Babel が必要です。*現在の制限*を参照してください）。また `expo export:embed` は、Metro の処理と合わせて Expo Router の静的ルートマニフェストも生成します。
- **出力サイズ**：Bloodpack の pure Blood 製 minifier は、空白・コメントの圧縮、short-circuit な boolean・定数分岐の DCE（`__DEV__`、`Platform.OS`、`process.env.NODE_ENV`）、到達しない分岐の依存関係の除去、保守的なモジュールレベルのローカル識別子マングリング（約 3 ms のオーバーヘッドで JS を約 11% 削減）を組み合わせています。Hermes バイトコードではもともとローカル変数名が取り除かれるため、`.hbc` のサイズを左右するのは識別子の長さよりも、主にデッドコード除去です。
- HelloWorld のベンチマークは、[`bench/rn89.mjs`](bench/rn89.mjs) を使って手元で再現できます：
  ```sh
  blood build app --release --opt 3 --lto thin -o ./bloodpack
  node bench/rn89.mjs --bin ./bloodpack --runs 5
  ```

</details>

---

<a id="why-pure-blood"></a>

## なぜ Pure Blood なのか

高速な JS バンドラーの多くは、Node.js のオーケストレーション層を組み込むか、C/Rust の FFI ブリッジをリンクしています。Bloodpack は、**ケイパビリティ検査を備えた単一言語のシステムコンパイラー**だけで、実用的な React Native ツールチェーンをどこまで作り切れるかを試す実験です。

1. **コンパイラーが保証する純粋なパス（`caps: []`）**：コンパイラーとグラフを担う 4 つのコアパッケージ（`pkg/graph`、`pkg/extract`、`pkg/sourcemap`、`pkg/transform`）は、いずれも空の代数的ケイパビリティ（`caps: []`）を宣言しています。Blood コンパイラーは、これらの内部でのファイルシステム、ネットワーク、クロック、FFI の呼び出しを静的に禁止します。そのため `app` は、抽出、トランスパイル、ソースマップのエンコードを `std.tasks.PoolTasks` で全 CPU コアへ安全に分散でき、並列ビルドと直列ビルドの**出力はバイト単位で完全に一致**します。
2. **検証付きの単一ファイル・バイナリスナップショットキャッシュ**：キャッシュを使うビルドでは毎回、ファイルの stat、シンボリックリンクの参照先、確認したディレクトリの一覧を正確に記録した、2 つのコンパクトなバイナリファイル（`snap-*` + `mods-*`）を書き出します。何も変更がなければ、Bloodpack はプロジェクトグラフ全体を **7–12 ms** で検証し、JS ファイルを 1 つもパースせずにバンドルを出力します。
3. **ランタイム依存ゼロ**：バンドラー、トランスパイラー、ウォッチャー、HTTP/WebSocket の HMR サーバー、診断ツール一式が、Thin LTO でコンパイルされて **2.4 MB** の単一実行ファイルにまとまります。

---

<a id="architecture"></a>

## アーキテクチャ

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
<summary><strong>ワークスペースを構成する 9 パッケージ</strong></summary>

| パッケージ | 名前空間 | Caps | 役割 |
|---|---|---|---|
| [`pkg/graph`](pkg/graph) | `bp_graph` | `[]` | Kosaraju SCC による循環検出、決定的な DFS バンドル順序、推移的な逆方向の無効化 |
| [`pkg/extract`](pkg/extract) | `bp_extract` | `[]` | 静的／動的 `import`、`require`、`try/catch` によるオプショナル `require`、`require.resolveWeak`、`require.context` に対応するシングルパス lexer |
| [`pkg/sourcemap`](pkg/sourcemap) | `bp_sourcemap` | `[]` | Base64-VLQ、Source Map v3 とインデックス形式の `sections`、Hermes バイトコードマップの合成、`/symbolicate` + コードフレーム |
| [`pkg/transform`](pkg/transform) | `bp_transform` | `[]` | 行番号を保持する TypeScript（`satisfies`、instantiation expression、山括弧キャスト、`readonly #field`）、Flow（`component(...)`、`interface {}`、`match`、クラスフィールドの連鎖アロー型）、JSX/TSX、ESM→Metro CJS、React Fast Refresh（`$RefreshReg$`/`$RefreshSig$`）、`env_defines`、short-circuit DCE、コンパクターと pure Blood 製のローカル識別子マングラー |
| [`pkg/resolver`](pkg/resolver) | `bp_resolver` | `Fs` | パッケージの `exports`／`imports`、プラットフォーム別拡張子（`.ios.tsx`、`.native.js`）、`tsconfig.json`／`jsconfig.json`（`paths`、`baseUrl`、`extends`、`${configDir}`、JSONC） |
| [`pkg/bundle`](pkg/bundle) | `bp_bundle` | `Fs, Process, Random` | Metro ランタイム prelude（`__d`/`__r`/`__s`/`__accept`）、RN の polyfill + `InitializeCore`、解像度違い（`@2x`/`@3x`）のみのアセットと複数スケールのアセットメタデータ + iOS/Android 向けコピー、ReDoS 耐性のある Thompson NFA 正規表現による `require.context` ビルダー、`DiskCache`、`hermesc` |
| [`pkg/watch`](pkg/watch) | `bp_watch` | `Fs, Libc, Net` | 監視ルート数が O(1) の macOS ネイティブ `FSEvents` ウォッチャー + 排他ロックした Unix ソケットの差分デーモン |
| [`pkg/hmr`](pkg/hmr) | `bp_hmr` | `Fs, Net, Clock, Crypto` | シングルスレッドのノンブロッキング HTTP/1.1 + RFC 6455 WebSocket サーバー、RN 標準の `HMRClient` `/hot` プロトコル、`/symbolicate`、オンデマンドのマルチプラットフォーム配信、厳格な `Host`/`Origin`/`Sec-Fetch-Site` チェック |
| [`app`](app) | `bloodpack` | `Host, Libc, Tasks` | フル機能の CLI（`bundle`、`serve`、`doctor`、`trace`、`cycles`、`impact`、および Rattlepack 互換の plumbing コマンド）、検証付きバイナリスナップショット + モジュールのディスクキャッシュ |

</details>

---

<a id="quick-start"></a>

## クイックスタート

### 方法 1：ビルド済みバイナリ（macOS Apple Silicon）

[Releases](https://github.com/ananjaemin/bloodpack/releases/tag/v0.1.0) から、`2.4 MB` のスタンドアロンバイナリをダウンロードします。

```sh
curl -fsSL https://github.com/ananjaemin/bloodpack/releases/download/v0.1.0/bloodpack-darwin-arm64 -o bloodpack
chmod +x bloodpack
./bloodpack doctor /path/to/your-rn-app
```

### 方法 2：ソースからビルド

[Blood](https://blood-lang.org) ツールチェーン（`v0.0.23+`）が必要です。

```sh
export SDKROOT="$(xcrun --sdk macosx --show-sdk-path)"

blood check
blood test --release
blood build app --release --opt 3 --lto thin -o ./bloodpack
```

### 方法 3：React Native CLI への組み込み（`react-native.config.js`）

[`adapters/react-native/commands.cjs`](adapters/react-native/commands.cjs) の薄いアダプターを使うと、`npx react-native bundle`、`npx react-native start`、Xcode、Gradle から Bloodpack をそのまま利用できます（コアを 100% pure Blood に保つため、アダプターは `app/` と `pkg/` の外に置いています）。

```js
// react-native.config.js
module.exports = {
  commands: require('/path/to/bloodpack/adapters/react-native/commands.cjs'),
};
```

> バイナリが `PATH` にない場合は、`BLOODPACK_BIN=/path/to/bloodpack` を設定してください。

### バンドルと開発サーバー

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
<summary><strong>CLI フラグ一覧と低レベル plumbing コマンド</strong></summary>

- **`bundle` のフラグ**：`--root DIR`、`--platform ios|android`、`--dev` / `--prod`、`--minify` / `--no-minify`（デフォルトは `!dev`）、`--jsx classic|automatic`、`--fast-refresh`、`--no-polyfills`、`--no-parallel`、`--out FILE`、`--sourcemap-out FILE`、`--sourcemap-url URL`、`--assets-dest DIR`、`--hermes`、`--hermesc PATH`、`--cache-dir DIR`。
- **`serve` のフラグ**：`--root DIR`、`--host ADDR`、`--lan`、`--port N`、`--entry FILE`、`--platform ios|android`、`--jsx classic|automatic`、`--no-fast-refresh`、`--no-polyfills`、`--no-parallel`、`--cache-dir DIR`。
  - `/index.js.bundle?platform=ios|android`、`/hot`（`HMRClient` WebSocket）、`/rattle-hot`、`POST /symbolicate`、`/status`、`/assets/...` を配信し、`.env*` と `tsconfig.json` は自動で再読み込みします。
- **plumbing コマンド**（Rattlepack 互換）：`resolve`、`batch`、`stream`、`observe`、`watch-stream`、`graph-core`、`link`、`check`、`extract`、`watch`、`daemon`。

</details>

---

<a id="diagnostics"></a>

## 診断

Bloodpack には、依存グラフと環境を調べる診断コマンドが 4 つ組み込まれています。**ビルドが壊れていても**動作し、すべて `--json` に対応しています。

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

## 現在の制限とロードマップ

- **Babel／プラグイン変換**：カスタム Babel プラグイン（`react-native-reanimated` の worklet や NativeWind など）は、まだ実装していません。
- **全スコープの AST マングリング**：`pkg/transform/mangle.blood` は、保守的なモジュールレベルのレキシカルマングリングを行います（`eval`／`with` を含むモジュールはスキップし、推論される関数名・クラス名は保持します）。スコープ単位で AST 全体をリネームし、式を圧縮すれば、生の JS サイズはさらに削減できます。
- **OS バックエンド**：ネイティブのファイルシステム監視（`pkg/watch`）は、現時点では macOS の `FSEvents` のみが対象です。Linux（`inotify`）と Windows（`ReadDirectoryChangesW`）のバックエンドは今後対応予定です。
- **モノレポのシンボリックリンク**：オンデマンドの `serve` は、解決後の realpath が `--root` の外に出るエントリポイントをデフォルトで拒否します。

---

## クレジットとライセンス

[Blood](https://blood-lang.org) で構築し、Rattlepack と Metro に着想を得ています。[MIT License](LICENSE) で公開しています。
