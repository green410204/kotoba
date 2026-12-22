// 雲端位址、密碼只由當次表單提供。傳送前在裝置上加密，金鑰及連線資訊不寫入帳本。
import {check,normalize} from './ledger.js?v=7.6';
const utf=new TextEncoder(),decode=a=>new TextDecoder().decode(a);
function base(a){
  let out='';for(let i=0;i<a.length;i+=8192)out+=String.fromCharCode(...a.slice(i,i+8192));
  return btoa(out);
}
const bytes=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
async function derive(pass,salt){
  check(pass.length>=12,'加密密語請至少輸入 12 個字元。');
  const start=await crypto.subtle.importKey('raw',utf.encode(pass),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt},start,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
export async function seal(s,pass){
  const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
  const payload=await crypto.subtle.encrypt({name:'AES-GCM',iv},await derive(pass,salt),utf.encode(JSON.stringify(s)));
  return JSON.stringify({littleDaysEncrypted:1,salt:base(salt),iv:base(iv),payload:base(new Uint8Array(payload))});
}
export async function unpack(x,pass){
  if(!x?.littleDaysEncrypted)return normalize(x);
  check(pass.length>=12,'請輸入當時設定的加密密語。');
  try{
    const b=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(x.iv)},await derive(pass,bytes(x.salt)),bytes(x.payload));
    return normalize(JSON.parse(decode(b)));
  }catch{throw Error('解密失敗，請確認密語與備份是否完整。')}
}
// 私人 WebDAV 檔案可由兩台裝置手動同步。上傳前檢查來源，檔案變動時交由使用者決定，不默默覆寫。
export async function sync({url,user,secret,pass},s,upload){
  let u;
  try{u=new URL(url)}catch{throw Error('請填寫完整的 HTTPS 檔案網址。')}
  check(u.protocol==='https:'&&!u.username&&!u.password&&!u.pathname.endsWith('/'),'請提供 HTTPS 檔案網址，勿在網址中填入帳密。');
  check(pass.length>=12,'請先填入加密密語。');
  const headers=user?{Authorization:'Basic '+base(utf.encode(user+':'+secret))}:{};
  async function send(opts){
    try{return await fetch(u,{redirect:'error',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(20000),...opts})}
    catch{throw Error('連線未完成。請確認網路、WebDAV 權限與跨來源設定。')}
  }
  const r=await send({headers});let prior;
  if(r.ok){
    const x=await r.json();
    check(x.littleDaysEncrypted===1,'雲端已有其他格式的檔案，請更換網址。');
    prior=await unpack(x,pass);
  }else check(r.status===404&&upload,'無法讀取雲端備份，請檢查網址與登入權限。');
  if(!upload)return prior;
  const tag=r.headers.get('ETag');
  check(!prior||tag&&!tag.startsWith('W/'),'伺服器未提供可檢查的 ETag，為避免覆寫，請使用新的檔名。');
  if(prior&&prior.version===s.version&&s.version)return;
  const msg=prior?'雲端有 '+prior.entries.length+' 筆，最後儲存於 '+(prior.savedAt?new Date(prior.savedAt).toLocaleString():'未知時間')+'。確定以本機 '+s.entries.length+' 筆取代？':'建立雲端加密備份，共 '+s.entries.length+' 筆？';
  if(!confirm(msg))return false;
  const out=await send({method:'PUT',body:await seal(s,pass),headers:{...headers,...(prior?{'If-Match':tag}:{'If-None-Match':'*'}),'Content-Type':'application/json'}});
  check(out.ok,out.status===412?'雲端版本已變更，請重新讀取。':'同步未完成，請檢查寫入權限。');
}
