import { expect, test } from '@playwright/test';
import delivery from '../src/content/campaign-delivery.json' with { type: 'json' };

const landingPath = '/services/onboarding-automation/';

test('onboarding offer is visible and fits desktop and mobile viewports', async ({ page, request }) => {
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const response = await page.goto(landingPath);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Give your team time back');
    const example = page.getByRole('complementary', { name: 'Illustrative return on investment' });
    await expect(example).toContainText('£12,000');
    await expect(example).toHaveCSS('background-color', 'rgb(18, 59, 91)');
    await expect(page.locator('.workflow-step')).toHaveCount(3);
    await expect(page.getByRole('link', { name: 'Discuss a free assessment' }).first()).toHaveAttribute('href', '/contact/');
    await page.getByRole('link', { name: 'Estimate the return' }).click();
    await expect(page).toHaveURL(new RegExp(landingPath + '#return$'));
    const risk = page.getByRole('complementary', { name: 'Fewer missed answers and clearer evidence' });
    await expect(risk).toBeInViewport();
    await expect(risk).toHaveCSS('background-color', 'rgb(18, 59, 91)');
    await expect(risk.getByRole('heading')).toHaveCSS('color', 'rgb(255, 255, 255)');
    await expect(risk).toContainText('remediation');
    await expect(risk).not.toContainText(/penalties|fines/i);

    const fits = await page.locator('.campaign').evaluate((element) => element.scrollWidth <= element.clientWidth + 1);
    expect(fits).toBe(true);
    const heroPadding = await page.locator('.campaign-hero').evaluate((element) => parseFloat(getComputedStyle(element).paddingTop));
    expect(heroPadding).toBeLessThanOrEqual(48);
    const panelPadding = await page.locator('#return').evaluate((element) => parseFloat(getComputedStyle(element).paddingTop));
    expect(panelPadding).toBeLessThanOrEqual(40);
  }
  expect((await request.get('/contact/')).status()).toBe(200);
});

test('onboarding calculator estimates capacity, ROI and payback', async ({ page }) => {
  await page.goto(landingPath);
  const results = page.locator('#roi-results');
  await expect(results).toContainText('25 hours');
  await expect(results).toContainText('£12,000');
  await expect(results).toContainText('First-year net value £7,000.');
  await expect(results).toContainText('Estimated payback 5 months.');
  await expect(results.locator('#roi-percentage')).toHaveText('140%');
  await page.getByLabel('Packs per month').fill('60');
  await page.getByLabel('Minutes saved per pack').fill('45');
  await page.getByLabel('Staff cost per hour (£)').fill('40');
  await page.getByLabel('One-off build cost (£)').fill('6000');
  await expect(results).toContainText('45 hours');
  await expect(results).toContainText('£21,600');
  await expect(results).toContainText('First-year net value £15,600.');
  await expect(results.locator('#roi-percentage')).toHaveText('260%');
  await expect(results).toContainText('Estimated payback 3.3 months.');

  await page.getByLabel('Staff cost per hour (£)').fill('0');
  await expect(results).toContainText('do not show a payback period');
  await page.getByLabel('Packs per month').fill('-1');
  await expect(results).toContainText('Enter a valid non-negative number');
});

test('development sitemap flags the onboarding landing page for review', async ({ page }) => {
  await page.goto('/dev/site-map/');
  const entry = page.getByRole('link', { name: 'Client Onboarding Automation' });
  await expect(entry).toHaveAttribute('href', landingPath);
  await expect(entry.locator('..').getByLabel('Needs review')).toBeVisible();
  const hubEntry = page.getByRole('link', { name: 'Business Improvement Microsite' });
  await expect(hubEntry.locator('xpath=preceding-sibling::*[1]')).toHaveAttribute('aria-label', 'Needs review');
});

