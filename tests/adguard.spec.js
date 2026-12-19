const { test: base, expect } = require('@playwright/test');

const test = base.extend({
  localOnly: [async ({ context, baseURL }, use) => {
    const blocked = [];
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin === baseURL && !url.pathname.startsWith('/adguard/downloads/')) return route.continue();
      blocked.push(url.href);
      return route.abort();
    });
    await use();
    expect(blocked).toEqual([]);
  }, { auto: true }],
});
test.use({ serviceWorkers: 'block' });

const menu = 'nav a.button[data-i18n="navAdGuard"][href="/adguard/"][hreflang="ko"]';

for (const width of [320, 481, 768, 901, 1440]) {
  test(`AdGuard menu stays beside server status at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/?lang=en');
    const link = page.locator(menu);
    await expect(page.locator('nav a[href="/adguard/"]')).toHaveCount(1);
    expect(await link.getAttribute('target')).toBeNull();
    for (const [i, label] of ['AdGuard settings', 'AdGuard 세팅', 'AdGuard settings'].entries()) {
      if (i) await page.locator('#language-toggle').click();
      await expect(link).toHaveText(label);
      const boxes = await page.locator(`.nav-support [data-sponsor-toggle], .nav-support [data-i18n="navServerStatus"], ${menu}`)
        .evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().toJSON()));
      expect(boxes).toHaveLength(3);
      for (const [index, box] of boxes.entries()) {
        expect(box.width).toBeGreaterThanOrEqual(44);
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.left).toBeGreaterThanOrEqual(index ? boxes[index - 1].right : 0);
        expect(box.right).toBeLessThanOrEqual(width);
        expect(Math.abs(box.top - boxes[0].top)).toBeLessThan(2);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      if (width === 320 || width === 1440) {
        expect((await page.locator('.topbar').boundingBox()).height).toBeLessThanOrEqual(width === 320 ? 128 : 76);
      }
    }
    await page.locator('.nav-support [data-i18n="navServerStatus"]').press('Tab');
    await expect(link).toBeFocused();
  });
}

test('device tabs wrap and move selection with keyboard focus', async ({ page }) => {
  await page.goto('/adguard/#mac');
  await page.locator('#tab-mac').focus();
  for (const [key, id] of [['ArrowLeft', 'ios'], ['ArrowRight', 'mac'], ['ArrowRight', 'win'], ['End', 'ios'], ['Home', 'mac']]) {
    await page.keyboard.press(key);
    await expect(page.getByRole('tab', { selected: true })).toHaveId(`tab-${id}`);
    await expect(page.locator(`#tab-${id}`)).toBeFocused();
    await expect(page.getByRole('tabpanel')).toHaveId(id);
  }
});

test('device options update import links without launching apps', async ({ page }) => {
  await page.goto('/adguard/#ios');
  await expect(page.getByRole('tabpanel')).toHaveId('ios');
  for (const id of ['mac', 'win', 'ios']) {
    await page.locator(`#tab-${id}`).click();
    await expect(page.getByRole('tabpanel')).toHaveId(id);
    const launch = page.locator(`#${id}-launch`);
    await expect(launch).toBeVisible();
    if (id === 'ios') {
      await expect(launch).toHaveAttribute('href', /^adguard:\/\/apply_settings\?json=.+/);
      await page.locator('#ios-mode').selectOption('pro');
      await expect(launch).toHaveAttribute('href', /^adguard-pro:\/\/apply_settings\?json=.+/);
    } else {
      await expect(launch).toHaveAttribute('href', /^adguard:import_user_configuration\?.*custom_filters=List-KR/);
      await page.locator(`#${id}-mode`).selectOption('native');
      const params = new URL(await launch.getAttribute('href')).searchParams;
      expect(params.get('product_type')).toBe(id);
      expect(params.get('custom_filters')).toContain('filterslists-KO');
      expect(params.get(id === 'mac' ? 'extensions' : 'extensions.value')).toContain('Crackle');
    }
  }
});

const iosFiles = ['CHZZK-iOS-Fix.pdf', 'CHZZK-iOS-Fix.txt'];
const files = ['AdGuard-CHZZK-Filter-Fix.zip', 'README.txt', ...iosFiles, 'wBlock-Crackle-NamuLink.txt',
  'Offline/README.txt', 'Offline/KO-Standard-Web.txt', 'Offline/List-KR-Web.txt', 'Offline/List-KR-DNS.txt', 'Offline/Filters-GPL-3.0.txt'];

for (const javaScriptEnabled of [true, false]) {
  test.describe(`JavaScript enabled: ${javaScriptEnabled}`, () => {
    test.use({ javaScriptEnabled, viewport: { width: 320, height: 568 } });
    test('same-tab tool, static resources and mirror return', async ({ page, context }) => {
      await page.goto('/?lang=en');
      await page.locator(menu).click();
      await expect(page).toHaveURL('/adguard/');
      expect(context.pages()).toHaveLength(1);
      if (javaScriptEnabled) {
        await page.locator('details#legacy > summary').click();
        await expect(page.getByRole('tablist')).toBeVisible();
      } else {
        await expect(page.locator('.tabs')).toBeHidden();
        await expect(page.locator('noscript a[href^="adguard-pro://apply_settings"]')).toBeVisible();
      }
      for (const file of iosFiles) await expect(page.locator(`#ios details a[href="downloads/${file}"]`)).toHaveCount(1);
      await page.locator('a[href="#downloads"]').click();
      await expect(page.locator('#downloads')).toBeInViewport();
      for (const file of files) {
        const link = page.locator(`#downloads a[href="downloads/${file}"]`);
        await expect(link).toBeVisible();
        if (file.endsWith('.zip') || file.startsWith('Offline/')) await expect(link).toHaveAttribute('download');
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
      await page.locator('a[href="/"]').click();
      await expect(page).toHaveURL('/');
    });
  });
}
