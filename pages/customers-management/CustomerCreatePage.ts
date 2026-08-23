import { Page, Locator, expect } from '@playwright/test';
import { TestData } from '../../config/TestData';
import { URLS } from '../../config/urls';

export class CustomerCreatePage {
    constructor(private page: Page) { }

    async GoToCustomerManagment() {
        const baseURL = URLS.LP_BASE_URL;
        const environmentUrl = baseURL + URLS.Customer_Management;
        await this.page.goto(environmentUrl);
    }

    async clickCreateNewCustomer() {
        await this.page.locator('button:has-text("Create New")').click();
        await this.page.getByRole('textbox', { name: 'Enter email address' }).waitFor({ state: 'visible', timeout: 60000 });
    }

    async fillPersonalDetails(data: {
        OwnerfName: string;
        OwnerlName: string;
        Owneremail: string;
    }) {
        const { OwnerfName, OwnerlName, Owneremail } = data;
        await this.page.getByRole('textbox', { name: 'Enter email address' }).fill(Owneremail);
        await this.page.getByRole('textbox', { name: 'Enter first name' }).fill(OwnerfName);
        await this.page.getByRole('textbox', { name: 'Enter last name' }).fill(OwnerlName);
    }

    async fillContactNumbers() {
        await this.page.getByRole('textbox', { name: 'Enter mobile phone' }).fill(TestData.GENERALDATA.Mobile_Phone);
        await this.page.getByRole('textbox', { name: 'Enter day phone' }).fill(TestData.GENERALDATA.Day_Phone);
        await this.page.getByRole('textbox', { name: 'Enter night phone' }).fill(TestData.GENERALDATA.Night_Phone);
    }

    async fillBirthDateAndGender() {
        const { BIRHT_DATE_MONTH, BIRHT_DATE_DAY, BIRHT_DATE_YEAR, GENDER_MALE } = TestData.GENERALDATA;

        await this.page.getByText('Month', { exact: true }).click();
        await this.page.getByRole('option', { name: BIRHT_DATE_MONTH, exact: true }).click();

        await this.page.getByText('Day', { exact: true }).click();
        await this.page.getByRole('option', { name: BIRHT_DATE_DAY }).first().click();

        await this.page.getByText('Year', { exact: true }).click();
        await this.page.getByRole('option', { name: BIRHT_DATE_YEAR, exact: true }).click();

        await this.page.getByText('Select Gender (optional)', { exact: true }).click();
        await this.page.getByRole('option', { name: GENDER_MALE, exact: true }).click();
    }

    async fillAddressDetails(): Promise<void> {
        const addressInput = this.page.locator(
            'input.vg-input-address[placeholder="Address Line 1"]'
        );

        await addressInput.waitFor({ state: 'visible' });
        await addressInput.click();
        await addressInput.type(
            '200 East Santa Clara Street San Jose, CA 95113',
            { delay: 20 }
        );

        const firstSuggestion = this.page
            .locator('#address-suggestions-dropdown .fullocation')
            .first();

        await firstSuggestion.waitFor({ state: 'visible' });

        let box = await firstSuggestion.boundingBox();
        if (!box) {
            await this.page.waitForTimeout(100);
            box = await firstSuggestion.boundingBox();
        }
        if (!box) return;

        await this.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await this.page.mouse.down();
        await this.page.mouse.up();

        await this.page.waitForFunction(() => {
            const el = document.querySelector(
                'input.vg-input-address[placeholder="Address Line 1"]'
            ) as HTMLInputElement;
            return el && el.value.trim().length > 0;
        });
    }


    async saveCustomer() {
        const saveBtn = this.page.locator('button:has-text("Save")');
        const useExistingBtn = this.page.locator('button:has-text("Use Existing Customer")');
        const emailField = this.page.getByRole('textbox', { name: 'Enter email address' });

        // 1️⃣ Click Save
        await saveBtn.waitFor({ state: 'visible', timeout: 60000 });

        //await this.page.waitForTimeout(1500);
        await saveBtn.click();

        // 2️⃣ Wait for EITHER duplicate popup OR modal close
        const result = await Promise.race([
            useExistingBtn.waitFor({ state: 'visible', timeout: 3000 }).then(() => 'DUPLICATE'),
            emailField.waitFor({ state: 'detached', timeout: 3000 }).then(() => 'SAVED')
        ]).catch(() => 'UNKNOWN');

        // 3️⃣ Handle duplicate flow
        if (result === 'DUPLICATE') {
            console.log('⚠️ Duplicate customer detected → Using existing customer');

            await useExistingBtn.click();

            await saveBtn.waitFor({ state: 'visible', timeout: 60000 });
            await saveBtn.click();
        }
    }


}
