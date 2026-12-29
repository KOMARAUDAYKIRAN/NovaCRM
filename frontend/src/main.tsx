import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'

const kinds = ['leads','accounts','contacts','opportunities']
const stages: Record<string,string[]> = {
  leads:['New','Contacted','Qualified','Lost'], opportunities:['Open','Proposal','Won','Lost']
}
type Row = {id?:string,name:string,email:string,company:string,stage:string,amount:number}
async function request(path:string, method='GET', data?:unknown) {
  const res = await fetch('/api/'+path,{method,headers:{'Content-Type':'application/json','X-Nova':'1'},body:JSON.stringify(data)})
  if (!res.ok) {
    if (res.status===401 && !['login','me'].includes(path)) location.reload()
    throw Error(res.status===429?'Too many attempts. Try again in a minute.':
      path==='register'?'Check your password and email, or try signing in.':
      path==='login'?'Sign-in failed. Check your credentials or try again later.':'Request failed. Check the fields and try again.')
  }
  return res.headers.get('content-type')?.includes('json') ? res.json() : null
}
function App(){
  const [user,setUser]=useState(''), [register,toggle]=useState(false), [error,warn]=useState('')
  const [kind,select]=useState('leads'), [q,search]=useState(''), [page,go]=useState(1)
  const [result,show]=useState<{total:number,items:Row[]}>(), [version,refresh]=useState(0)
  const [draft,edit]=useState<Row>(), [busy,lock]=useState(false)
  useEffect(()=>{ request('me').then(x=>setUser(x.email)).catch(()=>{}) },[])
  useEffect(()=>{
    if(!user) return
    let current=true
    show(undefined)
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
  const alert=error && <p role="alert">{error}</p>
  if(!user)return <main className="login"><h1>✦ NovaCRM</h1>
    <form onSubmit={e=>{
      e.preventDefault()
      const data=Object.fromEntries(new FormData(e.currentTarget))
      run(async()=>{
        if(register){await request('register','POST',data);toggle(false)}
        await request('login','POST',data);setUser(String(data.email))
      })
    }}>
      <h2>{register?'Create an account':'Sign in'}</h2>
      <label>Email<input name="email" required type="email"/></label>
      <label>Password<input name="password" required type="password" minLength={12}/></label>
      {register && <small>Use 12–256 characters with uppercase, lowercase, a number and a symbol.</small>}
      {alert}<button disabled={busy}>{register?'Register':'Sign in'}</button>
      <button type="button" className="plain" onClick={()=>{toggle(!register);warn('')}}>{register?'Back to sign in':'Create account'}</button>
    </form></main>
  return <main>
    <header><strong>✦ NovaCRM</strong><span>{user}</span><button className="plain" onClick={()=>run(async()=>{await request('logout','POST');location.reload()})}>Sign out</button></header>
    <nav>{kinds.map(k=><button key={k} className={kind===k?'':'plain'} onClick={()=>{select(k);search('');go(1);edit(undefined);warn('')}}>{k}</button>)}</nav>
    <section><h1>{kind} <small>{result?.total}</small></h1>
    <button onClick={()=>edit({name:'',company:'',email:'',stage:stages[kind]?.[0]||'',amount:0})}>+ Add record</button></section>
    {alert}
    {draft && <form key={draft.id||'new'} onSubmit={e=>{
      e.preventDefault()
      const data=Object.fromEntries(new FormData(e.currentTarget))
      run(async()=>{
        await request(kind+(draft.id?'/'+draft.id:''),draft.id?'PUT':'POST',{...data,amount:Number(data.amount||0)})
        edit(undefined);search('');go(1);refresh(v=>v+1)
      })
    }}>
      <h2>{draft.id?'Edit record':'New record'}</h2>
      <label>Name<input name="name" required maxLength={120} defaultValue={draft.name}/></label>
      <label>Company<input name="company" maxLength={120} defaultValue={draft.company}/></label>
      <label>Email<input type="email" name="email" maxLength={254} defaultValue={draft.email}/></label>
      {stages[kind] && <label>Stage<select name="stage" defaultValue={draft.stage}>{stages[kind].map(s=><option key={s}>{s}</option>)}</select></label>}
      {kind==='opportunities' && <label>Value (INR)<input type="number" min="0" step=".01" name="amount" defaultValue={draft.amount}/></label>}
      <section><button disabled={busy}>Save record</button><button type="button" className="plain" onClick={()=>edit(undefined)}>Cancel</button></section>
    </form>}
    <input type="search" aria-label="Search records" placeholder="Search name, company or email" value={q} onChange={e=>{search(e.target.value);go(1)}}/>
    <article>{!result ? (error?'Unable to load records':'Loading…') : !result.items.length ? (q?'No matching records':'No records yet. Add your first record above.') :
      result.items.map(r=><section key={r.id}>
        <div><b>{r.name}</b><small>{[r.company,r.email].filter(Boolean).join(' · ')}</small></div>
        {r.stage && <em>{r.stage}</em>}{kind==='opportunities' && <b>₹{r.amount.toLocaleString('en-IN')}</b>}
        <button className="plain" onClick={()=>edit(r)}>Edit</button>
        <button className="danger" disabled={busy} onClick={()=>{if(confirm('Delete '+r.name+'?'))run(async()=>{
          await request(kind+'/'+r.id,'DELETE');edit(undefined);refresh(v=>v+1)
        })}}>Delete</button>
      </section>)}</article>
    {result && result.total>25 && <section><button disabled={page===1} onClick={()=>go(page-1)}>Previous</button>{page}<button disabled={page*25>=result.total} onClick={()=>go(page+1)}>Next</button></section>}
  </main>
}
createRoot(document.getElementById('root')!).render(<App/>)
