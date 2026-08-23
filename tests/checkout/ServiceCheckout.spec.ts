import { test } from '@playwright/test';
import { ServiceCheckoutPage } from '../../pages/checkout/ServiceCheckoutPage';

test.use({ storageState: 'storageState.json' });

test.describe('Service Checkout - Payment Methods', () => {

  let checkoutPage: ServiceCheckoutPage;

  test.beforeEach(async ({ page }) => {
    checkoutPage = new ServiceCheckoutPage(page);

    await checkoutPage.gotoCheckoutPage();
    await checkoutPage.createCustomer();
    await checkoutPage.selectService();
  });

  test('Verify Service Checkout with Cash', async () => {
    await checkoutPage.checkout('Cash');
  });

  test('Verify Service Checkout with Check', async () => {
    await checkoutPage.checkout('Check');
  });

   test('Verify Service Checkout with Credit Card', async () => {
    await checkoutPage.checkout('Credit Card');
  });

  test('Verify Service Checkout with IOU', async () => {
    await checkoutPage.checkout('IOU');
  });

});