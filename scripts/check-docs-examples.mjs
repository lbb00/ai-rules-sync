#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

function walkMdFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'dist') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkMdFiles(full, out);
    else if (entry.name.endsWith('.md')) out.push(path.relative(repoRoot, full));
  }
  return out.sort();
}

const mdFiles = [
  'README.md',
  'README_ZH.md',
  'skills/ais/SKILL.md',
  'verification/README.md',
  ...walkMdFiles(path.join(repoRoot, 'docs')),
].filter(f => fs.existsSync(path.join(repoRoot, f)));

const distCli = path.join(repoRoot, 'dist/index.js');
const schemaRes = spawnSync('node', [distCli, 'schema', '--json'], { cwd: repoRoot, encoding: 'utf8' });
if (schemaRes.status !== 0) { console.error('Failed to run ais schema --json:', schemaRes.stderr); process.exit(1); }
const schema = JSON.parse(schemaRes.stdout);

const validTopCommands = new Set();
for (const c of schema.commands) {
  validTopCommands.add(c.name);
  for (const a of c.aliases || []) validTopCommands.add(a);
}
const validBroadcastGroups = new Set(Object.keys(schema.broadcastGroups || {}));
const validTools = new Set();
const toolSubtypes = new Map();
for (const t of schema.tools) {
  validTools.add(t.cliName); validTools.add(t.tool);
  for (const a of t.aliases || []) validTools.add(a);
  const subs = new Set(t.subtypes || []);
  toolSubtypes.set(t.cliName, subs); toolSubtypes.set(t.tool, subs);
  for (const a of t.aliases || []) toolSubtypes.set(a, subs);
}

const validFlags = new Set([
  '-h', '--help', '-V', '-v', '--version',
  '--json', '--no-input', '--non-interactive', '-y', '--yes', '-t', '--target',
  '-l', '--local', '-g', '--global', '-u', '--user', '-d', '--target-dir',
  '--dry-run', '-f', '--force', '-i', '--interactive', '--skip-existing',
  '--quiet', '-q', '-s', '--source-dir', '-m', '--message', '-p', '--push',
  '--tools', '--all', '--profile', '--strict', '--adapters', '--link-mode',
  '--remote', '--fix', '--install', '--name', '--path', '--url', '--set',
  '--unset', '--list', '--delete', '--create', '--remove', '--add', '--show',
  '--shell', '--uninstall', '--no-color', '--verbose', '--format', '--output',
]);
function collectOpts(cmdList) {
  for (const c of cmdList || []) {
    for (const o of c.options || []) { if (o.short) validFlags.add(o.short); if (o.long) validFlags.add(o.long); }
    collectOpts(c.subcommands);
  }
}
for (const o of schema.globalOptions || []) { if (o.short) validFlags.add(o.short); if (o.long) validFlags.add(o.long); }
collectOpts(schema.commands);

const VALID_LINK_MODES = new Set(['auto', 'symlink', 'junction', 'hardlink', 'copy']);
const TOOL_VERBS = new Set(['add', 'remove', 'install', 'add-all', 'import', 'list']);

const errors = [];
let checkedCommands = 0;
let checkedJsonBlocks = 0;
let checkedLinks = 0;

function tokenizeShellLine(line) {
  const tokens = []; let cur = ''; let quote = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) { if (ch === quote) quote = null; else cur += ch; }
    else if (ch === '"' || ch === "'") quote = ch;
    else if (/\s/.test(ch)) { if (cur) { tokens.push(cur); cur = ''; } }
    else if (ch === '#' && !cur) break;
    else if ((ch === '|' || ch === '&' || ch === ';' || ch === '>') && !cur) break;
    else cur += ch;
  }
  if (cur) tokens.push(cur);
  return tokens;
}

const isPlaceholder = tok => /^<.*>$/.test(tok) || /^\[.*\]$/.test(tok) || tok.includes('<') || tok.startsWith('$') || tok === '...';
const FENCE_RE = new RegExp('^\\s*' + '`' + '`' + '`' + '([a-zA-Z0-9_-]*)');

