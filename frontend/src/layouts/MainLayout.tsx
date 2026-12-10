import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../hooks/useAuth';

const publicLinks = [{ to: '/', label: 'Home' }];
const protectedLinks = [
  { to: '/candidates', label: 'Candidates' },
  { to: '/questions', label: 'Question Bank' },
  { to: '/reviews', label: 'New Review' },
  { to: '/history', label: 'History' },
];

export default function MainLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const storedToast = sessionStorage.getItem('app_toast');
    if (storedToast) {
      sessionStorage.removeItem('app_toast');
      setToastMessage(storedToast);
      return;
    }
    const state = location.state as { toast?: string } | null;
    if (state?.toast) {
      setToastMessage(state.toast);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location, navigate]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    if (!profileMenuOpen) return;
    function handleOutsideClick(event: MouseEvent) {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [profileMenuOpen]);

  const avatarInitial = (user?.name?.trim() || user?.email || '?').charAt(0).toUpperCase();

  return (
    <div className="app-shell">
      {toastMessage && (
        <div role="status" aria-live="polite" className="alert alert-success otp-toast">
          {toastMessage}
        </div>
      )}
      <header className="navbar">
        <NavLink to="/" className="navbar-brand">
          <span className="brand-icon">🎯</span>
          <span>Interview Tracker</span>
        </NavLink>

        <button
          type="button"
          className="navbar-toggle"
          aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span /><span /><span />
        </button>

        {user && (
          <nav className={'navbar-links' + (menuOpen ? ' navbar-links--open' : '')} style={{ margin: '0 auto' }}>
            <div className="navbar-pill">
              {publicLinks.map(({ to, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  className={({ isActive }) =>
                    'nav-link' + (isActive ? ' nav-link--active' : '')
                  }
                  onClick={() => setMenuOpen(false)}
                >
                  {label}
                </NavLink>
              ))}

              {protectedLinks.map(({ to, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    'nav-link' + (isActive ? ' nav-link--active' : '')
                  }
                  onClick={() => setMenuOpen(false)}
                >
                  {label}
                </NavLink>
              ))}
            </div>
          </nav>
        )}

        {user ? (
            <div ref={profileMenuRef} style={{ position: 'relative' }}>
              <button
                type="button"
                aria-label="Account menu"
                aria-expanded={profileMenuOpen}
                onClick={() => setProfileMenuOpen((open) => !open)}
                style={{
                  borderRadius: 999,
                  border: '1px solid rgba(255, 255, 255, 0.18)',
                  background: 'rgba(255, 255, 255, 0.08)',
                  color: '#fff',
                  cursor: 'pointer',
                  padding: '0.25rem 0.75rem 0.25rem 0.25rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.55rem',
                  textAlign: 'left',
                }}
              >
                <span
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                    color: '#fff',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {avatarInitial}
                </span>
                <span style={{ display: 'grid', lineHeight: 1.15 }}>
                  {user.name && <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>{user.name}</span>}
                  <span style={{ fontSize: '0.72rem', opacity: 0.78 }}>{user.email}</span>
                </span>
              </button>

              {profileMenuOpen && (
                <div
                  className="card"
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: 'calc(100% + 0.5rem)',
                    minWidth: 220,
                    padding: '0.75rem',
                    zIndex: 1000,
                    boxShadow: '0 10px 28px rgba(0, 0, 0, 0.3)',
                    display: 'grid',
                    gap: '0.5rem',
                  }}
                >
                  <div style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.12)', paddingBottom: '0.5rem' }}>
                    {user.name && <div style={{ fontWeight: 600 }}>{user.name}</div>}
                    <div style={{ fontSize: '0.85rem', opacity: 0.8, wordBreak: 'break-word' }}>{user.email}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setMenuOpen(false);
                      setLogoutConfirmOpen(true);
                    }}
                    className="btn btn-danger-solid"
                    style={{ width: '100%' }}
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <NavLink
              to="/login"
              className="nav-link"
              style={{ color: 'rgba(226, 232, 240, 0.9)', padding: '0.4rem 0.85rem', borderRadius: 999 }}
            >
              Login
            </NavLink>
            <NavLink
              to="/register"
              className="nav-link"
              style={{
                color: '#fff',
                background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                padding: '0.4rem 0.95rem',
                borderRadius: 999,
                fontWeight: 600,
                boxShadow: '0 2px 10px rgba(99, 102, 241, 0.4)',
              }}
            >
              Register
            </NavLink>
          </div>
        )}
      </header>

      {logoutConfirmOpen && (
        <div
          className="confirm-overlay"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setLogoutConfirmOpen(false);
          }}
        >
          <div className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="logout-title">
            <div className="confirm-icon">↪</div>
            <h2 id="logout-title">Log out?</h2>
            <p>You will need to sign in again to access your interview tracker.</p>
            <div className="confirm-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setLogoutConfirmOpen(false)}>
                Cancel
              </button>
              <button type="button" className="btn btn-danger-solid" onClick={() => { setLogoutConfirmOpen(false); logout(); }}>
                Log out
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="page-content">
        <Outlet />
      </main>

      <footer className="footer">
        <span>Interview Tracker © {new Date().getFullYear()}</span>
      </footer>
    </div>
  );
}
