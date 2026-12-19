import {portfolio,trades,stockTitle} from './invest.js?v=7.2';
import {fmt,pay} from './ledger.js?v=7.2';

// 持股與帳本共用同一組交易。開啟頁面重新計算，編輯、刪除與還原都會反映在這裡。
export function stockPages({esc,btn,field,select,whole,signed,rows,kitty,icon}){
  function stocks(s,showTrades){
    const data=portfolio(s.entries),{held,pending,realized,basis}=data;
    const all=s.entries.filter(e=>e.type==='stock').reverse().sort((a,b)=>b.date.localeCompare(a.date));
    const header=`<section class="stockSummary">
      <div class="spread"><div><h2>我的股票</h2><small>持股總成本 · ${held.length} 檔</small>
        <div class="basis"><span>NT$</span> ${whole(basis)}</div></div>${kitty('wave','little')}</div>
      <div class="spread realized"><small>累計已實現損益</small><b>${signed(realized)} 元</b></div>
      <div class="tradeActions">${btn('trade','＋ 買入','buy','primary')}${btn('trade','賣出','sell')}${btn('trade','原有持股','opening')}</div>
    </section>`;
    const tabs=`<div class="choice stockTabs">${btn('book','目前持股','held',showTrades?'':'chosen')}${btn('book','交易紀錄 · '+all.length,'all',showTrades?'chosen':'')}</div>`;
    const missing=pending.length&&!showTrades?`<section class="pending"><h2>待補持股資料 · ${pending.length} 筆</h2>
      <small>已記錄扣款。補齊代號和股數後，才會計入持股成本。</small>${rows(pending.slice().reverse())}</section>`:'';
    const list=held.map(p=>{
      const percent=basis?100*p.basis/basis:0;
      return `<div class="holding"><div class="spread"><b>${esc(p.name||p.symbol)} ${p.name?'<span class="code">'+esc(p.symbol)+'</span>':''}</b><b>${fmt(p.qty)} 股</b></div>
        <div class="spread"><small>每股均價 ${fmt(p.basis/100/p.qty)} 元</small><small>成本 ${whole(p.basis)} 元</small></div>
        <div class="shareBar"><i style="width:${percent}%"></i></div>
        <div class="stockOps"><small>成本占比 ${fmt(percent)}%</small>${btn('buyMore','加碼',p.symbol,'flat')}${btn('sellSome','賣出',p.symbol,'flat')}</div>
      </div>`;
    }).join('');
    return header+tabs+(!showTrades?`<div class="spread"><small>已有持股清單？</small>${btn('openings','一次補登多檔','','flat')}</div>`:'')+missing+(showTrades?
      `<section><h2>全部交易</h2>${all.length?rows(all):'<div class="empty">還沒有股票交易</div>'}</section>`:
      `<section>${list||`<div class="empty firstStock">${icon('stocks')}<h3>目前沒有持股</h3><p>補登已持有的股票，不會再扣帳戶餘額。</p>${btn('trade','新增原有持股','opening','soft')}</div>`}</section>
      <small class="bookNote">依交割金額計算移動平均成本。賣出時計算損益，未連結即時股價。</small>`);
  }
  // 允許先填實際買入金額，再補股票資料。所有入口使用相同表單及儲存邏輯。
  function stockFields(s,f){
    const opening=f.trade==='opening',sell=f.trade==='sell';
    const {positions,held}=portfolio(s.entries.filter(e=>e.id!==f.id||e.trade!=='sell'));
    const note=opening?'只建立期初成本，帳戶餘額不變。':sell?'填入實際入帳金額，賣出款項不列一般收入。':'用實付金額扣款，不計入消費。代號與股數可稍後補。';
    const disambiguate=sell?select('heldSymbol','選擇持股',[['','選擇持股或自行填寫代號'],...held.map(p=>[p.symbol,[p.symbol,p.name,fmt(p.qty)+' 股'].filter(Boolean).join(' · ')])],f.symbol):'';
    return `<div class="choice stockModes">${Object.entries(trades).map(([k,t])=>btn('side',t,k,k===f.trade?'chosen':'')).join('')}</div>
      <small class="tradeNote">${note}</small>${disambiguate}
      <div class="pair">${field('symbol','股票代號',f.symbol,'autocapitalize="characters" maxlength="18" placeholder="代號" list="tickers" autocomplete="off"')}
        ${field('stockName','股票名稱',f.stockName,'placeholder="選填" maxlength="50"')}</div>
      <datalist id="tickers">${[...positions.values()].map(p=>`<option value="${esc(p.symbol)}">${esc(p.name)}</option>`).join('')}</datalist>
      <div class="pair">${field('qty','股數',f.qty,'inputmode="numeric" placeholder="含零股"')}
        ${field('price',opening?'每股均價':'成交單價',f.price,'inputmode="decimal" placeholder="選填"')}</div>
      <div class="spread calc"><small id="quote"></small>${btn('calculate','套用金額','','flat')}</div>
      <div class="amountLabel">${opening?'持股總成本':sell?'實收金額':'實付金額'}${opening?'':'（含稅費）'}</div>`;
  }
  return {stocks,stockFields};
}
