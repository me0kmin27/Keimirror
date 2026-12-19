const { test: base, expect } = require('@playwright/test');

const test = base.extend({
  localOnly: [async ({ context, baseURL }, use) => {
    const blocked = [];
    context.on('weberror', error => blocked.push(error.error().message));
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin === baseURL && url.hostname === '127.0.0.1' && !url.pathname.startsWith('/adguard/downloads/')) return route.continue();
      blocked.push(url.href);
      return route.abort();
    });
    await use();
    expect(blocked).toEqual([]);
  }, { auto: true }],
});
test.use({ serviceWorkers: 'block' });

const cdn = 'https://cdn.jsdelivr.net/npm/';
const kr = `${cdn}@list-kr/filterslists@latest/dist/filterslist-`;
const ko = `${cdn}@filteringdev/filterslists-ko@latest/dist/filterslist-`;
const filters = {
  a: ['List-KR', `${kr}AdGuard.txt`, `${kr}DNS.txt`],
  b: ['filterslists-KO', `${ko}AdGuard.txt`, `${ko}DNS.txt`],
  unified: ['filterslists-KO Unified', `${ko}AdGuard-unified.txt`, `${ko}DNS-unified.txt`],
};
const tiny = `${cdn}@filteringdev/tinyshield@latest/dist/`;
const scripts = {
  a1: ['adShield Defense', `${cdn}@list-kr/adshield-defense@latest/dist/tinyShield.user.js`],
  a2: ['NamuWiki PowerLink Blocker', 'https://github.com/List-KR/namuwiki-powerlink-blocker/raw/refs/heads/main/namuwiki-powerlink-blocker.user.js'],
  b3: ['tinyShield', `${tiny}tinyShield.user.js`],
  b2: ['NamuLink', `${cdn}@filteringdev/namulink@latest/dist/NamuLink.user.js`],
  b1: ['crackle', `${cdn}@filteringdev/crackle@latest/dist/crackle.user.js`],
};
const domains = ['brandbrief.co.kr', 'capress.kr', 'dailian.co.kr', 'dogdrip.net', 'edaily.co.kr',
  'etoday.co.kr', 'etoland.co.kr', 'hotplacehunter.co.kr', 'interfootball.co.kr', 'inven.co.kr',
  'iusm.co.kr', 'joongdo.co.kr', 'meeco.kr', 'mlbpark.donga.com', 'mydaily.co.kr', 'reportera.co.kr', 'tenasia.co.kr'];
const preview = 'https://reports.adguard.com/ko/settings/import.html';
const duo = (page, id) => page.locator(`#duo-${id}`);
const values = select => select.locator('option').evaluateAll(nodes => nodes.map(node => node.value).sort());

async function start(page, device) {
  await page.addInitScript(() => {
    window.writes = [];
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => { window.writes.push(text); } } });
  });
  await page.goto('/adguard/');
  await duo(page, 'device').selectOption(device);
}

async function reveal(control) {
  const closed = control.locator('xpath=ancestor::details[not(@open)]');
  for (let n = await closed.count(); n > 0; n--) await closed.first().locator(':scope > summary').click();
  await expect(control).toBeVisible();
  return control;
}

async function copied(page, id, expected) {
  await page.evaluate(() => { window.writes.length = 0; });
  await (await reveal(duo(page, id))).click();
  await expect.poll(() => page.evaluate(() => window.writes)).toEqual([expected]);
}

async function href(page, id) {
  const link = await reveal(page.locator(`a#duo-${id}`));
  const raw = await link.getAttribute('href');
  if (raw.startsWith('https:')) {
    await expect(link).toHaveAttribute('target', '_blank');
    expect((await link.getAttribute('rel')).split(/\s+/)).toEqual(expect.arrayContaining(['noopener', 'noreferrer']));
  }
  return raw;
}

// Compare all fields, including duplicates, without imposing a query key order.
function query(raw, base, expected) {
  const url = new URL(raw);
  expect(raw.split('?')[0]).toBe(base);
  expect(url.hash).toBe('');
  expect([...url.searchParams].sort()).toEqual(Object.entries(expected).sort());
  const encoded = Object.entries(expected).map(([key, value]) => `${key}=${value.split(',').map(encodeURIComponent).join(',')}`);
  expect(raw.slice(base.length + 1).split('&').sort()).toEqual(encoded.sort());
}

