import { test, expect } from '@playwright/test';

test.describe('Blueprint AI E2E Smoke Flows', () => {
  test('landing page loads with CTA and navigates to login', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText(/Turn software ideas into complete/i)).toBeVisible();
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole('heading', { name: /^Welcome$/i })).toBeVisible();
  });

  test('registration gives access to personal settings but not administration', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByText(/quick demo access|demo user|admin account/i)).toHaveCount(0);
    await page.getByRole('link', { name: 'Register' }).click();
    await page.locator('input[name=name]').fill('Smoke Tester');
    await page.locator('input[name=email]').fill('smoke-' + Date.now() + '@example.com');
    await page.locator('input[name=password]').fill('TestOnly-Password92');
    await page.getByRole('button', { name: /create account/i }).click();
    await expect(page).toHaveURL(/dashboard/);
    await expect(page.getByRole('link', { name: 'Administration' })).toHaveCount(0);
    await page.goto('/admin');
    await expect(page.getByText('403 Forbidden')).toBeVisible();
    await page.goto('/dashboard');
    await page.getByRole('link', { name: /^Settings$/i }).click();
    await page.getByRole('button', { name: /Security & 2FA/i }).click();
    await expect(page.getByText(/Two-Factor Authentication \(TOTP 2FA\)/i)).toBeVisible();
  });
});
