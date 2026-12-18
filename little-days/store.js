// IndexedDB 的讀寫交易會跨分頁排序。讀取、套用單次變更、保存舊版在同一個交易內完成。
import {normalize,check,id,fresh,clone,same} from './ledger.js?v=7.1';
const key='littleDaysV3', old='littleDaysPrevious';
let db,channel;
export let warning='', history=[], broken='',state=fresh();
function open(){
  return new Promise((ok,bad)=>{
    const q=indexedDB.open('little-days-ledger',1);
    q.onupgradeneeded=()=>q.result.createObjectStore('data');
    q.onsuccess=()=>ok(q.result); q.onerror=()=>bad(q.error);
  });
}
function fallback(){
  const raw=localStorage.getItem(key),prev=localStorage.getItem(old);
  let s,prior;
  if(prev)try{prior=normalize(JSON.parse(prev))}catch{}
  if(raw)try{s=normalize(JSON.parse(raw))}catch{broken=raw}
  if(!s&&(raw||prev))warning=prior?'主資料無法讀取，已載入前一份快照，請核對後匯出。':'原始資料無法讀取，請先下載原始檔再還原備份。';
  if(!s&&!prior&&prev&&!raw)broken=prev;
  return {state:s||prior||fresh(),history:s&&prior?[prior]:[],blocked:!!broken&&!prior};
}
// 同一張照片在十次快照中只保留一份，匯出備份時再帶回每筆紀錄。
function packPhotos(pack){
  const pool=[],indices=new Map();
  const foldEntry=e=>{
    if(!e.photo)return e;
    if(!indices.has(e.photo)){indices.set(e.photo,pool.length);pool.push(e.photo)}
    return {...e,photo:indices.get(e.photo)};
  };
  const fold=s=>({...s,entries:s.entries.map(foldEntry),removed:(s.removed||[]).map(r=>({...r,entry:foldEntry(r.entry)}))});
  return {state:fold(pack.state),history:pack.history.map(fold),pool};
}
function expand(pack){
  if(!pack?.pool)return pack;
  for(const s of [pack.state,...pack.history])for(const e of [...s.entries,...(s.removed||[]).map(r=>r.entry)]){
    if(typeof e.photo==='number')e.photo=pack.pool[e.photo];
  }
  return {state:pack.state,history:pack.history};
}
function readPack(){
  return new Promise((ok,bad)=>{
    const req=db.transaction('data').objectStore('data').get('ledger');
    req.onsuccess=()=>ok(expand(req.result));req.onerror=()=>bad(req.error);
  });
}
function accept(pack){
  state=normalize(pack.state);history=pack.history||[];
}
export async function start(onChange){
  try{
    db=await open();
    // 未曾儲存的新帳本保持空白，不以示範交易填入。舊版主資料與快照均予以保留。
    const local=await readPack()||fallback();
    accept(local);
    if('BroadcastChannel' in window){
      channel=new BroadcastChannel('little-days-ledger');
      channel.onmessage=()=>refresh(onChange);
    }
    window.addEventListener('pageshow',()=>refresh(onChange));
    window.addEventListener('focus',()=>refresh(onChange));
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh(onChange)});
  }catch(e){
    db=null;warning='目前無法開啟本機資料庫，已停止寫入。請以一般瀏覽模式重新開啟。';
    try{accept(fallback())}catch{}
  }
}
async function refresh(fn){
  try{
    const p=await readPack();
    if(p&&p.state.version!==state.version){accept(p);fn()}
  }catch{warning='暫時無法更新此分頁，請重新開啟。'}
}
export async function write(action,replace=false,removeId=null){
  check(db,'資料庫未開啟，未儲存。請確認瀏覽器允許網站儲存資料。');
  const pack=await new Promise((ok,bad)=>{
    const tx=db.transaction('data','readwrite'),store=tx.objectStore('data'),q=store.get('ledger');
    let next,fail;
    q.onsuccess=()=>{
      try{
        const p=expand(q.result)||fallback(),current=normalize(p.state);
        check(!p.blocked||replace,'原帳本無法讀取，請先到設定還原備份。');
        const copy=clone(current);
        const result=action(copy);
        const s=normalize(result||copy);
        // 除了使用者明確要求整本還原，只有單筆移至回收區可以減少交易。
        if(!replace){
          const keep=new Set(s.entries.map(e=>e.id));
          const gone=current.entries.filter(e=>!keep.has(e.id));
          if(removeId===null)check(!gone.length,'偵測到交易遺失，已取消變更。');
          else check(gone.length===1&&gone[0].id===removeId&&same(s.removed[0]?.entry,gone[0])&&
            same(s.entries,current.entries.filter(e=>e.id!==removeId)),'其他交易有異動，已取消刪除。');
        }
        s.version=id();s.savedAt=new Date().toISOString();
        next={state:s,history:[current,...p.history].slice(0,10)};
        store.put(packPhotos(next),'ledger');
      }catch(e){fail=e;tx.abort()}
    };
    tx.oncomplete=()=>ok(next);
    tx.onabort=()=>bad(fail||new Error('儲存失敗，變更已取消。請先確認裝置可用空間並匯出備份。'));
  });
  accept(pack);warning='';channel?.postMessage('saved');
  // 本機鏡像供舊版升級及緊急救援。鏡像額度不足不會撤銷已提交的帳本。
  try{
    if(broken&&!localStorage.getItem('littleDaysDamaged'))localStorage.setItem('littleDaysDamaged',broken);
    const mirrorEntry=e=>{
      if(!e.photo)return e;
      const {photo,...left}=e;return {...left,photoOmitted:true};
    };
    const mirror=s=>({...s,entries:s.entries.map(mirrorEntry),removed:(s.removed||[]).map(r=>({...r,entry:mirrorEntry(r.entry)}))});
    localStorage.setItem(old,JSON.stringify(mirror(history[0])));
    localStorage.setItem(key,JSON.stringify(mirror(state)));
  }catch{warning='帳本已存入本機資料庫，備用副本空間不足，請匯出備份。'}
}
export function restore(s,expected){
  const next=normalize(s);
  return write(current=>{
    check(same(expected,current),'準備還原期間帳本已變更，請重新核對。');
    return next;
  },true);
}
