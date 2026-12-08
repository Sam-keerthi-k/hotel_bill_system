import React,{useState,useEffect,useCallback,createContext,useContext,useRef} from 'react';
import {Routes,Route,Navigate,NavLink,useNavigate} from 'react-router-dom';
import {LayoutDashboard,Receipt,UtensilsCrossed,History,Settings,LogOut,Menu as MenuIcon,Plus,Minus,Trash2,Pencil,Eye,EyeOff,Printer,Download,Search,X,Check,Lock} from 'lucide-react';
import {BarChart,Bar,XAxis,YAxis,Tooltip,ResponsiveContainer} from 'recharts';
import QRCode from 'qrcode';
import {all,put,del,ls,lset,seed,hashPw,makeCred,initCred} from './db.js';

const UI=createContext();const useUI=()=>useContext(UI);
const rs=n=>'₹'+Number(n).toLocaleString('en-IN',{maximumFractionDigits:2});
const TIMEOUT=15*60*1000;
const API=import.meta.env.VITE_API_URL||'';
const getSettings=()=>ls('settings',{gst:5,upiId:'',merchant:'Hotel Sumathi',qrImage:''});

function useData(){
 const [menu,setMenu]=useState([]);const [bills,setBills]=useState([]);const [ready,setReady]=useState(false);
 const load=useCallback(async()=>{setMenu(await all('menu'));setBills((await all('bills')).sort((a,b)=>b.ts-a.ts));setReady(true)},[]);
 useEffect(()=>{load();const i=setInterval(load,4000);return()=>clearInterval(i)},[load]);
 return{menu,bills,ready,load};
}

export default function App(){
 const [authed,setAuthed]=useState(false);const [boot,setBoot]=useState(false);
 const [toast,setToast]=useState(null);const [dlg,setDlg]=useState(null);
 const nav=useNavigate();
 useEffect(()=>{(async()=>{await initCred();await seed();
  const raw=sessionStorage.getItem('sess');
  if(raw&&Date.now()-JSON.parse(raw)<TIMEOUT)setAuthed(true);setBoot(true)})()},[]);
 const say=useCallback((m,t='ok')=>{setToast({m,t});setTimeout(()=>setToast(null),2600)},[]);
 const ask=useCallback(m=>new Promise(r=>setDlg({m,r})),[]);
 const logout=useCallback((msg)=>{sessionStorage.removeItem('sess');setAuthed(false);nav('/login');if(msg)say(msg,'err')},[nav,say]);
 useEffect(()=>{if(!authed)return;
  const touch=()=>sessionStorage.setItem('sess',JSON.stringify(Date.now()));touch();
  const ev=['click','keydown','touchstart'];ev.forEach(e=>addEventListener(e,touch));
  const iv=setInterval(()=>{if(Date.now()-JSON.parse(sessionStorage.getItem('sess')||0)>TIMEOUT)logout('Session expired. Please sign in again.')},10000);
  return()=>{ev.forEach(e=>removeEventListener(e,touch));clearInterval(iv)}},[authed,logout]);
 if(!boot)return<div className="center"><div className="spin"/></div>;
 return<UI.Provider value={{say,ask,logout}}>
  <Routes>
   <Route path="/login" element={authed?<Navigate to="/"/>:<Login onOk={()=>{setAuthed(true);nav('/')}}/>}/>
   <Route path="/*" element={authed?<Shell/>:<Navigate to="/login"/>}/>
  </Routes>
  {toast&&<div className={'toast '+toast.t}>{toast.m}</div>}
  {dlg&&<Modal onClose={()=>{dlg.r(false);setDlg(null)}}><p className="big">{dlg.m}</p>
   <div className="row end"><button className="btn ghost" onClick={()=>{dlg.r(false);setDlg(null)}}>Cancel</button>
   <button className="btn danger" onClick={()=>{dlg.r(true);setDlg(null)}}>Confirm</button></div></Modal>}
 </UI.Provider>;
}

function Modal({children,onClose,wide}){return<div className="overlay" onMouseDown={e=>e.target===e.currentTarget&&onClose()}>
 <div className={'modal'+(wide?' wide':'')}><button className="x" onClick={onClose} aria-label="Close"><X size={18}/></button>{children}</div></div>}

