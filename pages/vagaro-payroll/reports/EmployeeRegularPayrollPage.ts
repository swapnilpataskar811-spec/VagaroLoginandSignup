import { Page } from '@playwright/test';
import { API_ENDPOINTS } from '../../../config/apiEndpoints';

export class PayrollReportPage {
  constructor(private page: Page) { }

  // -------------------------------------------------
  // ✅ PTO flag store (PER EMPLOYEE)
  // -------------------------------------------------
  private ptoFlagByEmployee = new Map<string, boolean>();

  async navigate(url: string) {
    await this.page.goto(url, { waitUntil: 'networkidle' });
  }

  // ---------------------------
  // 🔥 Detect Multi vs Single location
  // ---------------------------
  private async isMultiLocation(row: any): Promise<boolean> {
    return (await row.locator('td[data-lbl="Business Name"]').count()) > 0;
  }

  // ---------------------------
  // 🔥 Frequency Normalization
  // ---------------------------
  private normalizeFrequency(apiValue: string): string {
    const v = apiValue.trim().toLowerCase();

    if (v === "weekly") return "Weekly";
    if (v === "bi weekly") return "BiWeekly";
    if (v === "twice per month") return "TwicePerMonth";
    if (v === "monthly") return "Monthly";

    return "BiWeekly";
  }

  // ---------------------------
  // 🔥 Toggle + Frequency from Payroll API
  // ---------------------------
  async fetchToggleFlagAndFrequency(): Promise<{
    toggle: boolean;
    frequency: string;
  }> {
    const response = await this.page.waitForResponse(
      res => res.url().includes(API_ENDPOINTS.EMPLOYEE_REGULAR_PAYROLL),
      { timeout: 30000 }
    );

    try {
      const body = await response.json();

      const toggle = body?.data?.blnIsHourlyPayByCommission === true;

      const apiFreq = body?.data?.strRollingAvgType || "";
      const frequency = this.normalizeFrequency(apiFreq);

      // -------------------------------------------------
      // ✅ PTO FLAG — PER EMPLOYEE (STANDARD & FINAL)
      // -------------------------------------------------
      this.ptoFlagByEmployee.clear();

      body?.data?.lstMain?.forEach((emp: any) => {
        if (emp?.serviceProviderName && emp.serviceProviderName !== "Total") {
          this.ptoFlagByEmployee.set(
            emp.serviceProviderName.trim(),
            emp.isPTOPaidForAll === true
          );
        }
      });

      console.log(`➡ Toggle (Hourly Pay by Commission): ${toggle}`);
      console.log(`➡ Frequency From API: ${frequency}`);
      console.log("➡ PTO Flag By Employee:", Object.fromEntries(this.ptoFlagByEmployee));

      return { toggle, frequency };
    } catch (err) {
      console.log("⚠ Failed to extract values; using defaults");
      return {
        toggle: false,
        frequency: "BiWeekly"
      };
    }
  }

  // ---------------------------
  // 🔥 Choose Employees → Regular Payroll (dynamic)
  // ---------------------------
  async selectPayrollType(category: string, type: string) {

    const categoryLocator = this.page.locator('.vagaro-promo-selection-box', { hasText: /employee/i });

    let employeeAvailable = false;

    try {
      await categoryLocator.first().waitFor({ state: "visible", timeout: 10000 });
      employeeAvailable = true;
    } catch (e) {
      employeeAvailable = false;
    }

    if (employeeAvailable) {
      await categoryLocator.first().click();

      await this.page.waitForLoadState('networkidle');
      await this.page.waitForTimeout(400);

      await this.page.getByText(type, { exact: true }).click();
    } else {
      console.log(`⚠ Employee category not found → clicking "${type}" directly`);
      await this.page.getByText(type, { exact: true }).click();
    }

    await this.page.waitForResponse(
      res =>
        res.url().includes(API_ENDPOINTS.FillPayrollClosingCombo) &&
        res.status() === 200,
      { timeout: 30000 }
    );

    await this.page.getByRole('button', { name: 'Run Report' }).click();
  }

  // ---------------------------
  // 🔥 Wait for Payroll Table
  // ---------------------------
  async waitForPayrollTableReady() {
    await this.page.waitForSelector("table tbody", { timeout: 60000 });

    await this.page.waitForFunction(() => {
      const rows = Array.from(document.querySelectorAll("tbody tr"));
      return rows.some(r => {
        const t = r.textContent || "";
        return t.includes("$") || t.includes("h") || t.includes("m");
      });
    }, { timeout: 60000 });

    await this.page.waitForTimeout(300);
  }

  // ---------------------------
  // 🔥 Safely get cell by data-lbl
  // ---------------------------
  async getCell(row: any, label: string) {
    const el = row.locator(`td[data-lbl="${label}"] span, td[data-lbl="${label}"]`);
    if (await el.count()) return (await el.first().innerText()).trim();
    return "";
  }

