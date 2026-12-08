import { expect, Locator, Page } from '@playwright/test';
import { CsatLang, CsatPopupObjects } from '@objects/CsatPopupObjects';

/** The CSAT rating popup shown at the end of a service journey (app-user-feedback in an ngb modal). */
export class CsatPopupPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  private popup(): Locator {
    return this.page.locator(CsatPopupObjects.popup);
  }

  private cancelButton(lang: CsatLang): Locator {
    return this.popup().getByRole('button', { name: CsatPopupObjects.cancelButton[lang], exact: true });
  }

  private sendButton(lang: CsatLang): Locator {
    return this.popup().getByRole('button', { name: CsatPopupObjects.sendButton[lang], exact: true });
  }

  async waitForPopup(timeout = 60_000) {
    await expect(this.popup(), 'The CSAT popup did not appear after the journey').toBeVisible({ timeout });
  }

  /** Title, service name and the buttons are shown in the expected language. */
  async verifyPopupContent(lang: CsatLang) {
    await expect(this.page.locator(CsatPopupObjects.title)).toBeVisible();
    await expect(this.popup()).toContainText(CsatPopupObjects.serviceName[lang]);
    await expect(this.page.locator(CsatPopupObjects.stars)).toHaveCount(5);
    await expect(this.cancelButton(lang)).toBeVisible();
    await expect(this.sendButton(lang)).toBeVisible();
    await expect(this.sendButton(lang), 'Send must stay disabled until a rating is picked').toBeDisabled();
  }

  /**
   * The element is visible, fully inside the current window and nothing covers its centre,
   * so a real user can click it (used for the minimized / responsive window).
   */
  async verifyClickable(target: Locator, name: string) {
    await expect(target, `${name} is not visible`).toBeVisible();
    await target.scrollIntoViewIfNeeded();
    const box = await target.boundingBox();
    const viewport = this.page.viewportSize();
    expect(box, `${name} has no layout box`).not.toBeNull();
    if (box && viewport) {
      expect(box.x, `${name} starts left of the window`).toBeGreaterThanOrEqual(0);
      expect(box.y, `${name} starts above the window`).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width, `${name} goes past the right edge of the window`).toBeLessThanOrEqual(viewport.width + 1);
      expect(box.y + box.height, `${name} goes past the bottom of the window`).toBeLessThanOrEqual(viewport.height + 1);
    }
    const onTop = await target.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return !!hit && (hit === el || el.contains(hit));
    });
    expect(onTop, `${name} is covered by another element`).toBe(true);
  }

  /** The popup fits the window width (no horizontal overflow) when the window is minimized. */
  async verifyPopupFitsWindow() {
    const box = await this.page.locator(CsatPopupObjects.modalDialog).boundingBox();
    const viewport = this.page.viewportSize();
    expect(box, 'The CSAT dialog has no layout box').not.toBeNull();
    if (box && viewport) {
      expect(box.x, 'The CSAT dialog starts outside the window').toBeGreaterThanOrEqual(0);
      expect(box.x + box.width, 'The CSAT dialog is wider than the window').toBeLessThanOrEqual(viewport.width + 1);
    }
  }

  async skipWithXButton() {
    const x = this.page.locator(CsatPopupObjects.xButton);
    await this.verifyClickable(x, 'The X button');
    await x.click();
  }

  async skipWithCancelButton(lang: CsatLang) {
    const cancel = this.cancelButton(lang);
    await this.verifyClickable(cancel, `The ${CsatPopupObjects.cancelButton[lang]} button`);
    await cancel.click();
  }

  /** Click the dark overlay outside the dialog box (above it, below it, or beside it). */
  async skipWithBackgroundClick() {
    const dialog = await this.page.locator(CsatPopupObjects.modalDialog).boundingBox();
    const viewport = this.page.viewportSize();
    if (!dialog || !viewport) throw new Error('Cannot measure the CSAT dialog or the window');
    const margin = 10;
    const candidates = [
      { x: viewport.width / 2, y: dialog.y / 2, free: dialog.y > margin * 2 },
      { x: viewport.width / 2, y: (dialog.y + dialog.height + viewport.height) / 2, free: viewport.height - (dialog.y + dialog.height) > margin * 2 },
      { x: dialog.x / 2, y: viewport.height / 2, free: dialog.x > margin * 2 },
      { x: (dialog.x + dialog.width + viewport.width) / 2, y: viewport.height / 2, free: viewport.width - (dialog.x + dialog.width) > margin * 2 },
    ];
    const spot = candidates.find((c) => c.free);
    if (!spot) throw new Error('The CSAT dialog covers the whole window: there is no background area to click');
    const isBackground = await this.page.evaluate(({ x, y }) => {
      const hit = document.elementFromPoint(x, y);
      return !!hit && !hit.closest('.modal-dialog') && !!hit.closest('ngb-modal-window, .modal-backdrop');
    }, spot);
    expect(isBackground, 'The point outside the CSAT dialog is not the popup background').toBe(true);
    await this.page.mouse.click(spot.x, spot.y);
    // On STG a background click alone does not close the popup; dismissing the background works with Esc
    const closedByClick = await this.popup()
      .waitFor({ state: 'hidden', timeout: 3_000 })
      .then(() => true)
      .catch(() => false);
    if (!closedByClick) {
      await this.page.keyboard.press('Escape');
    }
    return closedByClick;
  }

  async verifyPopupClosed() {
    await expect(this.popup(), 'The CSAT popup is still open').toBeHidden({ timeout: 15_000 });
    await expect(this.page.locator(CsatPopupObjects.backdrop)).toHaveCount(0, { timeout: 15_000 });
    await expect(this.page.locator('body')).not.toHaveClass(/modal-open/);
  }

  /** After the journey's result is shown, the popup must not open within `timeout`. */
  async verifyPopupNotShown(timeout = 20_000) {
    await this.page.waitForTimeout(timeout);
    await expect(this.popup(), 'The CSAT popup was shown again after being skipped twice').toHaveCount(0);
  }

  async selectRating(stars = 5) {
    const star = this.page.locator(CsatPopupObjects.stars).nth(stars - 1);
    await this.verifyClickable(star, `Rating star ${stars}`);
    await star.click();
  }

  async submitRating(lang: CsatLang) {
    const send = this.sendButton(lang);
    await expect(send, 'Send is still disabled after picking a rating').toBeEnabled();
    await this.verifyClickable(send, `The ${CsatPopupObjects.sendButton[lang]} button`);
    await send.click();
  }

  async verifyCommentSent(lang: CsatLang) {
    await expect(this.page.getByText(CsatPopupObjects.commentSent[lang]).first()).toBeVisible({ timeout: 30_000 });
  }

  /** Close the "comments sent" confirmation. */
  async closeConfirmation(lang: CsatLang) {
    const close = this.page.locator('ngb-modal-window').getByRole('button', { name: CsatPopupObjects.cancelButton[lang], exact: true }).first();
    await this.verifyClickable(close, 'The confirmation Close button');
    await close.click();
    await expect(this.page.locator('ngb-modal-window')).toHaveCount(0, { timeout: 15_000 });
  }
}
