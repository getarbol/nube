import { afterEach, describe, expect, it } from 'bun:test';
/** The settings a queue module states beside its code, which preparation reads without running it. */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { queueConsumer } from '../../src/tooling/prepare/source';

const made: string[] = [];
afterEach(() => {
  for (const directory of made.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

/** What `queues/reminders.ts` states with these lines above its handler. */
const readConsumer = (...lines: string[]) => {
  const root = mkdtempSync(join(tmpdir(), 'nube-queue-'));
  made.push(root);
  const file = join(root, 'queues/reminders.ts');
  mkdirSync(join(root, 'queues'));
  writeFileSync(file, [...lines, 'export default () => {};'].join('\n'));
  return queueConsumer(root, file);
};

describe('the consumer of a queue module', () => {
  it('is what the module exports, as literals', () => {
    expect(
      readConsumer(
        "export const consumer = { maxBatchSize: 10, maxBatchTimeout: 0, deadLetterQueue: 'reminders-dead' };",
      ),
    ).toEqual({ maxBatchSize: 10, maxBatchTimeout: 0, deadLetterQueue: 'reminders-dead' });
    expect(readConsumer('export const consumer = { maxRetries: 5 } as const;')).toEqual({ maxRetries: 5 });
  });

  it("leaves Cloudflare's defaults when the module exports none", () => {
    expect(readConsumer('const consumer = { maxRetries: 5 };')).toEqual({});
  });

  it.each([
    ['a setting Cloudflare has not', 'export const consumer = { batch: 10 };'],
    ['a value that is no literal', 'const ten = 10; export const consumer = { maxBatchSize: ten };'],
    ['a value of another type', "export const consumer = { maxBatchSize: '10' };"],
    ['what is no object', 'export const consumer = 10;'],
  ])('refuses %s', (_, line) => {
    expect(() => readConsumer(line)).toThrow('queues/reminders.ts: write consumer as an object of literals');
  });
});
