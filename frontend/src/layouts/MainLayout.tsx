import { NavLink, Outlet } from 'react-router-dom';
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
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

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

        <nav className={'navbar-links' + (menuOpen ? ' navbar-links--open' : '')}>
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

          {user &&
            protectedLinks.map(({ to, label }) => (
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

          {user ? (
            <div ref={profileMenuRef} style={{ position: 'relative' }}>
              <button
                type="button"
                aria-label="Account menu"
                aria-expanded={profileMenuOpen}
                onClick={() => setProfileMenuOpen((open) => !open)}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  border: '1px solid rgba(255, 255, 255, 0.25)',
                  background: 'var(--primary, #6366f1)',
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {avatarInitial}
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
            <>
              <NavLink
                to="/login"
                className={({ isActive }) =>
                  'nav-link' + (isActive ? ' nav-link--active' : '')
                }
                onClick={() => setMenuOpen(false)}
              >
                Login
              </NavLink>
              <NavLink
                to="/register"
                className={({ isActive }) =>
                  'nav-link' + (isActive ? ' nav-link--active' : '')
                }
                onClick={() => setMenuOpen(false)}
              >
                Register
              </NavLink>
            </>
          )}
        </nav>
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
