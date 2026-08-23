// pages/ContractorPayrollPage.ts
import { Page, Locator } from '@playwright/test';

export class ContractorPayrollPage {
    readonly page: Page;
    readonly payrollTable: Locator;
    readonly payrollRows: Locator;

    constructor(page: Page) {
        this.page = page;
        // adjust if payroll table has a specific id/class
        this.payrollTable = page.locator('table');
        this.payrollRows = page.locator('tr.addcard_arrow[id^="payrollContractorRow_"]');
    }

    async navigate(url: string) {
        await this.page.goto(url, { waitUntil: 'networkidle' });
    }

    async closePopupIfVisible() {
        const closeButton = this.page.locator('a.noticloseicon');

        try {
            // Wait up to 10 seconds for the popup to become visible
            await closeButton.waitFor({ state: 'visible', timeout: 10000 });

            // If visible → click
            if (await closeButton.isVisible()) {
                await closeButton.click();
            }
        } catch (error) {
            console.log('Popup not present within 10 seconds, skipping...');
        }
    }


    async selectPayrollType(employeeOrContractor: string, type: string) {
        await this.page.locator('.vagaro-promo-selection-box', {
            hasText: employeeOrContractor,
        }).click();

        await this.page.getByText(type).click();
        await this.page.getByRole('button', { name: 'Run Report' }).click();
    }

    async waitForPayrollTable() {
        await this.payrollRows.first().waitFor({ state: 'visible', timeout: 15_000 }).catch(() => { });
    }

    async getAllRows() {
        return this.payrollRows;
    }

    // Generic helper to get the cell text for a given row and column by data-lbl (from your HTML)
    async getCell(row: Locator, dataLblOrHeading: string) {
        // If caller passes a data-lbl attribute value (most columns in your HTML have it)
        const byDataLbl = row.locator(`td[data-lbl="${dataLblOrHeading}"]`);
        if (await byDataLbl.count()) {
            const txt = (await byDataLbl.textContent()) ?? '';
            return txt.trim();
        }

        // Fallbacks for named columns that appear differently:
        // Employee name (first td with class mobile_first)
        if (dataLblOrHeading.toLowerCase() === 'employee') {
            const emp = row.locator('td.mobile_first');
            if (await emp.count()) return (await emp.textContent())?.trim() ?? '';
        }

        // Pay Rate cells often are in the second/third/.. td and within <span>
        const generic = row.locator(`td:has-text("${dataLblOrHeading}")`);
        if (await generic.count()) return (await generic.textContent())?.trim() ?? '';

        // If nothing matches, return empty
        return '';
    }

    // helper: reads money string like "$1,955.00" -> number
    parseMoneyString(moneyStr: string) {
        if (!moneyStr) return 0;
        // remove html/newlines and keep first match like $1,955.00
        const s = moneyStr.replace(/\s+/g, ' ').trim();
        const m = s.match(/-?\$?([0-9,]+\.\d{2})/);
        const numStr = m ? m[1] : s.replace(/[^0-9\.\-]/g, '');
        if (!numStr) return 0;
        const normalized = numStr.replace(/,/g, '');
        const n = parseFloat(normalized);
        return Number.isFinite(n) ? n : 0;
    }
}
export default ContractorPayrollPage;
