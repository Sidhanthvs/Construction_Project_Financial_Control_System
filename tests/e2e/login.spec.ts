import { expect, test } from '@playwright/test';

test('user can log in and reach dashboard', async ({ page }) => {
  await page.goto('/login');

  await expect(page.getByRole('heading', { name: /welcome back/i })).toBeVisible();
  await page.getByRole('button', { name: /project manager/i }).click();
  await page.getByPlaceholder('Enter your username').fill('e2e_user');
  await page.getByPlaceholder('Enter your password').fill('pass12345');
  await page.getByRole('button', { name: /sign in/i }).click();

  await expect(
    page.getByRole('heading', { name: /financial control center/i })
  ).toBeVisible();
});
