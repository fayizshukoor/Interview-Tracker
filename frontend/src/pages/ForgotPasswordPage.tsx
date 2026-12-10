import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { forgotPassword, resetPassword } from '../api/authApi';
import { getApiErrorMessage } from '../api/client';
import { validateEmail, validatePassword } from '../utils/authValidation';
import PasswordToggleButton from '../components/PasswordToggleButton';

export default function ForgotPasswordPage() {
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [otpSent, setOtpSent] = useState(false);
    const [otpSending, setOtpSending] = useState(false);
    const [otpToast, setOtpToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!otpToast) return;
        const timer = window.setTimeout(() => setOtpToast(null), 4500);
        return () => window.clearTimeout(timer);
    }, [otpToast]);

    async function handleRequestOtp() {
        if (otpSending) return;
        setError(null);
        setOtpToast(null);
        const emailError = validateEmail(email);
        if (emailError) {
            setError(emailError);
            setOtpToast({ type: 'error', message: emailError });
            return;
        }
        setOtpSending(true);
        const startedAt = Date.now();
        try {
            const trimmedEmail = email.trim();
            const result = await forgotPassword(trimmedEmail);
            const elapsed = Date.now() - startedAt;
            if (elapsed < 400) {
                await new Promise((resolve) => window.setTimeout(resolve, 400 - elapsed));
            }
            setOtpSent(true);
            if (result.otp) setOtp(result.otp);
            setOtpToast({ type: 'success', message: `Verification code sent to ${trimmedEmail}.` });
        } catch (err: unknown) {
            const elapsed = Date.now() - startedAt;
            if (elapsed < 400) {
                await new Promise((resolve) => window.setTimeout(resolve, 400 - elapsed));
            }
            const message = getApiErrorMessage(err, 'Unable to send verification code.');
            setError(message);
            setOtpToast({ type: 'error', message });
        } finally {
            setOtpSending(false);
        }
    }

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError(null);

        const emailError = validateEmail(email);
        if (emailError) { setError(emailError); return; }
        if (!/^\d{6}$/.test(otp)) { setError('Verification code must be exactly 6 digits.'); return; }
        const passwordError = validatePassword(password);
        if (passwordError) { setError(passwordError); return; }

        setSubmitting(true);
        try {
            await resetPassword(email.trim(), otp, password);
            navigate('/login', { replace: true });
        } catch (err: unknown) {
            setError(getApiErrorMessage(err, 'Unable to reset password.'));
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <>
            {otpToast && (
                <div
                    role="status"
                    aria-live="polite"
                    className={`alert otp-toast ${otpToast.type === 'success' ? 'alert-success' : 'alert-error'}`}
                >
                    {otpToast.message}
                </div>
            )}
            <div className="card" style={{ maxWidth: 480, margin: '0 auto' }}>
                <h1>Reset Password</h1>
                <p>Enter your email to receive a verification code and set a new password.</p>
                <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1rem' }}>
                    <label className="form-group">
                        <span className="form-label">Email</span>
                        <input
                            className="input"
                            type="email"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            required
                            disabled={submitting}
                        />
                    </label>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <button type="button" className="btn" onClick={handleRequestOtp} disabled={submitting || otpSending || !email} style={{ flex: 1 }}>
                            {otpSent ? 'Resend verification code' : 'Send verification code'}
                        </button>
                        {otpSending && <span className="otp-spinner" aria-label="Sending verification code" />}
                    </div>

                    <label className="form-group">
                        <span className="form-label">Email verification code</span>
                        <input
                            className="input"
                            inputMode="numeric"
                            maxLength={6}
                            value={otp}
                            onChange={(event) => setOtp(event.target.value)}
                            required
                            disabled={submitting}
                        />
                    </label>

                    <label className="form-group">
                        <span className="form-label">New Password</span>
                        <div style={{ position: 'relative' }}>
                            <input
                                className="input"
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                                required
                                disabled={submitting}
                                style={{ paddingRight: '2.75rem' }}
                            />
                            <PasswordToggleButton
                                visible={showPassword}
                                disabled={submitting}
                                onToggle={() => setShowPassword((value) => !value)}
                            />
                        </div>
                    </label>

                    {error && <p style={{ color: 'red' }}>{error}</p>}

                    <button type="submit" className="btn btn-primary" disabled={submitting}>
                        {submitting ? 'Resetting password…' : 'Reset password'}
                    </button>
                </form>

                <p style={{ marginTop: '1rem' }}>
                    Remembered your password? <Link to="/login">Sign in</Link>.
                </p>
            </div>
        </>
    );
}
