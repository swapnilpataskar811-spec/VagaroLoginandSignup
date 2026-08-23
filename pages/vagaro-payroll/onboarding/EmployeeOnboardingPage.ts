import { Page } from '@playwright/test';
import { URLS } from '../../../config/urls';
import { TestData } from '../../../config/TestData';


export const generateRandomSSN = (): string => {
    const firstDigit = Math.floor(Math.random() * 9);
    const remainingDigits = Math.floor(10000000 + Math.random() * 9000000);
    return `${firstDigit}${remainingDigits}`;
};

export const clickVisibleElementByText = async (page: Page, text: string): Promise<void> => {
    await page.waitForSelector(`text="${text}"`);
    const elements = await page.$$(`text="${text}"`);
    for (const el of elements) {
        if (await el.isVisible()) {
            await el.click();
            break;
        }
    }
};

export const navigateToEmployeeOnboarding = async (page: Page): Promise<void> => {
    await page.goto(`${URLS.DEV_BASE_URL}${URLS.PAYROLL_CONFIGURATION_URL}`);
    await clickVisibleElementByText(page, 'Admin Onboarding Incomplete');
    await page.getByText(TestData.EMPLOYEE.SELECT_TYPE).click();
    await page.getByRole('button', { name: 'Next' }).click();
};

export const navigateToContractorOnboarding = async (page: Page): Promise<void> => {
    await page.goto(`${URLS.DEV_BASE_URL}${URLS.PAYROLL_CONFIGURATION_URL}`);
    await clickVisibleElementByText(page, 'Admin Onboarding Incomplete');
    await page.getByText(TestData.CONTRACTOR.SELECT_TYPE).click();
    await page.getByRole('button', { name: 'Next' }).click();
};


export const clickNextMultipleTimes = async (page: Page, count: number): Promise<void> => {
    for (let i = 0; i < count; i++) {
        await page.getByRole('button', { name: 'Next' }).click();
    }
};