function Login({onOk}){
 const [u,setU]=useState('');const [p,setP]=useState('');const [show,setShow]=useState(false);const [err,setErr]=useState('');const [busy,setBusy]=useState(false);
 const submit=async e=>{e.preventDefault();setErr('');
  if(!u.trim()||p.length<4)return setErr('Enter your username and a password of at least 4 characters.');
  const lock=ls('lock',{n:0,t:0});if(Date.now()<lock.t)return setErr('Too many attempts. Try again in a minute.');
  setBusy(true);const c=ls('cred');const h=await hashPw(p,c.salt);setBusy(false);
  if(u.trim()===c.user&&h===c.hash){lset('lock',{n:0,t:0});sessionStorage.setItem('sess',JSON.stringify(Date.now()));onOk()}
  else{const n=lock.n+1;lset('lock',{n:n>=5?0:n,t:n>=5?Date.now()+60000:0});setErr('Wrong username or password.')}};
 return<div className="login"><form className="card loginbox" onSubmit={submit}>
  <div className="logo">சு</div><h1>Hotel Sumathi</h1><p className="muted">Sign in to manage billing and the menu</p>
  <label>Username<input value={u} onChange={e=>setU(e.target.value)} autoComplete="username"/></label>
  <label>Password<div className="pw"><input type={show?'text':'password'} value={p} onChange={e=>setP(e.target.value)} autoComplete="current-password"/>
   <button type="button" className="icon" onClick={()=>setShow(!show)}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></label>
  {err&&<div className="err">{err}</div>}
  <button className="btn" disabled={busy}>{busy?'Checking…':'Sign in'}</button>
  <p className="note">First time? Username <b>admin</b>, password <b>admin123</b>. Change it in Settings right away.</p></form></div>}

function Shell(){
 const [open,setOpen]=useState(false);const {logout,ask}=useUI();const d=useData();
 const links=[['/',LayoutDashboard,'Dashboard'],['/billing',Receipt,'Billing'],['/menu',UtensilsCrossed,'Menu'],['/bills',History,'Bill history'],['/settings',Settings,'Settings']];
 return<div className="shell">
  <aside className={open?'side open':'side'}>
   <div className="brand"><span className="logo sm">சு</span>Hotel Sumathi</div>
   {links.map(([to,I,l])=><NavLink key={to} to={to} end={to==='/'} onClick={()=>setOpen(false)}><I size={18}/>{l}</NavLink>)}
   <button className="out" onClick={async()=>(await ask('Sign out of the admin panel?'))&&logout()}><LogOut size={18}/>Sign out</button>
  </aside>
  {open&&<div className="scrim" onClick={()=>setOpen(false)}/>}
  <main><header className="top"><button className="icon burger" onClick={()=>setOpen(true)}><MenuIcon/></button><h2>Smart Billing &amp; Management</h2></header>
   <div className="page"><Routes>
    <Route path="/" element={<Dashboard {...d}/>}/><Route path="/billing" element={<Billing {...d}/>}/>
    <Route path="/menu" element={<MenuPage {...d}/>}/><Route path="/bills" element={<Bills {...d}/>}/>
    <Route path="/settings" element={<SettingsPage/>}/><Route path="*" element={<Navigate to="/"/>}/></Routes></div></main></div>}

