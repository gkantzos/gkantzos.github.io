import { ProfileFields, initial } from "../LoginButton/Profile";
import SocialLogin from "./SocialLogin";
import { API_BASE } from '../../backend';
import { Button, Input, DialogTitle, Modal } from '../ui';
import { X } from 'lucide-react';
import React, { useState } from 'react';
import styles from './AuthModal.module.css';
import { useAuth } from '../../Context/AuthContext';

type Mode = 'login' | 'register' | 'verify' | 'forgot' | 'reset';

interface AuthModalProps {
  onClose: () => void;
  onGuest?: () => void;
  onAuthenticated?: (token: string) => void;
  showGuest?: boolean;
}

const AuthModal: React.FC<AuthModalProps> = ({ onClose, onGuest, onAuthenticated, showGuest }) => {
  const { login } = useAuth();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [profile,setProfile] = useState(initial);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleLogin = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(API_BASE + '/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      login(data.email, data.token);
      onAuthenticated?.(data.token);
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (password !== confirmPassword) {
      setError('Οι κωδικοί δεν ταιριάζουν');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch(API_BASE + '/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, profile })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSuccess('Στάλθηκε κωδικός επαλήθευσης στο email σας!');
      setMode('verify');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(API_BASE + '/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      login(data.email, data.token);
      onAuthenticated?.(data.token);
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(API_BASE + '/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSuccess(data.message);
      setMode('reset');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (password !== confirmPassword) {
      setError('Οι κωδικοί δεν ταιριάζουν');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch(API_BASE + '/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSuccess(data.message);
      setCode('');
      setPassword('');
      setConfirmPassword('');
      setMode('login');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal overlay={styles.overlay} className={styles.modal} onClose={onClose}>
          <Button size="icon" aria-label="Κλείσιμο" className={styles.closeButton} onClick={onClose}><X size={19} /></Button>

          {mode === 'verify' ? (
            <>
              <DialogTitle className={styles.title}>Επαλήθευση</DialogTitle>
              <div className={styles.subtitle}>
                Εισάγετε τον 6ψήφιο κωδικό που στάλθηκε στο {email}
              </div>
              {error && <div role="alert" className={styles.error}>{error}</div>}
              {success && <div role="status" className={styles.success}>{success}</div>}
              <div className={styles.inputGroup}>
                <Input
                  className={styles.input}
                  type="text" inputMode="numeric" autoComplete="one-time-code"
                  placeholder="Κωδικός επαλήθευσης"
                  value={code}
                  onChange={e => setCode(e.target.value)}
                  maxLength={6}
                />
              </div>
              <Button
                className={styles.submitButton}
                onClick={handleVerify}
                disabled={loading || code.length !== 6}
              >
                {loading ? 'Επαλήθευση...' : 'Επαλήθευση'}
              </Button>
            </>
          ) : mode === 'forgot' ? (
            <>
              <DialogTitle className={styles.title}>Επαναφορά κωδικού</DialogTitle>
              <div className={styles.subtitle}>Θα στείλουμε έναν 6ψήφιο κωδικό στο email σας.</div>
              {error && <div role="alert" className={styles.error}>{error}</div>}
              <div className={styles.inputGroup}>
                <Input className={styles.input} type="email" autoComplete="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
              </div>
              <Button className={styles.submitButton} onClick={handleForgotPassword} disabled={loading || !email}>
                {loading ? '...' : 'Αποστολή κωδικού'}
              </Button>
              <Button className={styles.guestButton} onClick={() => { setMode('login'); setError(''); }}>
                Πίσω στη σύνδεση
              </Button>
            </>
          ) : mode === 'reset' ? (
            <>
              <DialogTitle className={styles.title}>Νέος κωδικός</DialogTitle>
              <div className={styles.subtitle}>Εισαγάγετε τον κωδικό που στάλθηκε στο {email}.</div>
              {error && <div role="alert" className={styles.error}>{error}</div>}
              {success && <div role="status" className={styles.success}>{success}</div>}
              <div className={styles.inputGroup}>
                <Input className={styles.input} type="text" inputMode="numeric" autoComplete="one-time-code" placeholder="Κωδικός επαναφοράς" value={code} onChange={e => setCode(e.target.value)} maxLength={6} />
                <Input className={styles.input} type="password" autoComplete="new-password" placeholder="Νέος κωδικός" value={password} onChange={e => setPassword(e.target.value)} />
                <Input className={styles.input} type="password" autoComplete="new-password" placeholder="Επιβεβαίωση νέου κωδικού" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />
              </div>
              <Button className={styles.submitButton} onClick={handleResetPassword} disabled={loading || code.length !== 6 || !password || password !== confirmPassword}>
                {loading ? '...' : 'Αλλαγή κωδικού'}
              </Button>
            </>
          ) : (
            <>
              <DialogTitle className={styles.title}>MovieTime</DialogTitle>
              <div className={styles.subtitle}>Συνδεθείτε για να κάνετε κράτηση</div>

              <div className={styles.tabs}>
                <Button aria-pressed={mode === 'login'}
                  className={`${styles.tab} ${mode === 'login' ? styles.active : ''}`}
                  onClick={() => { setMode('login'); setError(''); setConfirmPassword(''); }}
                >
                  Σύνδεση
                </Button>
                <Button aria-pressed={mode === 'register'}
                  className={`${styles.tab} ${mode === 'register' ? styles.active : ''}`}
                  onClick={() => { setMode('register'); setError(''); }}
                >
                  Εγγραφή
                </Button>
              </div>
              <SocialLogin loading={loading} busy={setLoading} error={setError} done={(email, token) => { login(email, token); onAuthenticated?.(token); onClose(); }} />

              {error && <div role="alert" className={styles.error}>{error}</div>}
              {success && <div role="status" className={styles.success}>{success}</div>}

              {mode === "register" && <ProfileFields value={profile} change={setProfile}/>}
              <div className={styles.inputGroup}>
                <Input
                  className={styles.input}
                  type="email" autoComplete="email"
                  placeholder="Email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                />
                <Input
                  className={styles.input}
                  type="password" autoComplete={mode === "login" ? "current-password" : "new-password"}
                  placeholder="Κωδικός"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                />
                {mode === 'register' && (
                  <Input
                    className={styles.input}
                    type="password" autoComplete="new-password"
                    placeholder="Επιβεβαίωση κωδικού"
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                  />
                )}
              </div>

              <Button
                className={styles.submitButton}
                onClick={mode === 'login' ? handleLogin : handleRegister}
                disabled={loading || !email || !password || (mode === 'register' && password !== confirmPassword)}
              >
                {loading ? '...' : mode === 'login' ? 'Σύνδεση' : 'Εγγραφή'}
              </Button>

              {mode === 'login' && (
                <Button disabled={loading} className={styles.forgotButton} onClick={() => { setMode('forgot'); setError(''); setSuccess(''); }}>
                  Ξεχάσατε τον κωδικό σας;
                </Button>
              )}

              {showGuest && (
                <>
                  <div className={styles.divider}>ή</div>
                  <Button disabled={loading} className={styles.guestButton} onClick={onGuest}>
                    Συνέχεια ως επισκέπτης
                  </Button>
                </>
              )}
            </>
          )}
    </Modal>
  );
};

export default AuthModal;
