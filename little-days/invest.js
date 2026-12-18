// 股票只按使用者輸入的交割金額處理。這裡沒有即時報價或自動連線券商。
export const trades={buy:'買入',sell:'賣出',opening:'原有持股'};
export const incomeSources=['薪資收入','其他'];
export const stockTitle=e=>[e.symbol,e.stockName].filter(Boolean).join(' ')||'股票';
const insist=(ok,msg)=>{if(!ok)throw Error(msg)};

// 同一代號合併持股。原有持股只建成本，不會同步扣款。零成本可記錄配股。
// 金額以分保存計算。部分賣出按移動平均成本比例扣除，最後一股結清剩餘尾差。
export function portfolio(entries){
  const positions=new Map(),pending=[];
  let realized=0;
  const sorted=entries.filter(e=>e.type==='stock').sort((a,b)=>
    a.date.localeCompare(b.date)||Number(b.trade==='opening')-Number(a.trade==='opening'));
  for(const e of sorted){
    insist(Object.hasOwn(trades,e.trade)&&typeof e.symbol==='string'&&typeof e.stockName==='string'&&
      e.stockName.length<=50&&(!e.symbol||/^[A-Z0-9][A-Z0-9._-]{0,17}$/.test(e.symbol)),'請檢查股票代號與名稱。');
    insist(Number.isSafeInteger(e.qty)&&e.qty>=0&&e.qty<=1e10&&Number.isFinite(e.price)&&e.price>=0&&e.price<1e10,'股數請填整股，單價需為有效數字。');
    if(!e.qty||!e.symbol){
      insist(e.trade==='buy','請填寫股票代號和股數。');
      pending.push(e);continue;
    }
    const p=positions.get(e.symbol)||{symbol:e.symbol,name:'',qty:0,basis:0,gain:0};
    const value=Math.round(e.amount*100);
    if(e.stockName)p.name=e.stockName;
    if(e.trade==='sell'){
      insist(p.qty>=e.qty,e.date+' 的 '+e.symbol+' 只有 '+p.qty+' 股可賣。請核對交易日期與股數。');
      const sold=e.qty===p.qty?p.basis:Math.round(p.basis*(e.qty/p.qty));
      p.qty-=e.qty;p.basis-=sold;p.gain+=value-sold;realized+=value-sold;
    }else{
      p.qty+=e.qty;p.basis+=value;
    }
    insist(Number.isSafeInteger(p.basis)&&Number.isSafeInteger(p.qty),'金額或股數超過可計算範圍。');
    positions.set(e.symbol,p);
  }
  const held=[...positions.values()].filter(p=>p.qty>0);
  return {positions,held,pending,realized,basis:held.reduce((n,p)=>n+p.basis,0)};
}

// 股票交割屬於帳戶異動，與生活收支分開顯示。補登持股沒有金流。
export function investmentChange(entries){
  return entries.reduce((total,e)=>e.type!=='stock'||e.trade==='opening'?total:
    total+(e.trade==='sell'?1:-1)*Math.round(e.amount*100),0);
}
