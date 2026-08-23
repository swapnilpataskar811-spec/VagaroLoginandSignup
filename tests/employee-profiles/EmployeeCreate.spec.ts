import { test } from '@playwright/test';
import { faker } from '@faker-js/faker';
import { URLS } from '../../config/urls';
import { EmployeeProfilePage } from '../../pages/employee-profiles/EmployeeCreatePage';
import { validateStorageState } from '../../utils/checkStorageState';


//validateStorageState();

test.use({ storageState: 'storageState.json' });

test('Create multiple employees', async ({ page }) => {
  const employeePage = new EmployeeProfilePage(page);
  
  await employeePage.gotoEmployeeProfilePage();

  const numberOfEmployees = 4;

  for (let i = 0; i < numberOfEmployees; i++) {
    const fName = faker.person.firstName();
    const lName = faker.person.lastName();

    // Sanitize name parts: remove anything except letters
    const safeFName = fName.replace(/[^a-zA-Z]/g, '');
    const safeLName = lName.replace(/[^a-zA-Z]/g, '');

    const email = `${safeFName}${safeLName}${Math.floor(Math.random() * 1000)}@yopmail.com`.toLowerCase();


    await employeePage.clickAddEmployee();
    //if (i === 0) await employeePage.closePopupIfVisible();

    const currentURL = page.url();
    if (currentURL.includes(URLS.ADD_EMPLOYEE_PROFILE_URL)) {

      if (i === 0) {
        console.log("Single-location Business Detected");
      }

      await employeePage.fillBasicDetails(fName, lName, email);
      await employeePage.fillAddressAndDOB();
      await employeePage.fillPhoneNumbers();
      //await employeePage.fillStartDate();
      await page.getByRole('button', { name: 'Next' }).click();
      await employeePage.fillAccountInfo();
      await employeePage.selectEmployeeType();
      await employeePage.serviceClassSelection();
      await employeePage.configureHRSettings();

    } else if (currentURL.includes('/profile')) {

      if (i === 0) {
        console.log("Multi-location Business Detected");
      }

      await employeePage.fillBasicDetails(fName, lName, email);
      await employeePage.fillAccountInfo();
      await employeePage.fillAddressAndDOB();
      await page.locator('#txtphone').fill('6696565656');
      await employeePage.EmployeeLocations();
      await page.getByRole('button', { name: 'Next' }).nth(1).click();
      await employeePage.AssignEmployeeToLocations();

    } else {
      throw new Error(`Unknown Employee Profile URL detected. Current: ${currentURL}`);
    }

    console.log(`✅ Employee ${i + 1} created: ${email}`);
  }
});