const dayKey=t=>new Date(t).toDateString();
function Dashboard({menu,bills}){
 const [now,setNow]=useState(new Date());useEffect(()=>{const i=setInterval(()=>setNow(new Date()),1000);return()=>clearInterval(i)},[]);
 const today=bills.filter(b=>dayKey(b.ts)===now.toDateString());
 const daily=[...Array(7)].map((_,i)=>{const t=new Date();t.setDate(t.getDate()-6+i);return{d:t.toLocaleDateString('en-IN',{weekday:'short'}),v:bills.filter(b=>dayKey(b.ts)===t.toDateString()).reduce((s,b)=>s+b.total,0)}});
 const monthly=[...Array(6)].map((_,i)=>{const t=new Date();t.setDate(1);t.setMonth(t.getMonth()-5+i);return{d:t.toLocaleDateString('en-IN',{month:'short'}),v:bills.filter(b=>{const x=new Date(b.ts);return x.getMonth()===t.getMonth()&&x.getFullYear()===t.getFullYear()}).reduce((s,b)=>s+b.total,0)}});
 const cards=[['Today’s sales',rs(today.reduce((s,b)=>s+b.total,0))],['Today’s bills',today.length],['Food items',menu.length],['Pending payments',bills.filter(b=>b.status==='Pending').length],['Completed payments',bills.filter(b=>b.status==='Paid').length]];
 return<><div className="row between wrap"><h3>Overview</h3><span className="muted">{now.toLocaleString('en-IN',{dateStyle:'full',timeStyle:'medium'})}</span></div>
  <div className="stats">{cards.map(([l,v])=><div className="card stat" key={l}><span className="muted">{l}</span><b>{v}</b></div>)}</div>
  <div className="grid2"><Chart title="Daily sales (last 7 days)" data={daily}/><Chart title="Monthly sales (last 6 months)" data={monthly}/></div>
  <div className="card"><h3>Recent bills</h3>{bills.length?<BillTable list={bills.slice(0,6)}/>:<Empty t="No bills yet. Create your first one in Billing."/>}</div></>}
const Chart=({title,data})=><div className="card"><h3>{title}</h3><div style={{height:220}}><ResponsiveContainer><BarChart data={data}>
 <XAxis dataKey="d" tickLine={false}/><YAxis width={42} tickLine={false}/><Tooltip formatter={v=>rs(v)}/><Bar dataKey="v" fill="#1F4D3A" radius={[6,6,0,0]}/></BarChart></ResponsiveContainer></div></div>;
const Empty=({t})=><div className="empty"><div>🍽️</div><p>{t}</p></div>;
const BillTable=({list,onOpen,chk,onToggle,onAll,allOn})=><div className="scroll"><table><thead><tr>{chk&&<th><input type="checkbox" className="cb" checked={allOn} onChange={onAll} aria-label="Select all"/></th>}<th>Bill no</th><th>Time</th><th>Total</th><th>Method</th><th>Status</th></tr></thead><tbody>
 {list.map(b=><tr key={b.id} onClick={()=>onOpen&&onOpen(b)} className={onOpen?'click':''}>{chk&&<td onClick={e=>e.stopPropagation()}><input type="checkbox" className="cb" checked={chk.has(b.id)} onChange={()=>onToggle(b.id)} aria-label={'Select '+b.no}/></td>}<td>{b.no}</td><td>{new Date(b.ts).toLocaleString('en-IN')}</td><td>{rs(b.total)}</td><td>{b.method||'—'}</td><td><span className={'pill '+b.status}>{b.status}</span></td></tr>)}</tbody></table></div>;

