const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function load(path, imports, globals) {
  const source = ts.transpileModule(fs.readFileSync(path, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const exports = {};
  vm.runInNewContext(source, {
    exports, console: { warn: () => {} }, require: name => {
      assert.ok(name in imports, `Unexpected import: ${name}`);
      return imports[name];
    }, ...globals,
  }, { filename: path });
  return exports;
}

// Minimal hook runtime: keeps state, compares effect deps, runs cleanups. It is not a React renderer.
function hookRuntime() {
  let slots = [];
  let cursor = 0;
  let pending = [];
  const react = {
    useState: initial => {
      const index = cursor++;
      if (!(index in slots)) slots[index] = initial;
      return [slots[index], value => { slots[index] = value; }];
    },
    useEffect: (callback, deps) => {
      const index = cursor++;
      const previous = slots[index];
      if (previous && deps.every((dep, i) => Object.is(dep, previous.deps[i]))) return;
      pending.push(() => {
        previous?.cleanup?.();
        slots[index] = { deps, cleanup: callback() };
      });
    },
  };
  return {
    react,
    render: component => {
      cursor = 0;
      component();
      const effects = pending;
      pending = [];
      effects.forEach(run => run());
    },
    unmount: () => {
      const mounted = slots;
      slots = [];
      mounted.forEach(slot => slot?.cleanup?.());
    },
  };
}

// Browser cookie jar keyed by name + domain; Max-Age=0 removes only the exact match.
function browser(hostname = 'newara.sparcs.org') {
  const jar = new Map();
  const storage = entries => Object.defineProperty({ ...entries }, 'removeItem', {
    enumerable: false, value(key) { delete this[key]; },
  });
  const document = {
    getElementById: () => null,
    get cookie() { return [...jar.values()].join('; '); },
    set cookie(text) {
      const [pair, ...attributes] = text.split(';').map(part => part.trim());
      const domain = attributes.find(a => a.startsWith('Domain='))?.slice(7) ?? '';
      const key = `${pair.split('=')[0]}|${domain}`;
      if (attributes.includes('Max-Age=0')) jar.delete(key);
      else jar.set(key, pair);
    },
  };
  const window = { location: { hostname }, localStorage: storage(), sessionStorage: storage() };
  return { window, document, storage };
}

function setup(env = { NEXT_PUBLIC_CHANNELTALK_PLUGIN_KEY: 'test-key' }) {
  const calls = [];
  const { window, document, storage } = browser();
  const record = name => (...args) => { calls.push({ name, args }); };
  const sdk = {
    loadScript: () => { calls.push({ name: 'loadScript', args: [] }); window.ChannelIO ??= () => {}; },
    boot: record('boot'),
    updateUser: record('updateUser'),
    shutdown: record('shutdown'),
    showMessenger: record('showMessenger'),
    showChannelButton: record('showChannelButton'),
    hideChannelButton: record('hideChannelButton'),
  };
  const globals = { process: { env }, window, document };
  const lib = load('src/lib/channelTalk.ts', {}, globals);
  const runtime = hookRuntime();
  let user;
  let pathname = '/';
  const { default: Provider } = load('src/components/ChannelTalk/ChannelTalkProvider.tsx', {
    react: runtime.react,
    '@channel.io/channel-web-sdk-loader': sdk,
    'next/navigation': { usePathname: () => pathname },
    '@/lib/query/user': { useMe: () => ({ data: user }) },
    '@/lib/channelTalk': lib,
  }, globals);
  const named = name => calls.filter(call => call.name === name);
  const render = nextUser => { user = nextUser; runtime.render(Provider); };
  return {
    calls, lib, window, document, storage, named, render, sdk, navigate: path => { pathname = path; render(user); }, unmount: runtime.unmount,
    finishBoot: (error = null) => { named('boot').at(-1).args[1](error, error ? null : {}); render(user); },
  };
}

const names = t => t.named('updateUser').map(call => call.args[0].profile.name);

test('without a plugin key the SDK is never loaded or booted', () => {
  for (const env of [{}, { NEXT_PUBLIC_CHANNELTALK_PLUGIN_KEY: ' ' }]) {
    const t = setup(env);
    t.render({ nickname: '아라' });
    t.unmount();
    assert.equal(t.calls.length, 0);
  }
});

test('button hidden setting is passed to boot and "false" stays false', () => {
  for (const [value, expected] of [[undefined, false], ['', false], ['false', false], ['true', true]]) {
    const t = setup({ NEXT_PUBLIC_CHANNELTALK_PLUGIN_KEY: 'test-key', NEXT_PUBLIC_CHANNELTALK_BUTTON_HIDDEN: value });
    t.render();
    const [options] = t.named('boot')[0].args;
    assert.equal(options.pluginKey, 'test-key');
    assert.equal(options.hideChannelButtonOnBoot, expected);
  }
});

test('user loaded before boot completes is sent after boot, name only', () => {
  const t = setup();
  t.render({ nickname: '아라', email: 'private@example.com' });
  assert.equal(t.named('updateUser').length, 0);
  t.finishBoot();
  assert.equal(JSON.stringify(t.named('updateUser')[0].args), JSON.stringify([{ profile: { name: '아라' } }]));
});

test('user loaded after boot completes is sent', () => {
  const t = setup();
  t.render();
  t.finishBoot();
  assert.equal(t.named('updateUser').length, 0);
  t.render({ nickname: '아라' });
  assert.deepEqual(names(t), ['아라']);
});

test('changing the user updates the name without booting again', () => {
  const t = setup();
  t.render({ nickname: '아라' });
  t.finishBoot();
  t.render({ nickname: '새이름' });
  assert.deepEqual(names(t), ['아라', '새이름']);
  assert.equal(t.named('boot').length, 1);
  assert.equal(t.named('shutdown').length, 0);
});

test('failed boot does not send the user', () => {
  const t = setup();
  t.render({ nickname: '아라' });
  t.finishBoot(new Error('boot failed'));
  assert.equal(t.named('updateUser').length, 0);
});

test('unmount shuts down and clears globals so a remount boots again', () => {
  const t = setup();
  t.render({ nickname: '아라' });
  t.window.ChannelIOInitialized = true;
  t.unmount();
  assert.equal(t.named('shutdown').length, 1);
  assert.equal('ChannelIO' in t.window, false);
  assert.equal('ChannelIOInitialized' in t.window, false);
  t.render({ nickname: '아라' });
  assert.equal(t.named('boot').length, 2);
});

test('floating button is hidden only on chat pages', () => {
  const t = setup();
  t.render();
  t.finishBoot();
  t.navigate('/chat/1');
  t.navigate('/board');
  assert.deepEqual(t.calls.map(c => c.name).filter(n => n.endsWith('ChannelButton')),
    ['showChannelButton', 'hideChannelButton', 'showChannelButton']);
});

test('a hidden floating button is never shown again by navigation', () => {
  const t = setup({ NEXT_PUBLIC_CHANNELTALK_PLUGIN_KEY: 'test-key', NEXT_PUBLIC_CHANNELTALK_BUTTON_HIDDEN: 'true' });
  t.render();
  t.finishBoot();
  t.navigate('/chat/1');
  t.navigate('/board');
  assert.equal(t.named('showChannelButton').length, 0);
});

test('session cleanup removes the anonymous Channel Talk user and nothing else', () => {
  const t = setup();
  t.render();
  t.document.cookie = 'ch-veil-id=abc; Domain=sparcs.org';
  t.document.cookie = 'ch-session-123=jwt; Domain=sparcs.org';
  t.document.cookie = 'csrftoken=keep';
  t.window.localStorage = t.storage({ 'Channel.ch-veil-id': '"abc"', theme: 'keep' });
  t.lib.clearChannelTalkSession();
  assert.equal(t.document.cookie, 'csrftoken=keep');
  assert.deepEqual(Object.keys(t.window.localStorage), ['theme']);
});

test('footer inquiry button opens the messenger and is hidden without a key', () => {
  for (const key of ['test-key', undefined]) {
    const t = setup({ NEXT_PUBLIC_CHANNELTALK_PLUGIN_KEY: key });
    const jsx = (type, props) => ({ type, props });
    const { default: Footer } = load('src/components/Footer/Footer.tsx', {
      'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'fragment' },
      'next/image': { default: 'img' },
      'next/link': { default: 'a' },
      '@channel.io/channel-web-sdk-loader': t.sdk,
      '@/lib/channelTalk': t.lib,
    }, {});
    const buttons = [];
    const visit = node => {
      if (Array.isArray(node)) return node.forEach(visit);
      if (!node || typeof node !== 'object') return;
      if (node.type === 'button') buttons.push(node);
      visit(node.props?.children);
    };
    visit(Footer());
    assert.equal(buttons.length, key ? 1 : 0);
    buttons[0]?.props.onClick();
    assert.equal(t.named('showMessenger').length, key ? 1 : 0);
  }
});
