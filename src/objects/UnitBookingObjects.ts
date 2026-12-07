export const UnitBookingObjects = {
  termsCheckbox:
    "//input[@formcontrolname='accepted_term']",
  confirmButton: {
    role: "button", name: "تأكيد"
  },
  payBookingFeeButton: {
    role: "button", name: "دفع رسوم الحجز"
  },
  madaPaymentTitle: {
    title: "الدفع بواسطة مدى"
  },
   otpCode: {
    xpath: '//skn-otp-input-v6/descendant::input',
  },
  verifyButton: {
    xpath: "//button[contains(text(), 'تحقق')]",
  },
} as const;

