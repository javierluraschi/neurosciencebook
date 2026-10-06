#!/usr/bin/env node
// Deploys the built website (dist/) to Cloudish (https://cloudish.ai): packs it
// with deploy/Dockerfile and deploy/nginx.conf into a build context, uploads it,
// and follows the server-side build until the new version is live. Build first:
//
//   npm run all && npm run deploy
//
// The API key comes from $CLOUDISH_API_KEY, or from a gitignored .env file
// (CLOUDISH_API_KEY=...). GitHub Actions runs the same script on every push to
// master (.github/workflows/deploy.yml).

import fs from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT, DIST } from './build.mjs';

const API = 'https://cloudish.ai/api/v1';
const PROJECT = {
  name: 'neurosciencebook',
  port: '8080',
  // nginx serving static files needs very little: the smallest, "shared" size.
  cpuCores: '0.1',
  memoryGb: '0.2',
};

function apiKey() {
  if (process.env.CLOUDISH_API_KEY) return process.env.CLOUDISH_API_KEY;
  const env = path.join(ROOT, '.env');
  const line = existsSync(env) && readFileSync(env, 'utf8').match(/^CLOUDISH_API_KEY=(.+)$/m);
  if (line) return line[1].trim();
  throw new Error('No API key: set CLOUDISH_API_KEY or add it to .env');
}

const key = apiKey();
async function api(method, url, body) {
  const res = await fetch(API + url, { method, headers: { Authorization: `Bearer ${key}` }, body });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${url}: HTTP ${res.status} ${data.error || JSON.stringify(data)}`);
  return data;
}

if (!existsSync(path.join(DIST, 'index.html'))) throw new Error('dist/ is empty: run `npm run all` (or `npm run build`) first');
if (!existsSync(path.join(DIST, 'downloads'))) console.warn('warning: dist/downloads/ is missing, so the site will have no PDF or EPUB');

// Build context: Dockerfile + nginx.conf + site/
const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'nb-deploy-'));
const ctx = path.join(tmp, 'context');
await fs.cp(path.join(ROOT, 'deploy'), ctx, { recursive: true });
await fs.cp(DIST, path.join(ctx, 'site'), { recursive: true, filter: (src) => path.basename(src) !== '.DS_Store' });
const archive = path.join(tmp, 'context.tar.gz');
// COPYFILE_DISABLE keeps macOS tar from adding AppleDouble (._*) files.
execFileSync('tar', ['-czf', archive, '-C', ctx, '.'], { env: { ...process.env, COPYFILE_DISABLE: '1' } });
const bytes = (await fs.stat(archive)).size;
console.log(`uploading ${(bytes / 1e6).toFixed(1)} MB`);

const form = new FormData();
for (const [k, v] of Object.entries(PROJECT)) form.set(k, v);
form.set('context', new Blob([await fs.readFile(archive)], { type: 'application/gzip' }), 'context.tar.gz');
const created = await api('POST', '/projects', form);
await fs.rm(tmp, { recursive: true, force: true });
const projectPath = created.project.path;
const buildId = created.build?.id;
if (!buildId) throw new Error(`no build started: ${JSON.stringify(created)}`);
console.log(`project ${projectPath}, build ${buildId}`);

// Follow the build. Each poll returns the current log tail, so print each line once.
const seen = new Set();
for (;;) {
  await new Promise((r) => setTimeout(r, 3000));
  const { build } = await api('GET', `/images/builds/${buildId}`);
  for (const l of (build.logs || '').split('\n')) {
    if (!l.trim() || l.startsWith('---') || seen.has(l)) continue;
    seen.add(l);
    console.log(`  ${l}`);
  }
  if (build.status === 'failed') throw new Error(`build failed: ${build.error || 'see the log above'}`);
  if (build.status === 'succeeded') break;
}

const { project } = await api('GET', `/projects/${projectPath}`);
const subdomain = project?.subdomain;
const { domains = [] } = await api('GET', `/projects/${projectPath}/domains`).catch(() => ({}));
console.log(`\nlive at ${subdomain?.url || '(no subdomain)'}`);
for (const d of domains) console.log(`domain ${d.host}: ${d.status}${d.redirect ? ' (redirects)' : ''}`);
