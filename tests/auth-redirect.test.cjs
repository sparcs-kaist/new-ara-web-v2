const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const server = require('next/server');

const HOST = 'newara.sparcs.org';
const exports_ = {};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/middleware.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText, {
  exports: exports_, URL,
  require: name => ({ 'next/server': server, '@/lib/api/apiUrl': { apiUrl: `https://${HOST}` } })[name],
});
const { middleware, config } = exports_;

const location = (headers = {}, path = '/') => middleware(
  new server.NextRequest(`https://${HOST}${path}`, { headers: { host: HOST, ...headers } }),
).headers.get('location');

test('without a session cookie the user goes to /login, without the original query', () => {
  assert.equal(location(), `https://${HOST}/login`);
  assert.equal(location({ cookie: 'csrftoken=x' }, '/board?search=a'), `https://${HOST}/login`);
});

test('a session cookie passes through', () => {
  assert.equal(location({ cookie: 'csrftoken=x; sessionid=y' }), null);
});

test('hosts that cannot see the API cookie and the native app are left to the client', () => {
  assert.equal(location({ host: 'localhost:3000' }), null);
  assert.equal(location({ 'user-agent': 'Mozilla/5.0 AraNative/1.0' }), null);
});

test('matcher covers pages but not the login flow, WebView, API or static files', () => {
  const matcher = new RegExp(`^${config.matcher[0]}$`);
  for (const path of ['/', '/board', '/post/1', '/chat/3', '/myinfo']) assert.match(path, matcher);
  for (const path of ['/login', '/auth-handler', '/web_view/Main', '/web_view/Login', '/api/me', '/_next/static/a.js', '/og-image.png', '/Logo/ServiceAra.svg']) {
    assert.doesNotMatch(path, matcher);
  }
});
