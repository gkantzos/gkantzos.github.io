import { useState } from 'react';
import { Button, Input } from '../../components/ui';
import { useAuth } from '../../Context/AuthContext';
import { API_BASE } from '../../config/api';
import { patchAccount } from '../../services/account';
import { NewPassword, passwordIssue } from '../../components/Auth/NewPassword';
import s from '../../components/Profile/ProfileEditor.module.css';
export function PasswordEditor({
  token,
  onBusy,
}: {
  token: string;
  onBusy: (value: boolean) => void;
}) {
  const { login } = useAuth();
  const [old, setOld] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const disabled = busy || !old || !!passwordIssue(next) || next !== repeat;
  async function save() {
    if (disabled) return;
    setBusy(true);
    onBusy(true);
    try {
      const data = await patchAccount(API_BASE + '/api/auth/password', token, {
        currentPassword: old,
        newPassword: next,
      });
      setOld('');
      setNext('');
      setRepeat('');
      setSaved(true);
      login(data.email, data.token);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Η αλλαγή απέτυχε.');
    } finally {
      setBusy(false);
      onBusy(false);
    }
  }
  return (
    <form
      className={s.editor}
      onChange={() => {
        setSaved(false);
        setError('');
      }}
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <fieldset disabled={busy}>
        <Input
          type="password"
          autoComplete="current-password"
          placeholder="Παλαιός κωδικός"
          value={old}
          onChange={(e) => setOld(e.target.value)}
        />
        <NewPassword value={next} repeat={repeat} change={setNext} confirm={setRepeat} />
        {error && <p role="alert">{error}</p>}
        {saved && <p role="status">Ο κωδικός άλλαξε. Οι άλλες συσκευές αποσυνδέθηκαν.</p>}
        <Button variant="default" size="default" disabled={disabled}>
          {busy ? 'Αποθήκευση…' : 'Αποθήκευση κωδικού'}
        </Button>
      </fieldset>
    </form>
  );
}
