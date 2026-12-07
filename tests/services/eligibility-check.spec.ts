import { test } from '@playwright/test';
import { WebApp, Products } from '@base-class/web-app';
import { logStep } from '@helpers/LogSteps';
import { DataHelper } from '@helpers/DataHelper';
import { RegistrationObjects } from '@objects/RegistrationObjects';

const SERVICE = 'check-eligibility';

const readServiceData = () => DataHelper.readData().services[SERVICE];
const readEnvironments = () => DataHelper.readData().environments;

test.describe('check eligibility', () => {
  test('Check Eligibility - Validate the CSAT form is displayed with the service name and the user can submit the rating after completing the journey', { annotation: [{ product: Products.GovSupport, type: 'critical' }] as any }, async ({ page }) => {
    test.setTimeout(0);
    await logStep('Step 00: Read data from json relative to the service');
    const environment = readEnvironments();
    const data = readServiceData();
    const app = new WebApp(page);
    const userPortalUrl = environment.userPortalUrl;
    const newUserId = data.newUserId;

    await logStep('Step 01: Open the user portal and login');
    await app.loginPage.gotoHomePage(userPortalUrl);
    await app.loginPage.acceptCookies();
    await app.loginPage.openLogin();
    await app.loginPage.loginWithNafath(newUserId);
    await app.loginPage.waitForNafathPromptToDisappear();
    await app.loginPage.continueNewUserPopup();
    await app.loginPage.handlePushNotificationPopup();

    await logStep('Step 02: Navigate to user profile > Click on check eligibility');
    await app.marketplaceLandingPage.openProfileManagement();
    await app.registrationPage.clickEligibilityCheckButton();
    await app.registrationPage.checkEligibilityTerms();
    await app.registrationPage.clickAcceptTermsButton();
    await app.registrationPage.checkAdditionalEligibilityCheckboxes();
    await app.registrationPage.clickContinueButton();

    await logStep('Step 03: Select current region and city> Select preferred region, city and distract');
    await app.registrationPage.selectDropdownOption(RegistrationObjects.currentRegion, RegistrationObjects.riyadhOption);
    await app.registrationPage.selectDropdownOption(RegistrationObjects.currentCity, RegistrationObjects.shaqraOption);
    await app.registrationPage.selectDropdownOption(RegistrationObjects.perefferdRegion, RegistrationObjects.makkahOption);
    await app.registrationPage.selectDropdownOption(RegistrationObjects.prefferedCity, RegistrationObjects.jeddahOption);
    await app.registrationPage.selectDropdownOption(RegistrationObjects.perefferedDistruct, RegistrationObjects.distructOption);
    await logStep('Step 04: Select current living status - rent');
    await app.registrationPage.selectDropdownOption(RegistrationObjects.currentLivingStatus, RegistrationObjects.rentalHouseOption);

    await logStep('Step 05: Enter family Ids and DOBs if exist');
    await app.registrationPage.fillAllMatchingFields(RegistrationObjects.guardianId, '1000239030');
    await app.registrationPage.fillAllMatchingFields(RegistrationObjects.guardianDob, '13800210');
    await app.registrationPage.fillAllMatchingFields(RegistrationObjects.fatherId, '1000233030');
    await app.registrationPage.fillAllMatchingFields(RegistrationObjects.fatherDob, '13800210');
    await app.registrationPage.fillAllMatchingFields(RegistrationObjects.motherId, '1000239030');
    await app.registrationPage.fillAllMatchingFields(RegistrationObjects.motherDob, '13900210');
    await app.registrationPage.clickConfirmButton();

    await logStep('Step 06: Verify csat popup is displayed with the service name');
    await app.registrationPage.verifyServiceNamePopup();
    await app.registrationPage.selectRatingStars();
    await app.registrationPage.clickSubmitButtonPopup();
    await app.registrationPage.verifyCommentSentPopup();
    await app.registrationPage.clickCloseButton();
  });
});
