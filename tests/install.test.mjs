// The installer's --index, --check, and retired-agent removal, run as a child process against a
// temp copy of this repository (so lesson and budget fixtures never touch the real one) and a
// temp home (never the real ~/.claude).   node --test tests/install.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');

const LESSON = (name, scope, title, description) => [
  '---', `name: ${name}`, `scope: ${scope}`, `description: ${description}`, 'origin: test, 2026-10-27', '---', '',
  ...(title ? [`# ${title}`, ''] : []), 'Body text.', '',
].join('\n');

// A copy of the parts of the repository the installer reads, with fixture lessons in place of
// the real ones, plus an empty home. Both are removed when the test ends.
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'meritprompts-install-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const repo = join(root, 'repo');
  const home = join(root, 'home');
  mkdirSync(home);
  for (const part of ['install.mjs', 'AGENTS.md', 'CLAUDE.md', 'CODEX.md', 'GEMINI.md', 'agents', 'gemini-agents', 'skills']) cpSync(join(REPO, part), join(repo, part), { recursive: true });
  mkdirSync(join(repo, 'lessons', 'global'), { recursive: true });
  mkdirSync(join(repo, 'lessons', 'fam'), { recursive: true });
  writeFileSync(join(repo, 'lessons', 'global', 'b-second.md'), LESSON('b-second', 'global', 'Second lesson', 'What the second one says.'));
  writeFileSync(join(repo, 'lessons', 'global', 'a-first.md'), LESSON('a-first', 'global', 'First lesson', '"Quoted description, in every project."'));
  writeFileSync(join(repo, 'lessons', 'fam', 'no-title.md'), LESSON('no-title', 'fam', null, 'A lesson with no heading.'));
  const run = (...args) => spawnSync(process.execPath, [join(repo, 'install.mjs'), '--home', home, ...args], { encoding: 'utf8' });
  return { repo, home, run };
}

test('--index writes one exact line per lesson under the heading and intro', (t) => {
  const { repo, run } = fixture(t);
  writeFileSync(join(repo, 'lessons', 'global', 'INDEX.md'), 'stale\n');
  const r = run('--index');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Lesson indexes written for: fam, global/);
  assert.equal(readFileSync(join(repo, 'lessons', 'global', 'INDEX.md'), 'utf8'), [
    '# Global lessons',
    '',
    'Standing preferences and corrections that apply to every repository. One line per lesson; read',
    'the lesson file only when its line is relevant. Maintained by `/lesson`.',
    '',
    '- [First lesson](a-first.md): Quoted description, in every project.',
    '- [Second lesson](b-second.md): What the second one says.',
    '',
  ].join('\n'));
  assert.equal(readFileSync(join(repo, 'lessons', 'fam', 'INDEX.md'), 'utf8'),
    '# Lessons for the fam family\n\n- [no-title](no-title.md): A lesson with no heading.\n');
});

test('Codex install previews, backs up, preserves config, checks drift and is idempotent', (t) => {
  const { repo, home, run } = fixture(t);
  assert.equal(run('--index').status, 0);
  writeFileSync(join(home, 'AGENTS.md'), 'user instructions\n');
  writeFileSync(join(home, 'config.toml'), 'model = "user-model"\n');
  writeFileSync(join(home, 'AGENTS.override.md'), 'override\n');
  const before = readdirSync(home).sort();
  const dry = run('--codex');
  assert.equal(dry.status, 0, dry.stderr);
  assert.deepEqual(readdirSync(home).sort(), before);
  assert.equal(readFileSync(join(home, 'AGENTS.md'), 'utf8'), 'user instructions\n');
  assert.equal(run('--codex', '--check', '--apply').status, 1);
  assert.equal(readFileSync(join(home, 'AGENTS.md'), 'utf8'), 'user instructions\n');
  const applied = run('--codex', '--apply');
  assert.equal(applied.status, 0, applied.stderr);
  assert.match(applied.stderr, /AGENTS.override.md/);
  const installed = readFileSync(join(home, 'AGENTS.md'), 'utf8');
  assert.ok(installed.includes(readFileSync(join(repo, 'CODEX.md'), 'utf8')));
  assert.match(installed, /First lesson/);
  assert.doesNotMatch(installed, /Opus|Sonnet|Haiku|Fable|model: "haiku"/,
    'Codex guidance must not inherit Claude model routing');
  assert.doesNotMatch(installed, /gpt-6-astra/, 'Astra must not appear as a selectable Codex model');
  assert.match(installed, /Lead supervisor \| `gpt-6\.1-sol` \| `max`/);
  assert.match(installed, /Heavy worker \| `gpt-6\.1-sol` \| `max`/);
  assert.match(installed, /tools\/branch.mjs/);
  assert.ok(installed.includes(`${repo.replace(/\\/g, '/')}/lessons/global/a-first.md`));
  assert.ok(installed.includes(`${repo.replace(/\\/g, '/')}/CODEX.md`));
  assert.equal(readFileSync(join(home, 'config.toml'), 'utf8'), 'model = "user-model"\n');
  assert.equal(readFileSync(join(home, 'AGENTS.override.md'), 'utf8'), 'override\n');
  assert.ok(!existsSync(join(home, 'settings.json')));
  assert.ok(!existsSync(join(home, 'agents')));
  const copies = readdirSync(join(home, 'backups'));
  assert.equal(copies.length, 1);
  assert.equal(readFileSync(join(home, 'backups', copies[0]), 'utf8'), 'user instructions\n');
  assert.match(run('--codex', '--apply').stdout, /nothing to change/);
  assert.equal(run('--codex', '--check').status, 0);
  writeFileSync(join(repo, 'CODEX.md'), 'changed adapter\n');
  assert.equal(run('--codex', '--check').status, 1);
});

