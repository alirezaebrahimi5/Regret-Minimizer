import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = __dirname;
const baseUrl = 'http://127.0.0.1:3000';
const email = `demo+${Date.now()}@example.com`;
const password = 'DemoPass123!';

mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 2,
});
const page = await context.newPage();

async function shot(name, url, waitMs = 1200) {
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(waitMs);
  await page.screenshot({ path: path.join(outDir, name), fullPage: false });
  console.log(`✓ ${name}`);
}

await shot('01-landing.png', `${baseUrl}/`, 1800);

await page.goto(`${baseUrl}/register`, { waitUntil: 'networkidle' });
await page.fill('#name', 'Demo User');
await page.fill('#email', email);
await page.fill('#password', password);
await page.click('button[type="submit"]');
await page.waitForURL('**/dashboard', { timeout: 15000 });
await page.waitForTimeout(1500);
await page.screenshot({ path: path.join(outDir, '02-dashboard.png') });
console.log('✓ 02-dashboard.png');

await page.goto(`${baseUrl}/decisions/new?template=job-change`, { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
await page.click('button:has-text("Open workspace")');
await page.waitForURL('**/workspace/**', { timeout: 10000 });
await page.waitForTimeout(2500);
await page.screenshot({ path: path.join(outDir, '03-workspace-overview.png') });
console.log('✓ 03-workspace-overview.png');

await page.goto(page.url().replace(/\?.*$/, '') + '?tab=analysis', { waitUntil: 'networkidle' });
await page.waitForTimeout(3000);
await page.screenshot({ path: path.join(outDir, '04-simulation-analysis.png') });
console.log('✓ 04-simulation-analysis.png');

await page.goto(`${baseUrl}/advisor`, { waitUntil: 'networkidle' });
await page.waitForTimeout(1500);
await page.screenshot({ path: path.join(outDir, '05-advisor.png') });
console.log('✓ 05-advisor.png');

await browser.close();
console.log('Done — screenshots saved to docs/screenshots/');
