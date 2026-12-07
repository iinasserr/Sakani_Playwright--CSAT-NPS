import { expect, Locator, Page } from '@playwright/test';
import { DeveloperObjects } from '@objects/DeveloperObjects';

type Element =
  | { readonly xpath: string }
  | {
      readonly role: Parameters<Page['getByRole']>[0];
      readonly name: string | RegExp;
      readonly exact?: boolean;
    }
  | {
      readonly text: string;
      readonly exact?: boolean;
    };
export class CommonMethods {
  page: Page;
  constructor(page: Page) {
    this.page = page;
  }
  private getElement(elementObject: Element): Locator {
    return 'xpath' in elementObject
      ? this.page.locator(elementObject.xpath)
      : 'role' in elementObject
        ? this.page.getByRole(elementObject.role, {
            name: elementObject.name,
            exact: elementObject.exact,
          })
        : this.page.getByText(elementObject.text, {
            exact: elementObject.exact,
          });
  }

  getLocator(elementObject: Element): Locator {
    return this.getElement(elementObject);
  }

  private async getFirstVisibleMatch(elementObject: Element, description: string): Promise<Locator> {
    const visibleMatches = this.getElement(elementObject).filter({
      visible: true,
    });
    await expect(visibleMatches.first(), `Expected at least one visible ${description}`).toBeVisible();

    const visibleCount = await visibleMatches.count();
    if (visibleCount === 0) {
      throw new Error(`No visible ${description} found`);
    }

    return visibleMatches.first();
  }

  /**
   * Clicks on a locator if it is visible.
   * @param elementObject The page object describing the element to click.
   * @param options Timeout options.
   */
  async clickIfVisible(elementObject: Element, options: { timeout?: number } = {}) {
    const element = this.getElement(elementObject);
    try {
      await element.waitFor({
        state: 'visible',
        timeout: options.timeout ?? 5000,
      });
    } catch (error) {
      if (error instanceof Error && error.name === 'TimeoutError') {
        return;
      }
      throw error;
    }

    await element.click(options);
  }

  async clickElement(elementObject: Element) {
    const element = this.getElement(elementObject);

    await element.waitFor({ state: 'visible' });
    await element.click();
  }

  async clickIfAriaChecked(elementObject: Element) {
    const element = this.getElement(elementObject);

    if ((await element.getAttribute('aria-checked')) === 'true') {
      await element.click();
    }
  }

  async clickIfAriaNotChecked(elementObject: Element) {
    const element = this.getElement(elementObject);

    if ((await element.getAttribute('aria-checked')) === 'false') {
      await element.click();
    }
  }

  async hoverElement(elementObject: Element) {
    const element = this.getElement(elementObject);

    await element.waitFor({ state: 'visible' });
    await element.hover();
  }

  async scrollToElement(elementObject: Element) {
    await this.getElement(elementObject).scrollIntoViewIfNeeded();
  }

  async verifyElementVisible(elementObject: Element) {
    const element = this.getElement(elementObject);

    await expect(element).toBeVisible();
  }

  async verifySoftElementVisible(elementObject: Element) {
    const element = this.getElement(elementObject);

    await expect.soft(element).toBeVisible();
  }

  async verifyElementNotVisible(elementObject: Element) {
    const element = this.getElement(elementObject);

    await expect(element).toBeHidden();
  }

  async verifyIsSelected(elementObject: Element) {
    const element = this.getElement(elementObject);

    await expect(element).toHaveAttribute('aria-selected', 'true');
  }

  async verifyEitherElementVisible(firstElement: Element, secondElement: Element) {
    const first = this.getElement(firstElement);
    const second = this.getElement(secondElement);

    await expect.poll(async () => (await first.isVisible()) || (await second.isVisible())).toBe(true);
  }

  async fill(inputField: Element, value: string) {
    const input = this.getElement(inputField);
    await expect(input).toBeVisible();
    await input.fill(value);
  }

  async press(inputField: Element, key: Parameters<Locator['press']>[0]) {
    const input = this.getElement(inputField);
    await expect(input).toBeVisible();
    await input.press(key);
  }

  async uploadFile(inputField: Element, file: Parameters<Locator['setInputFiles']>[0]) {
    const input = this.getElement(inputField);
    await input.setInputFiles(file);
  }

