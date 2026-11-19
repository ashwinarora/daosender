// Captures the How it works screenshots (light and dark) from the real app.
//
// Needs a local Hardhat node and an E2E build that shows the local chain as Base:
//   cd contracts && npx hardhat compile && npx hardhat node
//   cd frontend && VITE_E2E=1 VITE_E2E_AS_BASE=1 npx vite --port 5198
//   npm run docs:screenshots            (CHROME=/path/to/chrome to override the browser)
import { chromium } from 'playwright-core';
import { createHash } from 'crypto';
import { readFileSync } from 'fs';

const APP = process.env.APP ?? 'http://localhost:5198/';
const RPC = process.env.RPC ?? 'http://127.0.0.1:8545';
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const OUT = new URL('../public/how-it-works/', import.meta.url).pathname;
const ACCOUNT = '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266';
const DEAD = '0x000000000000000000000000000000000000dEaD';

const rpc = async (method, params = []) => {
  const res = await fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
  const json = await res.json();
  if (json.error) throw new Error(`${method}: ${JSON.stringify(json.error)}`);
  return json.result;
};
const receipt = async (hash) => {
  for (;;) {
    const r = await rpc('eth_getTransactionReceipt', [hash]);
    if (r) return r;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
};
const word = (v) => BigInt(v).toString(16).padStart(64, '0');

// A token with a believable balance: deploy the test token, then burn all but 250,000.
// Each colour scheme gets a fresh one so both sets of screenshots show the same numbers.
const artifact = JSON.parse(readFileSync(new URL('../../contracts/artifacts/contracts/mocks/Mocks.sol/MockERC20.json', import.meta.url)));
const freshToken = async () => {
  await rpc('evm_setAutomine', [true]);
  await rpc('hardhat_setBalance', [ACCOUNT, '0x' + (125n * 10n ** 17n).toString(16)]);
  const deployed = await receipt(await rpc('eth_sendTransaction', [{ from: ACCOUNT, data: artifact.bytecode }]));
  const keep = 250_000n * 10n ** 18n;
  const supply = 2n ** 128n - 1n;
  await receipt(
    await rpc('eth_sendTransaction', [{ from: ACCOUNT, to: deployed.contractAddress, data: '0xa9059cbb' + word(DEAD) + word(supply - keep) }]),
  );
  return deployed.contractAddress;
};

const addr = (i) => '0x' + createHash('sha256').update(`daosender-docs-${i}`).digest('hex').slice(0, 40);
const LIST = Array.from({ length: 640 }, (_, i) => `${addr(i)}, ${[250, 120.5, 75, 1000, 42, 310, 88][i % 7]}`).join('\n');
const PROBLEMS = [`address,amount`, `${addr(1)}, 250`, `0x12ab, 120`, `${addr(2)}`, `${addr(1)}, 75`, `${addr(3)}, 1.2.5`].join('\n');

const browser = await chromium.launch({ executablePath: CHROME, headless: true });

for (const scheme of process.argv.slice(2).length ? process.argv.slice(2) : ['light', 'dark']) {
  const TOKEN = await freshToken();
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1.5, colorScheme: scheme, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const save = (name, locator) => locator.screenshot({ path: `${OUT}${name}-${scheme}.png`, animations: 'disabled' });
  const fill = async (text) => {
    await page.locator('textarea').fill(text);
    await page.waitForTimeout(400);
  };

  await page.goto(APP);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole('button', { name: 'Connect wallet' }).first().click();
  await page.getByRole('dialog', { name: 'Connect a wallet' }).getByRole('button').nth(1).click();
  await page.getByRole('button', { name: /Connected as/ }).waitFor();

  // 1. Network picker
  await page.getByRole('button', { name: /Change/ }).click();
  const picker = page.getByRole('dialog', { name: 'Choose a network' });
  await picker.waitFor();
  await page.waitForTimeout(300);
  await save('network', picker);
  await page.keyboard.press('Escape');

  // 2. Token chosen
  await page.getByRole('radio', { name: /A token/ }).click();
  await page.getByLabel('Token contract address').fill(TOKEN);
  await page.locator('#token-status', { hasText: 'TEST (TestToken)' }).waitFor();
  await save('asset', page.locator('section[aria-labelledby="asset-heading"]'));

  // 3. Problems, then a clean list with the summary filled in
  await fill(PROBLEMS);
  await page.getByText(/need fixing/).waitFor();
  await save('problems', page.locator('section[aria-labelledby="recipients-heading"]'));
  await fill(LIST);
  await page.getByRole('button', { name: 'Review and send' }).waitFor({ timeout: 20_000 });
  await page.locator('textarea').evaluate((el) => (el.scrollTop = 0));
  await save('recipients', page.locator('.airmail'));

  // 4. Review
  await page.getByRole('button', { name: 'Review and send' }).click();
  const review = page.getByRole('dialog', { name: 'Review before sending' });
  await review.waitFor();
  await save('review', review);

  // 5. In progress: mine slowly so the approval step is visible
  await rpc('evm_setAutomine', [false]);
  await rpc('evm_setIntervalMining', [2000]);
  await review.getByRole('button', { name: 'Confirm and open wallet' }).click();
  await page.getByText('Confirming approval…').first().waitFor({ timeout: 15_000 });
  await save('progress', page.locator('aside > div'));

  // 6. Delivered
  await page.getByRole('button', { name: 'Download receipt (CSV)' }).waitFor({ timeout: 120_000 });
  await rpc('evm_setIntervalMining', [0]);
  await rpc('evm_setAutomine', [true]);
  await page.waitForTimeout(500);
  await save('delivered', page.locator('aside > div'));

  await context.close();
  console.log(`${scheme}: 7 screenshots`);
}

await browser.close();
