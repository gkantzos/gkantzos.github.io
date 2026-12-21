import { useEffect, useState } from 'react';
import { useAuth } from '../../Context/AuthContext';
import { API_BASE } from '../../backend';
import { Button, Input } from '../ui';
import { NewPassword, passwordIssue } from '../Auth/NewPassword';
import { initial, Details, ProfileFields } from './Profile';
import s from './LoginButton.module.css';

export const profileUrl = API_BASE + '/api/auth/profile';

async function patch(url:string, token:string, body:object) {
  const response = await fetch(url,{method:'PATCH', headers:{
    Authorization:'Bearer '+token,'Content-Type':'application/json'
  }, body:JSON.stringify(body)});
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Η αποθήκευση απέτυχε.');
  return data;
}

export function ProfileEditor({token,details,done,skip}:{
  token:string; details:Details; done:()=>void; skip?:()=>void;
}) {
  const [draft,setDraft] = useState(details);
  const [password,setPassword] = useState('');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [saved,setSaved] = useState(false);
  async function save(){
    setBusy(true);setError('');setSaved(false);
    try {
      const updated = await patch(profileUrl, token, {...draft,currentPassword:password});
      setDraft(updated);setSaved(true);done();
    } catch(e) {setError(e instanceof Error ? e.message : 'Η αποθήκευση απέτυχε.')}
    finally {setPassword('');setBusy(false)}
  }
  return <form className={s.editor} onSubmit={e=>{e.preventDefault();if(password && !busy)void save()}}>
    <fieldset disabled={busy}>
      <ProfileFields value={draft} change={d=>{setDraft(d);setSaved(false)}}/>
      <Input type="password" autoComplete="current-password" placeholder="Τρέχων κωδικός" required
        value={password} onChange={e=>{setPassword(e.target.value);setError('');setSaved(false)}}/>
      {error && <p role="alert">{error}</p>}
      {saved && <p role="status">Οι αλλαγές αποθηκεύτηκαν.</p>}
      <Button variant="default" size="default" disabled={!password || busy}>{busy?'Αποθήκευση…':'Αποθήκευση προφίλ'}</Button>
      {skip && <Button type="button" className={s.skip} onClick={skip}>Συμπλήρωση αργότερα</Button>}
    </fieldset>
  </form>;
}

function PasswordEditor({token}:{token:string}) {
  const {login} = useAuth();
  const [old,setOld] = useState('');
  const [next,setNext] = useState('');
  const [repeat,setRepeat] = useState('');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [saved,setSaved] = useState(false);
  const disabled = busy || !old || !!passwordIssue(next) || next !== repeat;
  async function save(){
    if(disabled)return;
    setBusy(true);
    try {
      const data = await patch(API_BASE+'/api/auth/password',token,{currentPassword:old,newPassword:next});
      setOld('');setNext('');setRepeat('');setSaved(true);
      login(data.email,data.token);
    } catch(e){setError(e instanceof Error ? e.message : 'Η αλλαγή απέτυχε.')}
    finally {setBusy(false)}
  }
  return <form className={s.editor} onChange={()=>{setSaved(false);setError('')}} onSubmit={e=>{e.preventDefault();void save()}}>
    <fieldset disabled={busy}>
      <Input type="password" autoComplete="current-password" placeholder="Παλαιός κωδικός" value={old} onChange={e=>setOld(e.target.value)}/>
      <NewPassword value={next} repeat={repeat} change={setNext} confirm={setRepeat}/>
      {error && <p role="alert">{error}</p>}
      {saved && <p role="status">Ο κωδικός άλλαξε. Οι άλλες συσκευές αποσυνδέθηκαν.</p>}
      <Button variant="default" size="default" disabled={disabled}>Αλλαγή κωδικού</Button>
    </fieldset>
  </form>;
}

export default function AccountPage(){
  const {user,token} = useAuth();
  const [profile,setProfile] = useState<(Details & {hasPassword:boolean;owner:string}) | null>(null);
  const [error,setError] = useState(false);
  const [attempt,retry] = useState(0);
  const email=user?.email;
  useEffect(()=>{
    if(!token || !email)return;
    const controller=new AbortController();
    setError(false);
    fetch(profileUrl,{headers:{Authorization:'Bearer '+token},signal:controller.signal})
      .then(async r=>{
        if(!r.ok)throw Error();
        const data=await r.json();
        if(!controller.signal.aborted)setProfile({...initial,...data,owner:email});
      }).catch(()=>{if(!controller.signal.aborted)setError(true)});
    return ()=>controller.abort();
  },[token,email,attempt]);
  const details = profile && {firstName:profile.firstName,lastName:profile.lastName,nickname:profile.nickname,avatar:profile.avatar};
  return <main className={s.accountPage}>
    <h1>Ο λογαριασμός μου</h1>
    {!token || !email ? <p>Συνδέσου για να δεις τον λογαριασμό σου.</p> :
      error ? <Button variant="outline" size="default" onClick={()=>retry(i=>i+1)}>Δεν φορτώθηκε το προφίλ. Νέα προσπάθεια</Button> :
      !profile || profile.owner!==email || !details ? <p>Φόρτωση…</p> :
      !profile.hasPassword ? <p>Για να επεξεργαστείς τα στοιχεία σου, αποσυνδέσου και επίλεξε «Ξέχασα τον κωδικό» για να ορίσεις κωδικό MovieTime με το email σου. Μη χρησιμοποιήσεις τον κωδικό του Google ή του GitHub.</p> :
      <div className={s.panels} key={email}>
        <section><h2>Προφίλ</h2><p>{email}</p>
          <ProfileEditor details={details} token={token} done={()=>window.dispatchEvent(new Event('mt-profile'))}/>
        </section>
        <section><h2>Ασφάλεια</h2><p>Για την αλλαγή χρειάζεσαι τον παλιό σου κωδικό.</p>
          <PasswordEditor token={token}/>
        </section>
      </div>}
  </main>;
}
