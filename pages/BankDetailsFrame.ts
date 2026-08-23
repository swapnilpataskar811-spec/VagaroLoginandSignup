import { Page, Frame } from '@playwright/test';

export class BankDetailsFrame {
  private page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  private async getFrame(): Promise<Frame> {
    const frameHandle = await this.page.locator('#iFrame_dvccframe').elementHandle();
    const frame = await frameHandle?.contentFrame();
    if (!frame) throw new Error('❌ Bank Details iframe not found');
    return frame;
  }

  async manuallyEnterBankDetails(): Promise<void> {
    const frame = await this.getFrame();

    await frame.getByText('Manually Enter Bank Details').click();
    await frame.getByRole('button', { name: 'Continue' }).click();

    await frame.getByRole('textbox', { name: 'Enter First Name' }).fill('Gajendra');
    await frame.getByRole('textbox', { name: 'Enter Last Name' }).fill('Goswami');
    await frame.getByPlaceholder('Bank Account Number').fill('345456476575');
    await frame.getByRole('textbox', { name: 'Routing Number' }).fill('021000021');
    await frame.locator('#cboBIaccounttype').selectOption('S');
    await frame.getByRole('textbox', { name: 'Bank Name' }).fill('BANK OF AMERICA');
    await frame.getByRole('button', { name: 'Save' }).click();
  }
}
