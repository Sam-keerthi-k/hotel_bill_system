const open=()=>new Promise((res,rej)=>{const r=indexedDB.open('sumathi',1);
r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('menu',{keyPath:'id'});d.createObjectStore('bills',{keyPath:'id'})};
r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const tx=async(s,m,f)=>{const d=await open();return new Promise((res,rej)=>{const t=d.transaction(s,m);const q=f(t.objectStore(s));
t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error)})};
export const all=s=>tx(s,'readonly',o=>o.getAll());
export const put=(s,v)=>tx(s,'readwrite',o=>o.put(v));
export const del=(s,id)=>tx(s,'readwrite',o=>o.delete(id));
export const ls=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch{return d}};
export const lset=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const art=(e,c)=>'data:image/svg+xml;utf8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260"><rect width="400" height="260" fill="${c}"/><text x="200" y="165" font-size="110" text-anchor="middle">${e}</text></svg>`);
export const SEED=[['Dosa','🥞',20,'#F6D98B'],['Idli','🍚',20,'#E4EFE6'],['Chapathi','🫓',10,'#F2DDBE'],['Chicken Gravy','🍗',120,'#F0B8A0'],['Porata','🥙',20,'#EBCB9A'],['Egg','🍳',20,'#FBEBA6']];
export async function seed(){
 if(localStorage.getItem('seeded'))return;
 for(const [n,e,p,c] of SEED)await put('menu',{id:crypto.randomUUID(),name:n,price:p,category:'Tiffin',image:art(e,c),enabled:true});
 lset('cats',['Tiffin','Gravy','Beverages']);localStorage.setItem('seeded','1');}
const enc=new TextEncoder();
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b)));
export async function hashPw(pw,salt){const k=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']);
 return b64(await crypto.subtle.deriveBits({name:'PBKDF2',salt:Uint8Array.from(atob(salt),c=>c.charCodeAt(0)),iterations:150000,hash:'SHA-256'},k,256))}
export async function makeCred(user,pw){const salt=b64(crypto.getRandomValues(new Uint8Array(16)));return{user,salt,hash:await hashPw(pw,salt)}}
export async function initCred(){if(!ls('cred'))lset('cred',await makeCred('admin','admin123'))}
