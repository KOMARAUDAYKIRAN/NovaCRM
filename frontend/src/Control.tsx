import React,{useState,useEffect} from 'react'
import {request,type Row} from './main'
import {History} from './Workspace'

type Rule={stage:string,hours:number,enabled:boolean}
type Item={id:string,kind:string,name:string,action:string,due:string,overdue:boolean}
type ProfileData={person:Row & {updated:string,kind:string},links:(Row & {kind:string})[]}

export function Workflows({write,changed}:{write:boolean,changed:()=>void}){
  const [rules,set]=useState<Rule[]>([]),[status,tell]=useState('')
  useEffect(()=>{request('workflows').then(set).catch(e=>tell(e.message))},[])
  return <><h1>Workflow rules</h1>
    <p>Set review deadlines from the last record edit. Pausing a rule removes its items from the queue and notifications.</p>
    <p role="status">{status}</p>
    {rules.map(r=><form key={r.stage} className="rule" onSubmit={async e=>{
      e.preventDefault()
      const data=new FormData(e.currentTarget)
      const next={stage:r.stage,hours:Number(data.get('hours')),enabled:data.has('enabled')}
      try{
        await request('workflows','PUT',next)
        set(old=>old.map(x=>x.stage===r.stage?next:x));tell(r.stage+' rule saved');changed()
      }catch(e){tell(String(e))}
    }}>
      <b>{r.stage==='Qualified'?'Lead':r.stage==='Proposal'?'Deal':'Ticket'} · {r.stage}</b>
      <label>Hours<input type="number" required name="hours" min="1" max="8760" defaultValue={r.hours} disabled={!write}/></label>
      <label><input type="checkbox" name="enabled" disabled={!write} defaultChecked={r.enabled}/> Enabled</label>
      {write && <button>Save rule</button>}
    </form>)}</>
}

export function Notifications({member,version,open}:{member:string,version:number,open:(k:string,name:string)=>void}){
  const [items,set]=useState<Item[]>([]),[expanded,toggle]=useState(false),[error,warn]=useState(false)
  const key='nova-seen-'+member
  const [seen,mark]=useState<string[]>(()=>JSON.parse(localStorage.getItem(key)||'[]'))
  const token=(x:Item)=>x.id+x.due+String(x.overdue)
  useEffect(()=>{
    let active=true
    const load=()=>request('operations').then(x=>{if(active){set(x.queue);warn(false)}}).catch(()=>{if(active)warn(true)})
    load()
    const timer=setInterval(load,60000)
    return ()=>{active=false;clearInterval(timer)}
  },[version,expanded])
  const count=items.filter(x=>!seen.includes(token(x))).length
  return <div className="bell">
    <button className="plain" aria-expanded={expanded} onClick={()=>toggle(!expanded)}>Notifications · {count}</button>
    {expanded && <article className="inbox">
      <section><b>Pending reviews</b><button disabled={!count} onClick={()=>{
        const ids=items.map(token);localStorage.setItem(key,JSON.stringify(ids));mark(ids)
      }}>Mark all read</button></section>
      {error?'Unable to refresh queue':!items.length?'No pending reviews':items.map(i=>
        <button key={i.id} className="notice" onClick={()=>{toggle(false);open(i.kind,i.name)}}>
          <b>{seen.includes(token(i))?'':'● '}{i.name}</b>
          <small>{i.action} · {i.overdue?'Overdue':'Due'} {new Date(i.due).toLocaleString()}</small>
        </button>)}
    </article>}
  </div>
}

export function Profile({id,close,write}:{id:string,close:()=>void,write:boolean}){
  const [target,go]=useState(id),[profile,set]=useState<ProfileData>(),[error,warn]=useState('')
  useEffect(()=>{
    let active=true
    set(undefined);warn('')
    request('profile/'+target).then(x=>{if(active)set(x)}).catch(e=>{if(active)warn(e.message)})
    return ()=>{active=false}
  },[target])
  const r=profile?.person
  return <><button className="plain" onClick={close}>← Back to list</button>
    {r && profile ? <>
      <section className="overview"><div><small>{r.kind.toUpperCase()}</small><h1>{r.name}</h1></div>
        <span>Updated {new Date(r.updated).toLocaleDateString()}</span></section>
      <article><b>{r.company || 'No company recorded'}</b><p>{r.email || 'No email recorded'}</p>
        <h2>{r.kind==='contacts'?'Linked account':'Linked contacts'}</h2>
        {!profile.links.length && 'No links yet'}
        {profile.links.map(x=><section key={x.id}><button className="plain" onClick={()=>go(x.id!)}>{x.name}</button>{x.email}</section>)}
      </article>
      <h2>Activity timeline</h2><History key={target} id={target} write={write}/>
    </>:<p>{error||'Loading profile…'}</p>}
  </>
}
