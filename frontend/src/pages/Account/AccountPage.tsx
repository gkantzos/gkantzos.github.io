import { useState, useEffect } from 'react';
import { Tabs } from 'radix-ui';
import { Pencil, UserRound, KeyRound, Ticket, Star, X, Mail, CheckCircle2 } from 'lucide-react';
import { Button, Modal, DialogTitle } from '../../components/ui';
import { useAuth } from '../../Context/AuthContext';
import { initial, Details, Portrait } from '../../components/Profile/Profile';
import { ProfileEditor } from '../../components/Profile/ProfileEditor';
import { profileUrl } from '../../services/account';
import { PasswordEditor } from './PasswordEditor';
import s from './AccountPage.module.css';

type Profile = Details & {
  hasPassword: boolean;
  owner: string;
  points: number;
  screeningsBooked: number;
};
const labels = {
  firstName: 'Όνομα',
  lastName: 'Επώνυμο',
  nickname: 'Nickname',
  avatar: 'Εικόνα προφίλ',
};
const fields = ['firstName', 'lastName', 'nickname'] as const;

export default function AccountPage() {
  const { user, token } = useAuth();
  const email = user?.email;
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (!token || !email) return;
    const controller = new AbortController();
    setError(false);
    fetch(profileUrl, { headers: { Authorization: 'Bearer ' + token }, signal: controller.signal })
      .then(async (r) => {
        if (!r.ok) throw Error();
        const data = await r.json();
        if (!controller.signal.aborted) setProfile({ ...initial, ...data, owner: email });
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [token, email, attempt]);

  return (
    <main className={s.accountPage}>
      <h1>Ο λογαριασμός μου</h1>
      {!token || !email ? (
        <p>Συνδέσου για να δεις τον λογαριασμό σου.</p>
      ) : error ? (
        <Button variant="outline" size="default" onClick={() => retry((i) => i + 1)}>
          Δεν φορτώθηκε το προφίλ. Νέα προσπάθεια
        </Button>
      ) : !profile || profile.owner !== email ? (
        <p role="status">Φόρτωση…</p>
      ) : (
        <Dashboard
          key={email}
          profile={profile}
          token={token}
          update={(details) => {
            setProfile({ ...profile, ...details });
            window.dispatchEvent(new Event('mt-profile'));
          }}
        />
      )}
    </main>
  );
}

function Dashboard({
  profile,
  token,
  update,
}: {
  profile: Profile;
  token: string;
  update: (d: Details) => void;
}) {
  const [field, edit] = useState<keyof Details | null>(null);
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [changing, setChanging] = useState(false);
  const { firstName, lastName, nickname, avatar, owner, hasPassword } = profile;
  const close = () => {
    if (!saving) edit(null);
  };
  function pencil(key: keyof Details) {
    const title = 'Επεξεργασία: ' + labels[key];
    return (
      <Button
        className={s.edit}
        title={title}
        aria-label={title}
        size="icon"
        disabled={(!hasPassword && key !== 'avatar') || changing}
        onClick={() => {
          setNotice('');
          edit(key);
        }}
      >
        <Pencil size={17} aria-hidden />
      </Button>
    );
  }
  return (
    <Tabs.Root defaultValue="profile" className={s.panel} onValueChange={() => setNotice('')}>
      <header className={s.hero}>
        <div className={s.photo}>
          <Portrait id={avatar} />
          {pencil('avatar')}
        </div>
        <div className={s.identity}>
          <h2>{nickname || firstName || owner.split('@')[0]}</h2>
          <span>
            <Mail size={15} />
            {owner}
          </span>
        </div>
        <div className={s.stats}>
          <span>
            <Star size={18} />
            <b>{profile.points ?? 0}</b> Πόντοι
          </span>
          <span>
            <Ticket size={18} />
            <b>{profile.screeningsBooked ?? 0}</b> Προβολές
          </span>
        </div>
      </header>
      <Tabs.List className={s.tabs} aria-label="Ρυθμίσεις λογαριασμού">
        <Tabs.Trigger value="profile" disabled={changing}>
          <UserRound size={17} />
          Στοιχεία
        </Tabs.Trigger>
        <Tabs.Trigger value="security">
          <KeyRound size={17} />
          Αλλαγή κωδικού
        </Tabs.Trigger>
      </Tabs.List>
      {!hasPassword && (
        <p className={s.hint}>
          Για να ορίσεις κωδικό MovieTime, αποσυνδέσου και επίλεξε «Ξέχασα τον κωδικό» με το email
          σου. Μη χρησιμοποιήσεις τον κωδικό Google ή GitHub.
        </p>
      )}
      {notice && (
        <p role="status" className={s.notice}>
          <CheckCircle2 size={17} />
          {notice}
        </p>
      )}
      <Tabs.Content value="profile" className={s.content}>
        <dl className={s.rows}>
          {fields.map((key) => (
            <div key={key}>
              <dt>{labels[key]}</dt>
              <dd>{profile[key] || <em>Δεν έχει οριστεί</em>}</dd>
              {pencil(key)}
            </div>
          ))}
        </dl>
      </Tabs.Content>
      <Tabs.Content value="security" className={s.content}>
        {hasPassword && (
          <div className={s.security}>
            <h2>Αλλαγή κωδικού</h2>
            <p>Με την αλλαγή θα αποσυνδεθείς από τις άλλες συσκευές.</p>
            <PasswordEditor token={token} onBusy={setChanging} />
          </div>
        )}
      </Tabs.Content>
      {field && (
        <Modal overlay={s.overlay} className={s.dialog} onClose={close}>
          <div className={s.dialogTitle}>
            <DialogTitle>{labels[field]}</DialogTitle>
            <Button
              size="icon"
              variant="ghost"
              aria-label="Κλείσιμο"
              disabled={saving}
              onClick={close}
            >
              <X size={20} />
            </Button>
          </div>
          <ProfileEditor
            field={field}
            details={{ firstName, lastName, nickname, avatar }}
            token={token}
            skip={close}
            onBusy={setSaving}
            done={(details) => {
              update(details);
              edit(null);
              setNotice('Η αλλαγή αποθηκεύτηκε.');
            }}
          />
        </Modal>
      )}
    </Tabs.Root>
  );
}