  async unifiedSakaniLogin(nationalId: string) {
    await this.page.waitForLoadState('networkidle');
    const loginButton = this.page.locator(DeveloperObjects.loginButton.xpath);
    const acceptCookiesButton = this.page
      .getByRole(DeveloperObjects.acceptCookiesButton.role, {
        name: DeveloperObjects.acceptCookiesButton.name,
      })
      .first();

    const isLoginVisible = await loginButton.isVisible({ timeout: 25000 }).catch(() => false);
    const isLoginEnabled = isLoginVisible ? await loginButton.isEnabled().catch(() => false) : false;

    if (isLoginVisible && isLoginEnabled) {
      await loginButton.click();
      await this.page.waitForLoadState('networkidle');
    }

    const isCookiesVisible = await acceptCookiesButton.isVisible({ timeout: 3000 }).catch(() => false);
    const isCookiesEnabled = isCookiesVisible ? await acceptCookiesButton.isEnabled().catch(() => false) : false;

    if (isCookiesVisible && isCookiesEnabled) {
      await acceptCookiesButton.click();
      await this.page
        .locator(DeveloperObjects.acceptCookiesModal)
        .waitFor({ state: 'hidden', timeout: 35000 })
        .catch(() => {});
      await this.page
        .locator('.modal-backdrop')
        .waitFor({ state: 'detached', timeout: 35000 })
        .catch(() => {});
    }
    const usernameInput = this.page.locator(DeveloperObjects.usernameInput.xpath);
    await usernameInput.waitFor({ state: 'visible', timeout: 20000 });
    await usernameInput.fill(nationalId);

    const loginToButton = this.page.locator(DeveloperObjects.loginToButton.xpath);
    await loginToButton.waitFor({ state: 'visible', timeout: 20000 });
    await loginToButton.click();

    const continueButton = this.page.locator(DeveloperObjects.continueButton.xpath);
    await continueButton.waitFor({ state: 'visible', timeout: 20000 });
    await continueButton.click();

    const nafathModal = this.page.locator('//app-nafath-login-modal');
    await nafathModal.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});

    while (await nafathModal.isVisible().catch(() => false)) {
      await this.page.waitForTimeout(3000);
    }

    const nafathWaitingScreen = this.page.getByText('افتح تطبيق نفاذ').first();
    const nafathScreenShown = await nafathWaitingScreen
      .waitFor({ state: 'visible', timeout: 10000 })
      .then(() => true)
      .catch(() => false);
    if (nafathScreenShown) {
      await nafathWaitingScreen.waitFor({ state: 'hidden', timeout: 90000 }).catch(() => {});
    }
  }

  async fillAllMatchingFields(
    fieldObject: { readonly xpath: string },
    value?: string | readonly string[],
  ) {
    if (value === undefined) {
      return 0;
    }

    const fields = this.page.locator(fieldObject.xpath);
    const fieldCount = await fields.count();
    let filledCount = 0;

    for (let index = 0; index < fieldCount; index++) {
      const fieldValue = typeof value === 'string' ? value : value[index];
      if (fieldValue === undefined) {
        continue;
      }

      const field = fields.nth(index);
      if (!(await field.isVisible())) {
        continue;
      }

      await field.fill(fieldValue);
      filledCount++;
    }
    return filledCount;
  }

  async selectDropdownOption(dropdownObject: Element, optionObject: Element | readonly Element[]) {
    const dropdowns = this.getElement(dropdownObject).filter({ visible: true });
    await expect(dropdowns.first(), 'Expected at least one visible dropdown').toBeVisible();
    const dropdownCount = await dropdowns.count();

    if (dropdownCount === 0) {
      throw new Error('No visible dropdowns found');
    }

    if (Array.isArray(optionObject) && optionObject.length !== dropdownCount) {
      throw new Error(`Expected ${dropdownCount} dropdown options, received ${optionObject.length}`);
    }

    for (let index = 0; index < dropdownCount; index++) {
      const dropdown = dropdowns.nth(index);
      await dropdown.waitFor({ state: 'visible' });
      await dropdown.click();

      const selectedOptionObject = Array.isArray(optionObject) ? optionObject[index] : optionObject;
      const option = await this.getFirstVisibleMatch(selectedOptionObject, 'dropdown option');
      await option.click();
    }

    return dropdownCount;
  }
}
