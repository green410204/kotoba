// IndexedDB 的讀寫交易會跨分頁排序。讀取、套用單次變更、保存舊版在同一個交易內完成。
import {normalize,check,id,fresh,clone,same} from './ledger.js?v=7.6';
const key='littleDaysV3', old='littleDaysPrevious';
let db,channel,opening,hadLedger=false;
export let warning='', history=[], broken='',state=fresh();
const offline='本機帳本連線中斷，這次操作未完成。請保留畫面，稍後再試，不要清除網站資料。';
const startupIssue='暫時無法讀取本機帳本。請先核對原紀錄，回到頁面時會再連線。';
const missing='重新連線後找不到原本的帳本。已停止寫入，請先到設定備份現有資料。';
const invalid=e=>e?.name==='InvalidStateError'||/connection (?:is )?(?:clos|lost)|connection to indexed database server lost/i.test(e?.message||'');
function release(handle){
  // 延遲抵達的 close 事件不可清除本分頁喚醒後新建的連線。
  if(db===handle)db=null;
  try{handle.close()}catch{}
}
// 回到前景可能連續收到 focus、pageshow、visibilitychange。同一時間只開一條連線。
function connect(){
  if(db)return Promise.resolve(db);
  if(opening)return opening;
  opening=new Promise((ok,bad)=>{
    const q=indexedDB.open('little-days-ledger',1);
    let expired=false;
    const timer=setTimeout(()=>{expired=true;bad(new Error(offline))},12000);
    q.onupgradeneeded=()=>{
      if(expired){q.transaction.abort();return}
      q.result.createObjectStore('data');
    };
    q.onerror=()=>{clearTimeout(timer);bad(new Error(offline))};
    q.onsuccess=()=>{
      clearTimeout(timer);
      const handle=q.result;
      if(expired){handle.close();return}
      handle.onclose=()=>{if(db===handle)db=null};
      handle.onversionchange=()=>release(handle);
      db=handle;ok(handle);
    };
  }).catch(()=>{throw new Error(offline)}).finally(()=>{opening=null});
  return opening;
}
// 僅在瀏覽器尚未建立交易就拒絕時重連一次。開始讀寫後絕不自動重播。
// 交易建立和第一個請求在同一段同步程式內，避免等待時交易失效。
async function transact(mode,begin){
  for(let attempt=0;attempt<2;attempt++){
    const handle=await connect();
    let tx;
    try{tx=handle.transaction('data',mode)}
    catch(e){
      if(!invalid(e))throw new Error('本機帳本暫時無法讀寫，請保留畫面並核對資料。');
      release(handle);
      if(attempt===1)throw new Error(offline);
      continue;
    }
    return new Promise((ok,bad)=>begin(tx,ok,bad));
  }
}
function aborted(tx){
  if(tx.error?.name==='QuotaExceededError')return new Error('裝置空間不足，這次未儲存。請保留畫面並騰出空間。');
  release(tx.db);
  return new Error(offline);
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
  // 所有附件共用去重表，單張照片仍沿用舊欄位，備份時還原完整影像。
  const indexOfPhoto=photo=>{
    if(!indices.has(photo)){indices.set(photo,pool.length);pool.push(photo)}
    return indices.get(photo);
  };
  const foldEntry=e=>{
    if(!e.photo)return e;
    const copy={...e,photo:indexOfPhoto(e.photo)};
    if(e.extraPhotos)copy.extraPhotos=e.extraPhotos.map(indexOfPhoto);
    return copy;
  };
  const fold=s=>({...s,entries:s.entries.map(foldEntry),removed:(s.removed||[]).map(r=>({...r,entry:foldEntry(r.entry)}))});
  return {state:fold(pack.state),history:pack.history.map(fold),pool};
}
function expand(pack){
  if(!pack?.pool)return pack;
  for(const s of [pack.state,...pack.history])for(const e of [...s.entries,...(s.removed||[]).map(r=>r.entry)]){
    if(typeof e.photo==='number')e.photo=pack.pool[e.photo];
    if(Array.isArray(e.extraPhotos))e.extraPhotos=e.extraPhotos.map(x=>typeof x==='number'?pack.pool[x]:x);
  }
  return {state:pack.state,history:pack.history};
}
function readPack(){
  return transact('readonly',(tx,ok,bad)=>{
    const req=tx.objectStore('data').get('ledger');
    tx.onabort=()=>bad(aborted(tx));
    tx.oncomplete=()=>{
      try{
        check(req.result||!hadLedger,missing);
        const p=expand(req.result);
        if(p)hadLedger=true;
        ok(p);
      }catch(e){bad(e)}
    };
  });
}
function accept(pack){
  state=normalize(pack.state);history=pack.history||[];
}
export async function start(onChange,notify=()=>{}){
  try{
    // 未曾儲存的新帳本保持空白，不以示範交易填入。舊版主資料與快照均予以保留。
    const local=await readPack()||fallback();
    accept(local);
  }catch(e){
    try{accept(fallback())}catch{}
    warning=startupIssue;
  }
  // 即使首次開啟失敗也要監聽前景事件。跨分頁通知失敗不影響帳本儲存。
  if('BroadcastChannel' in window)try{
    channel=new BroadcastChannel('little-days-ledger');
    channel.onmessage=()=>refresh(onChange,notify);
  }catch{}

  window.addEventListener('pageshow',()=>refresh(onChange,notify));
  window.addEventListener('focus',()=>refresh(onChange,notify));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh(onChange,notify)});
}
// 讀取中若再收到更新通知，最後再核對一次，避免漏掉另一分頁剛完成的寫入。
let refreshing=false,refreshAgain=false;
async function refresh(fn,notify){
  if(refreshing){refreshAgain=true;return}
  refreshing=true;
  try{
    do{
      refreshAgain=false;
      const prior=warning,firstRead=!hadLedger;
      const p=await readPack();
      const changed=p&&(firstRead||p.state.version!==state.version);
      if(changed)accept(p);
      if([offline,missing,startupIssue].includes(warning))warning='';
      if(changed)fn();
      if(prior!==warning)notify();
    }while(refreshAgain);
  }catch(e){
    warning=e.message===missing?missing:offline;
    notify();
  }finally{refreshing=false}
}
export async function write(action,replace=false,removeId=null){
  const pack=await transact('readwrite',(tx,ok,bad)=>{
    const store=tx.objectStore('data'),q=store.get('ledger');
    let next,fail;
    q.onsuccess=()=>{
      try{
        // 若原本已讀過帳本，重連後意外讀到空值，不可用缺少照片的副本覆寫。
        check(q.result||!hadLedger,missing);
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
      }catch(e){
        fail=invalid(e)?new Error(offline):e;
        try{tx.abort()}catch{} // 資料庫已中止的交易仍由 onabort 統一回報。
      }
    };
    tx.oncomplete=()=>{hadLedger=true;ok(next)};
    tx.onabort=()=>bad(fail||aborted(tx));
  });
  accept(pack);warning='';
  try{channel?.postMessage('saved')}catch{}
  // 本機鏡像供舊版升級及緊急救援。鏡像額度不足不會撤銷已提交的帳本。
  try{
    if(broken&&!localStorage.getItem('littleDaysDamaged'))localStorage.setItem('littleDaysDamaged',broken);
    const mirrorEntry=e=>{
      if(!e.photo)return e;
      const {photo,extraPhotos,...left}=e;return {...left,photoOmitted:true};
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
