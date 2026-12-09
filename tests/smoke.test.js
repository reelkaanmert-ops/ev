import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { test, expect } from 'vitest';

test('index.html ana öğeleri içerir', () => {
  const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
  for (const id of ['sahne', 'etiketler', 'cizgiler', 'panel', 'geri', 'guncelleme']) {
    expect(html).toContain(`id="${id}"`);
  }
});
