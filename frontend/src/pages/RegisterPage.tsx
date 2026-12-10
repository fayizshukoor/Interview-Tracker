import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { requestOtp } from '../api/authApi';
import { getApiErrorMessage } from '../api/client';
import { validateEmail, validatePassword } from '../utils/authValidation';

export default function RegisterPage() {
    const { register, user, loading } = useAuth();
    const navigate = useNavigate();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [otp, setOtp] = useState('');
    const [otpSent, setOtpSent] = useState(false);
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
        setError(null);
        setOtpToast(null);
        const emailError = validateEmail(email);
        if (emailError) {
            setError(emailError);
            setOtpToast({ type: 'error', message: emailError });
            return;
        }
        try {
            const trimmedEmail = email.trim();
            const result = await requestOtp(trimmedEmail);
            setOtpSent(true);
            if (result.otp) setOtp(result.otp);
            setOtpToast({ type: 'success', message: `Verification code sent to ${trimmedEmail}.` });
        } catch (err: unknown) {
            const message = getApiErrorMessage(err, 'Unable to send verification code.');
            setError(message);
            setOtpToast({ type: 'error', message });
        }
    }

    return (
        <>
            {otpToast && (
                <div
                    role="status"
                    aria-live="polite"
                    className={`alert ${otpToast.type === 'success' ? 'alert-success' : 'alert-error'}`}
                    style={{
                        position: 'fixed',
                        top: '1rem',
                        right: '1rem',
                        zIndex: 1000,
                        maxWidth: 360,
                        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.25)',
                    }}
                >
                    {otpToast.message}
                </div>
            )}
            <div className="card" style={{ maxWidth: 480, margin: '0 auto' }}>
            <h1>Register</h1>
            <p>Create an account to keep your interview data private.</p>
            <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1rem' }}>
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

                <button type="button" className="btn" onClick={handleRequestOtp} disabled={submitting || !email}>
                    {otpSent ? 'Resend verification code' : 'Send verification code'}
                </button>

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
                            style={{ paddingRight: '3rem' }}
                        />
                        <button type="button" onClick={() => setShowPassword((visible) => !visible)} disabled={submitting} aria-label={showPassword ? 'Hide password' : 'Show password'} style={{ position: 'absolute', right: '0.5rem', top: '50%', transform: 'translateY(-50%)', border: 0, background: 'transparent', cursor: 'pointer', fontSize: '1.1rem' }}>
                            {showPassword ? '◉' : '◌'}
                        </button>
                    </div>
                </label>

                {error && <p style={{ color: 'red' }}>{error}</p>}

                <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? 'Creating account…' : 'Create account'}
                </button>
            </form>

            <p style={{ marginTop: '1rem' }}>
                Already have an account? <Link to="/login">Sign in</Link>.
            </p>
        </div>
        </>
    );
}
