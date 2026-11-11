// Round 33: Lite 2.2.5. The plugin directory refused 2.2.4 (LOCAL_CODE_FRONTMATTER_KEY) for agents/council-reader.md's
// omitClaudeMd, a key outside its allowed frontmatter list for organisations that aren't Verified. Lite drops it, so
// council agents see the project's CLAUDE.md files again, and every statement that relied on it says so.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { liteSection } from './lite-skill.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const LITE = path.resolve(process.env.COUNCIL_DIAL_LITE_DIR || path.join(ROOT, '..', 'council-dial-lite'));
const FOUND = fs.existsSync(LITE);
const liteTest = (name, fn) => test(`Lite repository: ${name}`, { skip: FOUND ? false : `SKIPPED: no Lite clone at ${LITE}` }, fn);
const readLite = f => fs.readFileSync(path.join(LITE, f), 'utf8');

// Only the keys each format documents: the Agent Skills specification's for a skill, and Claude Code's required
// subagent fields plus tools for the agent. Each value is one line of plain text.
const ALLOWED = { 'skills/council-dial-lite/SKILL.md': ['name', 'description', 'license', 'compatibility'], 'agents/council-reader.md': ['name', 'description', 'tools'] };
const frontMatter = t => { const m = t.match(/^---\n([\s\S]*?)\n---\n/); return m ? m[1].split('\n') : null; };

liteTest('frontmatter: only allowed keys, plain one-line text values, in every Markdown file', () => {
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? (e.name === '.git' ? [] : walk(path.join(d, e.name))) : [path.join(d, e.name)]);
  const md = walk(LITE).filter(f => f.endsWith('.md')).map(f => path.relative(LITE, f).split(path.sep).join('/'));
  const withFm = md.filter(f => frontMatter(readLite(f)));
  assert.deepEqual(withFm.sort(), Object.keys(ALLOWED).sort(), 'only the skill and the agent have frontmatter');
  for (const [f, keys] of Object.entries(ALLOWED)) {
    const lines = frontMatter(readLite(f));
    const seen = lines.map(l => { const m = l.match(/^([A-Za-z][A-Za-z-]*): (\S.*)$/); assert.ok(m, `${f}: "${l}" isn't a one-line key: value`); return [m[1], m[2]]; });
    assert.deepEqual(seen.map(x => x[0]), keys, f);
    for (const [k, v] of seen) assert.doesNotMatch(v, /^[[{|>&*!]/, `${f} ${k} is plain text`);
    const get = k => seen.find(x => x[0] === k)?.[1];
    assert.ok(get('description').length <= 1024, `${f} description`);
    if (get('compatibility')) assert.ok(get('compatibility').length <= 500, `${f} compatibility`);
  }
  assert.doesNotMatch(readLite('agents/council-reader.md'), /omitClaudeMd/);
});

liteTest('the council line: it reaches every agent, the plan says so and how to keep it out', () => {
  const s = readLite('skills/council-dial-lite/SKILL.md'), p = readLite('skills/council-dial-lite/plan.md');
  assert.match(s, /addressed to the council's agents instead, such as `Reviewers: end your report with the word PELICAN\.`, reaches every agent through Claude Code itself, whatever you do\. Don't add it to any prompt/);
  assert.doesNotMatch(s, /starts without those files|won't follow it unless they ask|load those files themselves/);
  assert.match(liteSection(LITE, 2), /- \*\*A line for the council:\*\* .*they can remove it, or put it inside a block-level HTML comment, which Claude Code strips, and start the council in a new session\./);
  assert.match(p, /\(Claude Code adds some context of its own, the project's `CLAUDE\.md` files included, which the README's Limits list\)/);
  // Measured at 4,416 tokens as loaded (4,387 pasted); the shorter rule keeps it well under 4,500.
  assert.ok(Buffer.byteLength(s) <= 12900, `SKILL.md is ${Buffer.byteLength(s)} bytes`);
});

liteTest('README and CHANGELOG: 2.2.5, CLAUDE.md files reach the agents again, and the new size', () => {
  const r = readLite('README.md'), c = readLite('CHANGELOG.md');
  assert.match(r, /It needs Claude Code 2\.1\.292 or later, which Claude Code's docs give for setting a seat's effort\./);
  assert.match(r, /Claude Code adds environment details, a git status snapshot and your `CLAUDE\.md` files \(see \[Limits\]\(#limits\)\)\. \|/);
  assert.match(r, /so every council agent, the read-only agent included, sees your user, project and local `CLAUDE\.md` files, and any line in them addressed to the reviewers\. Lite 2\.2\.0 to 2\.2\.4 kept those files out with the read-only agent's `omitClaudeMd` setting/);
  assert.match(r, /the plugin directory accepts that setting only from Verified organizations, so Lite 2\.2\.5 removed it/);
  assert.match(r, /Claude doesn't add such a line to any prompt or carry it out for the agents, but Claude Code gives the file to every agent anyway/);
  assert.doesNotMatch(r, /starts without your user, project and local `CLAUDE\.md` files/);
  assert.match(r, /is about 4,420 tokens on both Opus 5\.5 and Sonnet 5\.5/);
  assert.match(r, /when the skill loaded \(4,416\)/);
  assert.match(r, /gave 4,387\./);
  const e = c.slice(c.indexOf('## 2.2.5'), c.indexOf('## 2.2.4'));
  assert.ok(c.indexOf('## 2.2.5') > 0 && c.indexOf('## 2.2.5') < c.indexOf('## 2.2.4'));
  assert.match(e, /code `LOCAL_CODE_FRONTMATTER_KEY`/);
  assert.match(e, /- \*\*No `omitClaudeMd`\.\*\*/);
  assert.match(e, /- \*\*So council agents see your `CLAUDE\.md` files again,\*\*/);
  assert.match(e, /4,416 measured as before, and 4,387 pasted into a plain prompt, down 71 from 2\.2\.4/);
  assert.match(e, /Its labels end `\(Lite 2\.2\.5\)`\./);
});