for (const rel of mdFiles) {
  const text = fs.readFileSync(path.join(repoRoot, rel), 'utf8');
  const lines = text.split('\n');
  let inFence = false, fenceLang = '', fenceStartLine = 0, fenceBuf = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const fm = line.match(FENCE_RE);
    if (fm) {
      if (!inFence) { inFence = true; fenceLang = fm[1].toLowerCase(); fenceStartLine = i + 1; fenceBuf = []; }
      else {
        if (fenceLang === 'bash' || fenceLang === 'sh' || fenceLang === 'shell') {
          for (let j = 0; j < fenceBuf.length; j++) {
            const raw = fenceBuf[j].trim();
            if (!raw.startsWith('ais ')) continue;
            const tokens = tokenizeShellLine(raw);
            if (tokens.length < 2) continue;
            checkedCommands++;
            const cmd1 = tokens[1];
            if (cmd1.startsWith('-')) {
              if (!validFlags.has(cmd1)) errors.push({ file: rel, line: fenceStartLine + j + 1, command: raw, reason: 'Unknown global flag "' + cmd1 + '"' });
              continue;
            }
            if (cmd1 === 'git') continue;
            const isTop = validTopCommands.has(cmd1);
            const isBc = validBroadcastGroups.has(cmd1);
            const isTool = validTools.has(cmd1);
            if (!isTop && !isBc && !isTool && !isPlaceholder(cmd1)) {
              errors.push({ file: rel, line: fenceStartLine + j + 1, command: raw, reason: 'Unknown command/tool "' + cmd1 + '"' });
              continue;
            }
            if (isTool && tokens[2] && !tokens[2].startsWith('-') && !isPlaceholder(tokens[2])) {
              const sub = tokens[2];
              const allowedSubs = toolSubtypes.get(cmd1);
              if (!TOOL_VERBS.has(sub) && allowedSubs && !allowedSubs.has(sub)) {
                errors.push({ file: rel, line: fenceStartLine + j + 1, command: raw, reason: 'Tool "' + cmd1 + '" has no subtype/verb "' + sub + '"' });
              }
            }
            for (let k = 2; k < tokens.length; k++) {
              const tok = tokens[k];
              if (tok === '--') break;
              if (tok.startsWith('-') && !isPlaceholder(tok)) {
                const flagName = tok.includes('=') ? tok.slice(0, tok.indexOf('=')) : tok;
                if (!validFlags.has(flagName)) {
                  errors.push({ file: rel, line: fenceStartLine + j + 1, command: raw, reason: 'Unknown option flag "' + flagName + '"' });
                }
                if (flagName === '--link-mode') {
                  const val = tok.includes('=') ? tok.slice(tok.indexOf('=') + 1) : tokens[k + 1];
                  if (val && !isPlaceholder(val) && !VALID_LINK_MODES.has(val)) {
                    errors.push({ file: rel, line: fenceStartLine + j + 1, command: raw, reason: 'Invalid --link-mode value "' + val + '"' });
                  }
                }
              }
            }
          }
        } else if (fenceLang === 'json' || fenceLang === 'jsonc') {
          const joined = fenceBuf.join('\n').trim();
          if (joined.startsWith('{') && !joined.includes('//') && !joined.includes('...')) {
            try {
              const obj = JSON.parse(joined);
              if (obj && typeof obj === 'object' && ('version' in obj || 'sourceDir' in obj || 'cursor' in obj || 'claude' in obj)) {
                checkedJsonBlocks++;
                if ('version' in obj && obj.version !== 1) {
                  errors.push({ file: rel, line: fenceStartLine, reason: 'Unsupported config version ' + obj.version });
                }
                for (const [k, v] of Object.entries(obj)) {
                  if (v && typeof v === 'object' && !Array.isArray(v) && k !== 'sourceDir') {
                    for (const subVal of Object.values(v)) {
                      if (subVal && typeof subVal === 'object' && !Array.isArray(subVal)) {
                        for (const entry of Object.values(subVal)) {
                          if (entry && typeof entry === 'object' && 'linkMode' in entry && !VALID_LINK_MODES.has(entry.linkMode)) {
                            errors.push({ file: rel, line: fenceStartLine, reason: 'Invalid linkMode "' + entry.linkMode + '"' });
                          }
                        }
                      }
                    }
                  }
                }
              }
            } catch {}
          }
        }
        inFence = false; fenceLang = ''; fenceBuf = [];
      }
      continue;
    }
    if (inFence) { fenceBuf.push(line); continue; }

    for (const m of line.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
      const url = m[1];
      if (url.startsWith('#') || url.startsWith('mailto:')) continue;
      if (url.startsWith('https://github.com/lbb00/ai-rules-sync/')) {
        checkedLinks++;
        if (url.includes('/blob/master/') || url.includes('/tree/master/')) {
          errors.push({ file: rel, line: i + 1, url, reason: 'GitHub link points to master instead of main' });
          continue;
        }
        const ghMatch = url.match(/^https:\/\/github\.com\/lbb00\/ai-rules-sync\/(?:blob|tree)\/main\/([^#?]+)/);
        if (ghMatch && !fs.existsSync(path.join(repoRoot, ghMatch[1]))) {
          errors.push({ file: rel, line: i + 1, url, reason: 'GitHub main link target missing in repo: ' + ghMatch[1] });
        }
      } else if (!url.startsWith('http://') && !url.startsWith('https://')) {
        checkedLinks++;
        const cleanUrl = url.split('#')[0].split('?')[0];
        if (!cleanUrl) continue;
        const bases = cleanUrl.startsWith('/')
          ? [path.join(repoRoot, 'docs', cleanUrl.slice(1)), path.join(repoRoot, 'docs', 'public', cleanUrl.slice(1)), path.join(repoRoot, cleanUrl.slice(1))]
          : [path.resolve(path.dirname(path.join(repoRoot, rel)), cleanUrl)];
        const candidates = bases.flatMap(b => [b, b + '.md', path.join(b, 'index.md')]);
        if (!candidates.some(c => fs.existsSync(c))) {
          errors.push({ file: rel, line: i + 1, url, reason: 'Broken relative link "' + url + '"' });
        }
      }
    }
  }
}

if (errors.length > 0) {
  console.error('[DRIFT DETECTED] Docs example & link check failed (' + errors.length + ' issue(s)):');
  console.error(JSON.stringify(errors, null, 2));
  process.exit(1);
}
console.log('Docs examples & links OK (' + mdFiles.length + ' files, ' + checkedCommands + ' CLI examples, ' + checkedJsonBlocks + ' JSON configs, ' + checkedLinks + ' repo/relative links verified).');
