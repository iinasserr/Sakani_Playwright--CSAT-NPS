import { test } from '@playwright/test';
import { DataHelper } from '@helpers/DataHelper';
import { logStep } from '@helpers/LogSteps';
import { CsatLang } from '@objects/CsatPopupObjects';
import { CsatPopupPage } from '@pages/CsatPopupPage';
import { EligibilityCsatJourneyPage } from '@pages/EligibilityCsatJourneyPage';

// CSAT popup after the eligibility check journey (STG), SAK-TC-2586 to SAK-TC-2605.
// Run through the projects in playwright.config.ts:
//   desktop-ar / desktop-en                      -> the "@desktop" cases
//   tablet-*, android-*, iphone-* (minimized window) -> the "@responsive" cases
const SERVICE = 'csat-eligibility-check';
const readServiceData = () => DataHelper.readData().services[SERVICE];
const readEnvironments = () => DataHelper.readData().environments;

type Scenario = 'A' | 'B' | 'C' | 'D' | 'E';
type Layout = 'desktop' | 'responsive';

const SCENARIO_TITLE: Record<Scenario, string> = {
  A: 'Skip with X button',
  B: 'Skip with Cancel button',
  C: 'Skip with background click',
  D: 'Not shown after skipping twice',
  E: 'Submit rating',
};

const CASES: { id: string; scenario: Scenario; layout: Layout; lang: CsatLang; requirements: string }[] = [
  { id: 'SAK-TC-2586', scenario: 'A', layout: 'desktop', lang: 'ar', requirements: 'CSAT-SKIP, BR004-CSAT' },
  { id: 'SAK-TC-2587', scenario: 'A', layout: 'desktop', lang: 'en', requirements: 'CSAT-SKIP, BR004-CSAT' },
  { id: 'SAK-TC-2588', scenario: 'A', layout: 'responsive', lang: 'ar', requirements: 'CSAT-SKIP, BR004-CSAT' },
  { id: 'SAK-TC-2589', scenario: 'A', layout: 'responsive', lang: 'en', requirements: 'CSAT-SKIP, BR004-CSAT' },
  { id: 'SAK-TC-2590', scenario: 'B', layout: 'desktop', lang: 'ar', requirements: 'CSAT-SKIP, BR004-CSAT' },
  { id: 'SAK-TC-2591', scenario: 'B', layout: 'desktop', lang: 'en', requirements: 'CSAT-SKIP, BR004-CSAT' },
  { id: 'SAK-TC-2592', scenario: 'B', layout: 'responsive', lang: 'ar', requirements: 'CSAT-SKIP, BR004-CSAT' },
  { id: 'SAK-TC-2593', scenario: 'B', layout: 'responsive', lang: 'en', requirements: 'CSAT-SKIP, BR004-CSAT' },
  { id: 'SAK-TC-2594', scenario: 'C', layout: 'desktop', lang: 'ar', requirements: 'CSAT-SKIP, BR004-CSAT' },
  { id: 'SAK-TC-2595', scenario: 'C', layout: 'desktop', lang: 'en', requirements: 'CSAT-SKIP, BR004-CSAT' },
  { id: 'SAK-TC-2596', scenario: 'C', layout: 'responsive', lang: 'ar', requirements: 'CSAT-SKIP, BR004-CSAT' },
  { id: 'SAK-TC-2597', scenario: 'C', layout: 'responsive', lang: 'en', requirements: 'CSAT-SKIP, BR004-CSAT' },
  { id: 'SAK-TC-2602', scenario: 'E', layout: 'desktop', lang: 'ar', requirements: 'CSAT-UI, BR013' },
  { id: 'SAK-TC-2603', scenario: 'E', layout: 'desktop', lang: 'en', requirements: 'CSAT-UI, BR013' },
  { id: 'SAK-TC-2604', scenario: 'E', layout: 'responsive', lang: 'ar', requirements: 'CSAT-UI, BR013' },
  { id: 'SAK-TC-2605', scenario: 'E', layout: 'responsive', lang: 'en', requirements: 'CSAT-UI, BR013' },
  // Last: skipping twice stops the popup for the user, so these run after the other cases
  { id: 'SAK-TC-2598', scenario: 'D', layout: 'desktop', lang: 'ar', requirements: 'BR004-CSAT, CSAT-SKIP' },
  { id: 'SAK-TC-2599', scenario: 'D', layout: 'desktop', lang: 'en', requirements: 'BR004-CSAT, CSAT-SKIP' },
  { id: 'SAK-TC-2600', scenario: 'D', layout: 'responsive', lang: 'ar', requirements: 'BR004-CSAT, CSAT-SKIP' },
  { id: 'SAK-TC-2601', scenario: 'D', layout: 'responsive', lang: 'en', requirements: 'BR004-CSAT, CSAT-SKIP' },
];

// STG shows a user the CSAT popup only twice (maxPopupsPerUser); after that it never appears again.
// test-data.json keeps a pool of users with how many popups each has already seen.
type PoolUser = { id: string; popupsShown: number };

/** A user who can still see `needed` popups. Scenario D needs a fresh user (two skips). */
const pickUser = (needed: number): string => {
  const data = readServiceData();
  const max: number = data.maxPopupsPerUser ?? 2;
  const pool: PoolUser[] = data.userPool ?? [];
  const user = pool.find((u) => u.popupsShown + needed <= max);
  if (!user) {
    throw new Error(`BLOCKED - TEST DATA: no user in services["${SERVICE}"].userPool can still see ${needed} CSAT popup(s) ` + `(each user sees it ${max} times). Add new users to the pool.`);
  }
  return user.id;
};