function Billing({menu}){
 const {say}=useUI();const [cart,setCart]=useState({});const [gst,setGst]=useState(getSettings().gst);const [disc,setDisc]=useState(0);const [q,setQ]=useState('');const [cat,setCat]=useState('All');const [bill,setBill]=useState(null);
 const items=menu.filter(m=>m.enabled);const lines=Object.entries(cart).map(([id,qty])=>({m:menu.find(x=>x.id===id),qty})).filter(l=>l.m&&l.qty>0);
 const sub=lines.reduce((s,l)=>s+l.m.price*l.qty,0);const d=Math.min(Math.max(+disc||0,0),sub);const g=Math.round((sub-d)*(+gst||0))/100;const total=Math.round((sub-d+g)*100)/100;
 const setQty=(id,v)=>setCart(c=>({...c,[id]:Math.max(0,Math.min(999,parseInt(v)||0))}));
 const generate=async()=>{if(!lines.length)return say('Add at least one dish.','err');
  const cnt=ls('counter',{day:'',n:0});const k=new Date().toISOString().slice(0,10).replace(/-/g,'');const n=cnt.day===k?cnt.n+1:1;lset('counter',{day:k,n});
  const b={id:crypto.randomUUID(),no:`SUM-${k}-${String(n).padStart(3,'0')}`,ts:Date.now(),items:lines.map(l=>({name:l.m.name,price:l.m.price,qty:l.qty})),subtotal:sub,gstPct:+gst||0,gst:g,discount:d,total,status:'Pending'};
  await put('bills',b);setBill(b);setCart({});setDisc(0);say('Bill '+b.no+' created.')};
 return<div className="billing"><div><div className="search"><Search size={16}/><input placeholder="Search dishes" value={q} onChange={e=>setQ(e.target.value)}/></div>
  <div className="row wrap gap">{['All',...new Set([...ls('cats',[]),...items.map(i=>i.category)].filter(Boolean))].map(c=><button key={c} className={'chip'+(cat===c?' on':'')} onClick={()=>setCat(c)}>{c}</button>)}</div>
  <div className="foods">{items.filter(i=>i.name.toLowerCase().includes(q.toLowerCase())&&(cat==='All'||i.category===cat)).map(i=><button key={i.id} className="food" onClick={()=>setQty(i.id,(cart[i.id]||0)+1)}>
   <img src={i.image} alt={i.name}/><span>{i.name}</span><b>{rs(i.price)}</b>{cart[i.id]>0&&<i className="badge">{cart[i.id]}</i>}</button>)}</div>
  {!items.length&&<Empty t="No active dishes. Add or enable dishes in Menu."/>}</div>
  <div className="card cart"><h3>Current bill</h3>
   {lines.length?lines.map(({m,qty})=><div className="line" key={m.id}><div><b>{m.name}</b><small>{qty} × {rs(m.price)} = {rs(qty*m.price)}</small></div>
    <div className="qty"><button onClick={()=>setQty(m.id,qty-1)}><Minus size={14}/></button><input value={qty} onChange={e=>setQty(m.id,e.target.value)} inputMode="numeric"/><button onClick={()=>setQty(m.id,qty+1)}><Plus size={14}/></button>
    <button className="icon" onClick={()=>setQty(m.id,0)}><Trash2 size={16}/></button></div></div>):<Empty t="Tap a dish to add it."/>}
   <div className="sum"><div className="row between"><span>Subtotal</span><b>{rs(sub)}</b></div>
    <div className="row between"><span>Discount (₹)</span><input className="sm" type="number" min="0" value={disc} onChange={e=>setDisc(e.target.value)}/></div>
    <div className="row between"><span>GST (%)</span><input className="sm" type="number" min="0" max="28" value={gst} onChange={e=>setGst(e.target.value)}/></div>
    <div className="row between"><span>GST amount</span><b>{rs(g)}</b></div>
    <div className="row between grand"><span>Grand total</span><b>{rs(total)}</b></div></div>
   <button className="btn" onClick={generate}>Generate bill &amp; QR</button></div>
  {bill&&<InvoiceModal bill={bill} onClose={()=>setBill(null)}/>}</div>}

