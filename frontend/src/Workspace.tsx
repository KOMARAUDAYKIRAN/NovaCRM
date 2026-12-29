import React,{useState,useEffect} from 'react'
import Papa from 'papaparse'
import {request, type Row} from './main'

export async function allRows(kind:string,q=''){
  const rows:Row[]=[]
  for(let page=1;;page++){
    const data=await request(kind+'?'+new URLSearchParams({q,page:String(page)}))
    rows.push(...data.items)
    if(rows.length>=data.total || !data.items.length)return rows
  }
}

export function Transfer({kind,q,write,refresh}:{kind:string,q:string,write:boolean,refresh:()=>void}){
  const [message,set]=useState(''),[busy,lock]=useState(false)
  async function perform(action:()=>Promise<void>){
    lock(true);set('')
    try{await action()}catch(e){set(String(e))}finally{lock(false)}
  }
  return <div className="actions">
    <button className="plain" disabled={busy} onClick={()=>perform(async()=>{
      const rows=await allRows(kind,q)
      if(!rows.length)throw Error('No records to export.')
      const csv=Papa.unparse(rows.map(({name,email,company,stage,amount,accountId})=>
        ({name,email,company,stage,amount,accountId})),{escapeFormulae:true})
      const link=document.createElement('a')
      link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
      link.download=kind+'.csv';link.click()
      setTimeout(()=>URL.revokeObjectURL(link.href),1000)
    })}>Export CSV</button>
    {write && <label className="upload">Import CSV<input type="file" accept=".csv" disabled={busy} onChange={e=>{
      const file=e.target.files?.[0];e.target.value=''
      if(file)perform(async()=>{
        if(file.size>1000000)throw Error('Choose a CSV smaller than 1 MB.')
        const data=Papa.parse<Record<string,string>>(await file.text(),{header:true,skipEmptyLines:'greedy'})
        if(data.errors.length || !data.meta.fields?.includes('name') || !data.data.length || data.data.length>500)
          throw Error('Expected a name column and 1–500 valid CSV rows.')
        const rows=data.data.map(r=>({name:r.name,email:r.email,company:r.company,stage:r.stage||null,
          amount:Number(r.amount||0),accountId:r.accountId||null}))
        if(rows.some(r=>!Number.isFinite(r.amount)))throw Error('Invalid amount.')
        if(!confirm('Add '+rows.length+' new '+kind+'? Duplicates will be added. First names: '+rows.slice(0,3).map(r=>r.name).join(', ')))return
        await request(kind+'/import','POST',rows);set('Imported '+rows.length+' records.');refresh()
      })
    }}/></label>}
    <span role="status">{busy?'Working…':message}</span>
  </div>
}

export function History({id,write}:{id?:string,write:boolean}){
  const [events,update]=useState<{id:number,name:string,action:string,at:string}[]>([])
  const [version,bump]=useState(0),[error,warn]=useState('')
  useEffect(()=>{
    let active=true
    request('history'+(id?'?recordId='+id:'')).then(rows=>{if(active)update(rows)})
      .catch(e=>{if(active)warn(e.message)})
    return ()=>{active=false}
  },[id,version])
  return <article>
    {id && write && <form onSubmit={async e=>{
      e.preventDefault()
      const form=e.currentTarget
      try{
        await request('history/'+id,'POST',{text:new FormData(form).get('note')})
        form.reset();warn('');bump(v=>v+1)
      }catch(e){warn(String(e))}
    }}><input name="note" aria-label="Activity note" maxLength={500} placeholder="Log a call, meeting or follow-up" required/><button>Save note</button></form>}
    {error || (!events.length && 'No activity yet.')}
    {events.map(e=><section key={e.id}><div><b>{e.name}</b><div>{e.action}</div></div><small>{new Date(e.at).toLocaleString()}</small></section>)}
  </article>
}

export function Board({rows,write,move}:{rows:Row[],write:boolean,move:(r:Row,s:string)=>void}){
  const stages=['Open','Proposal','Won','Lost']
  return <div className="board">{stages.map(s=>{
    const items=rows.filter(r=>r.stage===s)
    return <div key={s}><h3>{s} · {items.length}</h3>
      <b>₹{items.reduce((n,r)=>n+r.amount,0).toLocaleString('en-IN',{maximumFractionDigits:2})}</b>
      {items.map(r=><article key={r.id}><b>{r.name}</b><small>{r.company}</small>₹{r.amount.toLocaleString('en-IN')}
        {write && <select aria-label={'Move '+r.name} value={s} onChange={e=>move(r,e.target.value)}>
          {stages.map(x=><option key={x}>{x}</option>)}</select>}</article>)}
    </div>
  })}</div>
}
