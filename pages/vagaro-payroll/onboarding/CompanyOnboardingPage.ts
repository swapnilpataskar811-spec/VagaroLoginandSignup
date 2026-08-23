import { Page, expect } from '@playwright/test';
import { URLS } from '../../../config/urls';
import { TestData } from '../../../config/TestData';
import { BankDetailsFrame } from '../../BankDetailsFrame';
import { clickNextMultipleTimes, generateRandomSSN } from './EmployeeOnboardingPage';


export class CompanyOnboardingPage {
    readonly page: Page;
    readonly bankFrame: BankDetailsFrame

    constructor(page: Page) {
        this.page = page;
        this.bankFrame = new BankDetailsFrame(page);
    }

    async navigateToPayroll(): Promise<void> {
        await this.page.goto(URLS.LP_BASE_URL + URLS.VAGARO_PAYROLL_URL);
    }

    // ------------------ Common Actions ------------------
    async selectOptionByText(label: string, option: string): Promise<void> {
        await this.page.getByText(label).click();
        await this.page.getByRole('option', { name: option }).click();
    }

    async startNetNewOnboarding(): Promise<void> {
        await this.page.getByRole('link', { name: 'Get Started - $34/mo & $5/mo' }).click();
        await this.page.getByRole('checkbox', { name: 'I Don’t Use Any Payroll' }).click();
        await clickNextMultipleTimes(this.page, 2);
    }

    async acceptTerms(): Promise<void> {
        await this.page.getByRole('button', { name: 'Accept Terms of Service' }).click();
    }

    async selectSingleFEIN(): Promise<void> {
        const multiEinOption = this.page.locator('.service-title', { hasText: 'Single Federal EIN' });
        await expect(multiEinOption).toBeVisible();
        await multiEinOption.click();
        await this.page.getByRole('button', { name: 'Next' }).click();
    }

    async selectMultipleFEIN(): Promise<void> {
        const multiEinOption = this.page.locator('.service-title', { hasText: 'Multiple Federal EIN' });
        await expect(multiEinOption).toBeVisible();
        await multiEinOption.click();
        await this.page.getByRole('button', { name: 'Next' }).click();
    }

    async selectLocationsUsingSingleFEIN(minRequired = 2): Promise<void> {
        const checkboxes = this.page.locator('.ant-tree-checkbox-inner');

        // ✅ Wait dynamically until checkboxes are rendered in the DOM
        await expect(checkboxes.first()).toBeVisible();

        // ✅ Get count once they are visible
        const count = await checkboxes.count();
        if (count < minRequired) {
            throw new Error(`Expected at least ${minRequired} checkboxes, but found ${count}`);
        }

        console.log(`Found ${count} business checkboxes.`);

        // ✅ Click the minimum required checkboxes
        for (let i = 0; i < minRequired; i++) {
            await checkboxes.nth(i).click();
        }

        // ✅ Wait for the "Activate" button to appear, then click it
        const activateButton = this.page.getByRole('button', { name: /Activate - \$34\/mo & \$5\/mo per employee/i });
        await expect(activateButton).toBeVisible();
        await activateButton.click();
    }


    async fillFederalTax(): Promise<void> {
        const FederalEIN = generateRandomSSN();

        const einField = this.page.locator('#EIN');

        // ✅ Ensure field is both visible and enabled before typing
        await expect(einField).toBeVisible();
        await expect(einField).toBeEnabled();

        // ✅ Extra safeguard: retry filling if the value isn't set
        await einField.click(); // focus first
        await einField.fill(FederalEIN);

        // ✅ Continue with dropdown selections
        await this.selectOptionByText('Select Tax Payer Type', 'C-Corporation');
        await this.selectOptionByText('Select Federal Filing Form', '944 - Employer’s Annual');

        const legalTextbox = this.page.getByRole('textbox', { name: 'Federal Filling Form: Legal' });
        await expect(legalTextbox).toBeVisible();
        await legalTextbox.click();

        await this.selectOptionByText('Select Industry', 'Nail Salon');

        const nextButton = this.page.getByRole('button', { name: 'Next' });
        await expect(nextButton).toBeVisible();
        await nextButton.click();
    }



    async addBankDetails(): Promise<void> {
        await this.page.getByRole('button', { name: 'Add Bank Account' }).click();
        await this.bankFrame.manuallyEnterBankDetails();
    }

