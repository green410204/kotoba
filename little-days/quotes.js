// 報價與帳本分開儲存。只請求固定的全市場檔案，絕不在查詢中帶入持股、成本或帳戶。
import {validDay,check} from './ledger.js?v=7.8';

const listedURL='https://www.twse.com.tw/rwd/zh/afterTrading/MI_INDEX?type=ALLBUT0999&response=json';
const backupURL='https://raw.githubusercontent.com/u159753123-G/codex-taiwan-market-data/main/data/market/codex_stock_prices_latest.json';
export const otcURL='https://www.tpex.org.tw/web/stock/aftertrading/otc_quotes_no1430/stk_wn1430_result.php?l=zh-tw&se=EW&o=data';
const zone=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei'});
export const marketDay=()=>zone.format(new Date());
const key='littleDays.closes.1',editKey='littleDays.priceOverrides.1';
const sources={mirror:1,twse:2,tpex:2,manual:3};
const validSymbol=s=>typeof s==='string'&&/^[A-Z0-9][A-Z0-9._-]{0,17}$/.test(s);
const validPrice=n=>Number.isSafeInteger(n)&&n>0&&n<1e10;
const priceCents=raw=>{
  const clean=String(raw??'').trim().replaceAll(',','');
  if(!/^\d{1,8}(?:\.\d{1,2})?$/.test(clean))return null;
  const n=Math.round(Number(clean)*100);
  return validPrice(n)?n:null;
};
function readLocal(k){
  try{
    const list=JSON.parse(localStorage.getItem(k)),today=marketDay();
    return new Map(list.filter(([sym,q])=>validSymbol(sym)&&validDay(q?.date)&&q.date<=today&&
      (q.price===null||validPrice(q.price))&&Object.hasOwn(sources,q.source)&&(q.source==='manual')===(k===editKey)));
  }catch{return new Map()}
}
const prices=readLocal(key);
let manual=readLocal(editKey),lastFetch=0,fetchDay='';
export const status={busy:false,failed:false};
const better=(a,b)=>!b||a.date>b.date||(a.date===b.date&&sources[a.source]>=sources[b.source]);

