import { test } from '@playwright/test';
import { WebApp } from '@base-class/web-app';
import { logStep } from '@helpers/LogSteps';
import { DataHelper } from '@helpers/DataHelper';
import path from 'node:path';

const SERVICE = 'appeal-request';

const readServiceData = () => DataHelper.readData().services[SERVICE];
const readEnvironment = () => DataHelper.readData().environments;
const filePath = path.join(process.cwd(), 'src', 'data', 'Sample pdf.pdf');

test.describe('Appeal Request', () => {
    test('Appeal Request - Validate the CSAT form is displayed with the service name and the user can submit the rating after completing the journey', { annotation: [{ product: 'Gov-Support', type: 'critical' }] as any }, async ({ page }) => {
        await logStep('Step 00: Read data from json relative to the service');
        const data = readServiceData();
        const environment = readEnvironment();
        const app = new WebApp(page);
        const newUserId = data.newUserId;
        const comments = data.comments;
        const userPortalUrl = environment.userPortalUrl;

        await logStep('Step 01: Open the user portal and login');
        await app.loginPage.gotoHomePage(userPortalUrl);
        await app.loginPage.acceptCookies();
        await app.loginPage.openLogin();
        await app.loginPage.loginWithNafath(newUserId);
        await app.loginPage.waitForNafathPromptToDisappear();
        await app.loginPage.continueNewUserPopup();
        await app.loginPage.handlePushNotificationPopup();

        await logStep('Step 02: Navigate to user profile > Click on appeal request');
        await app.marketplaceLandingPage.openProfileManagement();
        await app.appealRequestPage.clickOnAppealRequestCard();

        await logStep('Step 03: Select reason > Enter comments > Click on next button');
        await app.appealRequestPage.selectReason();
        await app.appealRequestPage.enterComments(comments);
        await app.appealRequestPage.clickOnNextButton();

        await logStep('Step 04: Upload a copy of national id and family card > Click on send button');
        await app.appealRequestPage.uploadACopyOfNationalId(filePath);
        await app.appealRequestPage.uploadACopyOfFamilyCard(filePath);
        await app.appealRequestPage.clickOnSendButton();
        // await app.appealRequestPage.verifyUserSubmitTheRequest();

        await logStep('Step 05: Verify csat popup is displayed with the service name');
        await app.registrationPage.verifyServiceNamePopup();
        await app.registrationPage.selectRatingStars();
        await app.registrationPage.clickSubmitButtonPopup();
        await app.registrationPage.verifyCommentSentPopup();
        await app.registrationPage.clickCloseButton();
    });
});