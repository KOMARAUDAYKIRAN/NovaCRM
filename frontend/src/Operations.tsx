import React,{useEffect,useState} from 'react'
import {request} from './main'
import Papa from 'papaparse'

type Ops={
  queue:{id:string,name:string,action:string,kind:string,due:string,overdue:boolean}[],
  report:{kind:string,stage:string|null,count:number,total:number}[]
}
export function Operations({open}:{open:(kind:string,name:string)=>void}){
  const [days,range]=useState('30'), [data,set]=useState<Ops>(), [error,warn]=useState('')
  useEffect(()=>{
    let live=true
    set(undefined);warn('')
    request('operations?days='+days).then(x=>{if(live)set(x)}).catch(e=>{if(live)warn(e.message)})
    return ()=>{live=false}
  },[days])
  function download(){
    if(!data)return
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([Papa.unparse(data.report)],{type:'text/csv'}))
    link.download='summary-'+days+'d.csv';link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1000)
  }
  return <>
    <h1>Work queue</h1>
    {error && <p role="alert">{error}</p>}
    {data && <article>
      <b>{data.queue.length} pending · {data.queue.filter(x=>x.overdue).length} overdue</b>
      {data.queue.map(x=><section key={x.id}>
        <div><b>{x.name}</b><small>{x.action}</small></div>
        <span className={x.overdue?'late':''}>Due {new Date(x.due).toLocaleString()}</span>
        <button onClick={()=>open(x.kind,x.name)}>View {x.kind}</button>
      </section>)}
    </article>}
    <section><h2>Records last updated</h2>
      <label>Period<select value={days} onChange={e=>range(e.target.value)}>
        {[7,30,90,365].map(n=><option value={n} key={n}>Last {n} days</option>)}</select></label>
      <button disabled={!data?.report.length} onClick={download}>Download report</button>
    </section>
    {data && <article>
      {!data.report.length && 'No changes in this period.'}
      {data.report.map(r=><section key={r.kind+r.stage}>
        <div>{r.kind} · {r.stage||'All'}</div><b>{r.count} records</b>
        {r.kind==='opportunities' && <span>₹{r.total.toLocaleString('en-IN')}</span>}
      </section>)}
    </article>}
  </>
}

export function Dataverse(){
  const [rows,set]=useState<{name:string,email:string|null}[]>(),[message,tell]=useState(''),[busy,lock]=useState(false)
  async function load(kind:string){
    lock(true);set(undefined);tell('Loading…')
    try{set(await request('dataverse/'+kind));tell('Preview · '+kind)}
    catch{tell('Preview unavailable. Check member access, connection settings and table permissions.')}
    finally{lock(false)}
  }
  return <><h1>Dynamics 365</h1><article>
    <h2>Dataverse preview</h2>
    <p>Read up to 25 records from the configured environment. No records are saved to NovaCRM.</p>
    <div className="actions">{['accounts','contacts','leads'].map(k=>
      <button disabled={busy} key={k} onClick={()=>load(k)}>Preview {k}</button>)}</div>
    <p role="status">{message}</p>
    {rows?.length===0 && 'No records found.'}
    {rows?.map((r,i)=><section key={i}><b>{r.name}</b><span>{r.email}</span></section>)}
  </article></>
}