async function checkSelection(page, preset, ids = []) {
  const summary = duo(page, 'selection');
  await expect(summary).toBeVisible();
  const text = await summary.innerText();
  expect(text).toContain(filters[preset][0]);
  for (const [id, [name]] of Object.entries(scripts)) {
    expect(text.includes(name), name).toBe(ids.includes(id));
  }
  if (ids.length) expect(text).toMatch(new RegExp(`\\b${ids.length}\\s*(개|종)`));
  else {
    expect(text).toMatch(/필터만/);
    expect(text).not.toMatch(/포함/);
  }
}

async function checkImport(page, device, preset, ids = []) {
  const [name, location] = filters[preset];
  const win = device === 'win';
  const android = device === 'android';
  const expected = {
    scheme_version: win ? '4' : '3', product_type: android ? 'and' : device,
    product_version: android ? '4.16.3' : win ? '8.0.5' : '2.20.5',
    custom_filters: `${name} (url: ${location})`,
  };
  if (ids.length) {
    expected['extensions.enabled'] = win ? '1' : 'true';
    expected[win ? 'extensions.value' : 'extensions'] = ids.map(id => {
      const [title, url] = scripts[id];
      return `${title} (script; url: ${url})`;
    }).join(',');
  }
  const raw = await href(page, 'launch');
  query(raw, android ? preview : 'adguard:import_user_configuration', expected);
  await checkSelection(page, preset, ids);
  if (!android) {
    expect(await href(page, 'preview')).toBe(preview + new URL(raw).search);
    query(await href(page, 'subscribe'), 'adguard:subscribe', { location, title: name });
  }
}

async function checkScripts(page, ids) {
  for (const id of ids) {
    await expect(duo(page, id)).toBeChecked();
    expect(await href(page, `open-${id}`)).toBe(scripts[id][1]);
    await copied(page, `copy-${id}`, scripts[id][1]);
  }
  await copied(page, 'scripts-copy', ids.map(id => scripts[id][1]).join('\n'));
}

test('initial choice, devices, keyboard and separate legacy tool', async ({ page }) => {
  await page.goto('/adguard/');
  await expect(page.locator('h1')).toHaveText('AdGuard 한국어 필터 설정');
  await expect(page.locator('details#legacy')).toHaveJSProperty('open', false);
  const device = duo(page, 'device');
  await expect(device).toHaveAccessibleName(/\S/);
  expect(await values(device)).toEqual(['android', 'browser', 'ios', 'linux', 'mac', 'pro', 'safari', 'win']);
  const a = page.locator('button#duo-a');
  const b = page.locator('button#duo-b');
  await expect(a).toHaveAttribute('aria-pressed', 'true');
  await expect(b).toHaveAttribute('aria-pressed', 'false');
  await expect(duo(page, 'unified')).toBeHidden();
  await a.focus();
  await page.keyboard.press('Tab');
  await expect(b).toBeFocused();
  await page.keyboard.press('Space');
  await expect(b).toHaveAttribute('aria-pressed', 'true');
  await expect(a).toHaveAttribute('aria-pressed', 'false');
  await expect(duo(page, 'a1')).toBeHidden();
  await expect(duo(page, 'a2')).toBeHidden();
  await a.press('Enter');
  await expect(a).toHaveAttribute('aria-pressed', 'true');
  for (const id of ['mac', 'win', 'ios']) {
    await page.goto('about:blank');
    await page.goto(`/adguard/#${id}`);
    await expect(page.locator('details#legacy')).toHaveJSProperty('open', true);
    await expect(page.getByRole('tabpanel')).toHaveId(id);
  }
});