  // ---------------------------
  // 🔥 UI TABLE EXTRACTION (Stable)
  // ---------------------------
  async fetchUIData(): Promise<{ rows: any[] }> {
    await this.waitForPayrollTableReady();

    const rows: any[] = [];
    const rowLocators = this.page.locator("tbody tr");
    const rowCount = await rowLocators.count();

    for (let i = 0; i < rowCount; i++) {
      const row = rowLocators.nth(i);

      const firstTd = row.locator("td").first();
      if (!(await firstTd.count())) continue;

      const empRaw = (await firstTd.innerText()).trim();
      if (!empRaw || empRaw.includes("Total") || empRaw.length < 2) continue;

      const employee = empRaw.split("---")[0].trim();

      const isMulti = (await row.locator('td[data-lbl="Business Name"]').count()) > 0;

      const tds = row.locator("td");
      const tdCount = await tds.count();

      const payRateIndex = isMulti ? 2 : 1;
      const otRateIndex = isMulti ? 3 : 2;
      const dotRateIndex = isMulti ? 4 : 3;

      if (tdCount <= dotRateIndex) continue;

      const PayRateCell = (await tds.nth(payRateIndex).innerText()).trim();
      const OTRateCell = (await tds.nth(otRateIndex).innerText()).trim();
      const DOTRateCell = (await tds.nth(dotRateIndex).innerText()).trim();

      const get = (label: string) => this.getCell(row, label);

      rows.push({
        Employee: employee,

        BusinessName: isMulti
          ? (await row.locator('td[data-lbl="Business Name"]').innerText()).trim()
          : "",

        PayRateCell,
        OTRateCell,
        DOTRateCell,

        PTOCell: await get("Paid Time Off"),
        WagesUI: await get("Wages"),
        OTWagesUI: await get("OT Wages"),
        DOTPayUI: await get("DOT Pay"),
        PTOWagesUI: await get("PTO Wages"),
        Tips: await get("Tips"),
        Commission: await get("Commission Total"),
        AdditionalEarnings: await get("Additional Earnings"),
        GrossPay: await get("Gross Pay Total"),

        // -------------------------------------------------
        // ✅ PTO FLAG ATTACHED PER EMPLOYEE
        // -------------------------------------------------
        isPTOPaidForAll: this.ptoFlagByEmployee.get(employee) ?? false
      });
    }

    return { rows };
  }

  // ---------------------------
  // 🔥 Handle Previous Paystubs Popup
  // ---------------------------
  async handlePreviousPaystubsPopup() {
    const popupTitle = this.page.locator('.modal-title.h4', { hasText: 'Upload Previous Paystubs' });
    const cancelBtn = this.page.locator('.modal-footer >> button.btn.btn-secondary');

    try {
      await popupTitle.waitFor({ state: 'visible', timeout: 5000 });
      await cancelBtn.click({ delay: 100 });
    } catch (err) {
      console.log("✔️ Popup not displayed → Continue");
    }
  }

  // ---------------------------------------------------------
  // ⭐ PHASE 4 — CLICK SUBMIT PAYROLL
  // ---------------------------------------------------------
  async clickSubmitPayroll() {
    await this.page.getByRole("button", { name: "Submit Payroll" }).click();
  }

  async clickfinalSubmitPayroll() {
    await this.page.getByRole("button", { name: "Submit" }).click();
  }

  // ---------------------------------------------------------
  // ⭐ PHASE 4 — WAIT FOR SUBMIT PAYROLL API
  // ---------------------------------------------------------
  async waitForSubmitPayrollAPI() {
    await this.page.waitForResponse(
      res =>
        res.url().includes("payrollreviewdata") &&
        res.status() === 200,
      { timeout: 30000 }
    );
  }

  // ---------------------------------------------------------
  // ⭐ PHASE 4 — WAIT FOR POPUP
  // ---------------------------------------------------------
  async waitForReviewPopup() {
    await this.page.waitForSelector(".paysandtaxtable", { timeout: 30000 });
  }

  // ---------------------------------------------------------
  // ⭐ PHASE 4 — FETCH POPUP GROSS PAY
  // ---------------------------------------------------------
  async fetchPopupGrossPay() {
    const rows = this.page.locator(".paysandtaxtable tbody tr");
    const count = await rows.count();

    const popupGross: Record<string, number> = {};

    for (let i = 0; i < count; i++) {
      const row = rows.nth(i);

      const emp = (await row.locator('td[data-lbl="Employees"]').innerText()).trim();
      const grossText = (await row.locator('td[data-lbl="Gross Pay Total"]').innerText()).trim();

      const gross = parseFloat(grossText.replace(/\$|,/g, ""));
      popupGross[emp] = gross;
    }

    return popupGross;
  }
}
