import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const css = await readFile(path.join(projectRoot, 'styles.css'), 'utf8');
const html = await readFile(path.join(projectRoot, 'index.html'), 'utf8');
const mobileBlocks = [...css.matchAll(/@media\s*\(max-width:\s*600px\)\s*\{([\s\S]*?)\n\}/g)]
  .map((match) => match[1]);
const mobileLayout = mobileBlocks[0] ?? '';

test('phone layout is scoped to the 600px breakpoint', () => {
  assert.ok(mobileLayout.length > 0, 'expected a mobile-only CSS block');
  assert.match(mobileLayout, /\.page-shell\s*\{[^}]*padding:\s*12px/);
  assert.match(mobileLayout, /\.intro-copy\s*\{\s*display:\s*none\s*;?\s*\}/);
});

test('phone layout shortens the form and keeps the Check button available', () => {
  assert.match(mobileLayout, /textarea\s*\{[^}]*height:\s*94px/);
  assert.match(mobileLayout, /\.action-row\s*\{[^}]*margin-top:\s*12px/);
  assert.doesNotMatch(mobileLayout, /\.button-primary\s*\{[^}]*display:\s*none/);
  assert.doesNotMatch(mobileLayout, /\.input-panel\s*\{[^}]*display:\s*none/);
});

test('phone notice keeps the MCA registration disclaimer visible', () => {
  assert.match(html, /Format valid — MCA registration not checked/);
  assert.match(mobileLayout, /\.notice-panel \.scope-result\s*\{[^}]*display:\s*block/);
  assert.match(mobileLayout, /\.notice-panel p:not\(\.scope-result\)/);
});

test('desktop and laptop base layout declarations remain unchanged', () => {
  const desktopBase = css.slice(0, css.indexOf('@media'));
  assert.match(desktopBase, /\.page-shell\s*\{[^}]*padding:\s*56px 0 64px/);
  assert.match(desktopBase, /\.input-panel\s*\{\s*padding:\s*27px\s*;\s*\}/);
  assert.match(desktopBase, /\.intro-copy\s*\{[^}]*font-size:\s*16px/);
});
