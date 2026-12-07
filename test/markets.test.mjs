import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const main = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));

test('pins the official Ammora SDK version', () => {
  assert.equal(pkg.dependencies['@ammora-protocol/sdk'], '0.3.9');
});

test('uses real SDK routing and planning APIs', () => {
  for (const api of ['AmmoraRouteClient.create', 'quoteExactIn', 'prepareExactIn', 'execute', 'giwaSepoliaAutoRouteDeployment']) {
    assert.match(main, new RegExp(api.replace('.', '\\.')));
  }
});

test('targets GIWA Sepolia and contains no private-key handling', () => {
  assert.match(main, /id: 91342/);
  assert.match(main, /https:\/\/sepolia-rpc\.giwa\.io/);
  assert.doesNotMatch(main, /privateKey|PRIVATE_KEY|mnemonic|seed phrase/i);
});
