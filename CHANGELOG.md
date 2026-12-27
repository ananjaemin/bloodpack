# Changelog

All notable changes to Bloodpack are documented in this file.

## 0.1.0 - 2026-12-26

First public release of Bloodpack, a standalone React Native bundler written in pure Blood (`0.0.23`).

### Added
- Pure-Blood React Native bundler pipeline (`bp_graph`, `bp_resolver`, `bp_extract`, `bp_transform`, `bp_sourcemap`, `bp_bundle`, `bp_watch`, `bp_hmr`, `app`).
- Resolver supporting `tsconfig.json` `paths`/`extends`, density-only `@2x`/`@3x` asset families, `require.context`, and `try/catch` optional `require`.
- TypeScript, Flow, JSX, and ESM-to-CJS transpiler with short-circuit dead-code elimination and local identifier mangling.
- Source Map v3 emission and Hermes `.hbc` bytecode compilation with composed source maps.
- Verified binary snapshot cache and live HMR WebSocket `/hot` Fast Refresh over native filesystem watching.
- Diagnostic CLI commands (`doctor`, `trace`, `cycles`, `impact`) and thin React Native CLI adapter (`adapters/react-native/commands.cjs`).
- Benchmark suite and documentation covering RN HelloWorld, RNTester, and Expo 58 + Expo Router.
