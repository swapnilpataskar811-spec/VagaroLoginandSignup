import { Locator, Page, expect } from '@playwright/test';
import { URLS } from '../../config/urls';
import { API_ENDPOINTS } from '../../config/apiEndpoints';
import { TestData } from '../../config/TestData';

export class BusinessSignupPageNew {
    readonly page: Page;

    constructor(page: Page) {
        this.page = page;
    }

    async navigateToSignup(url: string) {
        await this.page.goto(url);
    }

    async fillSignupForm(data: {
        OwnerfName: string;
        OwnerlName: string;
        Owneremail: string;
        BusinessName: string;
        country: string;
        address: string;
    }) {
        const { OwnerfName, OwnerlName, Owneremail, BusinessName, country, address } = data;

        await this.page.locator('a.vg-w-tab-link').filter({ hasText: '7+' }).click();
        await this.page.locator('button.vg-btn-Flamingo:has-text("Start Free Trial")').click();
        await this.page.locator('a.vg-w-tab-link').filter({ hasText: 'Vagaro Free Trial' }).click();
        await this.page.getByRole('textbox', { name: 'First Name' }).fill(OwnerfName);
        await this.page.getByRole('textbox', { name: 'Last Name' }).fill(OwnerlName);
        await this.page.fill('#emailAddress', Owneremail);
        await this.page.getByRole('textbox', { name: 'Password' }).fill('Vagaro@09');
        await this.page.fill('#off', '9876598210');
        await this.page.fill('#BusinessName', BusinessName);

        //AddressCountrySelection
        // const dropdown = this.page.locator('div[ng-click*="AddressCountrySelection"]');
        // await dropdown.click();
        // await this.page.locator('ul:visible').getByText(country, { exact: true }).click();


        // Type address 
        const addressInput = this.page.locator('input[placeholder="Business Address Line 1"]');
        await addressInput.fill(address);
        await this.page.locator('[role="option"]').first().click();
        await this.page.waitForLoadState('networkidle');

        // Click Get Started
        await this.page.locator('button:has-text("Get Started")').click();
    }

    async SkipTwoStepAuthentication(baseURL: string) {

        const locator = this.page.locator('text=Verify Your Email');
        let isVisible = await locator.isVisible();
        if (!isVisible) {
            try {
                await locator.waitFor({ timeout: 10000 });  // dynamic wait
                isVisible = true;
            } catch {
                isVisible = false;
            }
        }
        await this.page.goto(`${baseURL}${URLS.BUSINESS_SIGNUP_STEP_THREE}`);
    }

    private async selectFirstThree(categoryName: string): Promise<void> {

        const section = this.page.locator(`div:has(> div > h3:text-is("${categoryName}"))`).first();

        const buttons = section.locator('button.vg-btn-selector');

        await expect(buttons.nth(2)).toBeVisible();

        await buttons.nth(0).click();
        await buttons.nth(1).click();
        await buttons.nth(2).click();
    }

    async selectCategoriesAndContinue(): Promise<void> {

        const categories = ['Beauty', 'Wellness', 'Fitness'];

        for (const category of categories) {
            await this.selectFirstThree(category);
        }

        await this.page.locator('button.vg-btn-full').filter({ hasText: 'Next' }).first().click();
    }


