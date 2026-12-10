import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { requestOtp } from '../api/authApi';
import { getApiErrorMessage } from '../api/client';
import { validateEmail, validatePassword } from '../utils/authValidation';
import PasswordToggleButton from '../components/PasswordToggleButton';

export default function RegisterPage() {
    const { register, user, loading } = useAuth();
    const navigate = useNavigate();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [otp, setOtp] = useState('');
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

    useEffect(() => {
        if (!loading && user) {
            navigate('/', { replace: true });
        }
    }, [loading, user, navigate]);

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError(null);

        if (!name.trim()) { setError('Name is required.'); return; }
        const emailError = validateEmail(email);
        if (emailError) { setError(emailError); return; }
        const passwordError = validatePassword(password);
        if (passwordError) { setError(passwordError); return; }
        if (!/^\d{6}$/.test(otp)) { setError('Verification code must be exactly 6 digits.'); return; }

        setSubmitting(true);

        try {
            await register(name.trim(), email.trim(), password, otp);
            navigate('/', { replace: true });
        } catch (err: unknown) {
            setError(getApiErrorMessage(err, 'Unable to register.'));
        } finally {
            setSubmitting(false);
        }
    }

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
            const result = await requestOtp(trimmedEmail);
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
            <div className="auth-wrapper">
                <div className="card auth-card">
                    <div className="auth-header">
                        <h1>Create account</h1>
                        <p>Keep your interview data private and organized.</p>
                    </div>
                    <form onSubmit={handleSubmit} noValidate style={{ display: 'grid', gap: '1rem' }}>
                <label className="form-group">
                    <span className="form-label">Name</span>
                    <input
                        className="input"
                        type="text"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        required
                        disabled={submitting}
                    />
                </label>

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
                    <input className="input" inputMode="numeric" maxLength={6} value={otp} onChange={(event) => setOtp(event.target.value)} required disabled={submitting} />
                </label>

                <label className="form-group">
                    <span className="form-label">Password</span>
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
                            onToggle={() => setShowPassword((visible) => !visible)}
                        />
                    </div>
                </label>

                {error && <div className="alert alert-error" style={{ margin: 0 }}>{error}</div>}

                <button type="submit" className="btn btn-primary" disabled={submitting} style={{ width: '100%' }}>
                    {submitting ? 'Creating account…' : 'Create account'}
                </button>
            </form>

            <p style={{ marginTop: '1.25rem', marginBottom: 0, fontSize: '0.92rem' }}>
                Already have an account? <Link to="/login">Sign in</Link>.
            </p>
                </div>
            </div>
        </>
    );
}
