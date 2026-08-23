import { Page, expect } from '@playwright/test';
import { URLS } from '../../config/urls';

export class BusinessSignupPage {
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

        await this.page.getByRole('button', { name: 'click this button for 7+' }).click();
        await this.page.locator('#nextbtn').click();
        await this.page.locator('#tbFreeTrial').click();
        await this.page.getByRole('textbox', { name: 'Owner First Name:' }).fill(OwnerfName);
        await this.page.getByRole('textbox', { name: 'Owner Last Name:' }).fill(OwnerlName);
        await this.page.getByRole('textbox', { name: 'Login Email:' }).fill(Owneremail);
        await this.page.getByRole('textbox', { name: 'Create a password:' }).fill('Vagaro@09');

        await this.page.locator('#ddlquestions').selectOption('6');
        await this.page.getByRole('textbox', { name: 'Security Answer:' }).fill('Gajendra Goswami');
        await this.page.getByRole('textbox', { name: 'Business Name:' }).fill(BusinessName);

        await this.page.locator('#ddlcountry').waitFor({ state: 'visible' });
        await this.page.selectOption('#ddlcountry', { label: country });

        await this.page.locator('#s2id_autogen1').waitFor({ state: 'visible' });
        await this.page.locator('#s2id_autogen1').click();
        await this.page.keyboard.type(address);
        await this.page.locator('#select2-result-label-3').click();

        await this.page.getByRole('textbox', { name: 'Mobile Phone:' }).fill('6696565656');
        await this.page.getByRole('checkbox', { name: 'Same as my mobile phone.' }).click();
        await this.page.locator('#ddlhearabout').selectOption('4');

        if (country === 'United Kingdom') {
            await this.page.locator('#lblTermsConditions').click({
                position: { x: 10, y: 10 } // Click near the start, away from the links
            });
        } else {
            console.log('This business is a non-UK business.');
        }


        await this.page.getByRole('button', { name: 'Next' }).click();
    }

    async SkipTwoStepAuthentication(baseURL: string) {
        //const isVisible = await this.page.locator('text=Verify Your Email or Mobile Phone').isVisible();
        //await this.page.waitForTimeout(5000);
        //await this.page.locator('text=Verify Your Email').isVisible({ timeout: 30000 });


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

    async selectCategoriesAndContinue() {
        // Click on Beauty category (category-id="1")
        await this.page.locator('.service-field[category-id="1"]').click();
        await this.page.waitForTimeout(500);

        // Select first visible sub-checkbox for Beauty
        const beautySubCheckboxes = this.page.locator('#divBusinessServices .checkbox-custom-check.vagaro-checkbox label');
        const beautyCount = await beautySubCheckboxes.count();
        for (let i = 0; i < beautyCount; i++) {
            if (await beautySubCheckboxes.nth(i).isVisible()) {
                await beautySubCheckboxes.nth(i).click();
                break;
            }
        }

        // Click on Wellness category (category-id="2")
        await this.page.locator('.service-field[category-id="2"]').click();
        await this.page.waitForTimeout(500);

        // Select first visible sub-checkbox for Wellness
        const wellnessSubCheckboxes = this.page.locator('#divBusinessServices .checkbox-custom-check.vagaro-checkbox label');
        const wellnessCount = await wellnessSubCheckboxes.count();
        let clickedCount = 0;
        for (let i = 0; i < wellnessCount; i++) {
            if (await wellnessSubCheckboxes.nth(i).isVisible()) {
                await wellnessSubCheckboxes.nth(i).click();
                clickedCount++;
                if (clickedCount >= 3) {
                    break;
                }
            }
        }

        // Click Next button
        await this.page.getByRole('button', { name: 'Next' }).click();
    }


    async fillCardDetails(country: string, address: string) {

        const frameHandle = await this.page.locator('#iFrame_zs_paymentframe').elementHandle();
        if (!frameHandle) throw new Error('Unable to find iframe');

        const frame = await frameHandle.contentFrame();
        if (!frame) throw new Error('Unable to get frame');

        await frame.getByPlaceholder('Name on Card').fill('Gajendra Goswami');
        await frame.getByPlaceholder('1234 1234 1234').fill('4111 1111 1111 1111');
        await frame.getByPlaceholder('Expiry (MM/YY)').fill('05/29');
        await frame.getByPlaceholder('Security Code').fill('999');

        if (country !== 'United Kingdom') {
            await frame.locator('#s2id_txtAddress').click();
            await frame.locator('#s2id_autogen1').fill(address);
            await frame.locator('.select2-results .select2-result-selectable').first().click();
        } else {
            await frame.locator('[id^="txtZipcode"]').fill('999');
        }
    }

    async completeSignup() {
        await this.page.getByRole('button', { name: 'Done' }).click();

        let popupVisible = false;

        try {
            await this.page.getByText('Verify Address').waitFor({ state: 'visible', timeout: 10000 });
            popupVisible = true;
        } catch {
            popupVisible = false;
        }

        if (popupVisible) {
            await this.page.getByRole('button', { name: 'Cancel' }).click();
            await this.page.getByRole('button', { name: 'Done' }).click();
        }
    }




    async OnboardingSteps(country: string) {

        // This is visible only for USA
        if (country === 'United States of America') {
            await this.page.getByRole('button', { name: 'I’ll Skip This Offer' }).click();
        } else {
            console.log("Skip Offer button not available for this country.");
        }

        await this.page.getByRole('button', { name: 'Next' }).click();
        await this.page.getByRole('button', { name: 'Next' }).click();
        await this.page.getByRole('button', { name: 'Next' }).click();

        const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
        for (const day of days) {
            await this.page.getByText(day).click();
        }

        await this.page.getByRole('button', { name: 'Next' }).click();
        await this.page.getByRole('button', { name: 'I’ll Do this Later' }).click();
        await expect(this.page.getByText('Upload Photos:')).toBeVisible();
        await this.page.locator('#skipBtnOB06').click();
        await this.page.getByRole('radio', { name: 'Starting from scratch First' }).check();
        await this.page.getByRole('button', { name: 'Next' }).click();
        await this.page.getByRole('heading', { name: 'Explore Vagaro yourself first' }).click();
        await this.page.getByRole('button', { name: 'Next' }).click();
        await this.page.getByRole('button', { name: 'Done' }).click();
    }

}
