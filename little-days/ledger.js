import {portfolio,incomeSources} from './invest.js?v=7.2';
import {flow,validateShares,validateLinks,shared,shareChanges,ownCost} from './sharing.js?v=7.6';
// 欄位名稱沿用原帳本。金額輸入以元顯示，運算一律使用整數分，點數限整點。
export const defaults=['中信 LINE Pay 金融卡','國泰・日常花費','國泰・大額支出','國泰・存款＋股票','國泰・緊急預備金','CUBE 信用卡','LINE 錢包','現金','LINE POINTS','小樹點'];
export const types={expense:'支出',stock:'股票',advance:'代墊',payback:'已還款',redeem:'點數折抵',income:'收入',repay:'收回代墊／分帳',refund:'消費退款',reward:'回饋入點',transfer:'轉帳'};
export const cents=x=>Math.round(Number(x||0)*100);
export const fmt=x=>Number(x).toLocaleString('zh-TW',{maximumFractionDigits:2});
export const id=()=>crypto.randomUUID();
export const today=()=>new Date().toLocaleDateString('sv-SE');
export const clone=x=>structuredClone(x);
export const validDay=x=>/^\d{4}-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
export const okMoney=n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<1e12&&Math.abs(cents(n)-n*100)<.0001;
export function check(test,hint){if(!test) throw new Error(hint)}
export function fresh(){
  return {schemaVersion:5,removed:[],pet:{name:'小米',budget:0,limit:20},accounts:defaults.map((name,i)=>({name,opening:null,kind:i===5?'credit':i>7?'points':'cash'})),
    cats:['飲食','日常購物','交通','居住','休閒娛樂','旅遊','學習工作','健康醫療','人情送禮','股票','其他','未分類'],
    checks:{},rules:{},entries:[],inbox:[]};
}
export const pay=(s,n)=>s.accounts.filter(a=>n?a.kind===n:a.kind!=='points').map(a=>a.name);
// 分類規則只在建立新帳或切換分類時套用，手選帳戶及歷史紀錄不會被重設。
export function preferredAccount(s,cat){
  const choices=pay(s,cat==='股票'?'cash':undefined);
  const name=defaults[cat==='飲食'?0:cat==='旅遊'?2:cat==='股票'?3:5];
  return choices.includes(name)?name:choices[0]||'';
}
// 當前存款只包含今天以前及今天的交易。信用卡繳款畫面另依選定的繳款日篩選帳單。
export function balance(s,a,through=a.kind==='points'?null:today()){
  if(a.opening===null&&a.kind!=='credit')return null;
  const posted=s.entries.reduce((v,e)=>v+(!through||e.date<=through?flow(e,a.name):0),0);
  // 儲存實際餘額時只加入當時的校正差額，不能把整個餘額再次當收入。
  const adjusted=(a.deposits||[]).reduce((v,r)=>v+(!through||r.date<=through?cents(r.adjust):0),0);
  return (cents(a.opening)+posted+adjusted)/100;
}
export const cost=(e,changes)=>shared(e)?ownCost(e.own,changes?.get(e.id)):e.type==='expense'?cents(e.amount):e.type==='refund'?-cents(e.amount):0;
export const inflow=t=>['income','reward','refund','repay'].includes(t);
export const points=t=>['reward','redeem'].includes(t);
export const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
// 依原消費日期統計分帳差額。收款跨月時，銀行餘額仍以實收日為準。
export function totals(entries,book=entries){
  const changes=shareChanges(book);
  const sums={net:0,income:0,earned:0,used:0,cats:new Map()};
  for(const e of entries){
    const n=cost(e,changes),k=e.cat||'未分類';
    sums.net+=n;
    if(n)sums.cats.set(k,(sums.cats.get(k)||0)+n);
    if(e.type==='income')sums.income+=cents(e.amount);
    if(e.type==='reward')sums.earned+=e.amount;
    if(e.type==='redeem')sums.used+=e.amount;
    sums.used+=e.line||0;
  }
  return sums;
}
// 先在副本驗證整套帳務關聯。匯入舊版 JSON 時補齊對帳、規則及待確認清單。
export function normalize(raw){
  const s=clone(raw);
  check(s&&Array.isArray(s.entries)&&s.accounts?.length&&Array.isArray(s.accounts)&&Array.isArray(s.cats)&&s.cats.length,'這份檔案缺少帳戶、分類或交易。');
  check(!s.schemaVersion||s.schemaVersion<=10,'這份備份來自較新的版本，請先更新。');
  s.rules??={}; s.checks??={}; s.inbox??=[]; s.removed??=[];
  // 有新式分帳紀錄才升級，防止舊分頁忽略調整後的尾差或取消手動金額。
  const revised=e=>e?.applied!=null||e?.split==='equal'&&(e.precision!=null||e.people?.some(p=>p.fixed));
  const adjusted=s.entries.some(revised)||(Array.isArray(s.removed)&&s.removed.some(r=>revised(r?.entry)));
  s.schemaVersion=Math.max(s.schemaVersion||0,adjusted?6:5);
  check(Array.isArray(s.removed)&&s.removed.every(r=>r?.entry&&typeof r.entry.id==='string'&&validDay(r.entry.date)&&okMoney(r.entry.amount)&&Number.isInteger(r.index)),'回收區資料不完整，未更動帳本。');
  s.pet??={name:'小米',budget:0,limit:20};
  check(typeof s.pet.name==='string'&&s.pet.name.trim()&&okMoney(s.pet.budget)&&s.pet.budget>=0&&Number.isInteger(s.pet.limit)&&s.pet.limit>=1&&s.pet.limit<=99,'請檢查貓咪名稱、每月預算與提醒比例。');
  for(const e of s.entries){
    if(e.type==='advance'&&!e.people){
      e.people=[{id:'prior',name:e.note?.trim()||'未命名對象',amount:(cents(e.amount)-cents(e.own))/100}];
      e.payer='me';
      if(e.own>0){e.type='expense';e.split='custom'}
    }
    if(e.type==='repay'&&!e.person)e.person='prior';
  }
  check([s.rules,s.checks].every(v=>typeof v==='object'&&!Array.isArray(v))&&Array.isArray(s.inbox),'設定內容有誤。');
  const str=x=>typeof x==='string'&&!!x.trim();
  check(s.cats.every(str)&&s.accounts.every(a=>str(a.name)&&['cash','points','credit'].includes(a.kind)&&(a.opening===null||okMoney(a.opening))),'請確認分類、帳戶名稱與期初餘額。');
  // 顯示名稱與分類不參與金流。新版備份帶有這些欄位時，防止舊分頁以舊格式覆寫。
  check(s.accounts.every(a=>(a.label===undefined||str(a.label)&&a.label.length<=50)&&
    (a.area===undefined||a.kind==='cash'&&['bank','cash','wallet'].includes(a.area))),'請確認帳戶名稱與類別。');
  check(new Set(s.accounts.map(a=>a.label||a.name)).size===s.accounts.length,'帳戶名稱重複。');
  if(s.accounts.some(a=>a.label||a.area||a.kind==='credit'&&a.deposits))s.schemaVersion=10;
  // 舊帳本只增加選項，不重新指定既有交易的帳戶或收入來源。
  if(!s.cats.includes('股票')){
    const at=s.cats.findIndex(x=>['其他','未分類'].includes(x));
    s.cats.splice(at<0?s.cats.length:at,0,'股票');
  }
  const accounts=new Map(s.accounts.map(a=>[a.name,a.kind])),refs=new Map(),codes=new Set();
  check(accounts.size===s.accounts.length,'帳戶名稱重複。');
  check(Object.values(s.checks).every(c=>c&&okMoney(c.actual)&&validDay(c.date)),'對帳資料有誤。');
  check(s.inbox.every(r=>str(r?.id)&&typeof r.note==='string'&&typeof r.date==='string'&&typeof r.source==='string'),'待確認清單有誤。');
  for(const e of s.entries){
    check(str(e?.id)&&!refs.has(e.id)&&Object.hasOwn(types,e.type)&&validDay(e.date),'交易編號、類型或日期有誤。');
    refs.set(e.id,e);
    check(okMoney(e.amount)&&(e.amount>0||e.amount===0&&e.balanceState==='settled'||e.type==='stock'&&e.trade==='opening'&&e.amount===0||e.type==='expense'&&e.amount===0&&e.line>0)&&(!points(e.type)||Number.isInteger(e.amount)),'請輸入正數，金額可至小數第二位，點數限整數。');
    const from=accounts.get(e.from),to=accounts.get(e.to);
    const cash=x=>['cash','credit'].includes(x);
    validateShares(e);
    const external=shared(e)&&!['me','each'].includes(e.payer);
    const paidByMe=(external?!e.from:cash(from))&&!e.to;
    if(e.type==='income'&&e.incomeSource!=null)check(incomeSources.includes(e.incomeSource),'請選擇收入來源。');
    // 交割僅使用現金類帳戶，原有持股的成本不扣帳。每次寫入都重驗持股數量。
    const stock=e.trade==='opening'?!e.to&&!e.from:e.trade==='sell'?to==='cash'&&!e.from:from==='cash'&&!e.to;
    const valid={stock,expense:paidByMe,advance:paidByMe,payback:from==='cash'&&!e.to,redeem:from==='points'&&!e.to,
      income:to==='cash'&&!e.from,repay:to==='cash'&&!e.from,refund:cash(to)&&!e.from,reward:to==='points'&&!e.from,
      transfer:from==='cash'&&cash(to)&&e.from!==e.to};
    check(valid[e.type],'請確認交易的付款及入帳帳戶，轉出與轉入須不同。');
    if(e.type==='advance')check(okMoney(e.own)&&e.own>=0&&e.own<=e.amount,'自己負擔的金額需在零與代墊總額之間。');
    if(e.adjust!=null)check(okMoney(e.adjust)&&(!e.adjust||(e.type==='transfer'&&to==='credit'&&cents(e.amount)+cents(e.adjust)>0)),'請確認卡費差額。');
    const validPhoto=x=>typeof x==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(x);
    if(e.photo)check(validPhoto(e.photo),'無法讀取明細照片。');
    if(e.extraPhotos!=null)check(e.photo&&Array.isArray(e.extraPhotos)&&e.extraPhotos.every(validPhoto),'附加照片無法讀取。');
    if(e.items)check(Array.isArray(e.items)&&e.items.every(i=>typeof i.name==='string'&&(i.price===''||okMoney(i.price))),'請確認品名與明細金額。');
    if(e.invoice){
      check(/^[A-Z]{2}-\d{8}$/.test(e.invoice)&&!codes.has(e.invoice),'發票號碼重複或格式有誤。');
      codes.add(e.invoice);
    }
    for(const k of ['note','tags','cat','source'])check(e[k]==null||typeof e[k]==='string','交易文字欄位格式有誤。');
  }
  validateLinks(s.entries,refs);
  // 舊版會拒絕整筆代墊的差額，以及超過自付金額的多收款。僅這些帳本需要新版。
  for(const [id,delta] of shareChanges(s.entries)){
    const source=refs.get(id),actual=cents(source.own)+delta;
    if(source.type==='advance'||actual<0||actual>cents(source.amount))s.schemaVersion=Math.max(7,s.schemaVersion);
  }
  // 明確結清狀態及多張照片不得交給只懂單張照片的舊分頁覆寫。
  const latest=e=>e?.balanceState||e?.extraPhotos?.length;
  if(s.entries.some(latest)||s.removed.some(r=>latest(r.entry)))s.schemaVersion=Math.max(8,s.schemaVersion);
  // 初次記錄仍沿用既有期初餘額。出現餘額校正時，避免舊版以不含校正的餘額覆寫。
  for(const a of s.accounts){
    if(a.deposits===undefined)continue;
    check(a.kind!=='points'&&a.opening!==null&&Array.isArray(a.deposits)&&a.deposits.every(r=>
      r&&validDay(r.date)&&okMoney(r.actual)&&okMoney(r.adjust)),'存款紀錄的日期或金額有誤。');
    if(a.deposits.some(r=>r.adjust!==0))s.schemaVersion=Math.max(9,s.schemaVersion);
  }
  portfolio(s.entries);
  return s;
}
// 稽核與合併使用原始版本。兩分頁新增可共存，同一筆編輯衝突則保留草稿。
export function applyEntry(s,e,before){
  const pos=s.entries.findIndex(x=>x.id===e.id);
  if(before){
    check(pos>=0&&same(s.entries[pos],before),'這筆交易已在其他分頁變更。請回明細重新開啟。');
    s.entries[pos]=e;
  }else{check(pos<0,'這筆紀錄已儲存。');s.entries.push(e)}
  if(e.type==='expense'&&e.from&&e.note?.trim())Object.defineProperty(s.rules,e.note.trim(),{value:{cat:e.cat,from:e.from},enumerable:true,configurable:true,writable:true});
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
