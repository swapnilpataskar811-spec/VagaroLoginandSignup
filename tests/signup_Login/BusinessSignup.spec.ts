import { test } from '@playwright/test';
import { URLS } from '../../config/urls';
import { BusinessDataHelper } from '../../helpers/BusinessDataHelper';
import { BusinessSignupPage } from '../../pages/signup_Login/BusinessSignupPage';
import { BusinessSignupPageNew } from '../../pages/signup_Login/BusinessSignupPageNew';



test('Business Signup', async ({ page }) => {
  const signupPage = new BusinessSignupPageNew(page);

  const baseURL = URLS.LP_BASE_URL;

  const environmentUrl = baseURL + URLS.BUSINESS_SIGNUP;
  await signupPage.navigateToSignup(environmentUrl);

  const businessData = BusinessDataHelper.generateBusinessData();

  console.log(`Business Name: ${businessData.BusinessName}\nEmail ID: ${businessData.Owneremail}/Vagaro@09`);


  await signupPage.fillSignupForm(businessData);
  //await signupPage.SkipTwoStepAuthentication(baseURL);
  await signupPage.selectCategoriesAndContinue();
  await signupPage.fillCardDetails(businessData.country, businessData.address);
  await signupPage.completeSignup();
  await signupPage.OnboardingSteps(businessData.country);
  BusinessDataHelper.saveBusinessDetailsToFile(businessData, environmentUrl);
});