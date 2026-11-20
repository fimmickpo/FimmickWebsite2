import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import inventory from '@/docs/redesign/content-sync/geo.json';

it('keeps GEO content and source masters in sync with the reviewed snapshot', () => {
  execFileSync(process.execPath, ['scripts/v52/geo-product-apply.mjs', '--check']);
  for (const asset of inventory.assets) {
    expect(createHash('sha256').update(readFileSync(asset.master)).digest('hex')).toBe(asset.sha256);
  }
});
