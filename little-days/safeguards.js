import {normalize,check,same,clone} from './ledger.js?v=7.2';
import {flow} from './sharing.js?v=7.2';

// 使用獨立交易識別碼，僅移走指定位置。其他交易與順序必須完全不變。
export function moveToBin(s,target){
  const index=s.entries.findIndex(e=>e.id===target.id);
  check(index>=0&&same(s.entries[index],target),'紀錄已變更，請重新開啟。');
  check(!s.entries.some(e=>e.link===target.id),'這筆帳目已有收付款，請先處理關聯的收付款紀錄。');
  const [entry]=s.entries.splice(index,1);
  s.removed.unshift({entry,index,at:new Date().toISOString()});
}
// 舊版只保留過去十份快照。以最近一次保存的資料為準，同一筆只列一次。
export function recoverable(s,history){
  const known=new Set(s.entries.map(e=>e.id)),rows=[];
  const add=(r,source)=>{
    if(known.has(r.entry.id))return;
    known.add(r.entry.id);rows.push({...r,source});
  };
  for(const r of s.removed||[])add(r,'回收區');
  for(const snap of history){
    if(!snap?.entries?.some(e=>!known.has(e.id)))continue;
    let previous;
    try{previous=normalize(snap)}catch{continue}
    previous.entries.forEach((entry,index)=>add({entry,index,at:previous.savedAt},'歷史快照'));
  }
  return rows;
}
export function restoreItem(s,r){
  check(!s.entries.some(e=>e.id===r.entry.id),'這筆已在目前帳本中。');
  const e=clone(r.entry);
  if(e.link)check(s.entries.some(x=>x.id===e.link),'請先找回原本的代墊或分帳，再復原這筆收付款。');
  check(!e.invoice||!s.entries.some(x=>x.invoice===e.invoice),'相同發票已存在，請先核對明細。');
  s.entries.splice(Math.max(0,Math.min(r.index,s.entries.length)),0,e);
  s.removed=s.removed.filter(x=>x.entry.id!==e.id);
}
// 現金流僅彙總銀行、現金與錢包帳戶，刷卡消費先列卡帳，跨存款帳戶轉帳相互抵消。
export function movements(s,entries){
  const cash=s.accounts.filter(a=>a.kind==='cash').map(a=>a.name);
  const cards=new Set(s.accounts.filter(a=>a.kind==='credit').map(a=>a.name));
  let change=0,paid=0;
  const banks=new Map();
  for(const e of entries){
    for(const name of cash)change+=flow(e,name);
    if(e.type==='transfer'&&cards.has(e.to)){
      const amount=-flow(e,e.from);paid+=amount;
      banks.set(e.from,(banks.get(e.from)||0)+amount);
    }
  }
  return {change,paid,banks};
}