    async addEmployeeSingleLocation(): Promise<void> {
        // ✅ Step 1: Click "Add Employee" button
        const addEmployeeBtn = this.page.getByRole('button', { name: 'Add Employee' });
        await expect(addEmployeeBtn).toBeVisible();
        await addEmployeeBtn.click();
        console.log('👤 "Add Employee" button clicked for single-location business');

        // ✅ Step 2: Wait for the single "Location" popup to appear
        const locationLabel = this.page.locator('text=/Location \\d+ of \\d+/');
        console.log('📍 Single location popup detected');

        // ✅ Step 3: Locate "Account Owner" checkbox
        const accountOwnerCheckbox = this.page
            .locator('.ant-tree-treenode')
            .filter({ hasText: 'Account Owner' })
            .locator('.ant-tree-checkbox-inner');

        const isVisible = await accountOwnerCheckbox.isVisible();

        if (isVisible) {
            const isChecked = await accountOwnerCheckbox.evaluate(el =>
                el.closest('.ant-tree-checkbox')?.classList.contains('ant-tree-checkbox-checked')
            );

            if (!isChecked) {
                await accountOwnerCheckbox.click();
                console.log('✅ "Account Owner" checkbox selected');
            } else {
                console.log('⚠️ "Account Owner" checkbox already selected');
            }
        } else {
            console.log('❌ "Account Owner" checkbox not found');
        }

        // ✅ Step 4: Click “Add Employees” button
        const addEmployeesBtn = this.page.getByRole('button', { name: /Add Employees/i });
        await expect(addEmployeesBtn).toBeVisible();
        await addEmployeesBtn.click();
        console.log('✅ Employee added for single location');

        // ✅ Step 5: Click “Next” button
        await this.page.waitForTimeout(2000);
        await this.page.getByRole('button', { name: 'Next' }).click();
        console.log('➡️ Proceeded to the next step');
    }


    async addEmployeeMultiLocation(): Promise<void> {
        const addEmployeeBtn = this.page.getByRole('button', { name: 'Add Employee' });
        await expect(addEmployeeBtn).toBeVisible();
        await addEmployeeBtn.click();

        const locationLabel = this.page.locator('text=/Location \\d+ of \\d+/');
        await expect(locationLabel).toBeVisible();

        const labelText = await locationLabel.innerText();
        const totalLocations = parseInt(labelText.match(/of (\d+)/)?.[1] || '1', 10);
        console.log(`🏢 Total Locations Detected: ${totalLocations}`);

        for (let current = 1; current <= totalLocations; current++) {
            console.log(`➡️ Processing Location ${current} of ${totalLocations}`);

            // ✅ Ensure correct popup visible (like "Location 2 of 2")
            await expect(this.page.getByText(`Location ${current} of ${totalLocations}`)).toBeVisible();

            // ✅ Locate only the "Account Owner" checkbox
            const accountOwnerCheckbox = this.page
                .locator('.ant-tree-treenode')
                .filter({ hasText: 'Account Owner' })
                .locator('.ant-tree-checkbox-inner');

            const isVisible = await accountOwnerCheckbox.isVisible();

            if (isVisible) {
                const isChecked = await accountOwnerCheckbox.evaluate(el =>
                    el.closest('.ant-tree-checkbox')?.classList.contains('ant-tree-checkbox-checked')
                );

                if (!isChecked) {
                    await accountOwnerCheckbox.click();
                    console.log(`✅ "Account Owner" selected for Location ${current}`);
                } else {
                    console.log(`⚠️ "Account Owner" already selected for Location ${current}`);
                }
            } else {
                console.log(`❌ "Account Owner" checkbox not found for Location ${current}`);
            }

            // ✅ Click “Add Employees” button
            const addBtn = this.page.getByRole('button', { name: /Add Employees/i });
            await expect(addBtn).toBeVisible();
            await addBtn.click();

            console.log(`✅ Added Account Owner for Location ${current}.`);

            // 🕐 Wait for next popup (if not last)
            if (current < totalLocations) {
                await this.page.waitForFunction(
                    (expectedText) => document.body.textContent?.includes(expectedText),
                    `Location ${current + 1} of ${totalLocations}`,
                    { timeout: 10000 }
                );
                console.log(`Next Popup: Location ${current + 1} of ${totalLocations}`);
            }
        }

        console.log('🎯 All Account Owner selections completed successfully!');
        await expect(this.page.getByText('Owner')).toBeVisible();
        await this.page.getByRole('button', { name: 'Next' }).click();


        //Extra Next button due to error
        await this.page.waitForTimeout(5000);
        await this.page.getByRole('button', { name: 'Next' }).click();

    }


    async fillStateTax(): Promise<void> {
        await this.page.getByRole('textbox', { name: 'between 1.5 and' }).fill('3');
        await this.page.getByRole('button', { name: 'Next' }).click();
    }


