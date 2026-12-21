import { useId } from 'react';
import { CircleAlert, CircleCheck, Info } from 'lucide-react';
import { Input } from '../ui';
import styles from './AuthModal.module.css';

export function passwordIssue(value: string) {
  if (Array.from(value).length < 8) return 'Ο κωδικός είναι πολύ μικρός. Χρειάζονται τουλάχιστον 8 χαρακτήρες.';
  if (new TextEncoder().encode(value).length > 72) return 'Ο κωδικός ξεπερνά τα 72 bytes. Μείωσε το μήκος του.';
  return '';
}

type Props = { single?: boolean; value: string; repeat: string; change: (v:string)=>void; confirm: (v:string)=>void };

export function NewPassword({value, repeat, change, confirm, single}: Props) {
  const id = useId();
  const issue = value && passwordIssue(value);
  const mismatch = !!repeat && value !== repeat;
  const Icon = issue ? CircleAlert : value ? CircleCheck : Info;
  return <>
    <Input className={styles.input} type="password" autoComplete="new-password"
      placeholder="Νέος κωδικός" value={value}
      aria-invalid={!!issue} aria-describedby={id} onChange={e => change(e.target.value)} />
    <div id={id} className={styles.tip} data-error={!!issue} aria-live="polite">
      <Icon aria-hidden size={16}/>
      <span>{issue || (value ? 'Ο κωδικός πληροί τις προϋποθέσεις.' :
        'Χρησιμοποίησε τουλάχιστον 8 χαρακτήρες και έως 72 bytes. Τα ελληνικά γράμματα και τα emoji καταλαμβάνουν περισσότερα bytes από τα λατινικά γράμματα.')}</span>
    </div>
    {!single && <Input className={styles.input} type="password" autoComplete="new-password"
      placeholder="Επιβεβαίωση κωδικού" value={repeat} aria-invalid={mismatch}
      aria-describedby={mismatch ? id+'-repeat' : undefined} onChange={e => confirm(e.target.value)} />}
    {mismatch && <div role="alert" id={id+'-repeat'} className={styles.tip} data-error="true">
      <CircleAlert aria-hidden size={16}/>Οι δύο κωδικοί δεν ταιριάζουν.
    </div>}
  </>;
}