test('visible preset descriptions, manager roles and device-specific instructions', async ({ page }) => {
  await page.goto('/adguard/');
  for (const [key, ids] of [['a', ['a1', 'a2']], ['b', ['b3', 'b2', 'b1']]]) {
    const small = duo(page, key).locator('small');
    await expect(small).toBeVisible();
    for (const id of ids) await expect(small).toContainText(scripts[id][0]);
    if (key === 'b') await expect(small).toContainText(/crackle\s*선택/);
  }
  const visible = await page.locator('#duo').innerText();
  expect(visible).toMatch(/wBlock Scripts.{0,30}Safari.{0,30}유저스크립트.{0,15}실행/s);
  expect(visible).toMatch(/Browser Assistant.{0,25}(데스크톱|Desktop).{0,15}보호.{0,10}제어.{0,35}실행.{0,12}(아니|아님|아닙|않)/is);
  expect(visible).toMatch(/백업/);
  expect(visible).toMatch(/앱.{0,40}승인/s);
  expect(visible).toMatch(/(현재|선택).{0,25}(A\/B|조합|항목|값)만/s);
  const device = duo(page, 'device');
  const path = duo(page, 'path');
  await device.selectOption('mac');
  await expect(path).toBeVisible();
  await expect(path).toContainText(/설정\s*→\s*필터.*왼쪽\s*아래.*\+.*URL.*체크/s);
  await device.selectOption('win');
  await expect(path).toContainText(/보호\s*→\s*광고\s*차단\s*→\s*필터\s*편집기/);
  await device.selectOption('android');
  await expect(path).toContainText(/설정\s*→\s*필터링\s*→\s*필터\s*→\s*사용자\s*정의\s*필터\s*→\s*필터\s*추가/);
  const android = await page.locator('#duo').innerText();
  expect(android).toMatch(/확장\s*메뉴|설정\s*→\s*확장/);
  expect(android).toMatch(/사용자\s*(정의\s*)?필터.{0,30}유저스크립트.{0,20}유료/s);
  await device.selectOption('ios');
  expect(`${await device.locator('option:checked').innerText()} ${await path.innerText()}`).toContain('iPad');
});

const shares = { a: '#list-kr', b: '#filterslists-ko' };

async function changeHash(page, hash) {
  await page.evaluate(next => new Promise(resolve => {
    if (location.hash === next) throw new Error('Expected a different fragment');
    addEventListener('hashchange', () => resolve(), { once: true });
    location.hash = next;
  }), hash);
}

for (const [label, ua, platform, touch, expected] of [
  ['Windows', 'Windows NT 10.0; Win64; x64', 'Win32', 0, 'win'],
  ['Android', 'Linux; Android 14; Pixel', 'Linux armv8l', 5, 'android'],
  ['Android priority', 'Windows Phone 10.0; Android 6.0.1; Microsoft', 'Win32', 5, 'android'],
  ['iPhone', 'iPhone; CPU iPhone OS 17_0 like Mac OS X', 'iPhone', 5, 'ios'],
  ['iPad', 'iPad; CPU OS 17_0 like Mac OS X', 'iPad', 5, 'ios'],
  ['desktop iPad', 'Macintosh; Intel Mac OS X 10_15', 'MacIntel', 5, 'ios'],
  ['Mac', 'Macintosh; Intel Mac OS X 10_15', 'MacIntel', 0, 'mac'],
  ['unknown touch', 'X11; Linux x86_64', 'Linux x86_64', 5, 'mac'],
]) {
  test(`${label}: first device only, manual choice survives preset changes`, async ({ page }) => {
    await page.addInitScript(({ ua, platform, touch }) => {
      Object.defineProperties(navigator, {
        userAgent: { value: `Mozilla/5.0 (${ua}) AppleWebKit/537.36` },
        platform: { value: platform }, maxTouchPoints: { value: touch },
      });
    }, { ua, platform, touch });
    await page.goto('/adguard/');
    const device = duo(page, 'device');
    await expect(device).toHaveValue(expected);
    await device.selectOption('browser');
    await duo(page, 'b').click();
    await expect(device).toHaveValue('browser');
    await changeHash(page, shares.a);
    await expect(duo(page, 'a')).toHaveAttribute('aria-pressed', 'true');
    await expect(device).toHaveValue('browser');
    query(await href(page, 'subscribe'), 'adguard:subscribe', { title: filters.a[0], location: filters.a[1] });
  });
}

