'use strict';

const http = require('node:http');

const TARGET = 'https://contextyall.dev';

/**
 * The address on contextyall.dev for a request's path and query, or null when
 * the request target isn't a path.
 *
 * The leading slash is what keeps the redirect on TARGET: without that check,
 * a raw target such as "@evil.example" would turn TARGET into a username in
 * front of another host.
 */
function targetFor(requestTarget) {
  if (!requestTarget.startsWith('/')) return null;
  return new URL(TARGET + requestTarget).href;
}

function send(res, status, text, headers = {}) {
  const body = `${text}\n`;
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'X-Content-Type-Options': 'nosniff',
    ...headers,
  });
  // Node leaves the body out of a HEAD response by itself.
  res.end(body);
}

// Never reads or logs request headers: someone may send an API key here by
// mistake, and it must go no further.
function handle(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return send(res, 405, `cyall.dev only redirects links. Send API requests to ${TARGET}.`, { Allow: 'GET, HEAD' });
  }
  // For the platform's health checks, which can't use a path that redirects to
  // another site (README "Setup, once"). Entry ids are 16 characters, so no link
  // can clash with it.
  if (req.url === '/health') return send(res, 200, 'ok', { 'Cache-Control': 'no-store' });

  const location = targetFor(req.url);
  if (!location) return send(res, 400, 'Bad request.');
  // 302, not 301: browsers keep a permanent redirect indefinitely, so links
  // already followed would never see a later change to what cyall.dev does.
  // The body is for clients that don't follow redirects.
  send(res, 302, `Go to ${location}`, { Location: location });
}

function createServer() {
  return http.createServer(handle);
}

module.exports = { createServer, targetFor, TARGET };
