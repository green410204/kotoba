// 欄位名稱沿用原帳本。金額輸入以元顯示，運算一律使用整數分，點數限整點。
export const defaults=['中信 LINE Pay 金融卡','國泰・日常花費','國泰・大額支出','國泰・存款＋股票','國泰・緊急預備金','CUBE 信用卡','LINE 錢包','現金','LINE POINTS','小樹點'];
export const types={expense:'支出',advance:'朋友代墊',redeem:'點數折抵',income:'收入',repay:'收回代墊',refund:'消費退款',reward:'回饋入點',transfer:'轉帳'};
export const cents=x=>Math.round(Number(x||0)*100);
export const fmt=x=>Number(x).toLocaleString('zh-TW',{maximumFractionDigits:2});
export const id=()=>crypto.randomUUID();
export const today=()=>new Date().toLocaleDateString('sv-SE');
export const clone=x=>structuredClone(x);
export const validDay=x=>/^\d{4}-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
export const okMoney=n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<1e12&&Math.abs(cents(n)-n*100)<.0001;
export function check(test,hint){if(!test) throw new Error(hint)}
export function fresh(){
  return {schemaVersion:2,accounts:defaults.map((name,i)=>({name,opening:null,kind:i===5?'credit':i>7?'points':'cash'})),
    cats:['飲食','日常購物','交通','居住','休閒娛樂','旅遊','學習工作','健康醫療','人情送禮','其他','未分類'],
    checks:{},rules:{},entries:[],inbox:[]};
}
export const pay=(s,n)=>s.accounts.filter(a=>n?a.kind===n:a.kind!=='points').map(a=>a.name);
export const balance=(s,a)=>a.opening===null?null:(cents(a.opening)+s.entries.reduce((v,e)=>v+((e.to===a.name)-(e.from===a.name))*cents(e.amount),0))/100;
export const pending=(s,a,ignore)=>cents(a.amount)-cents(a.own)-s.entries.reduce((n,x)=>n+(x.type==='repay'&&x.link===a.id&&x.id!==ignore?cents(x.amount):0),0);
export const cost=e=>e.type==='expense'?cents(e.amount):e.type==='advance'?cents(e.own):e.type==='refund'?-cents(e.amount):0;
export const inflow=t=>['income','reward','refund','repay'].includes(t);
export const points=t=>['reward','redeem'].includes(t);
export const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function totals(entries){
  const sums={net:0,income:0,earned:0,used:0,estimate:0,cats:new Map()};
  for(const e of entries){
    const n=cost(e),k=e.cat||'未分類';
    sums.net+=n;
    if(n)sums.cats.set(k,(sums.cats.get(k)||0)+n);
    if(e.type==='income')sums.income+=cents(e.amount);
    if(e.type==='reward')sums.earned+=e.amount;
    if(e.type==='redeem')sums.used+=e.amount;
    if(e.from===defaults[0]&&['expense','advance'].includes(e.type))sums.estimate+=Math.floor(cents(e.amount)/10000);
  }
  return sums;
}
// 先在副本驗證整套帳務關聯。匯入舊版 JSON 時補齊對帳、規則及待確認清單。
export function normalize(raw){
  const s=clone(raw);
  check(s&&Array.isArray(s.entries)&&s.accounts?.length&&Array.isArray(s.accounts)&&Array.isArray(s.cats)&&s.cats.length,'這份檔案缺少帳戶、分類或交易。');
  check(!s.schemaVersion||s.schemaVersion<=2,'這份備份來自較新的版本，請先更新。');
  s.rules??={}; s.checks??={}; s.inbox??=[]; s.schemaVersion=2;
  check([s.rules,s.checks].every(v=>typeof v==='object'&&!Array.isArray(v))&&Array.isArray(s.inbox),'設定內容有誤。');
  const str=x=>typeof x==='string'&&!!x.trim();
  check(s.cats.every(str)&&s.accounts.every(a=>str(a.name)&&['cash','points','credit'].includes(a.kind)&&(a.opening===null||okMoney(a.opening))),'請確認分類、帳戶名稱與期初餘額。');
  const accounts=new Map(s.accounts.map(a=>[a.name,a.kind])),refs=new Map(),paid=new Map(),codes=new Set();
  check(accounts.size===s.accounts.length,'帳戶名稱重複。');
  check(Object.values(s.checks).every(c=>c&&okMoney(c.actual)&&validDay(c.date)),'對帳資料有誤。');
  check(s.inbox.every(r=>str(r?.id)&&typeof r.note==='string'&&typeof r.date==='string'&&typeof r.source==='string'),'待確認清單有誤。');
  for(const e of s.entries){
    check(str(e?.id)&&!refs.has(e.id)&&Object.hasOwn(types,e.type)&&validDay(e.date),'交易編號、類型或日期有誤。');
    refs.set(e.id,e);
    check(okMoney(e.amount)&&e.amount>0&&(!points(e.type)||Number.isInteger(e.amount)),'請輸入正數，金額可至小數第二位，點數限整數。');
    const from=accounts.get(e.from),to=accounts.get(e.to);
    const cash=x=>['cash','credit'].includes(x);
    const valid={expense:cash(from)&&!e.to,advance:cash(from)&&!e.to,redeem:from==='points'&&!e.to,
      income:to==='cash'&&!e.from,repay:to==='cash'&&!e.from,refund:cash(to)&&!e.from,reward:to==='points'&&!e.from,
      transfer:from==='cash'&&cash(to)&&e.from!==e.to};
    check(valid[e.type],'請確認交易的付款及入帳帳戶，轉出與轉入須不同。');
    if(e.type==='advance')check(okMoney(e.own)&&e.own>=0&&e.own<=e.amount,'自己負擔的金額需在零與代墊總額之間。');
    if(e.type==='repay')paid.set(e.link,(paid.get(e.link)||0)+cents(e.amount));
    if(e.invoice){
      check(/^[A-Z]{2}-\d{8}$/.test(e.invoice)&&!codes.has(e.invoice),'發票號碼重複或格式有誤。');
      codes.add(e.invoice);
    }
    for(const k of ['note','tags','cat','source'])check(e[k]==null||typeof e[k]==='string','交易文字欄位格式有誤。');
  }
  for(const [key,n] of paid){
    const a=refs.get(key);
    check(a?.type==='advance'&&n<=cents(a.amount)-cents(a.own),'已有關聯還款，請確認代墊金額及尚欠餘額。');
  }
  return s;
}
// 稽核與合併使用原始版本。兩分頁新增可共存，同一筆編輯衝突則保留草稿。
export function applyEntry(s,e,before){
  const pos=s.entries.findIndex(x=>x.id===e.id);
  if(before){
    check(pos>=0&&same(s.entries[pos],before),'這筆交易已在其他分頁變更。請回明細重新開啟。');
    s.entries[pos]=e;
  }else{check(pos<0,'這筆紀錄已儲存。');s.entries.push(e)}
  if(e.type==='expense'&&e.note?.trim())Object.defineProperty(s.rules,e.note.trim(),{value:{cat:e.cat,from:e.from},enumerable:true,configurable:true,writable:true});
}
export const invCode=s=>String(s||'').trim().toUpperCase().replace(/^([A-Z]{2})[\s-]?(\d{8})$/,'$1-$2');
// 比對發票號碼優先，其次比對金額與日期。入帳日可比消費日稍晚，只建議不自動過帳。
export function matches(s,r){
  return s.entries.filter(e=>{
    if(r.invoice&&r.invoice===e.invoice)return true;
    if(!r.amount||cents(r.amount)!==cents(e.amount)||!validDay(r.date))return false;
    const gap=Math.abs(Date.parse(r.date)-Date.parse(e.date))/86400000;
    const spend=t=>['expense','advance'].includes(t);
    if(!(e.type===r.type||(spend(r.type)&&spend(e.type))))return false;
    return gap===0||gap<=5&&(e.from===r.from&&!!r.from||e.to===r.to&&!!r.to||!!r.note&&r.note===e.note);
  }).sort((a,b)=>(Number(!!r.invoice&&b.invoice===r.invoice)-Number(!!r.invoice&&a.invoice===r.invoice))||Math.abs(Date.parse(a.date)-Date.parse(r.date))-Math.abs(Date.parse(b.date)-Date.parse(r.date)));
}
