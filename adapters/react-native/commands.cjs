'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');

// Drop-in React Native Community CLI commands for react-native.config.js:
//
//   module.exports = {
//     commands: require('path/to/bloodpack/adapters/react-native/commands.cjs'),
//   };
//
// Set BLOODPACK_BIN=/path/to/bloodpack if `bloodpack` is not on PATH.

function resolveBinary() {
  if (process.env.BLOODPACK_BIN) return process.env.BLOODPACK_BIN;
  const local = path.resolve(__dirname, '../../bloodpack');
  if (fs.existsSync(local)) return local;
  return 'bloodpack';
}

function defaultCacheDir(root) {
  return path.join(root, 'node_modules', '.cache', 'bloodpack');
}

async function runBloodpack(args) {
  const bin = resolveBinary();
  const child = spawn(bin, args, { stdio: 'inherit' });
  const ignoreSigint = () => {};
  const forwardSigterm = () => child.kill('SIGTERM');
  process.on('SIGINT', ignoreSigint);
  process.on('SIGTERM', forwardSigterm);
  try {
    const [code, signal] = await once(child, 'exit');
    if (code) throw new Error(`bloodpack exited with code ${code}`);
    if (signal && signal !== 'SIGINT' && signal !== 'SIGTERM') {
      throw new Error(`bloodpack stopped by signal ${signal}`);
    }
  } finally {
    process.off('SIGINT', ignoreSigint);
    process.off('SIGTERM', forwardSigterm);
  }
}

const bundle = {
  name: 'bundle',
  description: 'Build a React Native JavaScript bundle with Bloodpack.',
  options: [
    { name: '--entry-file <path>', description: 'Entry file, absolute or relative to project root' },
    { name: '--platform <string>', description: 'Either "ios" or "android"', default: 'ios' },
    { name: '--dev [boolean]', description: 'Build a development bundle', parse: v => v !== 'false', default: true },
    { name: '--minify [boolean]', description: 'Minify bundle (defaults to opposite of --dev)', parse: v => v !== 'false' },
    { name: '--bundle-output <string>', description: 'File to write the JS bundle to' },
    { name: '--sourcemap-output <string>', description: 'File to write the source map to' },
    { name: '--assets-dest <string>', description: 'Directory to copy assets to' },
    { name: '--reset-cache', description: 'Clear Bloodpack disk cache before bundling' },
    { name: '--config-cmd <string>', description: 'Accepted for Xcode build phases, unused' },
    { name: '--load-config <string>', description: 'Accepted for Xcode build phases, unused' },
  ],
  async func(_argv, { root }, args) {
    if (!args.entryFile || !args.bundleOutput) {
      throw new Error('Expected --entry-file and --bundle-output');
    }
    const dev = args.dev !== false;
    const minify = args.minify === undefined ? !dev : Boolean(args.minify);
    const cacheDir = defaultCacheDir(root);
    if (args.resetCache) {
      fs.rmSync(cacheDir, { recursive: true, force: true });
    }
    const flags = [
      'bundle',
      args.entryFile,
      '--root', root,
      '--platform', args.platform || 'ios',
      dev ? '--dev' : '--prod',
      minify ? '--minify' : '--no-minify',
      '--out', args.bundleOutput,
      '--cache-dir', cacheDir,
    ];
    if (args.sourcemapOutput) flags.push('--sourcemap-out', args.sourcemapOutput);
    if (args.assetsDest) flags.push('--assets-dest', args.assetsDest);
    return runBloodpack(flags);
  },
};

const start = {
  name: 'start',
  description: 'Start the Bloodpack development and Fast Refresh server.',
  options: [
    { name: '--port <number>', description: 'Port to listen on (defaults to RCT_METRO_PORT or 8081)' },
    { name: '--projectRoot <path>', description: 'Directory of the app' },
    { name: '--reset-cache, --resetCache', description: 'Clear Bloodpack disk cache before starting' },
    { name: '--no-interactive', description: 'Accepted for CLI compatibility' },
  ],
  async func(_argv, { root }, args) {
    const projectRoot = args.projectRoot || root;
    const cacheDir = defaultCacheDir(projectRoot);
    if (args.resetCache) {
      fs.rmSync(cacheDir, { recursive: true, force: true });
    }
    const port = String(args.port || process.env.RCT_METRO_PORT || '8081');
    const flags = [
      'serve',
      '--root', projectRoot,
      '--port', port,
      '--cache-dir', cacheDir,
    ];
    return runBloodpack(flags);
  },
};

module.exports = [bundle, start];
