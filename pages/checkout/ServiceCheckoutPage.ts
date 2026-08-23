import { Locator, Page, expect } from '@playwright/test';
import { URLS } from '../../config/urls';
import { faker } from '@faker-js/faker';

export class ServiceCheckoutPage {

  constructor(private page: Page) { }

  async gotoCheckoutPage() {
    const url = URLS.LP_BASE_URL + URLS.Checkout;
    await this.page.goto(url);
  }

  async createCustomer() {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    const email = `${firstName}${lastName}@yopmail.com`;

    await this.page.locator('button:has-text("Create New")').click();
    await this.page.getByRole('textbox', { name: 'Enter email address' }).waitFor();

    await this.page.getByRole('textbox', { name: 'Enter email address' }).fill(email);
    await this.page.getByRole('textbox', { name: 'Enter first name' }).fill(firstName);
    await this.page.getByRole('textbox', { name: 'Enter last name' }).fill(lastName);

    await this.page.locator('button:has-text("Save")').click();
  }

  async selectService() {
    await this.page.waitForResponse(res =>
      res.url().includes('/business/retrieve') &&
      res.url().includes('pageUrl=customers') &&
      res.status() === 200
    );

    await this.page.locator('div.cursor-pointer:has(img[src*="checkout_service.png"])').click();

    await this.page
      .locator('div.vg-select2-dropdown__control')
      .filter({ hasText: 'Select Service' })
      .first()
      .click();

    await this.page.locator('.vg-select2-dropdown__option').first().click();
    await this.page.locator('button:has-text("Add Service")').click();
  }

  // ✅ MAIN METHOD (Improved)
  async checkout(paymentType: 'Cash' | 'Check' | 'IOU' | 'Credit Card') {

    const amount = await this.getAmountDue();

    switch (paymentType) {

      // ✅ CASH / CHECK
      case 'Cash':
      case 'Check': {
        const input = this.page.locator(`li:has-text("${paymentType}") input`);
        await this.clearAndType(input, amount.toString());
        await expect(input).toHaveValue(/\$\d+\.\d{2}/);
        break;
      }

      // ✅ IOU
      case 'IOU': {
        const input = this.page.locator(`li:has-text("IOU") input`);
        await this.clearAndType(input, amount.toString());
        await expect(input).toHaveValue(/\$\d+\.\d{2}/);
        break;
      }

      // ✅ CREDIT CARD
      case 'Credit Card': {
        const cardRow = this.page.locator('li:has-text("Credit Card")');

        await Promise.all([
          this.page.waitForResponse(res =>
            res.url().includes('/checkout/cciframe/retrive') &&
            res.status() === 200
          ),
          cardRow.locator('button:has-text("Add")').click()
        ]);

        const frame = this.page.frameLocator('#iFrame_divMyPaymentMethodsCCFrame');

        await frame.locator('#txtCreditCardName').waitFor();

        await frame.locator('#txtCreditCardName').fill('Gajendra Goswami');
        await frame.locator('#txtCreditCardCNo').fill('4111111111111111');
        await frame.locator('#txtexpiryMonthYear').fill('12/30');
        await frame.locator('#txtSecurityCode').fill('123');
        await frame.locator('#txtZipcode').fill('12345');

        await frame.locator('#btnAdd').click();

        break;
      }
    }

    // ✅ Click Checkout
    await this.page.getByRole('button', { name: 'Checkout' }).click();

    // ✅ Handle popups based on payment type
    if (paymentType === 'Credit Card') {
      await this.handleCheckoutPopups();
    } else if (paymentType === 'IOU') {
      await this.handleIOUPopup();
    }

    await this.page.waitForResponse(res =>
      res.url().includes('/checkout/transactions/checkout') &&
      res.status() === 200
    );
    await expect(this.page.locator('text=Successful Checkout')).toBeVisible();

  }

  // ✅ Get Amount (Reusable)
  async getAmountDue(): Promise<number> {
    const locator = this.page.locator('li:has-text("Amount Due") span');

    await expect(locator).not.toHaveText('$0.00');

    const text = await locator.innerText();
    return Number(text.replace('$', '').trim());
  }

