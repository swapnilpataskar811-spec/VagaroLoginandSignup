// helpers/NotificationHelper.ts
import { Page } from '@playwright/test';

export class NotificationHelper {
    private page: Page;

    constructor(page: Page) {
        this.page = page;
    }

    async closePopupIfVisible() {
        const closeButton = this.page.locator('a.noticloseicon');

        try {
            // Wait up to 10 seconds for the popup to become visible
            await closeButton.waitFor({ state: 'visible', timeout: 10000 });

            // If visible → click
            if (await closeButton.isVisible()) {
                await closeButton.click();

                // Wait for popup to disappear
                await closeButton.waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
            }
        } catch (error) {
            console.log('Popup not present within 10 seconds, skipping...');
        }
    }
}