test('Codex install honors CODEX_HOME without creating Claude configuration', (t) => {
  const { repo, home, run } = fixture(t);
  assert.equal(run('--index').status, 0);
  const result = spawnSync(process.execPath, [join(repo, 'install.mjs'), '--codex', '--apply'], {
    encoding: 'utf8', env: { ...process.env, CODEX_HOME: home },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(readdirSync(home), ['AGENTS.md']);
});

test('Gemini install previews, backs up, preserves config, enforces 24 KB limit, checks drift and is idempotent', (t) => {
  const { repo, home, run } = fixture(t);
  assert.equal(run('--index').status, 0);
  writeFileSync(join(home, 'AGENTS.md'), 'old agents\n');
  writeFileSync(join(home, 'GEMINI.md'), 'old gemini\n');
  mkdirSync(join(home, 'agents'), { recursive: true });
  writeFileSync(join(home, 'agents', 'worker.md'), 'old gemini worker\n');
  writeFileSync(join(home, 'agents', 'mine.md'), 'user custom agent\n');
  writeFileSync(join(home, 'config.json'), '{"plugins":{}}\n');
  writeFileSync(join(home, 'mcp_config.json'), '{}\n');
  mkdirSync(join(home, 'plugins', 'demo'), { recursive: true });
  writeFileSync(join(home, 'plugins', 'demo', 'plugin.json'), '{"name":"demo"}\n');
  const before = readdirSync(home).sort();
  const dry = run('--gemini');
  assert.equal(dry.status, 0, dry.stderr);
  assert.deepEqual(readdirSync(home).sort(), before);
  assert.equal(readFileSync(join(home, 'AGENTS.md'), 'utf8'), 'old agents\n');
  assert.equal(readFileSync(join(home, 'GEMINI.md'), 'utf8'), 'old gemini\n');
  assert.equal(readFileSync(join(home, 'agents', 'worker.md'), 'utf8'), 'old gemini worker\n');
  assert.ok(!existsSync(join(home, 'backups')), 'dry run creates no backups directory');
  assert.equal(run('--gemini', '--check', '--apply').status, 1);
  assert.equal(readFileSync(join(home, 'GEMINI.md'), 'utf8'), 'old gemini\n');
  const applied = run('--gemini', '--apply');
  assert.equal(applied.status, 0, applied.stderr);
  const installedAgents = readFileSync(join(home, 'AGENTS.md'), 'utf8');
  const installedGemini = readFileSync(join(home, 'GEMINI.md'), 'utf8');
  const repoPosix = repo.replace(/\\/g, '/');
  assert.ok(installedAgents.includes(`${repoPosix}/GEMINI.md`));
  assert.match(installedAgents, /tools\/branch\.mjs/);
  assert.doesNotMatch(installedAgents, /Opus|Sonnet|Haiku|Fable|gpt-6\.1-sol|gpt-6-luna|gpt-6\.1-terra|gpt-6-astra/,
    'Gemini AGENTS.md must not inherit Claude or Codex model routing');
  assert.ok(installedGemini.includes(readFileSync(join(repo, 'GEMINI.md'), 'utf8').replace(/\r\n/g, '\n')));
  assert.match(installedGemini, /First lesson/);
  assert.ok(installedGemini.includes(`${repoPosix}/lessons/global/a-first.md`));
  assert.match(installedGemini, /Do not use Orchestrator mode/);
  assert.match(installedGemini, /Gemini 4 Neon/);
  assert.match(installedGemini, /`high`/);
  assert.match(installedGemini, /`medium`/);
  assert.match(installedGemini, /`low`/);
  assert.match(installedGemini, /Claude Opus 5\.5/);
  assert.match(installedGemini, /`xhigh`/);
  assert.match(installedGemini, /Claude Sonnet 5\.5/);
  assert.match(installedGemini, /Claude Haiku 5\.5/);
  assert.doesNotMatch(installedGemini, /~\/\.claude|model: "haiku"|gpt-6\.1-sol|gpt-6-luna|gpt-6\.1-terra|gpt-6-astra/,
    'Gemini guidance must not inherit Claude Code hook paths or Codex model routing');
  assert.ok(Buffer.byteLength(installedAgents, 'utf8') <= 24000, 'installed AGENTS.md must fit within 24,000 bytes');
  assert.ok(Buffer.byteLength(installedGemini, 'utf8') <= 24000, 'installed GEMINI.md must fit within 24,000 bytes');
  for (const agentFile of ['supervisor.md', 'worker-light.md', 'worker.md', 'worker-heavy.md']) {
    const content = readFileSync(join(home, 'agents', agentFile), 'utf8');
    assert.match(content, /^subagent: true$/m);
    assert.match(content, /^mainAgent: false$/m);
    assert.match(content, /^tools:/m);
    if (agentFile === 'supervisor.md') assert.match(content, /invoke_subagent/);
    else assert.doesNotMatch(content, /invoke_subagent/);
  }
  assert.equal(readFileSync(join(home, 'agents', 'mine.md'), 'utf8'), 'user custom agent\n');
  assert.equal(readFileSync(join(home, 'config.json'), 'utf8'), '{"plugins":{}}\n');
  assert.equal(readFileSync(join(home, 'mcp_config.json'), 'utf8'), '{}\n');
  assert.equal(readFileSync(join(home, 'plugins', 'demo', 'plugin.json'), 'utf8'), '{"name":"demo"}\n');
  assert.ok(!existsSync(join(home, 'settings.json')));
  const backups = readdirSync(join(home, 'backups')).sort();
  assert.equal(backups.length, 3);
  assert.match(run('--gemini', '--apply').stdout, /nothing to change/);
  assert.equal(run('--gemini', '--check').status, 0);
  writeFileSync(join(home, 'agents', 'worker.md'), 'edited by hand\n');
  assert.equal(run('--gemini', '--check').status, 1);
  assert.equal(run('--gemini', '--apply').status, 0);
  writeFileSync(join(repo, 'gemini-agents', 'worker.md'), '---\nname: worker\n---\n\n' + 'line\n'.repeat(70));
  const overBudgetAgent = run('--gemini', '--check');
  assert.equal(overBudgetAgent.status, 1);
  assert.match(overBudgetAgent.stderr, /60-line budget/);
  writeFileSync(join(repo, 'GEMINI.md'), 'x'.repeat(25000) + '\n');
  const overLimit = run('--gemini', '--check');
  assert.equal(overLimit.status, 1);
  assert.match(overLimit.stderr, /24000-byte/);
});

test('Gemini install honors GEMINI_HOME without creating Claude or Codex files', (t) => {
  const { repo, home, run } = fixture(t);
  assert.equal(run('--index').status, 0);
  const result = spawnSync(process.execPath, [join(repo, 'install.mjs'), '--gemini', '--apply'], {
    encoding: 'utf8', env: { ...process.env, GEMINI_HOME: home },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(readdirSync(home).sort(), ['AGENTS.md', 'GEMINI.md', 'agents']);
  assert.deepEqual(readdirSync(join(home, 'agents')).sort(), ['supervisor.md', 'worker-heavy.md', 'worker-light.md', 'worker.md']);
});

test('install rejects combining --codex and --gemini', (t) => {
  const { run } = fixture(t);
  const r = run('--codex', '--gemini');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /cannot be combined/);
});

test('--index keeps an existing index heading and intro and replaces only the entries', (t) => {
  const { repo, run } = fixture(t);
  const index = join(repo, 'lessons', 'fam', 'INDEX.md');
  writeFileSync(index, '# Fam lessons\n\nAbout the fam family.\n\n- [Gone](gone.md): removed lesson\n');
  assert.equal(run('--index').status, 0);
  assert.equal(readFileSync(index, 'utf8'), '# Fam lessons\n\nAbout the fam family.\n\n- [no-title](no-title.md): A lesson with no heading.\n');
});

test('the real global index matches the format --index produces for its own lessons', () => {
  const index = readFileSync(join(REPO, 'lessons', 'global', 'INDEX.md'), 'utf8').replace(/\r\n/g, '\n');
  const lines = index.split('\n');
  assert.equal(lines[0], '# Global lessons');
  for (const line of lines.filter((l) => l.startsWith('- '))) assert.match(line, /^- \[[^\]]+\]\([a-z0-9-]+\.md\): \S/);
});

test('shared policy contains runtime pointers without runtime configuration', () => {
  const shared = readFileSync(join(REPO, 'AGENTS.md'), 'utf8');
  assert.match(shared, /\[CLAUDE.md\]\(CLAUDE.md\)/);
  assert.match(shared, /\[CODEX.md\]\(CODEX.md\)/);
  assert.match(shared, /\[GEMINI.md\]\(GEMINI.md\)/);
  assert.doesNotMatch(shared, /Opus|Sonnet|Haiku|Fable|Explore|~\/\.claude|\*\*\(hook|\/(?:resume|handoff|clear|lesson)\b/);
  assert.doesNotMatch(shared, /Neon|Hydrogen|Carbon|flash_lite/);
});

test('--check passes after --apply and an index refresh, and writes nothing', (t) => {
  const { home, run } = fixture(t);
  assert.equal(run('--index').status, 0);
  const applied = run('--apply');
  assert.equal(applied.status, 0, applied.stderr);
  const before = readdirSync(home).sort();
  const r = run('--check');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /MeritPrompts check passed/);
  assert.deepEqual(readdirSync(home).sort(), before);
});

test('--check on an empty home reports drift and stale indexes, exits 1, and writes nothing', (t) => {
  const { home, run } = fixture(t);
  const r = run('--check', '--apply');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /MeritPrompts check failed/);
  assert.match(r.stderr, /lessons\/global\/INDEX\.md is stale; run: node install\.mjs --index/);
  assert.match(r.stderr, /lessons\/fam\/INDEX\.md is stale/);
  assert.match(r.stderr, /would write .*CLAUDE\.md/);
  assert.match(r.stderr, /would write .*settings\.json/);
  assert.deepEqual(readdirSync(home), [], '--check never applies, even with --apply');
});

test('--check reports an edited installed copy and over-budget files', (t) => {
  const { repo, home, run } = fixture(t);
  assert.equal(run('--index').status, 0);
  assert.equal(run('--apply').status, 0);
  writeFileSync(join(home, 'agents', 'worker.md'), 'edited by hand\n');
  writeFileSync(join(repo, 'AGENTS.md'), 'line\n'.repeat(500));
  writeFileSync(join(repo, 'lessons', 'global', 'a-first.md'), LESSON('a-first', 'global', 'First lesson', 'd') + 'x\n'.repeat(60));
  const r = run('--check');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /would write .*agents[\\/]worker\.md/);
  assert.match(r.stderr, /AGENTS\.md: 500 lines exceeds the \d+-line budget/);
  assert.match(r.stderr, /lessons\/global\/a-first\.md: \d+ lines exceeds the 40-line budget/);
  // Budgets ran against the repository, not the home: the drift line is the only home problem.
  assert.equal(r.stderr.split('\n').filter((l) => l.includes('drift: ')).length, 1, r.stderr);
});