for (const preset of ['a', 'b']) {
  test(`${shares[preset]}: passive direct entry and reset from opted-in B`, async ({ page, context }) => {
    const opened = [];
    context.on('page', () => opened.push('popup'));
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'userAgent', { value: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)' });
      window.opens = [];
      window.open = url => { window.opens.push(String(url)); return null; };
      document.addEventListener('click', event => {
        const anchor = event.target.closest('a[href]');
        if (anchor) { event.preventDefault(); window.opens.push(anchor.href); }
      }, true);
    });
    const checkShare = async key => {
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      expect(await page.evaluate(() => [location.hash, scrollY, window.opens])).toEqual([shares[key], 0, []]);
      expect(opened).toEqual([]);
      await expect(page.locator('details#legacy')).toHaveJSProperty('open', false);
      for (const id of ['a', 'b']) await expect(duo(page, id)).toHaveAttribute('aria-pressed', String(id === key));
      await expect(duo(page, 'unified')).not.toBeChecked();
      if (key === 'b') await expect(duo(page, 'b1')).not.toBeChecked();
      await checkImport(page, 'mac', key, key === 'a' ? ['a1', 'a2'] : ['b3', 'b2']);
    };
    const other = preset === 'a' ? 'b' : 'a';
    await page.goto(`/adguard/${shares[preset]}`);
    await checkShare(preset);
    await changeHash(page, shares[other]);
    await checkShare(other);
    if (other === 'a') await duo(page, 'b').click();
    await duo(page, 'unified').check();
    await duo(page, 'b1').check();
    await checkImport(page, 'mac', 'unified', ['b3', 'b2', 'b1']);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await changeHash(page, shares[preset]);
    await checkShare(preset);
    if (preset === 'a') {
      await duo(page, 'b').click();
      await expect(duo(page, 'b1')).not.toBeChecked();
    }
  });
}

for (const device of ['mac', 'win']) {
  test(`${device}: exact imports, opt-in, edition and runner resets`, async ({ page }) => {
    await start(page, device);
    const runner = await reveal(duo(page, 'runner'));
    await expect(runner).toHaveValue('app');
    expect(await values(runner)).toEqual(device === 'mac' ? ['app', 'external', 'wblock'] : ['app', 'external']);
    await checkImport(page, device, 'a', ['a1', 'a2']);
    await checkScripts(page, ['a1', 'a2']);
    await copied(page, 'filter-copy', filters.a[1]);
    await copied(page, 'dns-copy', filters.a[2]);
    await duo(page, 'a1').uncheck();
    await checkImport(page, device, 'a', ['a2']);
    await copied(page, 'scripts-copy', scripts.a2[1]);
    await duo(page, 'a2').uncheck();
    await checkImport(page, device, 'a');
    await expect(duo(page, 'scripts-copy')).toBeDisabled();
    await duo(page, 'b').click();
    const risk = await reveal(duo(page, 'b1'));
    await expect(risk).not.toBeChecked();
    await expect(duo(page, 'unified')).not.toBeChecked();
    await expect(page.locator('#duo')).toContainText(/계정.{0,40}(제재|제한)/s);
    await expect(page.locator('#duo')).toContainText(/unsafeWindow/i);
    await checkImport(page, device, 'b', ['b3', 'b2']);
    await checkScripts(page, ['b3', 'b2']);
    await copied(page, 'filter-copy', filters.b[1]);
    await copied(page, 'dns-copy', filters.b[2]);
    await risk.check();
    await checkImport(page, device, 'b', ['b3', 'b2', 'b1']);
    await checkScripts(page, ['b3', 'b2', 'b1']);
    await duo(page, 'unified').check();
    await expect(risk).not.toBeChecked();
    await checkImport(page, device, 'unified', ['b3', 'b2']);
    await copied(page, 'filter-copy', filters.unified[1]);
    await copied(page, 'dns-copy', filters.unified[2]);
    await duo(page, 'unified').uncheck();
    await risk.check();
    await runner.selectOption('external');
    await expect(risk).not.toBeChecked();
    await checkImport(page, device, 'b');
    await risk.check();
    await duo(page, 'a').click();
    await duo(page, 'b').click();
    await expect(risk).not.toBeChecked();
    await risk.check();
    await duo(page, 'device').selectOption('android');
    await expect(risk).not.toBeChecked();
    await expect(runner).toBeHidden();
    await checkImport(page, 'android', 'b');
    await expect(duo(page, 'subscribe')).toBeHidden();
    await checkScripts(page, ['b3', 'b2']);
  });
}