/** Record that `userId` has seen one more popup (written to test-data.json as soon as it appears). */
const countPopup = (userId: string) => {
  const pool: PoolUser[] = readServiceData().userPool ?? [];
  const user = pool.find((u) => u.id === userId);
  if (!user) return;
  user.popupsShown += 1;
  DataHelper.updateServiceData(SERVICE, 'userPool', pool);
};

/** The user finished the journey but got no popup: they have already used their popups, so stop picking them. */
const markUsedUp = (userId: string) => {
  const data = readServiceData();
  const pool: PoolUser[] = data.userPool ?? [];
  const user = pool.find((u) => u.id === userId);
  if (!user) return;
  user.popupsShown = data.maxPopupsPerUser ?? 2;
  DataHelper.updateServiceData(SERVICE, 'userPool', pool);
};

const title = (c: (typeof CASES)[number]) => `${c.id} ${c.layout === 'desktop' ? 'Web' : 'Web Responsive'} (${c.lang.toUpperCase()}) - CSAT Popup - ${SCENARIO_TITLE[c.scenario]}`;

test.describe('CSAT popup - eligibility check', () => {
  for (const c of CASES) {
    test(
      title(c),
      {
        tag: [`@${c.layout}`, `@${c.lang}`, `@${c.id}`, `@csat-scenario-${c.scenario}`],
        annotation: [
          { type: 'test-id', description: c.id },
          { type: 'requirements', description: c.requirements },
        ],
      },
      async ({ page }, testInfo) => {
        test.setTimeout(c.scenario === 'D' ? 20 * 60_000 : 8 * 60_000);
        const data = readServiceData();
        const portalUrl: string = readEnvironments().userPortalUrl;
        const userId: string = process.env.CSAT_USER_ID || pickUser(c.scenario === 'D' ? 2 : 1);
        const journey = new EligibilityCsatJourneyPage(page);
        const csat = new CsatPopupPage(page);
        const viewport = page.viewportSize();

        const runJourney = async (round: string) => {
          await logStep(`${round}: Eligibility check > terms > acknowledgement > verify information > confirm`, async () => {
            await journey.openEligibilityCheck(portalUrl, c.lang);
            await journey.completeJourney(c.lang, data.family);
          });
        };
        const openPopup = async (round: string) => {
          await runJourney(round);
          await logStep(`${round}: The CSAT popup is displayed with the service name (${c.lang.toUpperCase()})`, async () => {
            try {
              await csat.waitForPopup();
            } catch (error) {
              if (!process.env.CSAT_USER_ID) markUsedUp(userId);
              testInfo.annotations.push({ type: 'user-used-up', description: `${userId} got no CSAT popup; marked as used up in the pool` });
              throw new Error(`BLOCKED - TEST DATA: user ${userId} completed the journey but got no CSAT popup (already used up). Marked as used up; re-run to take the next user.`, { cause: error });
            }
            countPopup(userId);
            await csat.verifyPopupContent(c.lang);
            if (c.layout === 'responsive') await csat.verifyPopupFitsWindow();
          });
        };

        await logStep(`Step 01: Log in to the user portal (STG) as ${userId}, window ${viewport?.width}x${viewport?.height}`, async () => {
          await journey.loginAndOpenEligibilityCheck(portalUrl, userId);
        });

        switch (c.scenario) {
          case 'A':
            await openPopup('Step 02');
            await logStep('Step 03: Skip the popup with the X button > the popup closes', async () => {
              await csat.skipWithXButton();
              await csat.verifyPopupClosed();
            });
            break;
          case 'B':
            await openPopup('Step 02');
            await logStep('Step 03: Skip the popup with the Cancel button > the popup closes', async () => {
              await csat.skipWithCancelButton(c.lang);
              await csat.verifyPopupClosed();
            });
            break;
          case 'C':
            await openPopup('Step 02');
            await logStep('Step 03: Click the background (then Esc) > the popup closes', async () => {
              const closedByClick = await csat.skipWithBackgroundClick();
              testInfo.annotations.push({
                type: 'background-click',
                description: closedByClick ? 'The background click closed the popup' : 'The background click did not close the popup; closed with Esc',
              });
              await csat.verifyPopupClosed();
            });
            break;
          case 'D':
            await openPopup('Step 02');
            await logStep('Step 03: First skip (Cancel)', async () => {
              await csat.skipWithCancelButton(c.lang);
              await csat.verifyPopupClosed();
            });
            await openPopup('Step 04');
            await logStep('Step 05: Second skip (Cancel)', async () => {
              await csat.skipWithCancelButton(c.lang);
              await csat.verifyPopupClosed();
            });
            await runJourney('Step 06');
            await logStep('Step 07: The CSAT popup is not shown after skipping twice', async () => {
              await csat.verifyPopupNotShown();
            });
            break;
          case 'E':
            await openPopup('Step 02');
            await logStep('Step 03: Select the rating stars > Send > the comments-sent message > Close', async () => {
              await csat.selectRating(5);
              await csat.submitRating(c.lang);
              await csat.verifyCommentSent(c.lang);
              await csat.closeConfirmation(c.lang);
            });
            break;
        }
      }
    );
  }
});
