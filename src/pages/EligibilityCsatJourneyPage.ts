import { expect, Locator, Page } from '@playwright/test';
import { CsatLang, EligibilityJourneyObjects as O } from '@objects/CsatPopupObjects';

export type EligibilityFamilyData = {
  guardianId?: string;
  guardianDob?: string; // Hijri, YYYY-MM-DD
  fatherId?: string;
  fatherDob?: string;
  motherId?: string;
  motherDob?: string;
  deedNumber?: string;
};

/**
 * The eligibility check journey on the user portal (login with Nafath, terms, acknowledgement,
 * verify information, confirm), which ends on /eligibility/result where the CSAT popup opens.
 */
export class EligibilityCsatJourneyPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  private url(portalUrl: string, lang?: CsatLang) {
    const base = portalUrl.endsWith('/') ? portalUrl : `${portalUrl}/`;
    return `${base}${O.checkPath}${lang === 'en' ? '?lang=en' : ''}`;
  }

  private async clickIfVisible(target: Locator, timeout = 5_000) {
    if (
      await target
        .waitFor({ state: 'visible', timeout })
        .then(() => true)
        .catch(() => false)
    ) {
      await target.click();
      return true;
    }
    return false;
  }

  async dismissWebPush() {
    const dontAllow = this.page.frameLocator(O.webPushFrame).getByRole('button', { name: O.webPushDontAllow });
    await this.clickIfVisible(dontAllow, 5_000).catch(() => false);
  }

  /** Open the eligibility check (redirects to login), log in with Nafath and accept the privacy update. */
  async loginAndOpenEligibilityCheck(portalUrl: string, nationalId: string) {
    await this.page.goto(this.url(portalUrl));
    await this.dismissWebPush();
    await this.clickIfVisible(this.page.getByRole('button', { name: O.acceptCookiesButton }).filter({ visible: true }).first(), 10_000);

    const idInput = this.page.getByRole('textbox', { name: O.loginIdInput });
    await idInput.waitFor({ state: 'visible', timeout: 60_000 });
    await idInput.fill(nationalId);
    await this.page.getByRole('button', { name: O.continueButton, exact: true }).click();

    // Nafath dialog: "المتابعة" again when it asks for the ID, then wait for the STG auto approval
    await this.clickIfVisible(this.page.getByRole('dialog').getByRole('button', { name: O.continueButton, exact: true }), 10_000);
    const prompt = this.page.getByText(O.nafathPrompt).first();
    if (
      await prompt
        .waitFor({ state: 'visible', timeout: 15_000 })
        .then(() => true)
        .catch(() => false)
    ) {
      await prompt.waitFor({ state: 'hidden', timeout: 120_000 });
    }
    await this.clickIfVisible(this.page.getByRole('button', { name: O.privacyAcceptButton }), 15_000);
    await this.dismissWebPush();
    await expect(this.page.locator(O.termsCheckbox)).toBeAttached({ timeout: 90_000 });
  }

  /** Reload the eligibility check, in English through ?lang=en (stored in localStorage "language"). */
  async openEligibilityCheck(portalUrl: string, lang: CsatLang) {
    await this.page.goto(this.url(portalUrl, lang));
    await this.dismissWebPush();
    await expect(this.page.locator(O.termsCheckbox)).toBeAttached({ timeout: 90_000 });
    await expect(this.page.locator('html')).toHaveAttribute('lang', lang, { timeout: 30_000 });
  }

  /** An unfinished check from an earlier session asks to resume: start a new request instead. */
  async startNewRequestIfAsked() {
    const resume = this.page.getByRole('dialog').filter({ hasText: O.resumeDialogTitle });
    if (
      await resume
        .waitFor({ state: 'visible', timeout: 5_000 })
        .then(() => true)
        .catch(() => false)
    ) {
      await resume.getByRole('button', { name: O.resumeNewRequestButton }).click();
      await expect(resume).toBeHidden({ timeout: 15_000 });
    }
  }

  async acceptTerms(lang: CsatLang) {
    await this.startNewRequestIfAsked();
    const checkbox = this.page.locator(O.termsCheckbox);
    if (!(await checkbox.isChecked())) {
      await this.page.locator(O.termsLabel).first().click();
    }
    await expect(checkbox).toBeChecked();
    await this.page.getByRole('button', { name: O.agreeTermsButton[lang] }).click();
  }

  async confirmAcknowledgement(lang: CsatLang) {
    const next = this.page.getByRole('button', { name: O.continueAcknowledgeButton[lang] });
    await next.waitFor({ state: 'visible', timeout: 90_000 });
    for (const answer of O.acknowledgeNoAnswers) {
      const radio = this.page.locator(answer);
      if (!(await radio.isChecked())) {
        await this.page.locator(`label[for="${answer.slice(1)}"]`).click();
      }
    }
    await next.click();
  }

  /** Pick `option` (or the first option when null) in an ng-select that has no value yet. */
  private async selectIfEmpty(select: string, option: string | null, opts: { appearsAfterParent?: boolean; search?: string } = {}) {
    const dropdown = this.page.locator(select).first();
    // A field shown only once its parent is chosen (district) needs a moment to appear
    const visible = await dropdown
      .waitFor({ state: 'visible', timeout: opts.appearsAfterParent ? 15_000 : 1_000 })
      .then(() => true)
      .catch(() => false);
    if (!visible) return;
    if (await dropdown.locator('.ng-value').count()) return;
    // A dependent list (city, district) is disabled until its parent is chosen and its options load
    await expect(dropdown).not.toHaveClass(/ng-select-disabled/, { timeout: 20_000 });
    await dropdown.click();
    const choice = option ? this.page.getByRole('option', { name: option, exact: true }) : this.page.getByRole('option').first();
    const shown = await choice
      .waitFor({ state: 'visible', timeout: opts.search ? 5_000 : 20_000 })
      .then(() => true)
      .catch(() => false);
    if (!shown) {
      // Type-to-search list: type to get the options
      await dropdown.locator('input[role="combobox"]').pressSequentially(opts.search ?? '');
      await choice.waitFor({ state: 'visible', timeout: 20_000 });
    }
    await choice.click();
    await expect(dropdown.locator('.ng-value')).toHaveCount(1);
  }

  private async fillIfEmpty(field: string, value?: string) {
    if (!value) return;
    const input = this.page.locator(field).first();
    if (!(await input.isVisible().catch(() => false))) return;
    if ((await input.inputValue()) !== '') return;
    await input.click();
    await input.pressSequentially(value);
    await input.press('Tab');
  }

  /** Fill the required fields of "Verify information" that this user does not have prefilled. */
  async completeVerifyInformation(lang: CsatLang, data: EligibilityFamilyData) {
    const confirm = this.page.getByRole('button', { name: O.confirmButton[lang], exact: true });
    await confirm.waitFor({ state: 'visible', timeout: 90_000 });
    for (const field of O.locationSelects) {
      await this.selectIfEmpty(field.select, field.option ? field.option[lang] : null, {
        appearsAfterParent: 'appearsAfterParent' in field ? field.appearsAfterParent : false,
        search: 'search' in field ? field.search[lang] : undefined,
      });
    }
    await this.fillIfEmpty(O.guardianId, data.guardianId);
    await this.fillIfEmpty(O.guardianDob, data.guardianDob);
    await this.fillIfEmpty(O.fatherId, data.fatherId);
    await this.fillIfEmpty(O.fatherDob, data.fatherDob);
    await this.fillIfEmpty(O.motherId, data.motherId);
    await this.fillIfEmpty(O.motherDob, data.motherDob);
    await this.fillIfEmpty(O.deedNumber, data.deedNumber);
    await this.selectIfEmpty(O.deedTypeSelect, O.deedTypeOption[lang]);
    // Construction status only appears once a deed type is chosen
    await this.page.waitForTimeout(500);
    await this.selectIfEmpty(O.constructionStatusSelect, O.constructionStatusOption[lang]);
    await confirm.scrollIntoViewIfNeeded();
    await confirm.click();
  }

  async waitForResult() {
    const reachedResult = await this.page
      .waitForURL(O.resultUrl, { timeout: 15_000 })
      .then(() => true)
      .catch(() => false);
    if (!reachedResult) {
      const required = this.page.getByText(/This field is required|الحقل مطلوب/).filter({ visible: true });
      const missing = await required.count();
      if (missing > 0) {
        throw new Error(`Confirm did not submit the eligibility check: ${missing} required field(s) are still empty on "Verify information"`);
      }
      await this.page.waitForURL(O.resultUrl, { timeout: 120_000 });
    }
    await expect(this.page.locator(O.resultContainer).first()).toBeVisible({ timeout: 90_000 });
  }

  /** The whole journey from the eligibility check page to the result page (where the CSAT popup opens). */
  async completeJourney(lang: CsatLang, data: EligibilityFamilyData) {
    await this.acceptTerms(lang);
    await this.confirmAcknowledgement(lang);
    await this.completeVerifyInformation(lang, data);
    await this.waitForResult();
  }
}
