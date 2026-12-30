import { test, expect } from '@playwright/test';

test.describe('Blueprint AI E2E Smoke Flows', () => {
  test('landing page loads with CTA and navigates to login', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText(/Turn software ideas into complete/i)).toBeVisible();
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText(/Welcome back/i)).toBeVisible();
  });

  test('demo user signs in, views dashboard, opens Momentum blueprint, and checks Security & 2FA settings', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /demo user/i }).click();
    await page.getByRole('button', { name: /^sign in$/i }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText(/Welcome back, Rufaro Zidenga/i)).toBeVisible();
    await expect(page.getByText('Momentum')).toBeVisible();

    await page.getByText('Momentum').first().click();
    await expect(page).toHaveURL(/\/projects\//);
    await expect(page.getByText(/11-Step Internal AI Reasoning Pipeline/i)).toBeVisible();

    await page.getByRole('link', { name: /^Settings$/i }).click();
    await page.getByRole('button', { name: /Security & 2FA/i }).click();
    await expect(page.getByText(/Two-Factor Authentication \(TOTP 2FA\)/i)).toBeVisible();
  });
});