// 資料日期為來源標示的交易日，不能拿下載時間當作收盤日。停牌保留缺價狀態。
function add(output,symbol,raw,date,source){
  if(!validSymbol(symbol))return;
  const price=priceCents(raw);
  if(price===null&&raw!=null&&!/^(?:-+|休市|暫停交易|除權息| )?$/.test(String(raw).trim()))return;
  output.set(symbol,{date,price,source});
}
const dayISO=d=>String(d).replace(/^(\d{4})(\d\d)(\d\d)$/,'$1-$2-$3');
function goodDay(d){return validDay(d)&&d<=marketDay()&&d>='2000-01-01'}
export function listed(data){
  const d=dayISO(data.date),table=data.tables?.find(t=>t.fields?.includes('證券代號')&&t.fields.includes('收盤價'));
  check(data.stat==='OK'&&goodDay(d)&&table?.data?.length,'證交所尚無可用的收盤價。');
  const code=table.fields.indexOf('證券代號'),close=table.fields.indexOf('收盤價'),out=new Map();
  for(const row of table.data)add(out,row[code],row[close],d,'twse');
  return out;
}
// 上櫃官方檔案為 UTF-8 CSV。只取前三個必要欄位，排除名稱內的逗號。
export function otc(csv){
  const rows=csv.trim().split(/\r?\n/),head=rows.shift().replaceAll('"',''),out=new Map();
  check(head.startsWith('資料日期,代號,名稱,收盤,'),'請選擇櫃買中心的上櫃股票收盤行情 CSV。');
  let day='';
  for(const row of rows){
    const m=row.match(/^"?(\d{3})(\d{4})"?,"?([A-Z0-9]{4,10})"?,(?:"(?:[^"]|"")*"|[^,]*),("[^"]*"|[^,]*),/);
    if(!m)continue;
    const d=dayISO(String(Number(m[1])+1911)+m[2]);
    if(!day){check(goodDay(d),'請核對行情日期。');day=d}
    check(d===day,'檔案中含有不同日期的報價。');
    add(out,m[3],m[4].replaceAll('"',''),d,'tpex');
  }
  check(out.size>=500,'上櫃行情不完整，請重新下載。');
  return out;
}
// 只讀取公開鏡像中的數值。上櫃與上市可能不同日，逐市場檢查日期，拒用沿用價。
export function mirror(data){
  const out=new Map(),dates={};
  for(const market of ['TWSE','TPEx']){
    const d=data.markets?.[market]?.tradeDate;
    if(goodDay(d))dates[market]=d;
  }
  for(const [symbol,r] of Object.entries(data.symbols||{})){
    if(!r||!Object.hasOwn(dates,r.market)||r.tradeDate!==dates[r.market]||r.status!=='fresh'||r.symbol!==symbol)continue;
    if(r.close!=null&&(!Number.isFinite(r.close)||r.high!=null&&r.close>r.high||r.low!=null&&r.close<r.low))continue;
    add(out,symbol,r.close,r.tradeDate,'mirror');
  }
  return out;
}
function merge(batch){
  for(const [symbol,q] of batch)if(better(q,prices.get(symbol)))prices.set(symbol,q);
}
function persist(){
  // 快取額度不足時仍能查看本次報價，絕不清除帳本。
  merge(readLocal(key));
  try{localStorage.setItem(key,JSON.stringify([...prices]))}catch{}
}
export async function importOtc(file){
  check(file&&file.size<2000000,'請選擇上櫃股票收盤行情 CSV。');
  const parsed=otc(await file.text());
  merge(parsed);persist();
  return parsed.values().next().value.date;
}
async function fetchMarket(url,parse){
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),12000);
  try{
    const res=await fetch(url,{signal:ctrl.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});
    check(res.ok,'暫時無法下載行情。');
    const table=parse(url===otcURL?await res.text():await res.json());
    check(table.size>=500,'行情不完整。');
    merge(table);
  }finally{clearTimeout(timer)}
}
// 使用者開啟股票頁才讀取。來源獨立處理，有一方失敗時其他市場仍可更新。
export function refresh(notify,force=false){
  const day=marketDay();
  if(status.busy||!force&&day===fetchDay&&Date.now()-lastFetch<(status.failed?60000:900000))return;
  lastFetch=Date.now();fetchDay=day;status.busy=true;status.failed=false;
  const jobs=[[listedURL,listed],[otcURL,otc],[backupURL,mirror]];
  Promise.allSettled(jobs.map(async ([url,parse])=>{await fetchMarket(url,parse);notify()})).then(results=>{
    status.busy=false;status.failed=results.every(x=>x.status==='rejected');
    persist();notify();
  });
}
function stockKey(code){return code.toUpperCase().replace(/\.(TW|TWO)$/,'')}
export function quote(symbol){
  const k=stockKey(symbol),live=prices.get(k),own=manual.get(k);
  return own&&better(own,live)?own:live;
}
export function customPrice(symbol){return manual.get(stockKey(symbol))}
export function setPrice(symbol,raw,date){
  const k=stockKey(symbol),updated=readLocal(editKey);
  check(validSymbol(k),'請核對股票代號。');
  if(raw.trim()){
    const price=priceCents(raw);
    check(price!==null,'股價請填正數，最多兩位小數。');
    check(goodDay(date),'請填正確的報價日期，不能使用未來日期。');
    check(!prices.get(k)||date>=prices.get(k).date,'已有較新的收盤價，請核對日期。');
    updated.set(k,{price,date,source:'manual'});
  }else updated.delete(k);
  try{localStorage.setItem(editKey,JSON.stringify([...updated]))}catch{throw Error('無法記住手動價格，請檢查裝置儲存空間。')}
  manual=updated;
}
// 按剩餘持股計算未實現損益。金額以分為單位，有任一檔缺價時不拿部分金額當總額。
export function valuation(book,lookup=quote){
  let value=0,missing=0;
  const dated=new Set();
  const lines=book.held.map(p=>{
    const q=lookup(p.symbol),worth=q?.price*p.qty;
    if(!validPrice(q?.price)||!Number.isSafeInteger(worth)||!Number.isSafeInteger(value+worth)){
      missing++;return {...p,q,worth:null,profit:null};
    }
    dated.add(q.date);value+=worth;
    return {...p,q,worth,profit:worth-p.basis};
  });
  const partial=missing>0||book.pending.length>0;
  return {lines,missing,dates:[...dated].sort(),value:partial?null:value,profit:partial?null:value-book.basis};
}
