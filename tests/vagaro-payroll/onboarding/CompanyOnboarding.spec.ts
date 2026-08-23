import { expect, test } from '@playwright/test';

import { resetBusinessData } from '../../../helpers/dbHelper';
import { TAGS } from '../../../config/tags';
import { TestData } from '../../../config/TestData';
import { CompanyOnboardingPage } from '../../../pages/vagaro-payroll/onboarding/CompanyOnboardingPage';

test.use({ storageState: 'storageState.json' });


test.beforeAll(async () => {
  // For single Business ID
  await resetBusinessData(5165593);

  // Or multiple Business IDs
  //await resetBusinessData([5165681, 5165682]);
});

test.describe(`${TAGS.ONBOARDING} ${TAGS.SINGLE_LOCATION}`, () => {

  test('Net New Onboarding - Single Location', async ({ page }) => {
    const onboarding = new CompanyOnboardingPage(page);

    await onboarding.navigateToPayroll();
    await onboarding.startNetNewOnboarding();
    await onboarding.acceptTerms();
    await onboarding.fillFederalTax();
    await onboarding.addBankDetails();
    await onboarding.addEmployeeSingleLocation();
    await onboarding.fillStateTax();
    await onboarding.fillPaySchedule();
    await onboarding.fillCompanySignatory();
    await onboarding.fillDocuments();
    await expect(page.locator(TestData.ONBOARDINGSUCCESSMESSAGE.ONBOARDING)).toBeVisible({ timeout: 15000 });

  });

});

test.describe(`${TAGS.ONBOARDING} ${TAGS.MULTI_LOCATION} ${TAGS.SINGLE_FEIN}`, () => {

  test('Net New Onboarding - Multi Location Single FEIN', async ({ page }) => {
    const onboarding = new CompanyOnboardingPage(page);

    await onboarding.navigateToPayroll();
    await onboarding.startNetNewOnboarding();
    await onboarding.acceptTerms();
    await onboarding.selectSingleFEIN();
    await onboarding.selectLocationsUsingSingleFEIN();
    await onboarding.fillFederalTax();
    await onboarding.addBankDetails();
    await onboarding.addEmployeeMultiLocation();
    await onboarding.fillStateTax();
    await onboarding.fillPaySchedule();
    await onboarding.fillCompanySignatory();
    await onboarding.fillDocuments();
    await expect(page.locator(TestData.ONBOARDINGSUCCESSMESSAGE.ONBOARDING)).toBeVisible({ timeout: 15000 });
  });
});


test.describe(`${TAGS.ONBOARDING} ${TAGS.MULTI_LOCATION} ${TAGS.MULTI_FEIN}`, () => {
  test('Net New Onboarding - Multi Location Multi FEIN', async ({ page }) => {
    const onboarding = new CompanyOnboardingPage(page);

    await onboarding.navigateToPayroll();
    await onboarding.startNetNewOnboarding();
    await onboarding.acceptTerms();
    await onboarding.selectMultipleFEIN();
    await onboarding.fillFederalTax();
    await onboarding.addBankDetails();
    await onboarding.addEmployeeSingleLocation();
    await onboarding.fillStateTax();
    await onboarding.fillPaySchedule();
    await onboarding.fillCompanySignatory();
    await onboarding.fillDocuments();

    await expect(page.locator(TestData.ONBOARDINGSUCCESSMESSAGE.ONBOARDING)).toBeVisible({ timeout: 15000 });
  });
});


test.describe(`${TAGS.MIGRATION} ${TAGS.SINGLE_LOCATION}`, () => {
  test('Company Migration - Single Location', async ({ page }) => {
    const onboarding = new CompanyOnboardingPage(page);

    await onboarding.navigateToPayroll();
    await onboarding.startMigration();
    await onboarding.loginWithGusto();
    await onboarding.acceptTerms();
    await onboarding.mapEmployees();
    await expect(page.locator(TestData.ONBOARDINGSUCCESSMESSAGE.MIGRATION)).toBeVisible({ timeout: 15000 });
  });
});

test.describe(`${TAGS.MIGRATION} ${TAGS.MULTI_LOCATION} ${TAGS.SINGLE_FEIN}`, () => {
  test('Company Migration - Multi Location', async ({ page }) => {
    const onboarding = new CompanyOnboardingPage(page);

    await onboarding.navigateToPayroll();
    await onboarding.startMigration();
    await onboarding.loginWithGusto();
    await onboarding.acceptTerms();
    await page.getByRole('button', { name: 'Next' }).click();
    await onboarding.mapEmployees();
    await expect(page.locator(TestData.ONBOARDINGSUCCESSMESSAGE.MIGRATION)).toBeVisible({ timeout: 15000 });

  });
});