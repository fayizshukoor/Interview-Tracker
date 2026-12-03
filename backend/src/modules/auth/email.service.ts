import nodemailer from 'nodemailer';
import { env } from '../../config/env.js';

const brevoConfigured = Boolean(env.brevoApiKey && (env.brevoSenderEmail || env.smtpFrom));
const smtpConfigured = Boolean(env.smtpHost && env.smtpUser && env.smtpPassword && env.smtpFrom);

export function isEmailConfigured(): boolean {
    return brevoConfigured || smtpConfigured;
}

export async function sendOtpEmail(email: string, code: string): Promise<void> {
    const subject = 'Interview Tracker email verification code';
    const text = `Your Interview Tracker verification code is ${code}. It expires in ${env.otpExpiryMinutes} minutes.`;
    const html = `<p>Your Interview Tracker verification code is:</p><h2>${code}</h2><p>This code expires in ${env.otpExpiryMinutes} minutes.</p>`;

    if (env.brevoApiKey) {
        const senderEmail = env.brevoSenderEmail ?? env.smtpFrom;
        if (!senderEmail) {
            throw new Error('BREVO_SENDER_EMAIL is required when using BREVO_API_KEY.');
        }

        const response = await fetch('https://api.brevo.com/v3/smtp/email', {
            method: 'POST',
            headers: {
                'api-key': env.brevoApiKey,
                'Content-Type': 'application/json',
                Accept: 'application/json',
            },
            body: JSON.stringify({
                sender: { name: env.brevoSenderName, email: senderEmail },
                to: [{ email }],
                subject,
                htmlContent: html,
                textContent: text,
            }),
        });

        if (!response.ok) {
            const body = await response.text();
            throw new Error(`Brevo API error (${response.status}): ${body}`);
        }
        return;
    }

    if (!smtpConfigured || !env.smtpHost || !env.smtpUser || !env.smtpPassword || !env.smtpFrom) {
        throw new Error('OTP email service is not configured. Set BREVO_API_KEY or SMTP environment variables.');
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
