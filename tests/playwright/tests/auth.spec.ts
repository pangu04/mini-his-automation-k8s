import { expect, test } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';

test.describe('Authentication & Access Control', () => {
  test('unauthenticated user is redirected to login page', async ({ page }) => {
    await page.goto('/patients');
    await expect(page).toHaveURL(/\/login/);
  });

  test('receptionist can login and logout successfully', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.loginAsReceptionist();

    await expect(page.getByTestId('current-user-role')).toHaveText('Lễ tân');
    await expect(page.getByTestId('add-patient-button')).toBeVisible();

    await loginPage.logout();
    await expect(loginPage.submitButton).toBeVisible();
  });

  test('doctor sees doctor role badge and cannot see add patient button', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.loginAsDoctor();

    await expect(page.getByTestId('current-user-role')).toHaveText('Bác sĩ');
    await expect(page.getByTestId('add-patient-button')).toHaveCount(0);
  });

  test('invalid credentials show error alert', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login('receptionist', 'SaiMatKhau999');

    await expect(loginPage.errorAlert).toBeVisible();
    await expect(loginPage.errorAlert).toContainText('Sai tên đăng nhập hoặc mật khẩu');
  });
});
