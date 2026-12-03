import nodemailer from 'nodemailer';
import { env } from '../../config/env.js';

const resendConfigured = Boolean(env.resendApiKey);
const smtpConfigured = Boolean(env.smtpHost && env.smtpUser && env.smtpPassword && env.smtpFrom);

export function isEmailConfigured(): boolean {
    return resendConfigured || smtpConfigured;
}

export async function sendOtpEmail(email: string, code: string): Promise<void> {
    const subject = 'Interview Tracker email verification code';
    const text = `Your Interview Tracker verification code is ${code}. It expires in ${env.otpExpiryMinutes} minutes.`;
    const html = `<p>Your Interview Tracker verification code is:</p><h2>${code}</h2><p>This code expires in ${env.otpExpiryMinutes} minutes.</p>`;

    if (env.resendApiKey) {
        const from = env.resendFrom ?? 'Interview Tracker <onboarding@resend.dev>';
        const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${env.resendApiKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ from, to: [email], subject, text, html }),
        });

        if (!response.ok) {
            const body = await response.text();
            throw new Error(`Resend API error (${response.status}): ${body}`);
        }
        return;
    }

    if (!smtpConfigured || !env.smtpHost || !env.smtpUser || !env.smtpPassword || !env.smtpFrom) {
        throw new Error('OTP email service is not configured. Set RESEND_API_KEY or SMTP environment variables.');
    }

    const transporter = nodemailer.createTransport({
        host: env.smtpHost,
        port: env.smtpPort,
        secure: env.smtpSecure,
        auth: { user: env.smtpUser, pass: env.smtpPassword },
    });

    await transporter.sendMail({
        from: env.smtpFrom,
        to: email,
        subject,
        text,
        html,
    });
}