function InvoiceModal({bill,onClose}){
 const {say}=useUI();const s=getSettings();const [qr,setQr]=useState('');const [b,setB]=useState(bill);const [gw,setGw]=useState(null);const [gwErr,setGwErr]=useState('');
 const link=`upi://pay?pa=${encodeURIComponent(s.upiId)}&pn=${encodeURIComponent(s.merchant)}&am=${b.total.toFixed(2)}&cu=INR&tn=${encodeURIComponent('Bill '+b.no)}`;
 useEffect(()=>{if(s.upiId)QRCode.toDataURL(link,{width:260,margin:1}).then(setQr)},[link,s.upiId]);
 const paid=async m=>{const n={...b,status:'Paid',method:m,paidAt:Date.now()};await put('bills',n);setB(n);say('Payment received. Bill saved as Paid.')};
 useEffect(()=>{if(!API||b.status!=='Pending')return;let stop=false,t;
 (async()=>{try{const r=await fetch(API+'/api/qr',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({billNo:b.no,amount:b.total})});if(!r.ok)throw 0;const q=await r.json();if(stop)return;setGw(q);
  const poll=async()=>{if(stop)return;try{const x=await(await fetch(`${API}/api/status/${q.id}`)).json();if(x.paid){const n={...b,status:'Paid',method:'UPI (auto)',paidAt:Date.now(),paymentId:x.paymentId};await put('bills',n);setB(n);say('Payment received. Bill saved as Paid.');return}}catch{}t=setTimeout(poll,3000)};poll()}catch{if(!stop)setGwErr('Auto-payment server not reachable. Use the manual buttons below.')}})();
 return()=>{stop=true;clearTimeout(t)}},[]);
 const html=()=>`<html><head><title>${b.no}</title><style>body{font-family:sans-serif;max-width:380px;margin:auto}table{width:100%;border-collapse:collapse}td,th{padding:4px;text-align:left}td:last-child,th:last-child{text-align:right}</style></head><body>${document.getElementById('inv').innerHTML}</body></html>`;
 const dl=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([html()],{type:'text/html'}));a.download=b.no+'.html';a.click()};
 return<Modal onClose={onClose} wide><div id="inv" className="invoice">{b.status==='Paid'&&<div className="done"><span className="tick"><Check size={34} strokeWidth={3}/></span><b>Payment done</b><small>{b.method||'UPI'} · {rs(b.total)} · saved in Bill history</small></div>}<h2>{s.merchant||'Hotel Sumathi'}</h2><p>Bill {b.no}<br/>{new Date(b.ts).toLocaleString('en-IN')}</p>
  <table><thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Amount</th></tr></thead><tbody>{b.items.map((i,k)=><tr key={k}><td>{i.name}</td><td>{i.qty}</td><td>{rs(i.price)}</td><td>{rs(i.qty*i.price)}</td></tr>)}</tbody></table>
  <hr/><p className="row between"><span>Subtotal</span><span>{rs(b.subtotal)}</span></p>
  {b.discount>0&&<p className="row between"><span>Discount</span><span>−{rs(b.discount)}</span></p>}
  <p className="row between"><span>GST {b.gstPct}%</span><span>{rs(b.gst)}</span></p>
  <h3 className="row between"><span>Total</span><span>{rs(b.total)}</span></h3>
  <p><b>Status: {b.status}{b.status==='Paid'&&` · ${b.method||'UPI'} · ${new Date(b.paidAt||b.ts).toLocaleString('en-IN')}`}</b></p>
  {b.status==='Pending'&&gwErr&&<p className="err">{gwErr}</p>}{b.status==='Pending'&&gw&&<div className="qrbox"><img src={gw.image_url} alt="Payment QR" width="220"/><small>Scan with any UPI app to pay {rs(b.total)}. Waiting for payment…</small></div>}{b.status==='Pending'&&!gw&&(qr?<div className="qrbox"><img src={qr} alt="UPI QR" width="200"/><small>Scan to pay {rs(b.total)} · {s.upiId}</small></div>:<p className="err">Add your UPI ID in Settings to show the payment QR.</p>)}</div>
  <div className="row end wrap noprint"><button className="btn ghost" onClick={dl}><Download size={16}/>Download</button><button className="btn ghost" onClick={()=>print()}><Printer size={16}/>Print</button>
  {b.status==='Pending'&&<><button className="btn" onClick={()=>paid('UPI')}><Check size={16}/>Paid via UPI</button><button className="btn" onClick={()=>paid('Cash')}><Check size={16}/>Paid by cash</button></>}</div></Modal>}

function Bills({bills,load}){const {say,ask}=useUI();const [sel,setSel]=useState(null);const [q,setQ]=useState('');const [chk,setChk]=useState(new Set());
 const list=bills.filter(b=>b.no.toLowerCase().includes(q.toLowerCase()));
 const allOn=list.length>0&&list.every(b=>chk.has(b.id));
 const toggle=id=>setChk(s=>{const n=new Set(s);n.has(id)?n.delete(id):n.add(id);return n});
 const toggleAll=()=>setChk(allOn?new Set():new Set(list.map(b=>b.id)));
 const rm=async()=>{const ids=[...chk];if(!ids.length)return;
  if(!(await ask(`Permanently delete ${ids.length} bill${ids.length>1?'s':''}? This cannot be undone.`)))return;
  for(const id of ids)await del('bills',id);setChk(new Set());await load();say(ids.length>1?'Bills deleted.':'Bill deleted.')};
 return<div className="card"><div className="row between wrap"><h3>Bill history</h3><div className="row wrap"><div className="search"><Search size={16}/><input placeholder="Search bill no" value={q} onChange={e=>setQ(e.target.value)}/></div>
  {chk.size>0&&<button className="btn danger" onClick={rm}><Trash2 size={16}/>Delete selected ({chk.size})</button>}</div></div>
 {list.length?<BillTable list={list} onOpen={setSel} chk={chk} onToggle={toggle} onAll={toggleAll} allOn={allOn}/>:<Empty t="No bills found."/>}{sel&&<InvoiceModal key={sel.id} bill={sel} onClose={()=>setSel(null)}/>}</div>}

