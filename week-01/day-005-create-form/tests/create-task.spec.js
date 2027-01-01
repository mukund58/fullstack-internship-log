import { test, expect } from '@playwright/test';

const APP_URL = 'http://localhost:5173';
const API_URL = 'http://localhost:3001/tasks';

test('blocks spaces-only title without sending POST', async ({ page }) => {
  let postCount = 0;
  page.on('request', (req) => {
    if (req.url().includes('/tasks') && req.method() === 'POST') postCount++;
  });

  await page.goto(APP_URL);
  await page.getByLabel('Task title').fill('   ');
  await page.getByRole('button', { name: 'Add Task' }).click();

  await expect(page.getByText('Task title cannot be empty or spaces only.')).toBeVisible();
  expect(postCount).toBe(0);
});

test('double Enter during 2s delayed save creates only one task', async ({ page }) => {
  const uniqueTitle = `PW test ${Date.now()}`;
  let postCount = 0;

  await page.route('**/tasks', async (route) => {
    if (route.request().method() === 'POST') {
      postCount++;
      await new Promise((r) => setTimeout(r, 2000));
    }
    await route.continue();
  });

  await page.goto(APP_URL);
  const input = page.getByLabel('Task title');
  await input.fill(uniqueTitle);

  // Double Enter quickly
  await input.press('Enter');
  await input.press('Enter');

  await expect(page.getByRole('button', { name: 'Saving...' })).toBeDisabled();
  await expect(page.getByText(uniqueTitle)).toBeVisible({ timeout: 5000 });
  expect(postCount).toBe(1);

  // Confirm after reload + API check
  await page.reload();
  await expect(page.getByText(uniqueTitle)).toHaveCount(1);

  const res = await page.request.get(API_URL);
  const tasks = await res.json();
  expect(tasks.filter((t) => t.title === uniqueTitle)).toHaveLength(1);
});

test('keeps draft intact when POST fails', async ({ page }) => {
  const draft = 'Recoverable draft';

  await page.route('**/tasks', async (route) => {
    if (route.request().method() === 'POST') {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Server error' }),
      });
      return;
    }
    await route.continue();
  });

  await page.goto(APP_URL);
  const input = page.getByLabel('Task title');
  await input.fill(draft);
  await page.getByRole('button', { name: 'Add Task' }).click();

  await expect(input).toHaveValue(draft);
});
