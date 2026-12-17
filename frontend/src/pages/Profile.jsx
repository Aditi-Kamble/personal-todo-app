import { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [info, setInfo] = useState({ name: user.name, email: user.email });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [infoMsg, setInfoMsg] = useState(null);
  const [pwMsg, setPwMsg] = useState(null);

  const saveInfo = async (e) => {
    e.preventDefault();
    try {
      const d = await api('/profile', { method: 'PUT', body: info });
      setUser(d.user);
      setInfoMsg({ ok: true, text: 'Profile saved' });
    } catch (err) {
      setInfoMsg({ ok: false, text: err.message });
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    try {
      await api('/profile/password', { method: 'PUT', body: pw });
      setPw({ currentPassword: '', newPassword: '' });
      setPwMsg({ ok: true, text: 'Password updated' });
    } catch (err) {
      setPwMsg({ ok: false, text: err.message });
    }
  };

  return (
    <div className="stack narrow">
      <form className="panel" onSubmit={saveInfo}>
        <h2>Profile</h2>
        {infoMsg && <p className={infoMsg.ok ? 'success' : 'error'} role="status">{infoMsg.text}</p>}
        <label>Name
          <input required value={info.name} onChange={(e) => setInfo({ ...info, name: e.target.value })} />
        </label>
        <label>Email
          <input type="email" required value={info.email} onChange={(e) => setInfo({ ...info, email: e.target.value })} />
        </label>
        <button className="primary">Save profile</button>
      </form>

      <form className="panel" onSubmit={savePassword}>
        <h2>Change password</h2>
        {pwMsg && <p className={pwMsg.ok ? 'success' : 'error'} role="status">{pwMsg.text}</p>}
        <label>Current password
          <input type="password" required value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
        </label>
        <label>New password (6+ characters)
          <input type="password" minLength={6} required value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
        </label>
        <button className="primary">Update password</button>
      </form>
    </div>
  );
}
