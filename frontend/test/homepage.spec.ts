import { test, expect } from '@playwright/test';
import { HomePage } from './page-objects/home.page';

test('frontpage should show correct data', async ({ page }) => {
  const homePage = new HomePage(page);
  await homePage.navigate();

  await expect(page.getByRole('heading', { name: 'Kirjaudu sisään' })).toBeVisible();
  // Google is the only way to log in: the email login routes are not mounted in the backend
  await expect(page.locator('input')).toHaveCount(0);
});
