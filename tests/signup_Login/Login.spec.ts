// tests/login.spec.ts
import { test } from '@playwright/test';
import { LoginPage } from '../../pages/signup_Login/LoginPage';


test('Login and save session', async ({ page }) => {
  const loginPage = new LoginPage(page);

  await loginPage.gotoLoginPage();
  await loginPage.loginWithValidCredentials();
  await loginPage.skipVerificationIfVisible();
  await loginPage.UpdatedTermsofService();
  await loginPage.SelectBusiness();
  await loginPage.saveSession();

});
