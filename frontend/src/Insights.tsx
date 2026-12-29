import React,{useEffect,useState} from 'react'
import {request,type Row} from './main'

type Lead = Row & {score:number,days:number,next:string}
type Report = {leads:Lead[],duplicates:{email:string,matches:(Row & {kind:string})[]}[],stale:number,ai:boolean}
type Permission = {member:string,comment:boolean}

export function Insights(){
  const [report,set]=useState<Report>(),[error,warn]=useState('')
  useEffect(()=>{request('insights').then(set).catch(e=>warn(e.message))},[])
  if(!report)return <p>{error||'Loading insights…'}</p>
  return <>
    <h1>Sales insights</h1>
    <div className="metrics">{[['Active leads',report.leads.length],['Unchanged for 14+ days',report.stale],
      ['Possible duplicate groups',report.duplicates.length]].map(([label,n])=>
      <article key={label}>{label}<strong>{n}</strong></article>)}</div>
    <article><h2>Follow-up priorities</h2>
      <small>Rule score out of 100 · Stage up to 60, email 20, company 10, edited this week 10</small>
      {!report.leads.length && <p>Add a lead to see suggestions.</p>}
      {report.leads.map(l=><section key={l.id}>
        <div><b>{l.name}</b> · {l.stage}<small>{l.company} · Edited {l.days} days ago</small>{l.next}</div>
        <em>{l.score}/100</em>
      </section>)}
    </article>
    <article><h2>Matching email addresses</h2>
      {!report.duplicates.length && 'No matching emails across leads and contacts.'}
      {report.duplicates.map(g=><section key={g.email}><b>{g.email}</b>
        <div>{g.matches.map(r=><div key={r.id}>{r.name} · {r.kind} · {r.id?.slice(0,8)}</div>)}</div>
      </section>)}
    </article>
  </>
}

export function RecordTools({row,write}:{row:Row,write:boolean}){
  const [grants,set]=useState<Permission[]>([]),[status,tell]=useState(''),[advice,answer]=useState('')
  const [ai,enable]=useState(false)
  const path='shares/'+row.id
  async function reload(){set(await request(path))}
  useEffect(()=>{
    reload().catch(e=>tell(e.message))
    if(write)request('me').then(x=>enable(x.ai)).catch(e=>tell(e.message))
  },[path,write])
  async function change(member:string,comment?:boolean){
    if(!/^[a-f0-9-]{36}$/i.test(member)){tell('Enter a valid member ID.');return}
    try{
      const target=path+'/'+member
      if(comment===undefined)await request(target,'DELETE')
      else await request(target+'?comment='+comment,'PUT')
      await reload();tell('Sharing updated.')
    }catch{tell('Unable to update sharing. Check the member ID.')}
  }
  return <article>
    <h3>Record summary</h3>
    <p>{[row.name,row.company,row.stage,row.email?'Email on file':'No email on file'].filter(Boolean).join(' · ')}</p>
    {ai && <button onClick={async()=>{
      if(!confirm('Send record type, stage, company and email presence flags, and days since edit to the configured AI service?'))return
      answer('Generating…')
      try{answer((await request('advice/'+row.id,'POST')).advice)}
      catch{answer('AI unavailable. Use the record summary above.')}
    }}>Get AI assessment</button>}
    {advice && <p role="status">{advice}</p>}
    {write && <details><summary>Share record ({grants.length})</summary>
      <p>Shares current and future record fields including email and deal value. Private notes stay hidden. Conversion ends sharing.</p>
      <form onSubmit={e=>{
        e.preventDefault()
        const data=new FormData(e.currentTarget)
        change(String(data.get('member')).trim(),data.has('comment'))
      }}>
        <label>Member ID<input name="member" required/></label>
        <label><input type="checkbox" name="comment" style={{width:'auto'}}/> Allow comments</label>
        <button>Grant or update access</button>
      </form>
      {grants.map(g=><section key={g.member}><span>{g.member} · {g.comment?'Comment':'Read only'}</span>
        <button className="danger" onClick={()=>change(g.member)}>Revoke</button></section>)}
      <p role="status">{status}</p>
    </details>}
  </article>
}

export function Team({member,write}:{member:string,write:boolean}){
  const [rows,set]=useState<(Row & {kind:string,comment:boolean})[]>([]),[status,tell]=useState('')
  useEffect(()=>{request('shared').then(set).catch(e=>tell(e.message))},[])
  return <><h1>Shared with me</h1>
    <article>Your member ID · <code>{member}</code>
      <p>Give this ID to a teammate. They can open a record’s History and choose Share record.</p>
      <p role="status">{status}</p></article>
    {rows.map(r=><article key={r.id}>
      <b>{r.name}</b> · {r.kind}
      <p>{[r.company,r.email,r.stage,r.kind==='opportunities'?'₹'+r.amount:null].filter(Boolean).join(' · ')}</p>
      {write && r.comment && <form onSubmit={async e=>{
        e.preventDefault()
        const form=e.currentTarget
        try{await request('shared/'+r.id+'/comment','POST',{text:new FormData(form).get('message')})
          form.reset();tell('Comment added to the owner’s history.')}
        catch{tell('Could not send comment. Refresh to check access.')}
      }}><input name="message" aria-label="Comment" required maxLength={500}/><button>Send comment</button></form>}
    </article>)}
  </>
}