test('campaign hub links to four offers and adapts the cost and risk example', async ({ page, request }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const response = await page.goto('/business-improvement/');
  expect(response?.status()).toBe(200);
  await expect(page.locator('.campaign-hero')).toContainText('We use agentic AI to speed up delivery.');
  const section = page.getByRole('region', { name: 'Four practical starting points' });
  await page.getByRole('link', { name: 'Explore the examples' }).click();
  await expect(page).toHaveURL(/#offers$/);
  await expect(section.getByRole('heading', { level: 2 })).toBeInViewport();
  const header = (await page.locator('header.global').boundingBox())!;
  expect((await section.boundingBox())!.y).toBeGreaterThanOrEqual(header.y + header.height);
  await expect(section.getByRole('heading', { level: 2 })).toHaveCSS('color', 'rgb(255, 255, 255)');
  const offers = section.locator('.offer-grid').getByRole('link');
  await expect(offers).toHaveCount(4);
  await expect(section.locator('.offer-assumptions')).toContainText('one-off £5,000 build');
  await expect(section.locator('.offer-assumptions')).not.toContainText('£500 a day');
  await expect(page.locator('.roi-note')).toContainText('Staff time returned represents capacity, not a cash saving unless it reduces actual spending.');
  await expect(page.locator('#roi-first-year-help')).not.toContainText(/fine|penalt/i);
  await expect(section.getByRole('heading', { name: 'Have a different business problem in mind?' })).toBeVisible();
  await expect(section.getByText(delivery.sectorExperience, { exact: true })).toBeVisible();
  await expect(section.getByText(delivery.otherProblems, { exact: true })).toBeVisible();
  await expect(section.getByRole('link', { name: 'Discuss your challenge' })).toHaveAttribute('href', '/contact/');
  const accents = new Set<string>();
  for (const link of await offers.all()) {
    const href = await link.getAttribute('href');
    expect(href).toMatch(/^\/services\//);
    const offer = await request.get(href!);
    expect(offer.status()).toBe(200);
    const html = await offer.text();
    expect(html).toContain('We use agentic AI to speed up delivery.');
    expect(html).toContain('we agree any subscription or API costs before you commit.');
    expect(html).toContain('The illustrative build cost is £5,000.');
    expect(html).toContain('Staff time returned represents capacity, not a cash saving unless it reduces actual spending.');
    expect(html).not.toMatch(/£500 a day|potential fine|in serious cases, penalties/i);
    expect(html).toContain(delivery.sectorExperience);
    expect(html).toContain(delivery.otherProblems);
    expect(html).not.toMatch(/\bCodex\b/i);
    if (href === '/services/website-modernisation/') {
      expect(html).toContain('Own your website and update it with agentic AI');
      expect(html).toContain('a cloud AI service or a supported local setup');
    }
    await expect(link.locator('img')).toBeVisible();
    expect(await link.locator('img').evaluate((icon: HTMLImageElement) => icon.naturalWidth)).toBeGreaterThan(0);
    accents.add(await link.evaluate((card) => getComputedStyle(card).borderTopColor));
  }
  expect(accents.size).toBe(4);
  expect((await offers.nth(0).boundingBox())?.y).toBe((await offers.nth(1).boundingBox())?.y);
  await offers.first().focus();
  await page.keyboard.press('Tab');
  await expect(offers.nth(1)).toBeFocused();
  await expect(offers.nth(1)).toHaveCSS('outline-style', 'solid');

  await page.getByLabel('Choose the improvement to estimate').selectOption('website');
  await expect(page.getByLabel('Website updates per month')).toHaveValue('20');
  await expect(page.locator('#roi-value')).toHaveText('£9,600');
  await expect(page.getByRole('heading', { name: 'Reduced public attack surface' })).toBeVisible();
  await page.getByLabel('One-off build cost (£)').fill('4500');
  await expect(page.getByLabel('Monthly running costs (£)')).toHaveCount(0);
  await page.getByLabel('Monthly costs avoided (£), optional').fill('100');
  await expect(page.locator('#roi-avoid-value')).toHaveText('£1,200');
  await expect(page.locator('#roi-cost-result')).toContainText('First-year net value £6,300.');
  await expect(page.locator('#roi-percentage')).toHaveText('140%');
  await expect(page.locator('#roi-cost-result')).toContainText('Estimated payback 5 months.');

  const firstYearSavings = page.getByLabel('Annual or one-off savings (£), optional');
  await firstYearSavings.fill('3000');
  await expect(page.locator('#roi-avoid-value')).toHaveText('£4,200');
  await expect(page.locator('#roi-cost-result')).toContainText('First-year net value £9,300.');
  await expect(page.locator('#roi-percentage')).toHaveText('206.7%');
  await expect(page.locator('#roi-cost-result')).toContainText('Estimated payback 5 months.');
  await firstYearSavings.fill('-1');
  await expect(page.locator('#roi-percentage')).toHaveText('—');
  await expect(page.locator('#roi-cost-result')).toContainText('Enter a valid non-negative amount for costs avoided.');

  const scenarios = [
    { key: 'onboarding', annualValue: '£12,000', roi: '140%', payback: '5 months', risk: 'Fewer missed answers and clearer evidence' },
    { key: 'integration', annualValue: '£14,400', roi: '188%', payback: '4.2 months', risk: 'Fewer silent failures and duplicate records' },
    { key: 'website', annualValue: '£9,600', roi: '92%', payback: '6.3 months', risk: 'Reduced public attack surface' },
    { key: 'reporting', annualValue: '£11,520', roi: '130.4%', payback: '5.2 months', risk: 'Fewer exceptions picked up late' },
  ];
  for (const scenario of scenarios) {
    await page.getByLabel('Choose the improvement to estimate').selectOption(scenario.key);
    await expect(page.getByLabel('Staff cost per hour (£)')).toHaveValue('40');
    await expect(page.getByLabel('One-off build cost (£)')).toHaveValue('5000');
    await expect(page.locator('#roi-avoid-row')).toBeHidden();
    await expect(firstYearSavings).toHaveValue('');
    await expect(page.locator('#roi-percentage')).toHaveText(scenario.roi);
    await expect(section.locator(`#offer-roi-${scenario.key} strong`)).toHaveText(scenario.roi);
    await expect(page.locator('#roi-value')).toHaveText(scenario.annualValue);
    await expect(page.locator('#roi-cost-result')).toContainText('Estimated payback ' + scenario.payback);
    await expect(page.getByRole('heading', { name: scenario.risk })).toBeVisible();
  }

  await page.setViewportSize({ width: 390, height: 900 });
  expect(await page.locator('.campaign').evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
  const first = (await offers.nth(0).boundingBox())!;
  const second = (await offers.nth(1).boundingBox())!;
  expect(second.x).toBe(first.x);
  expect(second.y).toBeGreaterThan(first.y + first.height);
});
