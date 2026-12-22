import {portfolio,trades} from './invest.js?v=7.2';
import {fmt} from './ledger.js?v=7.8';
import {marketDay,valuation,status,quote,customPrice,otcURL} from './quotes.js?v=7.9';

// 持股、持有成本與已實現損益都從原始交易重算。行情只影響畫面，絕不呼叫記帳功能。
export function stockPages({esc,btn,field,select,whole,signed,rows,icon}){
  const dateText=d=>d?.replaceAll('-','/')||'';
  const short=d=>d?.slice(0,4)===marketDay().slice(0,4)?dateText(d.slice(5)):dateText(d);
  const origin=q=>({manual:'手動',mirror:'備援',twse:'證交所',tpex:'櫃買中心'})[q?.source]||'';
  const quoteLabel=q=>q?.price?short(q.date)+' · '+origin(q):'尚缺報價';
  const pendingText=()=>status.busy?'更新中':'待補價';
  const profit=(n,empty='待補價')=>n===null?`<span class="noQuote">${empty}</span>`:
    `<span class="${n>0?'stockUp':n<0?'stockDown':''}">${signed(n)}</span>`;
  const money=n=>n===null?'待補價':whole(n);
  function stocks(s,showTrades){
    const day=marketDay(),all=s.entries.filter(e=>e.type==='stock').reverse().sort((a,b)=>b.date.localeCompare(a.date));
    const book=portfolio(s.entries.filter(e=>e.date<=day)),{held,pending,realized,basis}=book;
    const {lines,missing,dates,value,profit:result}=valuation(book);
    const stale=dates.some(d=>d<day);
    const dateTag=dates.length>1?'報價日不同':dates.length?'報價 · '+short(dates[0]):'';
    const empty=pending.length?'待補持股':pendingText();
    const note=[missing&&!status.busy?'有 '+missing+' 檔缺少股價':'',pending.length?'有 '+pending.length+' 筆待補持股':''].filter(Boolean).join('，');
    const header=`<section class="stockSummary">
      <div class="spread stockHeading"><h2>我的股票${held.length?'<span class="heldCount"> · '+held.length+' 檔</span>':''}</h2>
        ${held.length?`<button type="button" data-do="refreshPrices" class="flat refreshPrices" aria-label="更新股價" ${status.busy?'disabled':''}>${status.busy?'更新中':dateTag||'更新股價'}${icon('refresh')}</button>`:''}
      </div>
      <div class="marketValue"><small>總現值</small>
        ${value===null?`<strong class="noQuote">${empty}</strong>`:`<b><span>NT$</span> ${money(value)}</b>`}
      </div>
      <div class="stockTotals"><div><small>總成本${pending.length?'（已登錄）':''}</small><b>${whole(basis)}</b></div>
        <div><small>目前損益</small><b>${profit(result,empty)}</b></div></div>
      <div class="spread realized"><small>累計已實現損益</small><b>${profit(realized)} 元</b></div>
      ${note?`<small class="priceWarning">${note}，暫不合計現值與損益。</small>`:''}
      ${stale||status.failed&&held.length?`<small class="priceWarning">${status.failed?'行情更新失敗，請核對報價日期。':dates.length>1?'各檔報價日期不同，合計採各自最近價格。':'使用最近可用價格，請留意報價日期。'}</small>`:''}
      <div class="tradeActions">${btn('trade','＋ 買入','buy','primary')}${btn('trade','賣出','sell')}${btn('trade','原有持股','opening')}</div>
    </section>`;
    const tabs=`<div class="choice stockTabs">${btn('book','目前持股','held',showTrades?'':'chosen')}${btn('book','交易紀錄 · '+all.length,'all',showTrades?'chosen':'')}</div>`;
    const incomplete=pending.length&&!showTrades?`<section class="pending"><h2>待補持股資料 · ${pending.length} 筆</h2>
      <small>已記錄扣款，請補齊代號和股數以計算成本。</small>${rows(pending.slice().reverse())}</section>`:'';
    const list=lines.map(p=>{
      const q=p.q,waiting=p.worth===null,quoteText=waiting?pendingText():money(q.price);
      // 以整列開啟持股編輯，列內不放買賣操作。缺價時保留可讀的成本與股數。
      return btn('holding',`<span class="holdingHead"><b>${esc(p.name||p.symbol)}${p.name?'<span class="code">'+esc(p.symbol)+'</span>':''}</b><b>${fmt(p.qty)} 股 ${icon('next')}</b></span>
        <span class="holdingPair"><span>股價 <b>${quoteText}</b></span><span>現值 <b>${waiting?pendingText():money(p.worth)}</b></span></span>
        <span class="holdingPair"><span>均價 ${fmt(p.basis/100/p.qty)}</span><span>成本 ${whole(p.basis)}</span></span>
        <span class="holdingPair pnlLine"><span>${waiting?(status.busy?'讀取報價中':'點入可補股價'):quoteLabel(q)}</span><span>總損益 <b>${profit(p.profit,pendingText())}</b></span></span>`,p.symbol,'holding');
    }).join('');
    const notes=`<details class="quoteInfo"><summary>報價來源與損益計算</summary>
      <small>總現值為各檔股價乘持股股數的合計。目前損益與各檔總損益均按持有部位的現值減去剩餘成本，不含預估賣出費用。已實現損益依賣出實收與移動平均成本另計。</small>
      <small>依<a href="https://www.twse.com.tw/zh/trading/historical/mi-index.html" target="_blank" rel="noreferrer">證交所</a>及<a href="https://data.gov.tw/dataset/11371" target="_blank" rel="noreferrer">櫃買中心</a>收盤資料估算。若官方行情無法讀取，採用<a href="https://github.com/u159753123-G/codex-taiwan-market-data" target="_blank" rel="noreferrer">公開行情備援</a>。僅讀取整批報價，持股資料留在本機。</small>
      <small>要更新全部上櫃股，可先<a href="${otcURL.replaceAll('&','&amp;')}" rel="noreferrer" target="_blank">下載上櫃收盤行情</a>，再選取該 CSV 檔。只讀取價格，不新增交易。</small>
      <label>選取上櫃行情 CSV<input id="otcFile" type="file" accept=".csv,text/csv"></label></details>`;
    return header+tabs+incomplete+(showTrades?
      `<section><h2>全部交易</h2>${all.length?rows(all):'<div class="empty">還沒有股票交易</div>'}</section>`:
      `<section class="holdings">${list||`<div class="empty firstStock">${icon('stocks')}<h3>目前沒有持股</h3><p>點「原有持股」補登股票，帳戶餘額不變。</p></div>`}</section>`+notes);
  }
  function holdingPage(s,symbol){
    const book=portfolio(s.entries.filter(e=>e.date<=marketDay())),p=book.positions.get(symbol);
    if(!p?.qty)return `<section>持股已變動。${btn('nav','回股票','stocks','flat')}</section>`;
    const all=s.entries.filter(e=>e.type==='stock'&&e.symbol===symbol).reverse().sort((a,b)=>b.date.localeCompare(a.date));
    const q=quote(symbol),custom=customPrice(symbol),day=marketDay();
    return `<section class="holdingEdit">
      <div class="spread"><h2>編輯持股</h2>${btn('nav','返回','stocks','bare')}</div>
      <div class="pair">${field('editSymbol','股票代號',symbol,'maxlength="18" autocapitalize="characters" autocomplete="off"')}
      ${field('editStockName','股票名稱',p.name,'maxlength="50" placeholder="選填" autocomplete="off"')}</div>
      <small class="help">名稱與代號會同步更新這檔股票的 ${all.length} 筆交易。</small>
      ${btn('saveHolding','儲存修改','','primary full submit')}</section>
      <section class="priceEdit"><details ${!q?.price||q.date<day?'open':''}><summary>${q?.price?'股價 '+money(q.price)+' 元 · '+quoteLabel(q):'補上股價'}</summary>
        <div class="pair">${field('manualClose','每股價格',custom&&q===custom?custom.price/100:'','inputmode="decimal" placeholder="輸入股價"')}
        ${field('manualDate','報價日期',custom&&q===custom?custom.date:day,'type="date" max="'+day+'"')}</div>
        <small class="help">手動價格只存於本機。取得更新日期的收盤價時，會自動改用新報價。</small>
        <div class="actions">${btn('setClose','儲存股價','','soft')}${custom?btn('clearClose','改回自動報價','','flat'):''}</div>
      </details></section>
      <section><h2>交易明細</h2>
        <small>持有 ${fmt(p.qty)} 股 · 成本 ${whole(p.basis)} 元 · 占總成本 ${book.basis?fmt(p.basis*100/book.basis):0}%</small>
        <small>點選下方交易可修改股數、單價與金額。</small>${rows(all)}</section>`;
  }
  // 允許先填實際買入金額，再補股票資料。所有入口使用相同表單及儲存邏輯。
  function stockFields(s,f,editing){
    const opening=f.trade==='opening',sell=f.trade==='sell';
    const {positions,held}=portfolio(s.entries.filter(e=>e.id!==f.id||e.trade!=='sell'));
    const note=opening?'只建立期初成本，帳戶餘額不變。':sell?'填入實際入帳金額，賣出款項不列一般收入。':'用實付金額扣款，不計入消費。代號與股數可稍後補。';
    const disambiguate=sell?select('heldSymbol','選擇持股',[['','選擇持股或自行填寫代號'],...held.map(p=>[p.symbol,[p.symbol,p.name,fmt(p.qty)+' 股'].filter(Boolean).join(' · ')])],f.symbol):'';
    return `<div class="choice stockModes">${Object.entries(trades).map(([k,t])=>btn('side',t,k,k===f.trade?'chosen':'')).join('')}</div>
      ${opening&&!editing?btn('openings','一次補登多檔'+icon('next'),'','flat batchLink'):''}
      <small class="tradeNote">${note}</small>${disambiguate}
      <div class="pair">${field('symbol','股票代號',f.symbol,'autocapitalize="characters" maxlength="18" placeholder="代號" list="tickers" autocomplete="off"')}
        ${field('stockName','股票名稱',f.stockName,'placeholder="選填" maxlength="50"')}</div>
      <datalist id="tickers">${[...positions.values()].map(p=>`<option value="${esc(p.symbol)}">${esc(p.name)}</option>`).join('')}</datalist>
      <div class="pair">${field('qty','股數',f.qty,'inputmode="numeric" placeholder="含零股"')}
        ${field('price',opening?'每股均價':'成交單價',f.price,'inputmode="decimal" placeholder="選填"')}</div>
      <div class="spread calc"><small id="quote"></small>${btn('calculate','套用金額','','flat')}</div>
      <div class="amountLabel">${opening?'持股總成本':sell?'實收金額':'實付金額'}${opening?'':'（含稅費）'}</div>`;
  }
  return {stocks,stockFields,holdingPage};
}