const toData=f=>new Promise(r=>{const x=new FileReader();x.onload=()=>r(x.result);x.readAsDataURL(f)});
function MenuPage({menu,load}){
 const {say,ask}=useUI();const [q,setQ]=useState('');const [ed,setEd]=useState(null);const [cats,setCats]=useState(ls('cats',['Tiffin']));
 const saveCats=c=>{setCats(c);lset('cats',c)};
 const addCat=()=>{const n=prompt('New category name')?.trim();if(n&&!cats.includes(n)){saveCats([...cats,n]);say('Category added.')}};
 const renCat=async c=>{const n=prompt('Rename category',c)?.trim();if(!n||n===c)return;saveCats(cats.map(x=>x===c?n:x));for(const m of menu.filter(m=>m.category===c))await put('menu',{...m,category:n});load();say('Category updated.')};
 const bump=async(m,v)=>{if(m.price+v<1)return;if(await ask(`Change ${m.name} from ${rs(m.price)} to ${rs(m.price+v)}? Old bills stay unchanged.`)){await put('menu',{...m,price:m.price+v});load();say('Price updated.')}};
 const rm=async m=>{if(await ask(`Delete ${m.name}? Past bills keep their record.`)){await del('menu',m.id);load();say('Dish deleted.')}};
 const tog=async m=>{await put('menu',{...m,enabled:!m.enabled});load()};
 return<><div className="row between wrap"><h3>Menu management</h3><div className="row wrap"><div className="search"><Search size={16}/><input placeholder="Search dishes" value={q} onChange={e=>setQ(e.target.value)}/></div>
  <button className="btn" onClick={()=>setEd({id:crypto.randomUUID(),name:'',price:'',category:cats[0]||'',image:'',enabled:true,isNew:true})}><Plus size={16}/>Add dish</button></div></div>
  <div className="row wrap gap">{cats.map(c=><button key={c} className="chip" onClick={()=>renCat(c)}>{c} <Pencil size={12}/></button>)}<button className="chip" onClick={addCat}>+ Category</button></div>
  <div className="foods mgmt">{menu.filter(m=>m.name.toLowerCase().includes(q.toLowerCase())).map(m=><div className={'card dish'+(m.enabled?'':' off')} key={m.id}>
   {m.image?<img src={m.image} alt={m.name}/>:<div className="noimg">No photo</div>}<b>{m.name}</b><small>{m.category}</small>
   <div className="row between"><button className="icon" onClick={()=>bump(m,-5)}><Minus size={14}/></button><b>{rs(m.price)}</b><button className="icon" onClick={()=>bump(m,5)}><Plus size={14}/></button></div>
   <div className="row between"><label className="sw"><input type="checkbox" checked={m.enabled} onChange={()=>tog(m)}/>{m.enabled?'Active':'Hidden'}</label>
   <span><button className="icon" onClick={()=>setEd({...m})}><Pencil size={16}/></button><button className="icon red" onClick={()=>rm(m)}><Trash2 size={16}/></button></span></div></div>)}</div>
  {!menu.length&&<Empty t="No dishes yet. Add your first dish."/>}
  {ed&&<DishForm d={ed} cats={cats} onClose={()=>setEd(null)} onSave={async x=>{const{isNew,...r}=x;await put('menu',r);setEd(null);load();say(isNew?'Dish added.':'Dish updated.')}}/>}</>}

