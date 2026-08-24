import test from 'node:test';
import assert from 'node:assert/strict';

import { normalizeDocumentState, normalizeBookTitle } from '../src/data-store.js';
import { getImgbbConfig, isSpaRoute } from '../server.js';

test('normalizeDocumentState returns valid page tree and active id', () => {
  const normalized = normalizeDocumentState({ pages: null, activeId: null });

  assert.ok(Array.isArray(normalized.pages));
  assert.ok(normalized.pages.length > 0);
  assert.ok(typeof normalized.activeId === 'string');
});

test('normalizeDocumentState preserves valid state', () => {
  const input = {
    pages: [{ id: 'p_1', title: 'Hello', content: 'World', children: [] }],
    activeId: 'p_1'
  };

  const normalized = normalizeDocumentState(input);
  assert.deepEqual(normalized.pages, input.pages);
  assert.equal(normalized.activeId, 'p_1');
});

test('normalizeBookTitle trims and falls back to the default title', () => {
  assert.equal(normalizeBookTitle('  Masakanku  '), 'Masakanku');
  assert.equal(normalizeBookTitle('   '), 'RecipeBook');
  assert.equal(normalizeBookTitle(null), 'RecipeBook');
});

test('default document tree mirrors a GitBook CLI example navigation', () => {
  const normalized = normalizeDocumentState({ pages: null, activeId: null });

  assert.equal(normalized.pages[0].title, 'Overview');
  assert.deepEqual(
    normalized.pages[1].children.map((child) => child.title),
    ['Installation', 'Configuration', 'Quick Start']
  );
  assert.equal(normalized.pages[2].title, 'Commands');
});

test('getImgbbConfig exposes the configured upload endpoint and key state', () => {
  const previous = process.env.IMGBB_API_KEY;
  process.env.IMGBB_API_KEY = 'demo-key';

  const config = getImgbbConfig();

  assert.equal(config.enabled, true);
  assert.equal(config.apiKey, 'demo-key');
  assert.equal(config.endpoint, 'https://api.imgbb.com/1/upload');

  if (previous === undefined) delete process.env.IMGBB_API_KEY;
  else process.env.IMGBB_API_KEY = previous;
});

test('isSpaRoute excludes api routes from the frontend fallback', () => {
  assert.equal(isSpaRoute('/api/docbook'), false);
  assert.equal(isSpaRoute('/api'), false);
  assert.equal(isSpaRoute('/recipes'), true);
  assert.equal(isSpaRoute('/'), true);
});
