import { test } from "@playwright/test";
import { PayrollCalculator } from "../../../helpers/PayrollCalculator";
import { PayrollReportPage } from "../../../pages/vagaro-payroll/reports/EmployeeRegularPayrollPage";
import { URLS } from "../../../config/urls";

test.use({ storageState: "storageState.json" });

test("Employee Regular Payroll", async ({ page }) => {

  const payrollPage = new PayrollReportPage(page);
  const calc = new PayrollCalculator();

  await payrollPage.navigate(URLS.STAGE_BASE_URL + URLS.PAYROLL_REPORT);

  await payrollPage.selectPayrollType("Employees", "Regular Payroll");

  const { toggle, frequency } =
    await payrollPage.fetchToggleFlagAndFrequency();

  await payrollPage.waitForPayrollTableReady();

  console.log("📌 Fetching UI Data...");
  const uiData = await payrollPage.fetchUIData();

  console.log("⚙️ Running Calculation...");
  const calculated = calc.calculatePayroll(uiData, toggle, frequency);

  await payrollPage.handlePreviousPaystubsPopup();
  await payrollPage.clickSubmitPayroll();
  await payrollPage.waitForSubmitPayrollAPI();
  await payrollPage.waitForReviewPopup();

  const popupGross = await payrollPage.fetchPopupGrossPay();
  await calc.compareResults(uiData, calculated, popupGross);

  console.log("📌 Clicking Final Submit Payroll...");
  // await payrollPage.clickfinalSubmitPayroll();
});
