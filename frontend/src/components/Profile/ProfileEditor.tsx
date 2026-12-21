import { useState } from 'react';
import { Button, Input } from '../ui';
import { Details, ProfileFields } from './Profile';
import { patchAccount, profileUrl } from '../../services/account';
import s from './ProfileEditor.module.css';
export function ProfileEditor({
  token,
  details,
  done,
  skip,
  field,
  onBusy,
}: {
  token: string;
  details: Details;
  field?: keyof Details;
  onBusy?: (busy: boolean) => void;
  done: (updated: Details) => void;
  skip?: () => void;
}) {
  const [draft, setDraft] = useState(details);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const avatarOnly =
    field === 'avatar' ||
    (!field &&
      draft.avatar !== details.avatar &&
      draft.firstName === details.firstName &&
      draft.lastName === details.lastName &&
      draft.nickname === details.nickname);
  const disabled =
    busy || (!avatarOnly && !password) || (!!field && draft[field].trim() === details[field]);
  async function save() {
    setBusy(true);
    onBusy?.(true);
    setError('');
    setSaved(false);
    try {
      const payload = avatarOnly
        ? { avatar: draft.avatar }
        : { ...draft, currentPassword: password };
      const response = await patchAccount(profileUrl, token, payload);
      const updated = { ...details, ...response };
      setDraft(updated);
      setSaved(true);
      done(updated);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Η αποθήκευση απέτυχε.');
    } finally {
      setPassword('');
      setBusy(false);
      onBusy?.(false);
    }
  }
  return (
    <form
      className={s.editor}
      onSubmit={(e) => {
        e.preventDefault();
        if (!disabled) void save();
      }}
    >
      <fieldset disabled={busy}>
        <ProfileFields
          field={field}
          value={draft}
          change={(d) => {
            setDraft(d);
            setSaved(false);
          }}
        />
        {!avatarOnly && (
          <Input
            type="password"
            autoComplete="current-password"
            placeholder="Τρέχων κωδικός"
            required
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setError('');
              setSaved(false);
            }}
          />
        )}
        {error && <p role="alert">{error}</p>}
        {saved && <p role="status">Οι αλλαγές αποθηκεύτηκαν.</p>}
        <Button variant="default" size="default" disabled={disabled}>
          {busy ? 'Αποθήκευση…' : field ? 'Αποθήκευση' : 'Αποθήκευση προφίλ'}
        </Button>
        {skip && (
          <Button type="button" className={s.skip} onClick={skip}>
            {field ? 'Ακύρωση' : 'Συμπλήρωση αργότερα'}
          </Button>
        )}
      </fieldset>
    </form>
  );
}
