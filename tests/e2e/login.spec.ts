import { expect, test } from '@playwright/test';

test('login page renders core UI', async ({ page }) => {
  await page.goto('/login');

  await expect(page.getByRole('heading', { name: /welcome back/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /sign in/i })).toBeVisible();
  await expect(page.getByRole('link', { name: /create one here/i })).toHaveAttribute(
    'href',
    '/register'
  );
});