    async fillCardDetails(country: string, address: string) {

        // Wait iframe visible
        await this.page.locator('#iFrame_divMyPaymentMethodsCCFrame').waitFor({ state: 'visible' });

        // Get iframe
        const iframeElement = await this.page.locator('#iFrame_divMyPaymentMethodsCCFrame').elementHandle();
        if (!iframeElement) {
            throw new Error('Iframe not found');
        }

        const frame = await iframeElement.contentFrame();
        if (!frame) {
            throw new Error('Unable to switch iframe');
        }

        await frame.locator('#txtCreditCardName').fill(TestData.CCDETAILS.NAMEONCARD);
        await frame.locator('#txtCreditCardCNo').fill(TestData.CCDETAILS.CARDNUMBER_LOCAL);
        await frame.locator('#txtexpiryMonthYear').fill(TestData.CCDETAILS.EXPIRY);
        await frame.locator('#txtSecurityCode').fill(TestData.CCDETAILS.SECURITYCODE_LOCAL);

        // Address
        if (country !== 'United Kingdom') {

            // This is the REAL typing input inside Select2
            const addressInput = frame.locator('#s2id_autogen1');

            await addressInput.click();

            // Type slowly
            await addressInput.pressSequentially(address);

            // Wait for suggestions
            await this.page.waitForTimeout(3000);

            //await this.page.waitForLoadState('networkidle');

            // Select first address suggestion
            await frame.locator('.select2-results li').filter({ hasNotText: 'No matches found' }).first().click();

        } else {
            await frame.locator('#txtZipcode').fill('999');
        }
    }



    async completeSignup() {
        // Click Next button
        await this.page.waitForTimeout(5000);
        await this.page.locator('button:has-text("Next")').last().click();
    }


    async OnboardingStepsold(country: string) {

        // This is visible only for USA
        if (country === 'United States') {
            await this.page.getByRole('button', { name: 'I’ll Do This Later' }).click();
        } else {
            console.log("Skip Offer button not available for this country.");
        }

        await this.page.getByRole('button', { name: 'Next' }).click();
        await this.page.getByRole('button', { name: 'Next' }).click();

        await this.page.waitForResponse(response =>
            response.url().includes(API_ENDPOINTS.GET_STATE) && response.status() === 200
        );

        await this.page.getByRole('button', { name: 'Next' }).click();
        await this.page.getByRole('button', { name: 'Next' }).click();

        //await this.page.waitForTimeout(300000);

        const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
        for (const day of days) {
            await this.page.getByText(day).click();
        }

        await this.page.getByRole('button', { name: 'Next' }).click();
        await this.page.getByRole('button', { name: 'I’ll Do this Later' }).click();
        await expect(this.page.getByText('Upload Images:')).toBeVisible();
        await this.page.locator('#skipBtnOB06').click();
        await this.page.getByRole('radio', { name: 'New to booking software' }).check();
        await this.page.getByRole('button', { name: 'Next' }).click();
        await this.page.locator('label:has-text("Set Up Vagaro on Your Own")').click();
        await this.page.getByRole('button', { name: 'Next' }).click();
        await this.page.locator('#option_8').check();
        await this.page.getByRole('button', { name: 'Finish' }).click();
    }


    async OnboardingSteps(country: string) {

        await this.page.locator('#btnDoLater').click();
        await this.page.frameLocator('#iFrame_divZenSwipe').getByRole('button', { name: 'Finish Application Later' }).click();
        await this.page.getByRole('button', { name: 'Next' }).click();
        await this.page.getByRole('button', { name: 'Next' }).click();
        await this.page.getByRole('button', { name: 'Next' }).click();


        await this.page.locator('#btnAddressSave').click();
        await this.page.getByRole('button', { name: 'Next' }).click();
        await this.page.getByRole('button', { name: 'Next' }).click();

        await this.page.waitForResponse(response =>
            response.url().includes(API_ENDPOINTS.GET_STATE) && response.status() === 200
        );

        await this.page.getByRole('button', { name: 'Next' }).click();
        //Add Toggle Code

        const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
        for (const day of days) {
            await this.page.getByText(day).click();
        }
        await this.page.getByRole('button', { name: 'Next' }).click();
        await this.page.getByRole('button', { name: 'Next' }).click();
        await this.page.getByRole('button', { name: 'Next' }).click();

        await this.page.locator('#scratch').check();
        await this.page.getByRole('button', { name: 'Next' }).click();


        await this.page.getByText('Set Up Vagaro on Your Own').click();
        await this.page.getByRole('button', { name: 'Next' }).click();

        await this.page.locator('#option_8').check();
        await this.page.getByRole('button', { name: 'Finish' }).click();

        await this.page.waitForTimeout(500000);


    }
}