function DishForm({d,cats,onClose,onSave}){
 const {say,ask}=useUI();const [f,setF]=useState(d);const [err,setErr]=useState('');
 const pick=async e=>{const file=e.target.files[0];if(!file)return;if(!file.type.startsWith('image/')||file.size>3e6)return setErr('Choose an image under 3 MB.');setF({...f,image:await toData(file)})};
 const save=async()=>{const p=parseFloat(f.price);if(!f.name.trim())return setErr('Enter a dish name.');if(!(p>0))return setErr('Enter a price above zero.');
  if(!f.isNew&&!(await ask('Save changes to this dish?')))return;onSave({...f,name:f.name.trim().slice(0,60),price:p})};
 return<Modal onClose={onClose}><h3>{f.isNew?'Add dish':'Edit dish'}</h3>
  <label>Name<input value={f.name} onChange={e=>setF({...f,name:e.target.value})}/></label>
  <label>Price (₹)<input type="number" min="1" value={f.price} onChange={e=>setF({...f,price:e.target.value})}/></label>
  <label>Category<select value={f.category} onChange={e=>setF({...f,category:e.target.value})}>{cats.map(c=><option key={c}>{c}</option>)}</select></label>
  <label>Photo<input type="file" accept="image/*" onChange={pick}/></label>
  {f.image&&<div className="row gap"><img className="prev" src={f.image} alt="Preview"/><button className="btn ghost" onClick={()=>setF({...f,image:''})}>Delete photo</button></div>}
  {err&&<div className="err">{err}</div>}
  <div className="row end"><button className="btn ghost" onClick={onClose}>Cancel</button><button className="btn" onClick={save}>{f.isNew?'Save':'Update'}</button></div></Modal>}

function SettingsPage(){
 const {say,ask,logout}=useUI();const [s,setS]=useState(getSettings());const [cp,setCp]=useState({o:'',n:'',c:''});const [err,setErr]=useState('');
 const saveS=async()=>{if(s.upiId&&!/^[\w.\-]{2,}@[\w]{2,}$/.test(s.upiId))return say('UPI ID looks invalid (example: name@okaxis).','err');
  if(!(s.gst>=0&&s.gst<=28))return say('GST must be 0–28%.','err');if(await ask('Save payment and GST settings?')){lset('settings',{...s,gst:+s.gst});say('Settings saved.')}};
 const qrPick=async e=>{const f=e.target.files[0];if(f&&f.type.startsWith('image/')&&f.size<3e6)setS({...s,qrImage:await toData(f)});else say('Choose an image under 3 MB.','err')};
 const chg=async()=>{setErr('');const c=ls('cred');if(await hashPw(cp.o,c.salt)!==c.hash)return setErr('Current password is wrong.');
  if(cp.n.length<8||!/\d/.test(cp.n)||!/[a-zA-Z]/.test(cp.n))return setErr('New password needs 8+ characters with letters and numbers.');if(cp.n!==cp.c)return setErr('Passwords do not match.');
  if(!(await ask('Change the admin password? You will be signed out.')))return;lset('cred',await makeCred(c.user,cp.n));logout('Password changed. Sign in again.')};
 return<div className="grid2"><div className="card"><h3>Payment &amp; tax</h3>
  <label>UPI ID<input value={s.upiId} onChange={e=>setS({...s,upiId:e.target.value.trim()})} placeholder="name@okaxis"/></label>
  <label>Merchant name<input value={s.merchant} onChange={e=>setS({...s,merchant:e.target.value})}/></label>
  <label>Default GST (%)<input type="number" value={s.gst} onChange={e=>setS({...s,gst:e.target.value})}/></label>
  <label>Google Pay QR photo<input type="file" accept="image/*" onChange={qrPick}/></label>
  {s.qrImage?<div className="row gap"><img className="prev" src={s.qrImage} alt="Saved QR"/><button className="btn ghost" onClick={()=>setS({...s,qrImage:''})}>Delete QR</button></div>:<p className="muted">No QR photo uploaded.</p>}
  <p className="note">Each bill generates a fresh QR with its exact amount from the UPI ID above. The uploaded photo is kept as a backup.</p>
  <button className="btn" onClick={saveS}>Save settings</button></div>
  <div className="card"><h3><Lock size={16}/> Change password</h3>
  {['o','n','c'].map((k,i)=><label key={k}>{['Current password','New password','Confirm new password'][i]}<input type="password" value={cp[k]} onChange={e=>setCp({...cp,[k]:e.target.value})}/></label>)}
  {err&&<div className="err">{err}</div>}<button className="btn" onClick={chg}>Update password</button>
  <p className="note"><b>Security note:</b> this login runs entirely in the browser. Passwords are salted and hashed, but anyone with access to this device can edit browser storage. It deters casual use only and is not production-grade security.</p></div></div>}