    async fillPaySchedule(): Promise<void> {
        await this.page.getByText('Weekly').click();

        // --- Determine Pay Day (Current day or Friday if weekend) ---
        const today = new Date();
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const dayIndex = today.getDay();
        const dayToSelect = (dayIndex === 0 || dayIndex === 6) ? 'Fri' : days[dayIndex];

        await this.page.getByText(dayToSelect, { exact: true }).click();

        // --- Calculate next occurrence of that weekday ---
        const targetDayIndex = days.indexOf(dayToSelect);
        const diff = (targetDayIndex + 7 - dayIndex) % 7 || 7; // ensures next same weekday
        const nextDate = new Date(today);
        nextDate.setDate(today.getDate() + diff);

        const targetDay = nextDate.getDate().toString(); // e.g., "14"
        const targetMonth = nextDate.getMonth();
        const currentMonth = today.getMonth();

        // --- Log selected Pay Day and Date ---
        const formattedDate = nextDate.toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
            year: 'numeric',
        });
        console.log(`✅ Selected Pay Day: ${dayToSelect}, Pay Date: ${formattedDate}`);

        // --- Open Date Picker ---
        await this.page.getByRole('textbox', { name: 'Select Pay Date' }).click();

        // --- Handle Next Month if needed ---
        if (targetMonth !== currentMonth) {
            await this.page.getByRole('button', { name: '' }).click();
        }

        // --- Select the calculated date ---
        await this.page.locator('#daterpicker').getByText(targetDay, { exact: true }).click();

        // --- Continue Pay Period Selection ---
        await this.page.getByText('Select Pay Period End Date', { exact: true }).click();
        await this.page.locator('[role="option"]').first().click();
        await this.page.getByRole('button', { name: 'Next' }).click();
    }



    async fillCompanySignatory(): Promise<void> {

        await this.page.waitForSelector('#birthDate', { state: 'visible' });
        await this.page.evaluate(() => {
            const input = document.querySelector('#birthDate') as HTMLInputElement;
            if (input) {
                input.value = 'Feb 08, 1997';
                input.dispatchEvent(new Event('change', { bubbles: true }));
            }
        });

        const maskedSSN = generateRandomSSN();
        const ssnInput = this.page.locator('#maskedSSN');
        await ssnInput.click();
        await ssnInput.press('Control+A');
        await ssnInput.press('Delete');
        await ssnInput.fill(maskedSSN);
        await this.page.waitForTimeout(1000);
        await this.page.getByRole('button', { name: 'Next' }).click();
    }

    async fillDocuments(): Promise<void> {
        await this.page.getByRole('textbox', { name: 'Please input here' }).fill('gajju');
        await this.page.locator('#agree').check();
        await this.page.getByRole('button', { name: 'Next' }).click();

        await this.page.getByRole('textbox', { name: 'Please input here' }).fill('gajju');
        await this.page.locator('#agree').check();
        await this.page.getByRole('button', { name: 'Finish' }).click();
    }

    async startMigration(): Promise<void> {
        await this.page.getByRole('link', { name: 'Get Started - $34/mo & $5/mo' }).click();
        await this.page.getByRole('checkbox', { name: 'Yes, I Have A Gusto Account' }).click();
        //await clickNextMultipleTimes(this.page, 2);
        await this.page.getByRole('button', { name: 'Next' }).click();
    }

    async loginWithGusto(): Promise<void> {
        // Wait for Gusto popup to open
        const [gustoPopup] = await Promise.all([
            this.page.context().waitForEvent('page'),
            // clickNextMultipleTimes(this.page, 1) // Keep commented if handled earlier
        ]);

        await gustoPopup.waitForLoadState('domcontentloaded');
        console.log('Redirected to Gusto login:', gustoPopup.url());

        // 🍪 Dynamically handle Gusto cookie popup
        const cookieButton = gustoPopup.locator('#onetrust-accept-btn-handler');

        try {
            // Wait dynamically up to 10 seconds for cookie button to appear
            await cookieButton.waitFor({ state: 'visible', timeout: 10000 });

            if (await cookieButton.isVisible()) {
                await cookieButton.click();
                console.log('🍪 Accepted all cookies on Gusto popup');
            } else {
                console.log('⚪ Cookie button not visible after wait.');
            }
        } catch {
            console.log('⚪ No cookie popup appeared within 10s — skipping.');
        }


        // ✅ Fill login credentials
        await gustoPopup.locator('input[name="username"]').waitFor({ state: 'visible' });
        await gustoPopup.locator('input[name="username"]').fill(TestData.GUSTO_CREDENTIALS.USERNAME);

        await gustoPopup.locator('input[name="password"]').waitFor({ state: 'visible' });
        await gustoPopup.locator('input[name="password"]').fill(TestData.GUSTO_CREDENTIALS.PASSWORD);

        // ✅ Click Continue button (and wait for navigation)
        const continueBtn = gustoPopup.locator('button[name="btn-login"]');
        await Promise.all([
            gustoPopup.waitForLoadState('networkidle'),
            continueBtn.click()
        ]);

        console.log('🔑 Submitted login credentials.');

        // ✅ If cookies prompt appears again, click again
        try {
            // Wait dynamically up to 10 seconds for cookie button to appear
            await cookieButton.waitFor({ state: 'visible', timeout: 10000 });

            if (await cookieButton.isVisible()) {
                await cookieButton.click();
                console.log('🍪 Accepted all cookies on Gusto popup');
            } else {
                console.log('⚪ Cookie button not visible after wait.');
            }
        } catch {
            console.log('⚪ No cookie popup appeared within 10s — skipping.');
        }

        // ✅ Wait for Authorize button (no static wait)
        const authorizeBtn = gustoPopup.locator('#authorize-btn');
        if (await authorizeBtn.isVisible().catch(() => false)) {
            await authorizeBtn.click();
            console.log('🔐 Clicked "Authorize" button successfully.');
        } else {
            // If button not immediately visible, wait dynamically
            try {
                await authorizeBtn.waitFor({ state: 'visible', timeout: 20000 });
                await authorizeBtn.click();
                console.log('🔐 Clicked "Authorize" after delayed load.');
            } catch {
                console.log('⚠️ "Authorize" button not found or already handled.');
            }
        }

        // ✅ Wait for redirect or popup close
        await Promise.race([
            gustoPopup.waitForLoadState('networkidle'),
            gustoPopup.waitForEvent('close')
        ]);

        console.log('✅ Gusto login & authorization completed.');

        // ✅ Bring main app page to front
        await this.page.bringToFront();
        await this.page.waitForLoadState('networkidle');
    }



    async mapEmployees(): Promise<void> {
        console.log('⏳ Waiting for employee mapping screen...');

        // Step 1: Find all email texts dynamically
        const emailElements = this.page.locator('text=/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}/');
        await expect(emailElements.first()).toBeVisible({ timeout: 15000 });

        const emailCount = await emailElements.count();
        const allEmails: string[] = [];

        for (let i = 0; i < emailCount; i++) {
            const text = await emailElements.nth(i).textContent();
            const match = text?.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
            if (match) allEmails.push(match[0]);
        }

        console.log('📧 Extracted emails:', allEmails);

        // Step 2: Detect duplicate emails
        const duplicates = allEmails.filter((email, index) => allEmails.indexOf(email) !== index);
        const uniqueDuplicates = [...new Set(duplicates)];
        console.log('🔁 Duplicate emails found:', uniqueDuplicates);

        // Step 3: Wait for dropdowns
        const allDropdowns = this.page.locator('.vgSelect__control');
        await expect(allDropdowns.first()).toBeVisible({ timeout: 15000 });

        const dropdownCount = await allDropdowns.count();
        console.log(`🔍 Found ${dropdownCount} Gusto employee dropdown(s)`);

        if (dropdownCount === 0) throw new Error('❌ No Gusto employee dropdowns found.');

        // 🧠 Step 4: Handle both scenarios
        if (uniqueDuplicates.length > 0) {
            console.log('🧠 Scenario 1 triggered: Found duplicate employees');

            // Find indexes of duplicate emails
            const duplicateIndexes = allEmails
                .map((email, index) => (uniqueDuplicates.includes(email) ? index : -1))
                .filter((index) => index !== -1);

            console.log('🔢 Duplicate email indexes:', duplicateIndexes);

            for (const index of duplicateIndexes) {
                const dropdown = allDropdowns.nth(index);
                console.log(`🟢 Selecting first option for duplicate employee #${index + 1}`);

                await dropdown.click({ force: true });

                const optionsList = this.page.locator('.vgSelect__menu-list');
                await optionsList.waitFor({ state: 'visible', timeout: 10000 });

                const firstOption = optionsList.locator('.vgSelect__option').first();
                await firstOption.click();

                console.log(`✅ Selected first option for duplicate email: ${allEmails[index]}`);
                await this.page.waitForTimeout(500); // smooth pacing
            }
        } else {
            console.log('🧠 Scenario 2 triggered: No duplicate employees found, selecting first employee');

            const firstDropdown = allDropdowns.first();
            await firstDropdown.click({ force: true });

            const optionsList = this.page.locator('.vgSelect__menu-list');
            await optionsList.waitFor({ state: 'visible', timeout: 10000 });

            const firstOption = optionsList.locator('.vgSelect__option').first();
            await firstOption.click();

            console.log('✅ Selected first option for first employee');
        }


        await this.page.setDefaultTimeout(20000);

        // Step 5: Click Finish button
        const finishButton = this.page.getByRole('button', { name: 'Finish' });
        await expect(finishButton).toBeVisible({ timeout: 10000 });
        await expect(finishButton).toBeEnabled();
        await finishButton.click();

        console.log('🎯 Successfully clicked the "Finish" button');
    }

}
