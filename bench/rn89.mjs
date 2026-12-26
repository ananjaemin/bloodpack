#!/usr/bin/env node
/**
 * Reproducible head-to-head benchmark on a real React Native 0.89.1 app
 * (@react-native-community/template@0.89.1): Bloodpack vs Metro.
 *
 * Usage:
 *   blood build app --release -o ./bloodpack
 *   node bench/rn89.mjs --bin ./bloodpack --runs 5
 *
 * Optional flags:
 *   --bin PATH      Path to compiled bloodpack binary (default: ./bloodpack)
 *   --runs N        Number of interleaved runs per platform (default: 5)
 *   --platforms P   Comma-separated platforms (default: ios,android)
 *   --keep-app DIR  Reuse or preserve the unpacked RN 0.89.1 fixture directory
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

function parseArgs(argv) {
  const opts = {
    bin: path.resolve('bloodpack'),
    runs: 5,
    platforms: ['ios', 'android'],
    keepApp: null,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--bin' && argv[i + 1]) opts.bin = path.resolve(argv[++i]);
    else if (arg === '--runs' && argv[i + 1]) opts.runs = Math.max(1, Number(argv[++i]) || 5);
    else if (arg === '--platforms' && argv[i + 1]) opts.platforms = argv[++i].split(',').filter(Boolean);
    else if (arg === '--keep-app' && argv[i + 1]) opts.keepApp = path.resolve(argv[++i]);
  }
  return opts;
}

const median = (arr) => [...arr].sort((a, b) => a - b)[Math.floor(arr.length / 2)];

function prepareApp(appDir) {
  if (fs.existsSync(path.join(appDir, 'node_modules/react-native/package.json'))) return;
  const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'bp-rn89-stage-'));
  try {
    const tgz = execFileSync('npm', ['pack', '--silent', '@react-native-community/template@0.89.1'], {
      cwd: stage,
      encoding: 'utf8',
    }).trim();
    execFileSync('tar', ['-xzf', tgz], { cwd: stage });
    fs.mkdirSync(path.dirname(appDir), { recursive: true });
    fs.cpSync(path.join(stage, 'package/template'), appDir, { recursive: true });
    execFileSync('npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund'], {
      cwd: appDir,
      stdio: 'inherit',
    });
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
  }
}

function runMetro(root, platform, cacheDir, outFile) {
  const script = `
    const fs = require('node:fs');
    const path = require('node:path');
    const { createRequire } = require('node:module');
    const root = process.argv[1], platform = process.argv[2], dir = process.argv[3], out = process.argv[4];
    process.chdir(root);
    const req = createRequire(path.join(root, 'package.json'));
    const metro = req('metro');
    (async () => {
      const config = await metro.loadConfig({ cwd: root, maxWorkers: 4 });
      config.reporter = { update() {} };
      config.resolver.useWatchman = false;
      config.cacheStores = [new (req('metro-cache').FileStore)({ root: dir })];
      config.fileMapCacheDirectory = dir;
      const res = await metro.runBuild(config, {
        entry: 'index.js',
        platform,
        dev: false,
        minify: true,
        sourceMap: false,
      });
      fs.writeFileSync(out, res.code);
    })().catch((e) => { console.error(e); process.exit(1); });
  `;
  const t0 = performance.now();
  execFileSync(process.execPath, ['-e', script, root, platform, cacheDir, outFile], {
    env: { ...process.env, NODE_ENV: 'production' },
    stdio: 'pipe',
    timeout: 180_000,
  });
  return +(performance.now() - t0).toFixed(2);
}

function runBloodpack(bin, root, platform, cacheDir, outFile, extraFlags = []) {
  const args = ['bundle', 'index.js', '--root', root, '--platform', platform, '--prod', '--out', outFile, ...extraFlags];
  if (cacheDir) args.push('--cache-dir', cacheDir);
  const t0 = performance.now();
  execFileSync(bin, args, { stdio: 'pipe', timeout: 180_000 });
  return +(performance.now() - t0).toFixed(2);
}

function findHermesc(appReq) {
  const base = path.dirname(appReq.resolve('hermes-compiler'));
  const sub = process.platform === 'darwin' ? 'osx-bin/hermesc' : 'linux64-bin/hermesc';
  const candidate = path.join(base, 'hermesc', sub);
  return fs.existsSync(candidate) ? candidate : null;
}

const opts = parseArgs(process.argv.slice(2));
if (!fs.existsSync(opts.bin)) {
  console.error(`Bloodpack binary not found at ${opts.bin}. Build it first:\n  blood build app --release -o ./bloodpack`);
  process.exit(1);
}

const ownedDir = !opts.keepApp;
const appDir = opts.keepApp || path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bp-rn89-')), 'app');
const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bp-rn89-work-'));

try {
  prepareApp(appDir);
  const root = fs.realpathSync(appDir);
  const appReq = createRequire(path.join(root, 'package.json'));
  const hermesc = findHermesc(appReq);

  const report = {
    meta: {
      cpu: os.cpus()[0].model,
      cores: os.cpus().length,
      os: `${os.platform()} ${os.arch()} ${os.release()}`,
      node: process.version,
      rn: appReq('react-native/package.json').version,
      metro: appReq('metro/package.json').version,
      bloodpackBytes: fs.statSync(opts.bin).size,
      runs: opts.runs,
    },
    platforms: {},
  };

  for (const platform of opts.platforms) {
    const bpOneshot = [];
    const bpSerial = [];
    const bpCold = [];
    const bpWarm = [];
    const metroCold = [];
    const metroWarm = [];
    const sizes = {};

    for (let i = 0; i < opts.runs; i++) {
      const d1 = fs.mkdtempSync(path.join(workDir, `bp-one-${i}-`));
      bpOneshot.push(runBloodpack(opts.bin, root, platform, null, path.join(d1, 'app.js')));
      bpSerial.push(runBloodpack(opts.bin, root, platform, null, path.join(d1, 'ser.js'), ['--no-parallel']));
      fs.rmSync(d1, { recursive: true, force: true });

      const order = i % 2 === 0 ? ['bloodpack', 'metro'] : ['metro', 'bloodpack'];
      for (const tool of order) {
        const dir = fs.mkdtempSync(path.join(workDir, `${tool}-${platform}-${i}-`));
        const out = path.join(dir, 'app.js');
        if (tool === 'bloodpack') {
          bpCold.push(runBloodpack(opts.bin, root, platform, dir, out));
          bpWarm.push(runBloodpack(opts.bin, root, platform, dir, out));
        } else {
          metroCold.push(runMetro(root, platform, dir, out));
          metroWarm.push(runMetro(root, platform, dir, out));
        }
        if (i === 0) {
          const buf = fs.readFileSync(out);
          let hbc = null;
          if (hermesc) {
            execFileSync(hermesc, ['-w', '-O', '-g0', '-emit-binary', '-out', `${out}.hbc`, out]);
            hbc = fs.statSync(`${out}.hbc`).size;
          }
          sizes[tool] = { bytes: buf.length, gzip: gzipSync(buf, { level: 9 }).length, hbc };
        }
        fs.rmSync(dir, { recursive: true, force: true });
      }
    }

    report.platforms[platform] = {
      bloodpack: {
        oneshotColdMedianMs: median(bpOneshot),
        oneshotSerialMedianMs: median(bpSerial),
        cachedColdMedianMs: median(bpCold),
        warmMedianMs: median(bpWarm),
        ...sizes.bloodpack,
      },
      metro: {
        cachedColdMedianMs: median(metroCold),
        warmMedianMs: median(metroWarm),
        ...sizes.metro,
      },
    };
  }

  console.log(JSON.stringify(report, null, 2));
} finally {
  fs.rmSync(workDir, { recursive: true, force: true });
  if (ownedDir) fs.rmSync(path.dirname(appDir), { recursive: true, force: true });
}
