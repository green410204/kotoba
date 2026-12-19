import {check,fmt,id,today,validDay,applyEntry} from './ledger.js?v=7.2';

// 僅解析使用者貼到文字框的內容。不讀取剪貼簿、不上傳，也不把資料寫進網址或草稿。
function parseList(text){
  const lines=text.normalize('NFKC').split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
  check(lines.length<=100,'每次最多補登 100 檔。');
  const symbols=new Set();
  return lines.map((line,index)=>{
    const a=line.split(/\s+/);
    const prefix='第 '+(index+1)+' 行';
    check(a.length>=4,prefix+'請依序填入代號、名稱、股數、均價。');
    const symbol=a.shift().toUpperCase(),quote=a.pop(),shares=a.pop(),stockName=a.join(' ');
    check(/^[A-Z0-9][A-Z0-9._-]{0,17}$/.test(symbol)&&stockName.length<=50,prefix+'請檢查代號或名稱。');
    check(!symbols.has(symbol),prefix+'的代號重複，請保留一行。');
    symbols.add(symbol);
    const qty=Number(shares.replaceAll(',',''));
    check(/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(shares)&&qty>0&&qty<=1e10,prefix+'股數請填大於零的整數。');
    check(/^\d{1,10}(?:\.\d{1,6})?$/.test(quote),prefix+'均價請填非負數，最多六位小數。');
    // 使用整數運算，僅在單檔總成本四捨五入至分，保留零成本配股。
    const [yuan,fraction='']=quote.split('.');
    const scaled=BigInt(yuan)*1000000n+BigInt(fraction.padEnd(6,'0'));
    const value=Number((BigInt(qty)*scaled+5000n)/10000n);
    check(value<1e14,prefix+'總成本過大，請核對。');
    return {symbol,stockName,qty,price:Number(quote),amount:value/100};
  });
}
function recorded(s){
  return new Set(s.entries.filter(e=>e.type==='stock'&&e.symbol).map(e=>e.symbol.toUpperCase()));
}
export function openingPage({btn,field}){
  return `<section class="openingList">
    <div class="spread"><h2>一次補登原有持股</h2>${btn('nav','回股票','stocks','flat')}</div>
    <small>僅新增原有持股，不扣帳戶餘額，不列收支。已有交易的代號會自動跳過。</small>
    <label>持股清單<textarea id="holdingsText" rows="6" spellcheck="false" autocorrect="off" autocomplete="off" maxlength="10000" placeholder="每行一檔，用空格分隔&#10;代號 名稱 股數 均價"></textarea></label>
    ${field('holdingsDate','持股基準日',today(),'type="date"')}
    <div id="openingPreview" aria-live="polite"></div>
    <button type="button" data-do="saveOpenings" class="primary full submit" disabled>請先貼上持股清單</button>
    <small class="help">只在這個瀏覽器儲存。確認前可直接修改清單，或刪去不想補登的行。</small>
  </section>`;
}
export function previewOpenings(s,esc){
  const box=document.querySelector('#openingPreview'),save=document.querySelector('[data-do="saveOpenings"]');
  if(!box||!save)return;
  save.disabled=true;save.textContent='請先貼上持股清單';box.innerHTML='';
  try{
    // 清單第一行可帶持股基準日。解析後移到日期欄，讓使用者自行修正。
    const input=document.querySelector('#holdingsText');
    const header=input.value.match(/^\s*(\d{4}-\d{2}-\d{2})[ \t]*\r?\n/);
    if(header){
      check(validDay(header[1]),'請核對第一行的持股基準日。');
      document.querySelector('#holdingsDate').value=header[1];
      input.value=input.value.slice(header[0].length);
    }
    const list=parseList(input.value);
    if(!list.length)return;
    const have=recorded(s),fresh=list.filter(x=>!have.has(x.symbol));
    const sum=fresh.reduce((total,x)=>total+Math.round(x.amount*100),0)/100;
    box.innerHTML=`<div class="smallBox"><b>新增 ${fresh.length} 檔 · 成本 NT$ ${fmt(sum)}</b><small>跳過已記錄的代號 ${list.length-fresh.length} 檔</small></div>`+
      list.map(x=>`<div class="line"><div><b>${esc(x.symbol)}　${esc(x.stockName)}</b>
       <small>${fmt(x.qty)} 股 × ${x.price} 元</small></div>
       <b>${have.has(x.symbol)?'已記錄，略過':fmt(x.amount)+' 元'}</b></div>`).join('');
    save.disabled=!fresh.length;
    save.textContent=fresh.length?'確認存入 '+fresh.length+' 檔':'已全部記錄';
    return fresh;
  }catch(err){box.textContent=err.message;save.textContent='請核對清單'}
}
export async function saveOpenings(s,write,esc){
  const date=document.querySelector('#holdingsDate').value;
  check(validDay(date),'請選擇持股基準日。');
  const rows=previewOpenings(s,esc);
  check(rows?.length,'沒有可新增的持股。');
  // 先檢查同一帳本有無其他分頁寫入。整批寫入同一筆資料庫交易，出錯不會只儲存一部分。
  await write(current=>{
    const existing=recorded(current);
    check(rows.every(x=>!existing.has(x.symbol)),'其他分頁已新增部分持股，請重新核對。');
    for(const row of rows){
      applyEntry(current,{...row,id:id(),date,type:'stock',trade:'opening',cat:'股票',
        note:'',from:'',to:'',line:0,own:0,link:'',invoice:'',tags:'',items:[]},null);
    }
  });
  return rows.length;
}
