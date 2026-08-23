import { test } from '@playwright/test';
import { CustomerCreatePage } from '../../pages/customers-management/CustomerCreatePage';
import { URLS } from '../../config/urls';
import { BusinessDataHelper } from '../../helpers/BusinessDataHelper';

test.use({ storageState: 'storageState.json' });

test('Create Customers', async ({ page }) => {

  const customerCreatePage = new CustomerCreatePage(page);
  
  await customerCreatePage.GoToCustomerManagment();

  const numberOfCustomer = 50;

  for (let i = 1; i <= numberOfCustomer; i++) {

    const basicDetails = BusinessDataHelper.generateBusinessData();

    await customerCreatePage.clickCreateNewCustomer();
    await customerCreatePage.fillPersonalDetails(basicDetails);
    await customerCreatePage.fillContactNumbers();
    await customerCreatePage.fillBirthDateAndGender();
    //await customerCreatePage.fillAddressDetails();
    await customerCreatePage.saveCustomer();

    console.log(
      `Customer #${i}\n` +
      `First Name: ${basicDetails.OwnerfName}\n` +
      `Last Name: ${basicDetails.OwnerlName}\n` +
      `Email: ${basicDetails.Owneremail}\n`
    );
  }
});