for (const device of ['ios', 'pro']) {
  test(`${device}: non-overwriting Safari filter JSON and subscription`, async ({ page }) => {
    await start(page, device);
    const scheme = device === 'ios' ? 'adguard://' : 'adguard-pro://';
    for (const preset of ['a', 'b', 'unified']) {
      if (preset === 'b') await duo(page, 'b').click();
      if (preset === 'unified') await duo(page, 'unified').check();
      const [name, url] = filters[preset];
      const raw = await href(page, 'launch');
      const json = new URL(raw).searchParams.get('json');
      expect(JSON.parse(json)).toEqual({ version: 1, cb_filter_custom: [{ name, url }], cb_filter_custom_override: false });
      expect(raw).toBe(`${scheme}apply_settings?json=${encodeURIComponent(json)}`);
      query(await href(page, 'subscribe'), `${scheme}subscribe`, { location: url, title: name });
      await checkSelection(page, preset);
      await copied(page, 'filter-copy', url);
      if (preset !== 'a') await expect(duo(page, 'domain')).toHaveValue('');
    }
  });
}

async function checkManual(page, device, preset) {
  for (const id of ['launch', 'preview', 'runner']) await expect(duo(page, id)).toBeHidden();
  const [title, location] = filters[preset];
  if (device === 'browser') {
    const link = page.locator('a#duo-subscribe');
    await expect(link).toBeVisible();
    await expect(link).toHaveAccessibleName('필터 구독 열기');
    await link.focus();
    await expect(link).toBeFocused();
    expect(await link.evaluate(el => el.tabIndex)).toBeGreaterThanOrEqual(0);
    query(await href(page, 'subscribe'), 'adguard:subscribe', { location, title });
    const guide = await duo(page, 'path').innerText();
    expect(guide).toMatch(/키보드/);
    expect(guide).toMatch(/사용자\s*정의/);
    expect(guide).toMatch(/다른\s*앱|타\s*앱/);
    expect(guide).toMatch(/않|안\s*열|실패|무반응|반응이?\s*없/);
  } else {
    await expect(duo(page, 'subscribe')).toBeHidden();
  }
  await checkSelection(page, preset);
  await copied(page, 'filter-copy', location);
}

for (const device of ['browser', 'safari', 'linux']) {
  test(`${device}: manual registration without bulk app links`, async ({ page }) => {
    await start(page, device);
    await checkManual(page, device, 'a');
    await checkScripts(page, ['a1', 'a2']);
    await duo(page, 'b').click();
    await checkManual(page, device, 'b');
    await expect(page.locator('#duo')).toContainText({ browser: /사용자\s*정의/, safari: /Mini/i, linux: /adguard-cli/ }[device]);
    if (device === 'safari') await expect(duo(page, 'domain')).toHaveValue('');
    else await checkScripts(page, ['b3', 'b2']);
    await duo(page, 'unified').check();
    await checkManual(page, device, 'unified');
  });
}

test('Safari: tinyShield needs both opt-in and a domain for copying', async ({ page }) => {
  await start(page, 'safari');
  await duo(page, 'b').click();
  const domain = await reveal(duo(page, 'domain'));
  await expect(domain).toHaveValue('');
  const guide = await page.locator('#duo').innerText();
  expect(guide).toMatch(/도메인.{0,15}미선택.{0,35}복사.{0,12}제외/s);
  expect(guide).toMatch(/도메인.{0,12}선택.{0,20}포함/s);
  await copied(page, 'scripts-copy', scripts.b2[1]);
  await domain.selectOption(domains[0]);
  const toggle = duo(page, 'b3');
  await toggle.uncheck();
  expect(await domain.isHidden() || await domain.isDisabled()).toBe(true);
  await expect(duo(page, 'open-b3')).toBeHidden();
  await copied(page, 'scripts-copy', scripts.b2[1]);
  await toggle.check();
  await expect(domain).toBeVisible();
  await expect(domain).toBeEnabled();
  const host = domains[1];
  await domain.selectOption(host);
  const url = `${tiny}grouped/${host[0]}/tinyShield-${host}.user.js`;
  expect(await href(page, 'open-b3')).toBe(url);
  await copied(page, 'scripts-copy', `${url}\n${scripts.b2[1]}`);
});

