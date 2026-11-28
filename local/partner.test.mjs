import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { startPartner } from './partner.mjs';
import { checkDomainFixtures } from './domain-fixtures.mjs';

const source = JSON.parse(await readFile(new URL('../fixtures/partner.json', import.meta.url), 'utf8'));

test('来源接口使用真实 HTTP，资料时点可以独立推进', async t => {
  const partner = await startPartner();
  t.after(() => partner.close());
  const initial = await fetch(partner.url + '/__partner').then(response => response.json());
  assert.equal(initial.scene, source.initialScene);
  for (const [name, scene] of Object.entries(source.scenes)) {
    const advance = await fetch(partner.url + '/__partner/scene', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ scene: name }),
    });
    assert.equal(advance.status, 200);
    assert.equal((await advance.json()).time, scene.time);
    const routes = { ...source.routes, ...scene.routes };
    for (const [key, route] of Object.entries(routes)) {
      if (!key.startsWith('GET ')) continue;
      const response = await fetch(partner.url + key.slice(4));
      assert.equal(response.status, route.status ?? 200, key);
      assert.deepEqual(await response.json(), route.body, key);
    }
  }
});

test('专题来源保留业务核对需要的证据', async t => {
  const partner = await startPartner();
  t.after(() => partner.close());
  await checkDomainFixtures(assert, source, partner.url);
});
