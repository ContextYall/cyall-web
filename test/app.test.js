'use strict';

const { after, before, test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createServer } = require('../src/app');

let server;

before(() => new Promise((resolve) => {
  server = createServer().listen(0, '127.0.0.1', resolve);
}));
after(() => new Promise((resolve) => server.close(resolve)));

// http.request, not fetch: it sends the path exactly as written.
function request(path, { method = 'GET', headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { host: '127.0.0.1', port: server.address().port, path, method, headers, agent: false },
      (res) => {
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => { body += chunk; });
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
      },
    );
    req.on('error', reject);
    req.end();
  });
}

test('an entry link redirects to the same path on contextyall.dev', async () => {
  const res = await request('/Wq8ZrN4sYc1HtU6J');
  assert.equal(res.status, 302);
  assert.equal(res.headers.location, 'https://contextyall.dev/Wq8ZrN4sYc1HtU6J');
  assert.match(res.body, /https:\/\/contextyall\.dev\/Wq8ZrN4sYc1HtU6J/);
});

test('the bare domain, deeper paths and the query are kept', async () => {
  for (const path of ['/', '/abc', '/usage/edit', '/abc?x=1&y=a%2Fb']) {
    const res = await request(path);
    assert.equal(res.status, 302, path);
    assert.equal(res.headers.location, `https://contextyall.dev${path}`);
  }
});

test('no request target can redirect to another host', async () => {
  for (const path of ['//evil.example', '/\\evil.example', '/@evil.example', '/https://evil.example', '/../evil.example']) {
    const res = await request(path);
    assert.equal(res.status, 302, path);
    assert.equal(new URL(res.headers.location).origin, 'https://contextyall.dev', path);
  }
  for (const path of ['@evil.example', '.evil.example', 'http://evil.example/']) {
    const res = await request(path);
    assert.equal(res.status, 400, path);
    assert.equal(res.headers.location, undefined);
  }
});

test('HEAD redirects without a body', async () => {
  const res = await request('/abc', { method: 'HEAD' });
  assert.equal(res.status, 302);
  assert.equal(res.headers.location, 'https://contextyall.dev/abc');
  assert.equal(res.body, '');
});

test('other methods are refused, not redirected', async () => {
  for (const method of ['POST', 'PUT', 'DELETE', 'OPTIONS']) {
    const res = await request('/v1/projects/demo/entries/a', { method });
    assert.equal(res.status, 405, method);
    assert.equal(res.headers.allow, 'GET, HEAD');
    assert.equal(res.headers.location, undefined);
  }
});

test('an API key sent by mistake appears nowhere in the response', async () => {
  const res = await request('/abc', { headers: { Authorization: 'Bearer not-a-real-key' } });
  assert.doesNotMatch(JSON.stringify(res), /not-a-real-key/);
});

test('health answers here instead of redirecting', async () => {
  const res = await request('/health');
  assert.equal(res.status, 200);
  assert.equal(res.body, 'ok\n');
});
