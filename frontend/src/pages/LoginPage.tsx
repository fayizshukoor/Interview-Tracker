import { useEffect, useState } from 'react';
import PasswordToggleButton from '../components/PasswordToggleButton';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { getApiErrorMessage } from '../api/client';
import { validateEmail, validatePassword } from '../utils/authValidation';

export default function LoginPage() {
    const { login, user, loading } = useAuth();
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!loading && user) {
            navigate('/', { replace: true });
        }
    }, [loading, user, navigate]);

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError(null);

        const emailError = validateEmail(email);
        if (emailError) { setError(emailError); return; }
        const passwordError = validatePassword(password);
        if (passwordError) { setError(passwordError); return; }

        setSubmitting(true);

        try {
            await login(email.trim(), password);
            sessionStorage.setItem('app_toast', 'Login successful!');
            navigate('/', { replace: true });
        } catch (err: unknown) {
            setError(getApiErrorMessage(err, 'Unable to log in.'));
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="auth-wrapper">
            <div className="card auth-card">
                <div className="auth-header">
                    <h1>Welcome back</h1>
                    <p>Sign in to manage candidates, questions, and reviews.</p>
                </div>
                <form onSubmit={handleSubmit} noValidate style={{ display: 'grid', gap: '1rem' }}>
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
                    {submitting ? 'Signing in…' : 'Sign in'}
                </button>
            </form>

            <p style={{ marginTop: '1.25rem', marginBottom: 0, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', fontSize: '0.92rem' }}>
                <span>New here? <Link to="/register">Create an account</Link>.</span>
                <Link to="/forgot-password">Forgot password?</Link>
            </p>
            </div>
        </div>
    );
}
