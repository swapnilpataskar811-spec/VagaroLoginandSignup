// tests/ContractorRegularPayroll.spec.ts
import { test } from '@playwright/test';
import { PayrollCalculator } from '../../../helpers/PayrollCalculator';
import { URLS } from '../../../config/urls';
import { NotificationHelper } from '../../../helpers/NotificationHelper';
import ContractorPayrollPage from '../../../pages/vagaro-payroll/reports/ContractorRegularPayrollPage';

test.use({ storageState: 'storageState.json' });

test('Contractor Regular Payroll → Fetch + Calculate + Compare Payroll Data (Full Console Logs)', async ({ page }) => {
  const payrollPage = new ContractorPayrollPage(page);
  const calc = new PayrollCalculator();

  console.log('🚀 Navigating to Contractor Payroll Report...');
  await payrollPage.navigate(URLS.LP_BASE_URL + URLS.PAYROLL_REPORT);

  console.log('📌 Selecting Contractors → Regular Payroll...');

  const notification = new NotificationHelper(page);
  await notification.closePopupIfVisible();

  await payrollPage.selectPayrollType('Contractors', 'Regular Payroll');

  console.log('⏳ Waiting for payroll data to load...');
  await payrollPage.waitForPayrollTable();

  const rowsLocator = await payrollPage.getAllRows();
  const rowsCount = await rowsLocator.count();
  console.log(`🧾 Total Contractor Rows Found: ${rowsCount}`);

  const payrollSummary: any[] = [];

  for (let i = 0; i < rowsCount; i++) {
    const row = rowsLocator.nth(i);
    const fullText = (await row.textContent())?.trim() || '';
    if (!fullText.includes('$')) continue;

    // Name (first td with class mobile_first)
    let name = (await payrollPage.getCell(row, 'Employee')) || '';
    name = name.split('\n')[0].trim();

    if (!name) continue;

    // Pay rates + hours: your HTML shows multiple spans in first few tds
    // We'll try to extract pay-rate patterns like "$30.00 / 8h 0m"
    const payText = fullText.match(/\$\d{1,3}(?:,\d{3})*(?:\.\d{2})?\s*\/\s*\d+h\s*\d*m?/g) || [];

    const payRate = calc.extractPayRate(payText[0] || fullText);
    const hoursWorked = calc.extractHours(payText[0] || '');
    const otHours = calc.extractHours(payText[1] || '');
    const dotHours = calc.extractHours(payText[2] || '');
    // Contractor likely doesn't have PTO — set to 0
    const ptoHours = 0;

    // UI column values (use data-lbl values from your HTML)
    const commissionTotal = payrollPage.parseMoneyString(await payrollPage.getCell(row, 'Commission Total'));
    const wages = payrollPage.parseMoneyString(await payrollPage.getCell(row, 'Wages'));
    const otWages = payrollPage.parseMoneyString(await payrollPage.getCell(row, 'OT Wages'));
    const dotPay = payrollPage.parseMoneyString(await payrollPage.getCell(row, 'DOT Pay'));
    const tips = payrollPage.parseMoneyString(await payrollPage.getCell(row, 'Tips'));
    const additionalEarnings = payrollPage.parseMoneyString(await payrollPage.getCell(row, 'Additional Earnings'));
    const grossPayTotal = payrollPage.parseMoneyString(await payrollPage.getCell(row, 'Gross Pay Total'));

    if (grossPayTotal <= 0) continue;

    // Calculated values (reuse your PayrollCalculator logic)
    const { regularPay, otPay, dotPay: calcDotPay, ptoPay } = calc.calculateGross(
      payRate, hoursWorked, otHours, dotHours, ptoHours
    );

    const calculatedGrossPay =
      regularPay + otPay + calcDotPay + ptoPay + commissionTotal + tips + additionalEarnings;

    const diff = parseFloat((grossPayTotal - calculatedGrossPay).toFixed(2));
    const status = Math.abs(diff) <= 0.01 ? '✅ MATCH' : '❌ MISMATCH';

    payrollSummary.push({
      name,
      payRate,
      hoursWorked,
      otHours,
      dotHours,
      ptoHours,
      commissionTotal,
      wages,
      otWages,
      dotPay,
      tips,
      additionalEarnings,
      regularPay,
      otPay,
      calcDotPay,
      ptoPay,
      grossPayTotal,
      calculatedGrossPay,
      diff,
      status,
    });
  }

  if (payrollSummary.length === 0) {
    console.log('\n⚠️ No contractors found with Gross Pay > $0\n');
    return;
  }

  // ---------- TABLE 1: UI SCREEN DATA ----------
  console.log('\n📊 TABLE 1: UI Payroll Data (Fetched from Screen)');
  console.log('---------------------------------------------------------------------------------------------');
  console.log(
    `${'Contractor'.padEnd(20)} | ${'PayRate'.padEnd(9)} | ${'Hours'.padEnd(6)} | ${'OT'.padEnd(6)} | ${'DOT'.padEnd(6)} | ${'Commission'.padEnd(10)} | ${'Tips'.padEnd(8)} | ${'UI Gross'.padEnd(10)}`
  );
  console.log('---------------------------------------------------------------------------------------------');

  payrollSummary.forEach(emp => {
    console.log(
      `${emp.name.padEnd(20)} | $${emp.payRate.toFixed(2).padEnd(8)} | ${emp.hoursWorked.toString().padEnd(6)} | ${emp.otHours.toString().padEnd(6)} | ${emp.dotHours.toString().padEnd(6)} | $${emp.commissionTotal.toFixed(2).padEnd(9)} | $${emp.tips.toFixed(2).padEnd(7)} | $${emp.grossPayTotal.toFixed(2).padEnd(9)}`
    );
  });
  console.log('---------------------------------------------------------------------------------------------');

  // ---------- TABLE 2: CALCULATED ----------
  console.log('\n⚙️  TABLE 2: Calculated Payroll Data');
  console.log('---------------------------------------------------------------------------------------------');
  console.log(
    `${'Contractor'.padEnd(20)} | ${'Regular'.padEnd(10)} | ${'OT'.padEnd(8)} | ${'DOT'.padEnd(8)} | ${'Commission'.padEnd(10)} | ${'Tips'.padEnd(8)} | ${'CalcGross'.padEnd(10)}`
  );
  console.log('---------------------------------------------------------------------------------------------');

  payrollSummary.forEach(emp => {
    console.log(
      `${emp.name.padEnd(20)} | $${emp.regularPay.toFixed(2).padEnd(9)} | $${emp.otPay.toFixed(2).padEnd(7)} | $${emp.calcDotPay.toFixed(2).padEnd(7)} | $${emp.commissionTotal.toFixed(2).padEnd(9)} | $${emp.tips.toFixed(2).padEnd(7)} | $${emp.calculatedGrossPay.toFixed(2).padEnd(9)}`
    );
  });

  console.log('---------------------------------------------------------------------------------------------');

  // ---------- TABLE 3: COMPARISON ----------
  console.log('\n🔍 TABLE 3: Comparison (UI vs Calculated)');
  console.log('---------------------------------------------------------------------------------------------');
  console.log(`${'Contractor'.padEnd(20)} | ${'UI Gross'.padEnd(10)} | ${'Calc Gross'.padEnd(10)} | ${'Diff'.padEnd(8)} | Status`);
  console.log('---------------------------------------------------------------------------------------------');

  payrollSummary.forEach(emp => {
    const color = emp.status.includes('MATCH') ? '\x1b[32m' : '\x1b[31m';
    console.log(
      `${emp.name.padEnd(20)} | $${emp.grossPayTotal.toFixed(2).padEnd(9)} | $${emp.calculatedGrossPay.toFixed(2).padEnd(9)} | ${emp.diff.toFixed(2).padEnd(7)} | ${color}${emp.status}\x1b[0m`
    );
  });

  console.log('---------------------------------------------------------------------------------------------');
  console.log('✅ Contractor payroll comparison completed!\n');
});
