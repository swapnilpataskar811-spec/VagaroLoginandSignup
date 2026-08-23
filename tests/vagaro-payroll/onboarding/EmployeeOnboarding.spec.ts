import { test, expect } from '@playwright/test';
import { URLS } from '../../../config/urls';
import { TestData } from '../../../config/TestData';
import { clickNextMultipleTimes, generateRandomSSN, navigateToContractorOnboarding, navigateToEmployeeOnboarding } from '../../../pages/vagaro-payroll/onboarding/EmployeeOnboardingPage';



test.use({ storageState: 'storageState.json' });

test('Employee Fill', async ({ page }) => {

  for (let i = 0; i < 8; i++) {

    await navigateToEmployeeOnboarding(page);

    await page.getByText(TestData.EMPLOYEE.FILL_PROFILE).click();
    await page.getByRole('button', { name: 'Next' }).click();

    const randomSSN = generateRandomSSN();
    const employeeName = await page.locator('#emploYeePopUp .m-header-name').textContent();
    await page.locator('#maskedSSN').fill(randomSSN);

    // await page.locator('Address Line 1').getByText('Address Line 1').click();
    // await page.locator('input[type="search"]').nth(4).fill('vagaro');
    // await page.locator('.select2-results__option').first().click();


    await page.getByRole('button', { name: 'Next' }).click();


    await page.getByText('Select Status').click();
    await page.getByRole('option', { name: 'Single', exact: true }).click();
    await page.getByRole('button', { name: 'Next' }).click();
    await page.locator('input[name="withholding_allowance"]').click();
    await page.locator('input[name="withholding_allowance"]').fill('3');

    await clickNextMultipleTimes(page, 4);

    console.log(`✅ Employee: ${employeeName} Successfully Onboarded`);

  }
});



test('Employee Invite', async ({ page }) => {

  await navigateToEmployeeOnboarding(page);

  await page.getByText(TestData.EMPLOYEE.INVITE_PROFILE).click();

  await clickNextMultipleTimes(page, 4);

});



test('Contractor Business Invite', async ({ page }) => {

  await navigateToContractorOnboarding(page);

  await page.getByText(TestData.CONTRACTOR.BUSINESS).click();
  await page.getByRole('button', { name: 'Next' }).click();

  await page.getByText(TestData.CONTRACTOR.INVITE_PROFILE).click();
  await page.getByRole('button', { name: 'Next' }).click();

  const businessNameInput = page.getByRole('textbox', { name: 'Enter Your Business Name' });
  await businessNameInput.click();
  await businessNameInput.fill('Vagaro PVT LTD');

  await clickNextMultipleTimes(page, 2);

  await page.getByRole('button', { name: 'Done' }).click();
});


test('Contractor Business Fill', async ({ page }) => {

  await navigateToContractorOnboarding(page);

  await page.getByText(TestData.CONTRACTOR.BUSINESS).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByText(TestData.CONTRACTOR.FILL_PROFILE).click();
  await page.getByRole('button', { name: 'Next' }).click();

  const FederalEIN = generateRandomSSN();

  await page.getByRole('textbox', { name: 'Enter Your Federal EIN' }).click();
  await page.getByRole('textbox', { name: 'Enter Your Federal EIN' }).fill(FederalEIN);
  await page.getByRole('textbox', { name: 'Enter Your Business Name' }).click();
  await page.getByRole('textbox', { name: 'Enter Your Business Name' }).fill('Vagaro PVT LTD');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByText('Direct Deposit', { exact: true }).click();
  await page.getByRole('option', { name: 'Check' }).click();
  await clickNextMultipleTimes(page, 2);
  await page.getByRole('button', { name: 'Done' }).click();
});


test('Contractor Individual Invite', async ({ page }) => {

  await navigateToContractorOnboarding(page);

  await page.getByText(TestData.CONTRACTOR.INDIVIDUAL).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByText(TestData.CONTRACTOR.INVITE_PROFILE).click();
  await clickNextMultipleTimes(page, 3);
  await page.getByRole('button', { name: 'Done' }).click();
});




test('Contractor Individual Fill', async ({ page }) => {

  for (let i = 0; i < 6; i++) {
    await navigateToContractorOnboarding(page);

    await page.getByText(TestData.CONTRACTOR.INDIVIDUAL).click(); 
    await page.getByRole('button', { name: 'Next' }).click();

    await page.getByText(TestData.CONTRACTOR.FILL_PROFILE).click();
    await page.getByRole('button', { name: 'Next' }).click();

    const randomSSN = generateRandomSSN();
    const employeeName = await page.locator('#emploYeePopUp .m-header-name').textContent();
    await page.locator('#maskedSSN').fill(randomSSN);

    await page.getByRole('button', { name: 'Next' }).click();

    await page.getByText('Direct Deposit', { exact: true }).click();
    await page.getByRole('option', { name: 'Check' }).click();

    await clickNextMultipleTimes(page, 2);

    await page.getByRole('button', { name: 'Done' }).click();
    console.log(`✅ Contractor: ${employeeName} Successfully Onboarded`);
  }
});
