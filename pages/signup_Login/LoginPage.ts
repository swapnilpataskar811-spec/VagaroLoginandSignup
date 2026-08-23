// pages/LoginPage.ts
import { Page, expect } from '@playwright/test';
import { URLS } from '../../config/urls';
import { TestData } from '../../config/TestData';

export class LoginPage {
  constructor(private page: Page) { }

  async gotoLoginPage() {
    await this.page.goto(`${URLS.LP_BASE_URL}${URLS.LOGIN_URL}`);
  }

  async loginWithValidCredentials() {
    await this.page.locator('#txtUsernameP').fill(TestData.LP_CREDENTIALS.USERNAME);
    await this.page.locator('#txtPasswordP').fill(TestData.LP_CREDENTIALS.PASSWORD);
    await this.page.click('#btLogin');
  }


  async skipVerificationIfVisible() {
    const verifyLaterButton = this.page.getByRole('button', { name: "I’ll do this later" });
    try {
      // Wait for potential page load or redirect after login
      await this.page.waitForLoadState('networkidle', { timeout: 8000 });

      // Wait briefly for the popup to render (if it exists)
      await this.page.waitForTimeout(2000);

      if (await verifyLaterButton.isVisible({ timeout: 3000 })) {
        await verifyLaterButton.click();
        console.log('✅ "I’ll do this later" popup handled.');
      } else {
        console.log('ℹ️ Verify popup not displayed, continuing...');
      }
    } catch (e) {
      console.log('⚠️ No verification popup appeared or load delay:');
    }
  }

  async UpdatedTermsofService() {
    const termsHeader = this.page.getByRole('heading', { name: 'Updated Terms of Service' });
    const agreeLabel = this.page.locator('label[for="chkPrivacy"]');
    const agreeButton = this.page.locator('#ackprivacypolicy');

    try {
      await this.page.waitForLoadState('networkidle', { timeout: 8000 });

      if (await termsHeader.isVisible({ timeout: 3000 })) {
        console.log('📜 Updated Terms of Service detected.');

        // ✅ Click label instead of checkbox
        await agreeLabel.click();

        // Optional safety check
        await this.page.waitForFunction(() => {
          const el = document.querySelector<HTMLInputElement>('#chkPrivacy');
          return el?.checked === true;
        });

        await agreeButton.click();
        console.log('✅ Updated Terms of Service accepted.');
      } else {
        console.log('ℹ️ Updated Terms of Service not displayed.');
      }
    } catch {
      console.log('⚠️ Terms of Service step not triggered, continuing...');
    }
  }




  async SelectBusiness() {

    const validUrlPattern = /(vagaro\.com|bookitall\.com).*\/ShopOwner\/ChooseBusiness.aspx/;

    // Wait dynamically for the URL to match the pattern (max 10 seconds)
    try {
      await this.page.waitForURL(validUrlPattern, { timeout: 10000 });
      console.log("This business is a Multi-location business: so the 'Choose Business' screen is visible.");

      // Perform actions on the screen
      await this.page.click('#ctl00_VagaroContentPlaceHolder_cboBusinessShopOwner_Input');
      await this.page.locator('.rcbList').first().click();
      await this.page.click('#ctl00_VagaroContentPlaceHolder_btnSubmit');

    } catch (error) {
      // URL did not match in timeout → assume single-location business
      console.log("This business is a single-location business, so the 'Choose Business' step is skipped.");
    }
  }



  async saveSession(path = 'storageState.json') {
    console.log('⏳ Waiting for page stabilization...');

    // Regex for all valid environments
    const validUrlPattern = /(vagaro\.com|bookitall\.com).*\/merchants\/calendar/;

    // Try up to 20 times (useful if redirect is slow)
    for (let i = 0; i < 50; i++) {
      const currentURL = this.page.url();
      console.log(`🔍 Current URL [try ${i + 1}]: ${currentURL}`);

      if (validUrlPattern.test(currentURL)) {
        console.log('✅ Login Successful - Valid Calendar Page');
        await this.page.context().storageState({ path });
        console.log('✅ Session Saved Successfully');
        return;
      }

      // Small delay to allow redirect (1–2 sec)
      await this.page.waitForTimeout(1000);
    }

    throw new Error('❌ Redirect did not reach a valid calendar page.');
  }
}
