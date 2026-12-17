import { useEffect, useState } from 'react';
import { Navigate, NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Profile from './pages/Profile.jsx';

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="center-note">Loading your tasks…</p>;
  return user ? children : <Navigate to="/login" replace />;
}

function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  return user ? <Navigate to="/" replace /> : children;
}

function Navbar({ theme, toggleTheme }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <header className="nav">
      <NavLink to="/" className="brand">Tasklane</NavLink>
      <nav>
        <button className="ghost" onClick={toggleTheme} aria-label="Switch colour theme">
          {theme === 'dark' ? 'Light mode' : 'Dark mode'}
        </button>
        {user && (
          <>
            <NavLink to="/profile">{user.name.split(' ')[0]}</NavLink>
            <button className="ghost" onClick={() => { logout(); navigate('/login'); }}>Log out</button>
          </>
        )}
      </nav>
    </header>
  );
}

export default function App() {
  const [theme, setTheme] = useState(
    () => localStorage.getItem('tasklane_theme') ||
      (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
  );
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('tasklane_theme', theme);
  }, [theme]);

  return (
    <>
      <Navbar theme={theme} toggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')} />
      <main>
        <Routes>
          <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
          <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />
          <Route path="/" element={<Protected><Dashboard /></Protected>} />
          <Route path="/profile" element={<Protected><Profile /></Protected>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
