import React from 'react'

export type Bucket = { kind:string, stage:string|null, count:number, amount:number }
const money = new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2})

export function Dashboard({rows,open}:{rows:Bucket[],open:(kind:string)=>void}){
  const count = (kind:string,stage?:string) => rows
    .filter(r=>r.kind===kind && (!stage || r.stage===stage))
    .reduce((n,r)=>n+r.count,0)
  const deals = rows.filter(r=>r.kind==='opportunities')
  const won=count("opportunities","Won"),closed=won+count("opportunities","Lost")
  const value = (...stages:string[])=>money.format(deals
    .filter(r=>stages.includes(r.stage||'')).reduce((n,r)=>n+r.amount,0))
  const qualified = count('leads','Qualified')
  return <>
    <h1>Sales overview</h1>
    <div className="metrics">
      {['leads','accounts','contacts','opportunities'].map(k=>
        <button key={k} onClick={()=>open(k)}>{k}<strong>{count(k)}</strong></button>)}
    </div>
    <article>
      <section><div>Open pipeline<strong>{value('Open','Proposal')}</strong></div>
        <div>Won revenue<strong>{value('Won')}</strong></div></section>
      <p>Win rate · {closed ? (100*won/closed).toFixed(1)+"%" : "No closed deals"} · {won} won of {closed} closed</p>
      <h2>Opportunities by stage</h2>
      {['Open','Proposal','Won','Lost'].map(s=>{
        const n=count('opportunities',s)
        return <div className="breakdown" key={s}>
          <span>{s} ({n})</span>
          <progress aria-label={s} max={count('opportunities')||1} value={n}/>
          <b>{value(s)}</b>
        </div>
      })}
    </article>
    <section><b>Qualified leads ready to convert · {qualified}</b>
      <button onClick={()=>open('leads')}>View leads</button></section>
  </>
}
