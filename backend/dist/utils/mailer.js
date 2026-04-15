"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendOtpEmail = void 0;
const sendOtpEmail = async (email, otp) => {
    // Placeholder transport for environments without an email provider configured yet.
    console.log(`OTP for ${email}: ${otp}`);
};
exports.sendOtpEmail = sendOtpEmail;
