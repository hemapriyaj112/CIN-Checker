import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = await readFile(path.join(projectRoot, 'index.html'), 'utf8');

test('HTML asset URLs are relative for a GitHub Pages project path', async () => {
  assert.match(html, /href="\.\/styles\.css"/);
  assert.match(html, /src="\.\/ui\.js"/);
  assert.match(html, /href="\.\/" aria-label="FileSure home"/);

  assert.doesNotMatch(html, /(?:href|src)="\/(?:styles\.css|ui\.js|)"/);
});

test('relative stylesheet and module entry point exist beside index.html', async () => {
  await access(path.join(projectRoot, 'styles.css'));
  await access(path.join(projectRoot, 'ui.js'));
});
