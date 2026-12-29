import React from 'react'

export type Bucket = { kind:string, stage:string|null, count:number, amount:number }
const money = new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2})

export function Dashboard({rows,open}:{rows:Bucket[],open:(kind:string)=>void}){
  const [amount,mode]=React.useState(false)
  const [selected,pick]=React.useState('Open')
  const count = (kind:string,stage?:string) => rows
    .filter(r=>r.kind===kind && (!stage || r.stage===stage))
    .reduce((n,r)=>n+r.count,0)
  const deals = rows.filter(r=>r.kind==='opportunities')
  const won=count("opportunities","Won"),closed=won+count("opportunities","Lost")
  const value = (...stages:string[])=>money.format(deals
    .filter(r=>stages.includes(r.stage||'')).reduce((n,r)=>n+r.amount,0))
  const qualified = count('leads','Qualified')
  return <>
    <section className="overview"><div><small>WORKSPACE</small><h1>Sales overview</h1></div>
      <button onClick={()=>open('reports')}>Open work queue →</button></section>
    <div className="metrics">
      {['leads','accounts','contacts','opportunities'].map(k=>
        <button key={k} onClick={()=>open(k)}>{k}<strong>{count(k)}</strong></button>)}
    </div>
    <div className="overviewGrid"><article>
      <section><div>Open pipeline<strong>{value('Open','Proposal')}</strong></div>
        <div>Won revenue<strong>{value('Won')}</strong></div></section>
      <p>Win rate · {closed ? (100*won/closed).toFixed(1)+"%" : "No closed deals"} · {won} won of {closed} closed</p>
      <h2>Opportunities by stage</h2>
      <div className="actions">{['Deals','Value'].map((label,i)=>
        <button key={label} aria-pressed={amount===Boolean(i)} className={amount===Boolean(i)?'':'plain'} onClick={()=>mode(Boolean(i))}>{label}</button>)}</div>
      {['Open','Proposal','Won','Lost'].map(s=>{
        const total=deals.reduce((n,r)=>n+(amount?r.amount:r.count),0)
        const metric=deals.filter(r=>r.stage===s).reduce((n,r)=>n+(amount?r.amount:r.count),0)
        return <button className="bar" key={s} aria-pressed={selected===s} onClick={()=>pick(s)}>
          <span>{s}</span><span className="track"><i style={{width:(total?100*metric/total:0)+'%'}}/></span>
          <b>{amount?money.format(metric):metric}</b>
        </button>
      })}
      <p aria-live="polite">{selected} · {count('opportunities',selected)} deals · {value(selected)}</p>
    </article>
    <article className="support">
      <small>SUPPORT</small><h2>Active tickets</h2>
      <strong>{count('tickets')-count('tickets','Resolved')}</strong>
      {['New','In progress','Waiting','Resolved'].map(s=><section key={s}><span>{s}</span><b>{count('tickets',s)}</b></section>)}
      <button onClick={()=>open('tickets')}>View tickets</button>
    </article></div>
    <section><b>Qualified leads ready to convert · {qualified}</b>
      <button onClick={()=>open('leads')}>View leads</button></section>
  </>
}