test('wBlock: only the chosen Safari group can be opened or copied', async ({ page }) => {
  await start(page, 'mac');
  await duo(page, 'b').click();
  await (await reveal(duo(page, 'runner'))).selectOption('wblock');
  await checkImport(page, 'mac', 'b');
  const domain = await reveal(duo(page, 'domain'));
  await expect(domain).toHaveValue('');
  expect(await values(domain)).toEqual(['', ...domains].sort());
  await expect(page.locator('#duo a[href="wblockapp://"]')).toBeVisible();
  const tinyLinks = page.locator('#duo a[href*="/tinyshield@latest/"]:visible');
  await expect(tinyLinks).toHaveCount(0);
  await copied(page, 'scripts-copy', scripts.b2[1]);
  for (const host of domains) {
    await domain.selectOption(host);
    const url = `${tiny}grouped/${host[0]}/tinyShield-${host}.user.js`;
    await expect(tinyLinks).toHaveCount(1);
    expect(await href(page, 'open-b3')).toBe(url);
    await copied(page, 'copy-b3', url);
    await copied(page, 'scripts-copy', `${url}\n${scripts.b2[1]}`);
  }
  await domain.selectOption('');
  await expect(tinyLinks).toHaveCount(0);
  await copied(page, 'scripts-copy', scripts.b2[1]);
  await duo(page, 'runner').selectOption('app');
  await expect(domain).toBeHidden();
  await checkImport(page, 'mac', 'b', ['b3', 'b2']);
});

test('clipboard denial leaves full manual text and clears stale feedback on switch', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => { throw new DOMException('Denied', 'NotAllowedError'); } } });
    document.execCommand = () => false;
  });
  await page.goto('/adguard/');
  await duo(page, 'device').selectOption('mac');
  await (await reveal(duo(page, 'scripts-copy'))).click();
  const section = page.locator('#duo');
  await expect(section).toContainText(/직접|수동|선택해|선택하/, { useInnerText: true });
  const manual = () => section.evaluate(node => [node.innerText, ...Array.from(node.querySelectorAll('textarea,input:not([type=checkbox])'))
    .filter(el => el.getClientRects().length).map(el => el.value)].join('\n'));
  await expect.poll(manual).toContain(`${scripts.a1[1]}\n${scripts.a2[1]}`);
  expect(await section.innerText()).not.toMatch(/복사했|복사\s*(성공|완료|됐)/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await duo(page, 'b').click();
  expect(await manual()).not.toContain(scripts.a1[1]);
});

for (const width of [320, 1440]) {
  test(`touch targets and responsive choices at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ colorScheme: 'dark' });
    await start(page, 'mac');
    const a = await duo(page, 'a').boundingBox();
    const b = await duo(page, 'b').boundingBox();
    if (width === 320) expect(b.y).toBeGreaterThanOrEqual(a.y + a.height);
    else expect(Math.abs(a.y - b.y)).toBeLessThan(2);
    await expect(duo(page, 'launch')).toBeInViewport();
    await duo(page, 'b').click();
    for (const id of ['device', 'a', 'b', 'launch', 'filter-copy', 'scripts-copy', 'open-b3', 'copy-b3', 'runner']) {
      const control = await reveal(duo(page, id));
      await expect(control).toHaveAccessibleName(/\S/);
      const box = await control.boundingBox();
      expect(Math.min(box.width, box.height), id).toBeGreaterThanOrEqual(44);
    }
    await duo(page, 'runner').selectOption('wblock');
    await (await reveal(duo(page, 'domain'))).selectOption('hotplacehunter.co.kr');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test.describe('static fallback', () => {
  test.use({ javaScriptEnabled: false });
  test('both filter addresses remain usable without dynamic actions', async ({ page }) => {
    await page.goto('/adguard/');
    for (const id of ['a', 'b', 'launch', 'scripts-copy']) await expect(duo(page, id)).toBeHidden();
    const fallback = await page.locator('#duo').evaluate(node => [node.innerText, ...Array.from(node.querySelectorAll('a, textarea, input'))
      .filter(el => el.getClientRects().length).map(el => el.href ? decodeURIComponent(el.href) : el.value)].join('\n'));
    for (const preset of ['a', 'b']) expect(fallback).toContain(filters[preset][1]);
  });
});
