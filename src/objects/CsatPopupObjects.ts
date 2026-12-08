// CSAT ("أخبرنا عن انطباعك" / rating) popup shown after a service journey, and the eligibility check
// journey that triggers it on STG (/app/eligibility/check -> /app/eligibility/result).
export type CsatLang = 'ar' | 'en';

export const CsatPopupObjects = {
  // ngb-modal-window[role=dialog] > .modal-dialog > .modal-content > app-user-feedback
  modalWindow: "//ngb-modal-window[@role='dialog'][.//app-user-feedback]",
  modalDialog: "//ngb-modal-window[@role='dialog'][.//app-user-feedback]//div[contains(@class,'modal-dialog')]",
  popup: '//app-user-feedback',
  backdrop: '.modal-backdrop',
  title: "//app-user-feedback//*[contains(@class,'modal-title')]",
  // The X icon: rendered with "d-none d-lg-block", so CSS hides it below the lg breakpoint (992px)
  xButton: "//app-user-feedback//span[contains(@class,'icon-cross')]",
  stars: "//app-user-feedback//img[@alt='star']",
  cancelButton: { ar: 'إغلاق', en: 'Close' },
  sendButton: { ar: 'إرسال', en: 'Send' },
  serviceName: { ar: /الاستحقاق/, en: /eligibility/i },
  commentSent: { ar: /تم إرسال التعليقات بنجاح/, en: /(feedback|comments?).*(sent|submitted)|sent successfully|submitted successfully/i },
} as const;

export const EligibilityJourneyObjects = {
  checkPath: 'app/eligibility/check',
  resultUrl: /\/eligibility\/result/,
  // Login (Arabic, the site's default language)
  webPushFrame: 'iframe[name="webpush-onsite"]',
  webPushDontAllow: "Don't allow",
  acceptCookiesButton: 'قبول ملفات تعريف الارتباط',
  loginIdInput: 'أدخل معرفك أو رقم هاتفك أو بريدك الإلكتروني',
  continueButton: 'المتابعة',
  nafathPrompt: 'افتح تطبيق نفاذ',
  privacyAcceptButton: 'موافقة واستمرار',
  switchToEnglish: 'Switch to English',
  // "Would you like to continue from where you left off?" when the user has an unfinished check
  resumeDialogTitle: /continue from where you left off|المتابعة من حيث توقفت|من حيث توقفت/i,
  resumeNewRequestButton: /^\s*(New request|طلب جديد)\s*$/,
  // Wizard
  termsCheckbox: '#agreeTermsConditions',
  termsLabel: 'label[for="agreeTermsConditions"]',
  agreeTermsButton: { ar: 'أوافق على الشروط والأحكام', en: 'Agree on the terms and conditions' },
  acknowledgeNoAnswers: ['#firstCheckbox-1', '#secondCheckbox-1', '#thirdCheckbox-1'],
  continueAcknowledgeButton: { ar: /^\s*المتابعة\s*$/, en: /^\s*Continue to confirm/ },
  confirmButton: { ar: 'تأكيد', en: 'Confirm' },
  // Verify information: required fields that are not always prefilled (a new user has none of them).
  // Each city list loads after its region; option null = the first option in the list.
  locationSelects: [
    {
      select: "//app-label[@label='ELIGIBILITY.ADDITIONAL_QUESTIONS_FORM.LABEL.CURRENT_REGION']/parent::div/descendant::ng-select",
      option: { ar: 'الرياض', en: 'Riyadh' },
    },
    {
      select: "//app-label[@label='ELIGIBILITY.ADDITIONAL_QUESTIONS_FORM.LABEL.CURRENT_CITY']/parent::div/descendant::ng-select",
      option: { ar: 'شقراء', en: 'Shaqra' },
    },
    {
      select: "//app-label[@label='ELIGIBILITY.ADDITIONAL_QUESTIONS_FORM.LABEL.PREFERRED_REGION']/parent::div/descendant::ng-select",
      option: { ar: 'الرياض', en: 'Riyadh' },
    },
    {
      select: "//app-label[@label='ELIGIBILITY.ADDITIONAL_QUESTIONS_FORM.LABEL.PREFERRED_CITY']/parent::div/descendant::ng-select",
      option: { ar: 'شقراء', en: 'Shaqra' },
    },
    {
      // Hidden until the preferred city is chosen; a type-to-search list ("Enter district")
      select: "//app-label[@label='ELIGIBILITY.ADDITIONAL_QUESTIONS_FORM.LABEL.PREFERRED_DISTRICT']/parent::div/descendant::ng-select",
      option: null,
      appearsAfterParent: true,
      search: { ar: 'ا', en: 'a' },
    },
    {
      select: "//app-dropdown[@formcontrolname='living_situation']/descendant::ng-select",
      option: { ar: 'بيت إيجار', en: 'Rent House' },
    },
  ],
  deedTypeSelect: "//*[@formcontrolname='deed_type']//ng-select",
  deedTypeOption: { ar: 'سكني', en: 'Housing' },
  constructionStatusSelect: "//*[@formcontrolname='construction_status']//ng-select",
  constructionStatusOption: { ar: 'تحت البناء', en: 'Under construction' },
  guardianId: "//input[@formcontrolname='guardian_nin']",
  guardianDob: "//app-hijri-datepicker[@formcontrolname='guardian_dob']//input",
  fatherId: "//input[@formcontrolname='nin_father']",
  fatherDob: "//app-hijri-datepicker[@formcontrolname='dob_father']//input",
  motherId: "//input[@formcontrolname='nin_mother']",
  motherDob: "//app-hijri-datepicker[@formcontrolname='dob_mother']//input",
  deedNumber: "//input[@formcontrolname='deed_number']",
  resultContainer: '.result-container',
} as const;
