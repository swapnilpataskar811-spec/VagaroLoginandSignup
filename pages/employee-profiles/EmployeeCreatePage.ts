import { Page, expect } from '@playwright/test';
import { URLS } from '../../config/urls';

export class EmployeeProfilePage {
  constructor(private page: Page) { }

  async gotoEmployeeProfilePage() {
    const baseURL = URLS.LP_BASE_URL;
    const environmentUrl = baseURL + URLS.EMPLOYEE_PROFILE_URL;
    await this.page.goto(environmentUrl);
  }

  async clickAddEmployee() {
    const addEmployeeBtn = this.page.getByRole('button', { name: 'Add Employee' });
    await addEmployeeBtn.waitFor({ state: 'visible' });
    await addEmployeeBtn.click();
  }

  async closePopupIfVisible() {
    const closeButton = this.page.locator('a.noticloseicon');
    try {
      await closeButton.waitFor({ state: 'visible', timeout: 2000 });
      await closeButton.click();
    } catch (error) {
      console.log('Popup close button not visible, skipping...');
    }
  }


  async fillBasicDetails(fName: string, lName: string, email: string) {
    await this.page.getByRole('textbox', { name: 'Enter First Name' }).fill(fName);
    await this.page.getByRole('textbox', { name: 'Enter Last Name' }).fill(lName);
    await this.page.getByRole('textbox', { name: 'Enter Email' }).fill(email);
    await this.page.getByRole('textbox', { name: 'Enter Confirm Email' }).fill(email);
    await this.page.locator('div').filter({ hasText: /^SelectMaleFemaleNon-Binary$/ }).getByRole('combobox').selectOption('1');
  }

  async fillAddressAndDOB() {
    // --- Address typing & selection ---
    await this.page.locator('#select2-txtaddress-container').click(); // open address input

    const employeeAddress = 'Vagaro'; // or dynamic: faker.location.streetAddress()
    await this.page.locator('input.select2-search__field').fill(employeeAddress);

    // Wait for address suggestion to appear (custom list, not Google)
    const suggestion = this.page.locator('.select2-results__option');
    await suggestion.first().waitFor({ state: 'visible', timeout: 10000 });

    // Select first suggestion
    await suggestion.first().click();

    // --- DOB selection
    await this.page.locator('select[name="month"]').selectOption('May');
    await this.page.locator('select[name="day"]').selectOption('15');
    await this.page.locator('select[name="year"]').selectOption('1988');
  }



  async fillPhoneNumbers() {
    await this.page.locator('#txtphone').fill('6796565656');
    await this.page.locator('#txtDayPhone').fill('(679) 656-5656');
    await this.page.locator('#txtNightPhone').fill('(679) 656-5656');
  }

  async fillStartDate() {
    const picker = '#empStartDate_picker';

    // 1. Open datepicker
    await this.page.locator('#empStartDate').click();

    // 2. Click previous month button
    await this.page.click(`${picker} .xdsoft_prev`);

    // 3. Re-select the same date that was highlighted earlier
    await this.page.click(`${picker} td.xdsoft_current`);
  }


  async fillAccountInfo() {
    await this.page.locator('input[name="Password" i]').fill('Vagaro@09');
    await this.page.locator('input[name="ConfirmPassword" i]').fill('Vagaro@09');

    await this.page.locator('#ddSecurityQuestion').waitFor({ state: 'visible' });
    await this.page.locator('#ddSecurityQuestion').click();

    const option = this.page.getByRole('option', { name: "What's the name of your favorite pet?" });
    const dropdown = this.page.locator('#ddSecurityQuestion');
    const visibleFirst = await option.isVisible();
    if (!visibleFirst) {
      await dropdown.click();
    }
    await option.click();

    await this.page.getByRole('textbox', { name: 'Secret question/answer is' }).fill('Gajendra Goswami');
  }

  async selectEmployeeType() {
    await this.page.getByText('Select employee type').click();
    await this.page.getByRole('option', { name: 'Service Provider' }).click();

    await this.page.getByText('Select access level').click();
    await this.page.getByRole('option', { name: 'Service Provider Commission' }).waitFor({ state: 'visible' });
    await this.page.getByRole('option', { name: 'Service Provider Commission' }).click();
    await this.page.getByRole('button', { name: 'Save' }).click();
  }


  async EmployeeLocations() {

    await this.page.getByText('Select Locations').click();
    await this.page.getByText('Select All').click();

  }


  async AssignEmployeeToLocations() {

    await this.page.locator('#ddlemployeetypepopup_0').getByText('Select Employee Type').click();
    await this.page.getByRole('option', { name: 'Service Provider' }).locator('label').click();

    await this.page.hover('#employeeTypeIndexOf_0');
    const employeecopyButton = this.page.locator('#employeeTypeIndexOf_0 .copy-lbl', { hasText: 'Copy' });
    await employeecopyButton.waitFor({ state: 'visible' });
    await employeecopyButton.click();


    await this.page.locator('#ddlaccesslevelpopup_0').getByText('Select Access Level').click();
    await this.page.getByRole('option', { name: 'Service Provider Commission' }).locator('label').click();

    await this.page.hover('#accessLevelIndexOf_0');
    const accesslevelcopyButton = this.page.locator('#accessLevelIndexOf_0 .copy-lbl', { hasText: 'Copy' });
    await accesslevelcopyButton.waitFor({ state: 'visible' });
    await accesslevelcopyButton.click();

    await this.page.getByRole('button', { name: 'Confirm' }).nth(1).click();
  }

  async serviceClassSelection() {

    // 1️⃣ Wait for loader if it appears
    const loader = this.page.locator('.vagaro-progress, .progress-bar, .loader');

    if (await loader.first().isVisible({ timeout: 2000 }).catch(() => false)) {
      await loader.first().waitFor({ state: 'hidden', timeout: 10000 });
    }

    // 2️⃣ Static buffer (important – UI rebinds checkbox state)
    await this.page.waitForTimeout(1500);

    // 3️⃣ Wait for table header (UI is ready)
    await this.page.getByText('Service/Class Name').waitFor({ state: 'visible' });

    // 4️⃣ Locate checkbox
    const row = this.page.getByRole('row', { name: /Service\/Class Name/i });
    const checkbox = row.getByRole('checkbox');

    await checkbox.waitFor({ state: 'visible' });

    // 5️⃣ Ensure checkbox is UNCHECKED before clicking
    if (await checkbox.isChecked()) {
      await this.page.waitForTimeout(500); // small safety buffer
    }

    // 6️⃣ Check checkbox (force handles UI overlay safely)
    await checkbox.check({ force: true });

    // 7️⃣ Verify checkbox is checked
    await expect(checkbox).toBeChecked();

    // 8️⃣ Click Next
    await this.page.getByRole('button', { name: 'Next' }).click();
  }



  async configureHRSettings() {
    for (let i = 1; i <= 7; i++) {
      await this.page.locator(`label[for="hrswitch${i}"]`).nth(1).click();
    }

    const saveButton = this.page.getByRole('button', { name: 'Save' });
    await saveButton.waitFor({ state: 'visible' });
    await saveButton.click();
  }
}