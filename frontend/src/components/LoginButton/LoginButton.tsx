import { Link, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { LogOut } from 'lucide-react';
import { Button } from '../ui';
import styles from './LoginButton.module.css';
import { useAuth } from '../../Context/AuthContext';
import AuthModal from '../Auth/AuthModal';
import { profileUrl } from '../../services/account';
import { Portrait, initial } from '../Profile/Profile';

export default function LoginButton() {
  const { user, token, logout } = useAuth();
  const [open, setOpen] = useState(false);
  return (
    <div className={styles.wrapper}>
      <Link to="/" className={styles.homeLink} aria-label="MovieTime – Αρχική">
        MovieTime
      </Link>
      {user && token ? (
        <Account key={token} email={user.email} token={token} logout={logout} />
      ) : (
        <Button className={styles.loginButton} onClick={() => setOpen(true)}>
          Σύνδεση / Εγγραφή
        </Button>
      )}
      {open && !token && <AuthModal onClose={() => setOpen(false)} />}
    </div>
  );
}

function Account({ email, token, logout }: { email: string; token: string; logout: () => void }) {
  const [saved, setSaved] = useState(initial);
  const navigate = useNavigate();
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const refresh = () => retry((i) => i + 1);
    window.addEventListener('mt-profile', refresh);
    return () => window.removeEventListener('mt-profile', refresh);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    fetch(profileUrl, { headers: { Authorization: 'Bearer ' + token }, signal: controller.signal })
      .then(async (r) => {
        if (!r.ok) throw Error();
        const { firstName = '', lastName = '', nickname = '', avatar = 'orbit' } = await r.json();
        if (controller.signal.aborted) return;
        const data = { firstName, lastName, nickname, avatar };
        setSaved(data);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [token, attempt]);
  return (
    <>
      <Button
        className={styles.account}
        title="Ο λογαριασμός μου"
        onClick={() => navigate('/account')}
      >
        <Portrait id={saved.avatar} />
        <span>
          <strong>{saved.nickname || email.split('@')[0]}</strong>
          <small>{email}</small>
        </span>
      </Button>
      <Button
        aria-label="Αποσύνδεση"
        title="Αποσύνδεση"
        className={styles.logoutButton}
        onClick={logout}
      >
        <LogOut size={18} />
      </Button>
    </>
  );
}