  // ✅ Helper
  async clearAndType(locator: Locator, value: string) {
    await locator.click();
    await locator.press(process.platform === 'darwin' ? 'Meta+A' : 'Control+A');
    await locator.press('Delete');
    await locator.type(value, { delay: 100 });
    await locator.press('Tab');
  }


  async handleIOUPopup() {
    const modal = this.page.locator('.vg-modal-content:visible').first();
    await modal.locator('textarea[placeholder="Type here..."]').fill('Test IOU comment');
    await modal.locator('button:has-text("Yes")').click();
  }



  async handleCheckoutPopups(retry: number = 0): Promise<void> {

    // 🔒 Safety to avoid infinite recursion
    if (retry > 5) {
      console.log('⚠️ Max popup handling reached');
      return;
    }

    const modal = this.page.locator('.vg-modal-content:visible').first();

    const isVisible = await modal.isVisible().catch(() => false);

    if (!isVisible) {
      console.log('✅ No popup found');
      return;
    }

    const title = (await modal.locator('.vg-modal-title').textContent())?.toLowerCase();
    console.log(`🧠 Popup Detected (${retry}):`, title);

    // =========================
    // 1️⃣ Select Checkout Type
    // =========================
    if (title?.includes('select checkout type')) {

      await modal.locator('h3:has-text("Checkout on This Device")').click();
      console.log('✅ Handled: Select Checkout Type');

      await this.page.waitForTimeout(1000);

      return this.handleCheckoutPopups(retry + 1);
    }

    // =========================
    // 2️⃣ Print Receipt
    // =========================
    if (title?.includes('print receipt')) {

      await modal.locator('button:has-text("No Receipt")').click({ force: true });
      console.log('✅ Handled: Print Receipt');

      await this.page.waitForTimeout(1000);

      return this.handleCheckoutPopups(retry + 1);
    }

    // =========================
    // 3️⃣ Customer Checkout (Signature)
    // =========================
    if (title?.includes('customer checkout')) {

      console.log('🔥 Customer checkout block');

      const canvas = modal.locator('canvas.vg-canvas-body');
      const chargeBtn = modal.locator('button:has-text("Charge Card")');

      await canvas.waitFor({ state: 'visible' });

      const box = await canvas.boundingBox();
      if (!box) throw new Error('Canvas not found');

      const startX = box.x + box.width / 2;
      const startY = box.y + box.height / 2;

      // 🎯 Activate canvas
      await canvas.click();
      await this.page.waitForTimeout(300);

      console.log('✍️ Drawing signature...');

      await this.page.mouse.move(startX, startY);
      await this.page.mouse.down();

      await this.page.mouse.move(startX + 80, startY + 20, { steps: 25 });
      await this.page.mouse.move(startX - 40, startY + 40, { steps: 25 });
      await this.page.mouse.move(startX + 60, startY - 30, { steps: 25 });
      await this.page.mouse.move(startX + 120, startY + 10, { steps: 25 });

      await this.page.mouse.up();

      // 🔥 Extra stroke
      await this.page.mouse.move(startX - 50, startY + 50);
      await this.page.mouse.down();
      await this.page.mouse.move(startX + 150, startY + 50, { steps: 30 });
      await this.page.mouse.up();

      console.log('✅ Drawing completed');

      await this.page.waitForTimeout(500);

      // 💳 Click button AFTER signature
      await chargeBtn.waitFor({ state: 'visible' });
      await chargeBtn.click({ force: true });
      await chargeBtn.click({ force: true });
      console.log('💳 Charge button clicked');

      // ❌ Validate error
      const errorMsg = this.page.locator('text=signature required');

      if (await errorMsg.isVisible({ timeout: 2000 }).catch(() => false)) {
        throw new Error('❌ Signature not accepted by system');
      }

      // Final step → stop recursion
      return;
    }

    // =========================
    // ⚠️ Unknown popup
    // =========================
    console.log('⚠️ Unknown popup:', title);

    return;
  }

}