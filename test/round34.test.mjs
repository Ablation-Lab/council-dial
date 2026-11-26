// Round 34: Council Dial is offered through the Ablation Lab marketplace (Ablation-Lab/plugins) as well as
// this repository's own, and the plugin directory isn't used. Both READMEs give the one-step install from
// each marketplace, with the Claude Code versions the install docs give, and say that third-party
// marketplaces don't auto-update by default and how to turn it on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const install = s => s.slice(s.indexOf('## Install'), s.indexOf('## How it works'));

test('both READMEs: the one-step install from the Ablation Lab marketplace, the per-repo one kept, and the auto-update note', () => {
  for (const f of ['README.md', 'plugin/README.md']) {
    const s = install(read(f));
    assert.ok(s.length > 0, f);
    assert.match(s, /In Claude Code 2\.1\.275 or later, run this in a session:\n\n```\n\/plugin install council-dial --marketplace Ablation-Lab\/council-dial\n```/, f);
    assert.match(s, /Council Dial is also in the Ablation Lab marketplace, with Ablation Lab's other plugins\. In Claude Code 2\.1\.275 or later, run `\/plugin install council-dial --marketplace Ablation-Lab\/plugins` in a session; from a shell, `claude plugin install council-dial --marketplace Ablation-Lab\/plugins` does the same in Claude Code 2\.1\.292 or later\. Install it from one of the two marketplaces, not both\./, f);
    assert.match(s, /\*\*Updates:\*\* Claude Code doesn't auto-update third-party marketplaces, such as these two, by default, so you stay on the version you installed\. To get new versions automatically, run `\/plugin`, open the \*\*Marketplaces\*\* tab, select the marketplace and turn auto-update on\./, f);
  }
});
