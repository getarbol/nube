/**
 * Refuses a pull request that names an AI tool as its author or its co-author: a person answers for every change, as
 * CONTRIBUTING.md says. It reads the commits between the two revisions it is given, and the description in `PR_BODY`.
 */
import { execFileSync } from 'node:child_process';

/** The lines that credit somebody else, which this project does not use, as Go does not. */
const CREDIT = /^\s*(?:co-authored-by|assisted-by|generated-by)\s*:.*$/gim;
/** Who the AI tools commit as. An app is one too, but for the one that updates dependencies. */
const TOOL =
  /<(?:noreply@anthropic\.com|cursoragent@cursor\.com|[^>]*\[bot\]@users\.noreply\.github\.com)>$/i;
const DEPENDABOT = /<[^>]*dependabot\[bot\]@users\.noreply\.github\.com>$/i;

const [base, head] = process.argv.slice(2);
if (!base || !head) {
  throw new Error('Use bun scripts/check-commits.ts <base> <head>.');
}

/** One record per commit: its hash, its author and its message, apart by bytes that no message holds. */
const log = execFileSync('git', ['log', '--format=%h%x1f%an <%ae>%x1f%B%x1e', `${base}..${head}`], {
  encoding: 'utf-8',
});
const mistakes = log
  .split('\u001E')
  .map((record) => record.trim())
  .filter(Boolean)
  .flatMap((record) => {
    const [hash, author = '', message = ''] = record.split('\u001F');
    const credits = message.match(CREDIT) ?? [];
    return [
      ...(TOOL.test(author) && !DEPENDABOT.test(author) ? [`${hash} is authored by ${author}`] : []),
      ...credits.map((credit) => `${hash} says "${credit.trim()}"`),
    ];
  });
for (const credit of process.env.PR_BODY?.match(CREDIT) ?? []) {
  mistakes.push(`The description says "${credit.trim()}"`);
}

if (mistakes.length > 0) {
  console.error(`${mistakes.join('\n')}

A person is the author of every change to Nube and answers for it: no AI tool is an author or a co-author. Review each
line, then commit it as yourself, without those lines. See "Changes made with AI" in CONTRIBUTING.md.`);
  process.exitCode = 1;
}
