export const sendOtpEmail = async (email: string, otp: string) => {
  // Placeholder transport for environments without an email provider configured yet.
  console.log(`OTP for ${email}: ${otp}`);
};
