import { useState, useEffect } from 'react';
import { LogOut, X } from 'lucide-react';
import { Button, Modal, DialogTitle } from '../ui';
import styles from './LoginButton.module.css';
import { useAuth } from '../../Context/AuthContext';
import AuthModal from '../Auth/AuthModal';
import { API_BASE } from '../../backend';
import { Portrait, initial, ProfileFields } from './Profile';

const url = API_BASE + '/api/auth/profile';

export default function LoginButton() {
  const { user, token, logout } = useAuth();
  const [open,setOpen] = useState(false);
  return <div className={styles.wrapper}>
    {user && token ? <Account key={token} email={user.email} token={token} logout={logout}/> :
      <Button className={styles.loginButton} onClick={()=>setOpen(true)}>Σύνδεση / Εγγραφή</Button>}
    {open && !token && <AuthModal onClose={()=>setOpen(false)}/>}
  </div>;
}

function Account({email,token,logout}:{email:string;token:string;logout:()=>void}) {
  const [saved,setSaved] = useState(initial);
  const [draft,setDraft] = useState(initial);
  const [open,setOpen] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [ready,setReady] = useState(false);
  const [attempt,retry] = useState(0);
  useEffect(()=>{
    const controller = new AbortController();
    fetch(url,{headers:{Authorization:'Bearer '+token},signal:controller.signal})
      .then(async r=>{
        if(!r.ok) throw Error();
        const {firstName='',lastName='',nickname='',avatar='orbit'} = await r.json();
        if(controller.signal.aborted) return;
        const data = {firstName,lastName,nickname,avatar};
        setSaved(data); setDraft(data); setReady(true);
      }).catch(()=>{if(!controller.signal.aborted)setError('Δεν φορτώθηκε το προφίλ.')});
    return ()=>controller.abort();
  },[token,attempt]);
  async function save(){
    setBusy(true);setError('');
    try {
      const r=await fetch(url,{method:'PATCH',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(draft)});
      if(!r.ok) throw Error();
      setSaved(await r.json());setOpen(false);
    } catch {setError('Η αποθήκευση απέτυχε. Δοκίμασε ξανά.')}
    finally {setBusy(false)}
  }
  const close=()=>{if(!busy)setOpen(false)};
  return <>
    <Button className={styles.account} title="Επεξεργασία προφίλ" onClick={()=>{setDraft(saved);if(ready)setError('');setOpen(true)}}>
      <Portrait id={saved.avatar}/><span><strong>{saved.nickname || email.split('@')[0]}</strong><small>{email}</small></span>
    </Button>
    <Button aria-label="Αποσύνδεση" title="Αποσύνδεση" className={styles.logoutButton} onClick={logout}><LogOut size={18}/></Button>
    {open && <Modal overlay={styles.overlay} className={styles.panel} onClose={close}>
      <Button className={styles.close} aria-label="Κλείσιμο" onClick={close}><X size={20}/></Button>
      <DialogTitle>Το προφίλ μου</DialogTitle>
      {ready && <ProfileFields value={draft} change={setDraft}/>}
      {error && <p role="alert">{error}</p>}
      {ready ? <Button variant="default" size="default" disabled={busy} onClick={save}>{busy?'Αποθήκευση…':'Αποθήκευση'}</Button> :
        error ? <Button variant="default" size="default" onClick={()=>{setError('');retry(n=>n+1)}}>Νέα προσπάθεια</Button> : 'Φόρτωση…'}
    </Modal>}
  </>;
}