test('retired brain agents are listed on a dry run, then backed up and removed', (t) => {
  const { home, run } = fixture(t);
  mkdirSync(join(home, 'agents'));
  const retired = ['lead.md', 'lead-xhigh.md', 'worker-low.md', 'worker-high.md'];
  for (const name of retired) writeFileSync(join(home, 'agents', name), `old ${name}\n`);
  writeFileSync(join(home, 'agents', 'mine.md'), 'a user agent\n');

  const dry = run();
  assert.equal(dry.status, 0, dry.stderr);
  for (const name of retired) {
    assert.match(dry.stdout, new RegExp(`remove retired agent .*${name.replace('.', '\\.')}`));
    assert.ok(existsSync(join(home, 'agents', name)), 'dry run removes nothing');
  }
  assert.ok(!existsSync(join(home, 'backups')), 'dry run creates no backups directory');

  assert.equal(run('--apply').status, 0);
  for (const name of retired) assert.ok(!existsSync(join(home, 'agents', name)), name);
  assert.ok(existsSync(join(home, 'agents', 'mine.md')), 'other agents are left alone');
  assert.ok(existsSync(join(home, 'agents', 'worker-light.md')));
  const backups = readdirSync(join(home, 'backups'));
  for (const name of retired) {
    const copy = backups.find((b) => b.startsWith(`agents_${name}.`));
    assert.ok(copy, `backup of ${name} in ${backups}`);
    assert.equal(readFileSync(join(home, 'backups', copy), 'utf8'), `old ${name}\n`);
  }

  const again = run('--apply');
  assert.match(again.stdout, /nothing to change/);
});
