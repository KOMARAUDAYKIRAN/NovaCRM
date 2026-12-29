import {Workflows,Profile,Notifications} from './Control'
import {Operations,Dataverse} from './Operations'
import {Insights,RecordTools,Team} from "./Insights"
import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'
import {Board,History,Transfer,allRows} from './Workspace'
import { Dashboard, type Bucket } from './Dashboard'

const kinds = ['leads','accounts','contacts','opportunities','tickets']
const stages: Record<string,string[]> = {
  tickets:['New','In progress','Waiting','Resolved'], leads:['New','Contacted','Qualified','Lost'], opportunities:['Open','Proposal','Won','Lost']
}
export type Row = {accountId?:string|null,id?:string,name:string,email:string,company:string,stage:string,amount:number}
export async function request(path:string, method='GET', data?:unknown) {
  const res = await fetch('/api/'+path,{method,headers:{'Content-Type':'application/json','X-Nova':'1'},body:JSON.stringify(data)})
  if (!res.ok) {
    if (res.status===401 && !['login','me'].includes(path)) location.reload()
    throw Error(res.status===409?'Conflict. Unlink contacts before deleting an account, or refresh and retry.':res.status===429?'Too many attempts. Try again in a minute.':
      path==='register'?'Check your password and email, or try signing in.':
      path==='login'?'Sign-in failed. Check your credentials or try again later.':'Request failed. Check the fields and try again.')
  }
  return res.headers.get('content-type')?.includes('json') ? res.json() : null
}
function App(){
  const [profile,view]=useState<string>()
  const [dark,theme]=useState(()=>localStorage.getItem('nova-theme')==='dark')
  useEffect(()=>{
    document.documentElement.dataset.theme=dark?'dark':'light'
    localStorage.setItem('nova-theme',dark?'dark':'light')
  },[dark])
  const [user,setUser]=useState(''), [register,toggle]=useState(false), [error,warn]=useState('')
  const [kind,select]=useState('dashboard'), [q,search]=useState(''), [page,go]=useState(1)
  const [write,allow]=useState(false),[accounts,link]=useState<Row[]>([])
  const [timeline,inspect]=useState<Row>()
  const [member,identify]=useState('')
  function session(x:{email:string,canEdit:boolean,memberId:string}){identify(x.memberId);allow(x.canEdit);setUser(x.email)}
  const [summary,setSummary]=useState<Bucket[]>()
  const [result,show]=useState<{total:number,items:Row[]}>(), [version,refresh]=useState(0)
  const [draft,edit]=useState<Row>(), [busy,lock]=useState(false)
  useEffect(()=>{ request('me').then(session).catch(()=>{}) },[])
  useEffect(()=>{
    if(!user) return
    let current=true
    show(undefined)
    setSummary(undefined)
    if(['activity','team','insights','reports','dataverse','workflows'].includes(kind))return
    if(kind==='contacts')allRows('accounts').then(a=>{if(current)link(a)}).catch(e=>{if(current)warn(e.message)})
    if(kind==='pipeline'){
      allRows('opportunities').then(items=>{if(current)show({items,total:items.length})}).catch(e=>{if(current)warn(e.message)})
      return ()=>{current=false}
    }
    if(kind==='dashboard'){
      request('dashboard/summary').then(data=>{if(current)setSummary(data)}).catch(e=>{if(current)warn(e.message)})
      return ()=>{current=false}
    }
    request(kind+'?'+new URLSearchParams({q,page:String(page)})).then(x=>{
      if(current) {if(page>1 && !x.items.length) go(1); else show(x)}
    }).catch(e=>{if(current)warn(e.message)})
    return ()=>{current=false}
  },[user,kind,q,page,version])
  async function run(fn:()=>Promise<void>){
    if(busy)return
    lock(true);warn('')
    try{await fn()}catch(e){warn(String(e))}finally{lock(false)}
  }
  function openModule(k:string){
    view(undefined);inspect(undefined);select(k);search('');go(1);edit(undefined);warn('');show(undefined);setSummary(undefined);refresh(v=>v+1)
  }
  function convert(r:Row){
    const raw=prompt('Move '+r.name+' from leads to open opportunities? Enter its INR value to confirm.','0')
    if(raw===null)return
    if(!/^\d+(\.\d{1,2})?$/.test(raw.trim()) || Number(raw)>1000000000){
      warn('Enter a value from 0 to 1,000,000,000 with up to two decimal places.');return
    }
    run(async()=>{
      await request('leads/'+r.id+'/convert','POST',{amount:Number(raw)})
      openModule('opportunities')
    })
  }
  const alert=error && <p role="alert">{error}</p>
  if(!user)return <main className="login"><h1>✦ NovaCRM</h1>
    <form onSubmit={e=>{
      e.preventDefault()
      const data=Object.fromEntries(new FormData(e.currentTarget))
      run(async()=>{
        if(register){await request('register','POST',data);toggle(false)}
        await request('login','POST',data);session(await request('me'))
      })
    }}>
      <h2>{register?'Create an account':'Sign in'}</h2>
      <label>Email<input name="email" required type="email"/></label>
      <label>Password<input name="password" required type="password" minLength={12}/></label>
      {register && <small>Use 12–256 characters with uppercase, lowercase, a number and a symbol.</small>}
      {alert}<button disabled={busy}>{register?'Register':'Sign in'}</button>
      <button type="button" className="plain" onClick={()=>{toggle(!register);warn('')}}>{register?'Back to sign in':'Create account'}</button>
    </form></main>
  return <main className="shell">
    <header><strong>✦ NovaCRM</strong><span>{user} · {write?'Editor':'Viewer'}</span>
      <Notifications member={member} version={version} open={(k,name)=>{openModule(k);search(name)}}/>
      <button className="plain" onClick={()=>theme(!dark)}>{dark?'Light mode':'Dark mode'}</button>
      <button className="plain" onClick={()=>run(async()=>{await request('logout','POST');location.reload()})}>Sign out</button></header>
    <nav><strong>✦ NovaCRM</strong>{['dashboard',...kinds,'pipeline','activity','insights','team','reports','dataverse','workflows'].map(k=><button key={k} aria-current={kind===k?'page':undefined} className={kind===k?'':'plain'} disabled={busy} onClick={()=>openModule(k)}>{k}</button>)}</nav>
    {alert}
    {profile ? <Profile id={profile} close={()=>view(undefined)} write={write}/> :
    kind==='workflows' ? <Workflows write={write} changed={()=>refresh(v=>v+1)}/> :
    kind==='reports' ? <Operations open={(k,name)=>{openModule(k);search(name)}}/> :
    kind==='dataverse' ? <Dataverse/> : kind==='insights' ? <Insights/> : kind==='team' ? <Team member={member} write={write}/> : kind==='activity' ? <><h1>Recent activity</h1><History write={write}/></> :
    kind==='pipeline' ? <><h1>Sales pipeline</h1>{result && <Board rows={result.items} write={write && !busy} move={(r,stage)=>run(async()=>{
      await request('opportunities/'+r.id,'PUT',{...r,stage})
      refresh(v=>v+1)
    })}/>}</> :
    kind==='dashboard' ? (summary ? <Dashboard rows={summary} open={openModule}/> : !error && <p>Loading overview…</p>) : <>
    <section><h1>{kind} <small>{result?.total}</small></h1>
    {write && <button onClick={()=>{inspect(undefined);edit({name:'',company:'',email:'',stage:stages[kind]?.[0]||'',amount:0})}}>+ Add record</button>}</section>
    <Transfer key={kind} kind={kind} q={q} write={write} refresh={()=>{search('');go(1);refresh(v=>v+1)}}/>
    {timeline && <><section><h2>{timeline.name}</h2><button onClick={()=>inspect(undefined)}>Close</button></section>
      <RecordTools key={'tools'+timeline.id} row={timeline} write={write}/><History key={timeline.id} id={timeline.id} write={write}/></>}
    {draft && <form key={draft.id||'new'} onSubmit={e=>{
      e.preventDefault()
      const data=Object.fromEntries(new FormData(e.currentTarget))
      run(async()=>{
        await request(kind+(draft.id?'/'+draft.id:''),draft.id?'PUT':'POST',{...data,accountId:data.accountId||null,amount:Number(data.amount||0)})
        edit(undefined);search('');go(1);refresh(v=>v+1)
      })
    }}>
      <h2>{draft.id?'Edit record':'New record'}</h2>
      <label>{kind==='tickets'?'Subject':'Name'}<input name="name"  required maxLength={120} defaultValue={draft.name}/></label>
      {kind==='contacts' && <label>Linked account<select key={accounts.length} name="accountId" defaultValue={draft.accountId||''}>
        <option value="">Unlinked</option>{accounts.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}
      </select></label>}
      <label>Company<input name="company" maxLength={120} defaultValue={draft.company}/></label>
      <label>Email<input type="email" name="email" maxLength={254} defaultValue={draft.email}/></label>
      {stages[kind] && <label>Stage<select aria-label="Stage" name="stage" defaultValue={draft.stage}>{stages[kind].map(s=><option key={s}>{s}</option>)}</select></label>}
      {kind==='opportunities' && <label>Value (INR)<input type="number" min="0" step=".01" name="amount" defaultValue={draft.amount}/></label>}
      <section><button disabled={busy}>Save record</button><button type="button" className="plain" onClick={()=>edit(undefined)}>Cancel</button></section>
    </form>}
    <input type="search" aria-label="Search records" placeholder="Search name, company or email" value={q} onChange={e=>{search(e.target.value);go(1)}}/>
    <article>{!result ? (error?'Unable to load records':'Loading…') : !result.items.length ? (q?'No matching records':'No records yet. Add your first record above.') :
      result.items.map(r=><section key={r.id}>
        <div><b>{r.name}</b><small>{[accounts.find(a=>a.id===r.accountId)?.name,r.company,r.email].filter(Boolean).join(' · ')}</small></div>
        {r.stage && <em>{r.stage}</em>}{kind==='opportunities' && <b>₹{r.amount.toLocaleString('en-IN')}</b>}
        {['contacts','accounts'].includes(kind) && <button onClick={()=>{view(r.id);window.scrollTo(0,0)}}>Profile</button>}
        <button className="plain" onClick={()=>{edit(undefined);inspect(r);window.scrollTo(0,0)}}>History</button>
        {write && <>{kind==='leads' && r.stage==='Qualified' && <button disabled={busy} onClick={()=>convert(r)}>Convert</button>}
        <button className="plain" onClick={()=>{inspect(undefined);edit(r);window.scrollTo(0,0)}}>Edit</button>
        <button className="danger" disabled={busy} onClick={()=>{if(confirm('Delete '+r.name+'?'))run(async()=>{
          await request(kind+'/'+r.id,'DELETE');inspect(undefined);edit(undefined);refresh(v=>v+1)
        })}}>Delete</button></>}
      </section>)}</article>
    {result && result.total>25 && <section><button disabled={page===1} onClick={()=>go(page-1)}>Previous</button>{page}<button disabled={page*25>=result.total} onClick={()=>go(page+1)}>Next</button></section>}
    </>}
  </main>
}
createRoot(document.getElementById('root')!).render(<App/>)
