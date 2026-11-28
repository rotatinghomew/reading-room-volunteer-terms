import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const fixture = JSON.parse(await readFile(new URL('../fixtures/partner.json', import.meta.url), 'utf8'));
const scenes = new Map(Object.entries(fixture.scenes));

async function jsonBody(request) {
  let text = '';
  request.setEncoding('utf8');
  for await (const chunk of request) {
    text += chunk;
    if (text.length > 8192) throw new Error('请求过长');
  }
  return JSON.parse(text);
}

function send(response, status, value) {
  if (response.destroyed) return;
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  response.end(JSON.stringify(value));
}

export function startPartner({ port = 0, initialScene = fixture.initialScene } = {}) {
  if (!scenes.has(initialScene)) throw new Error('未知资料时点');
  let scene = initialScene;
  const server = createServer(async (request, response) => {
    const path = new URL(request.url, 'http://127.0.0.1').pathname;
    if (request.method === 'GET' && path === '/__partner') {
      return send(response, 200, { scene, time: scenes.get(scene).time, scenes: [...scenes.keys()] });
    }
    if (request.method === 'POST' && path === '/__partner/scene') {
      try {
        const input = await jsonBody(request);
        if (!scenes.has(input.scene)) return send(response, 404, { error: '没有这个资料时点' });
        scene = input.scene;
        return send(response, 200, { scene, time: scenes.get(scene).time });
      } catch {
        return send(response, 400, { error: '资料时点请求无效' });
      }
    }

    const version = scenes.get(scene);
    const routeKey = request.method + ' ' + path;
    const route = { ...fixture.routes[routeKey], ...version.routes?.[routeKey] };
    if (!('body' in route)) {
      return send(response, 404, { error: '来源没有此接口' });
    }
    if (route.delayMs) await delay(route.delayMs);
    return send(response, route.status ?? 200, route.body);
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => {
      resolve({
        url: 'http://127.0.0.1:' + server.address().port,
        close: () => new Promise((done, fail) => server.close(error => error ? fail(error) : done())),
      });
    });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = await startPartner({ port: Number(process.env.PARTNER_PORT ?? 4176), initialScene: process.env.PARTNER_SCENE });
  process.stdout.write('本地联调来源 ' + server.url + '\n');
}
