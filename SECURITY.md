# Security Policy

## Reporting a Vulnerability

Please report security issues privately through GitHub Security Advisories for this repository:

https://github.com/ananjaemin/bloodpack/security/advisories/new

Do not open a public GitHub issue for suspected security vulnerabilities. Include a clear description, reproduction steps, and affected commit or release version.

## Supported Versions

Bloodpack is pre-alpha software targeting pre-alpha Blood (`0.0.23`). Security fixes are applied on the `main` branch and included in the next release.

## Security Boundaries & Capability Model

Bloodpack enforces strict Blood capability boundaries across workspace packages:

- **Pure packages (`caps: []`)**: `bp_graph`, `bp_extract`, `bp_sourcemap`, and `bp_transform` have no filesystem, network, process, or FFI access.
- **Native / FFI boundary**: `bp_watch` (and `app`) declare `ffi: Ffi {}` and grant `allow_ffi: true` solely to the official Blood standard packages `watch` and `walk` (`anomalyco/blood`, pinned by commit and hash in `package.lock`) for native filesystem watching (`FSEvents` / `kqueue`) and directory traversal. Bloodpack contains zero custom C/C++/Obj-C source files, zero `unsafe`, and zero `extern` blocks.
- **Subprocess execution**: `bp_bundle` uses `std.sys.Process` exclusively to invoke the Hermes compiler (`hermesc`) when `--hermes` bytecode emission is requested, passing arguments directly as a list without a shell wrapper.
- **Hashing**: `std.crypto` is used only for non-secret content hashing (cache keys, bundle/asset digests) and the RFC 6455 WebSocket `Sec-WebSocket-Accept` handshake in the local HMR dev server.
