import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';

const source = await fs.readFile(new URL('../public/metrika.js', import.meta.url), 'utf8');
function page(hostname = 'silazevsa.ru') {
  const calls = [], scripts = [], listeners = {}, clicks = {};
  const window = {
    location: {hostname, href: `http://${hostname}/`},
    ym: (...args) => calls.push(args),
    addEventListener: (type, fn) => { listeners[type] = fn; }
  };
  const document = {
    scripts, referrer: '', createElement: () => ({}),
    head: {appendChild: script => scripts.push(script)},
    addEventListener: (type, fn) => { clicks[type] = fn; }
  };
  const context = vm.createContext({window, document, URL});
  const run = () => vm.runInContext(source, context);
  run();
  return {calls, scripts, listeners, clicks, run};
}
const success = resultId => ({detail: {object: {identification: {id: '38'}}, data: {resultId, phone: 'private'}}});

test('only confirmed submissions for the site form count, with duplicate result protection', () => {
  const p = page();
  assert.equal(p.listeners['b24:form:submit'], undefined);
  assert.equal(p.listeners['b24:form:send:error'], undefined);
  p.listeners['b24:form:send:success']({});
  p.listeners['b24:form:send:success'](success(null));
  const other = success(12); other.detail.object.identification.id = '99';
  p.listeners['b24:form:send:success'](other);
  p.listeners['b24:form:send:success'](success(12));
  p.listeners['b24:form:send:success'](success(12));
  p.listeners['b24:form:send:success'](success(13));
  assert.deepEqual(p.calls.filter(c => c[1] === 'reachGoal'), [
    [114885260, 'reachGoal', 'lead_success'], [114885260, 'reachGoal', 'lead_success']
  ]);
});

test('contact events distinguish phone links, messenger links and unrelated destinations', () => {
  const p = page();
  for (const href of ['tel:+78002504466', 'https://max.ru/example', 'https://max.ru.example.org/']) {
    p.clicks.click({target: {closest: () => ({href})}});
  }
  p.clicks.click({target: {}});
  assert.deepEqual(p.calls.filter(c => c[1] === 'reachGoal'), [
    [114885260, 'reachGoal', 'phone_click'], [114885260, 'reachGoal', 'messenger_click']
  ]);
});

test('production initializes once and preview domains do not send analytics', () => {
  const p = page(); p.run();
  assert.equal(p.scripts.length, 1);
  assert.equal(p.calls.filter(c => c[1] === 'init').length, 1);
  assert.equal(page('localhost').calls.length, 0);
  assert.equal(page('demo.vercel.app').calls.length, 0);
});

test('every generated page loads analytics before the CRM form', async () => {
  const routes = JSON.parse(await fs.readFile(new URL('../routes.json', import.meta.url), 'utf8'));
  for (const {path} of [...routes, {path: '/404.html'}]) {
    const file = path === '/404.html' ? '../dist/404.html' : `../dist${path}index.html`;
    const html = await fs.readFile(new URL(file, import.meta.url), 'utf8');
    assert.equal((html.match(/src="\/metrika.js"/g) || []).length, 1, path);
    assert.ok(html.indexOf('src="/metrika.js"') < html.indexOf('</head>'), path);
  }
});
