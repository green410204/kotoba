import {state as S,start,write,history,warning,restore,broken} from './store.js?v=6';
import {defaults,types,fmt,cents,today,id,clone,check,points,inflow,pay,balance,pending,cost,totals,okMoney,same,normalize,applyEntry,invCode,matches,validDay} from './ledger.js?v=6';
import {parseText,readTextFile} from './parse.js?v=6';
import {seal,unpack,sync} from './backup.js?v=6';
const $=sel=>document.querySelector(sel),v=name=>$('#'+name)?.value??'',view=$('#view');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const iconPaths={
  home:'M3 10 12 3l9 7v10H3ZM9 20v-7h6v7',
  records:'M5 3h14v18l-3-2-4 2-4-2-3 2ZM9 8h6M9 12h5',
  add:'M12 4v16M4 12h16',accounts:'M20 8V5L5 4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16V8H5a2 2 0 0 1-2-2m18 6h-5v4h5',
  settings:'M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0m8 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  import:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',prev:'m15 6-6 6 6 6',next:'m9 6 6 6-6 6'
};
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${iconPaths[k]}"/></svg>`;
const btn=(doWhat,label,key='',cls='')=>`<button type="button" data-do="${doWhat}" data-key="${esc(key)}" class="${cls}">${label}</button>`;
const opt=(values,current)=>values.map(i=>{const [value,text]=Array.isArray(i)?i:[i,i];return `<option value="${esc(value)}" ${value===current?'selected':''}>${esc(text)}</option>`}).join('');
const field=(name,label,value='',extra='')=>`<label>${label}<input id="${name}" value="${esc(value)}" ${extra}></label>`;
const select=(name,label,values,current)=>`<label>${label}<select id="${name}">${opt(values,current)}</select></label>`;
const hint=t=>`<p class="help">${t}</p>`;
const whole=n=>fmt(n/100);
const pad=n=>String(n).padStart(2,'0');
const sortDate=(a,b)=>b.date.localeCompare(a.date);
const stamp=s=>s.savedAt?new Date(s.savedAt).toLocaleString('zh-TW',{hour12:false}):'初始版本';
const nav={home:'首頁',records:'明細',add:'記帳',accounts:'帳戶',settings:'設定'};
$('nav').innerHTML=Object.entries(nav).map(([k,t])=>btn('nav',icon(k)+t,k)).join('');
let page='home',month=today().slice(0,7),annual=false,term='',filter='',busy=false,timer;
let form,original=null,review=null,source='發票',account='',importText='',progress='',notice='',perType={},untouched=true;
const groups={expense:['expense','advance','redeem'],income:['income','repay','refund','reward'],transfer:['transfer','card']};
const label={...types,expense:'一般消費',income:'一般收入',transfer:'一般轉帳',card:'繳信用卡'};
const group=t=>Object.keys(groups).find(g=>groups[g].includes(t));
function toast(t,err=false){
  const node=$('#toast');clearTimeout(timer);node.textContent=t;node.className=err?'error':'';node.hidden=false;
  timer=setTimeout(()=>node.hidden=true,err?6500:2800);
}
function bar(){
  const [y,m]=month.split('-');
  return `<div class="calendar"><div><button class="icon bare" aria-label="上一期" data-do="shift" data-key="-1">${icon('prev')}</button><b>${y} 年${annual?'':' '+Number(m)+' 月'}</b><button class="icon bare" aria-label="下一期" data-do="shift" data-key="1">${icon('next')}</button></div>
    <div class="choice">${btn('period','月報','m',annual?'':'chosen')}${btn('period','年報','y',annual?'chosen':'')}</div></div>`;
}
function shift(n){
  const [y,m]=month.split('-').map(Number);
  const d=new Date(y,m-1+n*(annual?12:1),1);
  month=d.getFullYear()+'-'+pad(d.getMonth()+1);
}
const visible=()=>S.entries.filter(e=>e.date.startsWith(annual?month.slice(0,4):month)).reverse().sort(sortDate);
function rows(entries){
  if(!entries.length)return '<div class="empty">這段期間還沒有符合的紀錄</div>';
  return entries.map(e=>{
    const sign=inflow(e.type)?'+':e.type==='transfer'?'':'−';
    const name=e.note||e.cat||types[e.type];
    const detail=[e.date.slice(5).replace('-','/'),types[e.type],e.cat,e.tags].filter(Boolean).join(' · ');
    const paid=[e.from,e.to].filter(Boolean).join(' → ');
    return btn('edit',`<div><b>${esc(name)}</b><small>${esc(detail)}</small><small>${esc(paid)}${e.invoice?' · '+esc(e.invoice):''}</small>${e.source?'<small class="green">'+esc(e.source)+'</small>':''}</div>
      <div class="num ${inflow(e.type)?'green':''}"><strong>${sign}${fmt(e.amount)}${points(e.type)?' 點':''}</strong>${e.type==='advance'?'<small>自付 '+fmt(e.own)+'</small>':''}</div>`,e.id,'line record');
  }).join('');
}
function chart(es){
  const ms=Array.from({length:12},(_,i)=>[pad(i+1),totals(es.filter(x=>Number(x.date.slice(5,7))===i+1)).net]);
  const max=Math.max(1,...ms.map(x=>Math.abs(x[1])));
  return `<section><h2>各月淨支出</h2><div class="chart">${ms.map(([k,n])=>btn('month','<i style="height:'+Math.abs(n)/max*80+'%;'+(n<0?'background:#ce936e':'')+'"></i>'+Number(k),k,month.endsWith(k)?'active':'')).join('')}</div>
    <details><summary>查看每月金額</summary>${ms.map(([m,n])=>`<div class="line"><span>${Number(m)} 月</span><b>${whole(n)} 元</b></div>`).join('')}</details></section>`;
}
function home(){
  const es=visible(),t=totals(es),cats=[...t.cats].sort((a,b)=>b[1]-a[1]),total=cats.reduce((n,[,v])=>n+Math.max(0,v),0);
  const debts=S.entries.filter(e=>e.type==='advance'&&pending(S,e)>0),owed=debts.reduce((n,e)=>n+pending(S,e),0);
  const colors=['#789675','#d59b71','#c7ae65','#8b9ba3','#b99eaf','#a99d87','#879d94'];
  const distribution=cats.length?`<div class="bar">${cats.map(([,n],i)=>n>0?`<i style="background:${colors[i%7]};flex:${n}"></i>`:'').join('')}</div>${cats.map(([k,n],i)=>`<div class="category"><i class="dot" style="background:${colors[i%7]}"></i>${esc(k)}<b>${whole(n)}</b><small>${n>0?Math.round(n/total*100)+'%':'退款'}</small></div>`).join('')}`:
    `<div class="empty"><p>這${annual?'一年的':'個月的'}消費會依分類顯示在這裡</p>${btn('new','記一筆支出','expense','soft')}</div>`;
  return bar()+`<section class="hero"><img class="cat" src="./cat.webp" alt=""><div class="kicker">${annual?'年度':'當月'}個人淨支出</div>
    <div class="amount"><span>NT$</span> ${whole(t.net)}</div><div class="meta">回饋後參考成本 $${whole(t.net-t.earned*100)}</div>
    <div class="stats"><div><small>收入</small><b>${whole(t.income)}</b></div><div><small>已獲回饋</small><b>${fmt(t.earned)} 點</b></div><div><small>待收代墊款</small><b>${whole(owed)}</b></div></div></section>
    ${S.inbox.length?btn('import','有 '+S.inbox.length+' 筆匯入待確認','','full notice'):''}
    ${annual?chart(es):''}
    <section><h2>消費分布</h2>${distribution}</section>
    ${debts.length?`<section><h2>待收代墊款 <small>所有月份</small></h2>${debts.map(e=>`<div class="line"><div>${esc(e.note||'代墊')}<small>${e.date}</small></div><b>${whole(pending(S,e))}</b>${btn('repay','收款',e.id,'soft')}</div>`).join('')}</section>`:''}
    <section><div class="spread"><h2>近期紀錄</h2>${btn('all','查看明細','','flat')}</div>${rows(es.slice(0,4))}</section>
    <section><div class="spread"><h2>回饋與折抵</h2><span class="tag">已使用 ${fmt(t.used)} 點</span></div>
    <div class="line"><div>中信預估回饋</div><b>${fmt(t.estimate)} 點</b></div>${hint('依每筆消費與代墊總額的 1% 捨去小數。預估不入帳，參考成本僅扣除已取得回饋，每點暫以 1 元計算。')}</section>`;
}
function filtered(){
  return rows(visible().filter(e=>(!filter||e.type===filter)&&[e.note,e.cat,e.tags,e.from,e.to,e.invoice,e.amount,e.source].join(' ').toLowerCase().includes(term.toLowerCase())));
}
function records(){
  return bar()+`<section><div class="spread"><h2>交易明細</h2>${btn('import','匯入與配對','','flat')}</div>
    <input type="search" id="search" aria-label="搜尋明細" placeholder="店家、帳戶、金額、發票或標籤" value="${esc(term)}">
    <select id="filter" aria-label="篩選類型">${opt([['','所有類型'],...Object.entries(types)],filter)}</select>
    <div id="rows">${filtered()}</div></section>`;
}
function accounts(){
  const groups=[['中國信託',a=>a.name===defaults[0]],['國泰世華',a=>defaults.slice(1,5).includes(a.name)],['信用卡',a=>a.kind==='credit'],['現金與錢包',a=>a.kind==='cash'&&!defaults.slice(0,5).includes(a.name)],['點數',a=>a.kind==='points']];
  return `<section><div class="spread"><h2>帳戶與對帳</h2>${btn('account','新增帳戶','','flat')}</div>${hint('期初餘額請填第一筆紀錄之前的餘額。信用卡欠款填負數，繳卡費以轉帳記錄。')}</section>`+
    groups.map(([title,test])=>{
      const cards=S.accounts.filter(test).map(a=>{
        const n=balance(S,a),c=Object.hasOwn(S.checks,a.name)&&S.checks[a.name],diff=c&&n!==null?cents(c.actual)-cents(n):null;
        const note=diff===null?'尚未核對':esc(c.date)+(diff===0?' 核對相符':' 上次餘額與現值相差 '+whole(diff)+'，請重新核對');
        return `<div class="line"><div><div class="spread"><b>${esc(a.name)}</b><strong>${n===null?'尚未設定':fmt(n)+(a.kind==='points'?' 點':'')}</strong></div>
          <small class="${diff?'bad':''}">${note}</small><div class="actions">${btn('opening','期初',a.name)}${btn('reconcile','核對',a.name,'soft')}${a.kind==='credit'?btn('card','繳卡費',a.name):''}</div></div></div>`;
      }).join('');
      return cards?`<section><h2>${title}</h2>${cards}</section>`:'';
    }).join('');
}
const modes=()=>`<div class="choice large">${Object.entries({expense:'支出',income:'收入',transfer:'轉帳',import:'匯入'}).map(([k,t])=>btn('mode',t,k,(page==='import'?'import':group(form.type))===k?'chosen':'')).join('')}</div>`;
// 切換收支時保留共用欄位，分開記住各類帳戶，避免從付款欄誤帶到入帳欄。
function blank(t){
  const cash=pay(S,'cash'),regular=pay(S),pts=pay(S,'points');
  const pick=(arr,x)=>arr.includes(x)?x:arr[0]||'';
  return {id:id(),type:t,date:today(),amount:'',note:'',cat:'未分類',tags:'',invoice:'',own:'',link:'',
    from:t==='redeem'?pts[0]:t==='transfer'||t==='card'?pick(cash,defaults[1]):group(t)==='expense'?regular[0]:'',
    to:t==='reward'?pts[0]:t==='card'?pick(pay(S,'credit'),defaults[5]):t==='transfer'?cash.find(a=>a!==pick(cash,defaults[1])):group(t)==='income'?cash[0]:''};
}
function edit(t,e=null,r=null){
  original=e?clone(e):null;review=r?clone(r):null;form=clone(e||r||blank(t));perType={};untouched=!e&&!r;
  if(form.type==='transfer'&&pay(S,'credit').includes(form.to))form.type='card';
  go('add');
}
function readForm(){
  if(page!=='add'||!form)return;
  for(const k of ['date','amount','note','cat','tags','from','to','own','link','invoice'])if($('#'+k))form[k]=v(k);
}
function switchType(t){
  readForm();if(t===form.type)return;
  perType[form.type]=clone(form);
  const next=perType[t]||blank(t);
  for(const k of ['id','date','amount','note','cat','tags','invoice','source'])if(form[k]!==undefined)next[k]=form[k];
  if(!perType[t]&&['expense','advance'].includes(t)&&['expense','advance'].includes(form.type))next.from=form.from;
  form=next;draw();
}
function paymentFields(){
  const t=form.type,hasCat=['expense','advance','refund'].includes(t);
  const choices=(arr,text)=>[['',text],...arr];
  const cash=pay(S,'cash'),money=pay(S),pts=pay(S,'points');
  let html='';
  if(hasCat)html+=select('cat','分類',S.cats,form.cat);
  if(group(t)==='expense'||group(t)==='transfer')html+=select('from',t==='redeem'?'使用點數帳戶':group(t)==='transfer'?'轉出帳戶':'付款帳戶',choices(t==='redeem'?pts:group(t)==='transfer'?cash:money,'請選擇帳戶'),form.from);
  if(group(t)==='income'||group(t)==='transfer')html+=select('to',t==='card'?'繳款信用卡':t==='reward'?'回饋點數帳戶':'入帳帳戶',choices(t==='reward'?pts:t==='card'?pay(S,'credit'):t==='refund'?money:cash,'請選擇帳戶'),form.to);
  if(t==='advance')html+=field('own','自己負擔的金額',form.own,'inputmode="decimal" placeholder="完全代墊請填 0"');
  if(t==='repay'){
    const list=S.entries.filter(e=>e.type==='advance'&&pending(S,e,form.id)>0).map(e=>[e.id,(e.note||e.date)+' · 待收 '+whole(pending(S,e,form.id))]);
    html+=select('link','對應代墊',[['',list.length?'請選擇代墊':'目前沒有待收款'],...list],form.link);
  }
  if(t==='redeem')html+=hint('這筆只扣點數。另以「支出」記錄折抵後實際支付的金額，避免重複扣款。');
  return html;
}
function asEntry(){
  const t=form.type==='card'?'transfer':form.type;
  check(t!=='advance'||String(form.own).trim()!=='','請填寫自己負擔的金額。');
  check(!form.amount||/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(String(form.amount).trim()),'請檢查金額，最多保留小數兩位。');
  const e={...form,type:t,amount:Number(String(form.amount).replaceAll(',','')),own:t==='advance'?Number(form.own):0,link:t==='repay'?form.link:'',
    from:inflow(t)?'':form.from,to:inflow(t)||t==='transfer'?form.to:'',cat:['expense','advance','refund'].includes(t)?form.cat:'',
    note:form.note?.trim()||'',invoice:invCode(form.invoice)};
  delete e.raw;
  return e;
}
function duplicateBox(){
  if(!review)return '';
  const list=matches(S,{...form,type:form.type==='card'?'transfer':form.type});
  return list.length?`<div class="notice"><b>找到可能相同的交易</b>${list.slice(0,8).map(e=>`<div class="line"><div>${esc(e.note||types[e.type])} · ${fmt(e.amount)}<small>${e.date} · ${esc(e.from||e.to)}</small></div>${btn('match','配對',e.id)}</div>`).join('')}${hint('配對只補上來源及發票，帳戶餘額維持不變。')}</div>`:'';
}
function addPage(){
  const t=form.type,mode=group(t),noteTitle=({income:'收入來源',repay:'還款人',advance:'代墊對象／店家',reward:'回饋來源',refund:'退款店家',transfer:'轉帳備註',card:'繳款備註'})[t]||'店家／備註';
  return `<section><div class="spread"><h2>${review?'確認匯入':original?'編輯紀錄':'快速記帳'}</h2>${btn('cancel',review?'回待確認':'取消','','bare')}</div>
    ${review?`<div class="notice">${esc(review.source)} · 請核對日期、金額與帳戶。${review.raw?'<small>'+esc(review.raw)+'</small>':''}</div>`:''}
    ${modes()}<div class="actions tight">${groups[mode].map(k=>btn('type',label[k],k,t===k?'selected':'')).join('')}</div>
    <label class="amountBox"><span>${points(t)?'點數':'NT$'}</span><input id="amount" aria-label="金額" placeholder="0" inputmode="${points(t)?'numeric':'decimal'}" value="${esc(form.amount)}"></label>
    ${field('note',noteTitle,form.note,'autocomplete="off" placeholder="選填"')}
    ${paymentFields()}
    ${field('date','日期',form.date,'type="date"')}
    <details ${review||form.invoice||form.tags?'open':''}><summary>標籤與發票號碼</summary>${field('tags','標籤',form.tags,'placeholder="例如 生活用品、旅行"')}${field('invoice','發票號碼',form.invoice,'placeholder="兩個英文字母及八位數字"')}</details>
    <div id="matches">${duplicateBox()}</div>
    ${btn('save',review?'確認新增這筆':original?'儲存修改':'儲存紀錄','','primary full submit')}
    ${original?btn('delete','刪除這筆交易','','full flat danger'):''}
    ${review?btn('remove','略過這筆',review.id,'full bare'):''}
  </section>`;
}


// 所有匯入先到收件區。只有明確勾選且通過重複與關聯檢查的紀錄，才會影響帳戶。
function missing(r){
  return !validDay(r.date)||!r.type||!r.amount||(!r.from&&!r.to)||r.type==='transfer'&&!(r.from&&r.to)||['repay','advance'].includes(r.type);
}
function inbox(){
  const list=S.inbox;
  if(!list.length)return '<div class="empty">目前沒有待確認的紀錄</div>';
  return `<div class="actions tight">${btn('selectValid','勾選完整且無重複的項目')}${btn('clearList','清空待確認','','bare')}</div>`+list.map(r=>{
    const dup=matches(S,r).length>0||matches({entries:list.filter(other=>other.id!==r.id)},r).length>0;
    const badge=dup?'可能重複':missing(r)?'需補資料':'待核對';
    return `<div class="line"><div><label style="margin:0"><input type="checkbox" value="${esc(r.id)}" name="batch" ${dup||missing(r)?'disabled':''}>${esc(r.note||'未填店家')}</label>
      <small>${esc(r.date||'缺日期')} · ${esc(types[r.type]||'收支待選')} · ${esc(r.from||r.to||'帳戶待選')}</small><small>${esc(r.source)} ${esc(r.invoice)}</small><span class="tag ${dup||missing(r)?'gold':''}">${badge}</span></div>
      <div class="right"><strong>${r.amount?fmt(r.amount):'缺金額'}</strong><br>${btn('review',dup?'核對配對':'編輯確認',r.id,'flat')}</div></div>`;
  }).join('')+btn('batch','確認勾選並入帳','','full primary submit');
}
function importPage(){
  return `<section><h2>匯入與配對</h2>${modes()}
    <div class="actions tight">${['發票','信用卡','銀行','一般明細'].map(t=>btn('source',t,t,source===t?'selected':'')).join('')}</div>
    <div class="pair">${select('sourceAccount','預設帳戶',[['','逐筆確認'],...pay(S)],account)}${field('period','明細月份',month,'type="month"')}</div>
    ${hint('缺少年份或月份時採用上方期間。發票未標明付款方式，請依實際扣款選擇帳戶。')}
    <label class="source">${icon('import')}選取截圖、CSV 或文字版 PDF<input type="file" id="upload" multiple accept="image/*,.csv,.tsv,.txt,.pdf,text/csv,application/pdf"></label>
    ${hint('選圖或 PDF 時會下載辨識工具。檔案留在本機，辨識後請核對原始明細。')}
    <details ${importText?'open':''}><summary>貼上文字或查看 CSV 格式</summary>
      <textarea id="paste" aria-label="貼上明細" placeholder="日期,店家,金額,帳戶,分類" rows="4">${esc(importText)}</textarea>
      ${hint('支援常見收支與存提款欄位。日期可用西元或民國年，含千分位的 CSV 金額需加雙引號。')}
      ${btn('parse','整理貼上的內容','','full soft submit')}</details>
    <div id="progress" role="status" class="help">${esc(progress)}</div>
  </section>
  <section id="inbox"><div class="spread"><h2>待確認 · ${S.inbox.length} 筆</h2><small>尚未入帳</small></div>
    ${notice?`<div class="notice">${esc(notice)}</div>`:''}${inbox()}</section>`;
}
let shownSnapshots=[];
function settings(){
  shownSnapshots=history.slice();
  return `<section><h2>帳本設定</h2><div class="actions">${btn('account','新增帳戶')}${btn('category','新增分類')}</div>
    ${hint('目前有 '+S.accounts.length+' 個帳戶、'+S.entries.length+' 筆交易、'+S.inbox.length+' 筆待確認。')}
    ${hint('最後儲存 '+stamp(S))}</section>
    <section><h2>備份與還原</h2>${hint('帳本保存在目前裝置與瀏覽器。網站改版會沿用帳本，清除網站資料前請先另存備份。')}
    <div class="actions">${btn('export','匯出 JSON','','soft')}${btn('encrypted','匯出加密檔')}</div>
    ${broken?btn('rescue','另存原始資料','','full submit'):''}
    ${field('pass','加密密語','', 'type="password" autocomplete="off" placeholder="加密或解密時填寫，至少 12 字元"')}
    ${hint('忘記密語將無法解密。一般 JSON 檔為明文，請自行妥善保管。')}
    <label class="source">從 JSON 或加密檔還原<input type="file" id="restore" accept=".json,.ld,application/json"></label>
    <details><summary>本機歷史快照 · ${history.length} / 10</summary>${history.map((s,i)=>`<div class="line"><div>${stamp(s)}<small>${s.entries.length} 筆交易 · ${s.inbox?.length||0} 筆待確認</small></div>${btn('snapshot','還原',i)}</div>`).join('')||hint('首次儲存後會保留前一份紀錄。')}</details>
    </section>
    <section><details><summary>私人雲端同步 · 手動</summary>
      ${hint('使用自己的 HTTPS WebDAV 檔案空間，需允許本網站跨來源讀寫與 ETag。兩台裝置使用相同網址及上方加密密語。可直接將加密檔存到 iCloud 雲碟，換機後再還原。')}
      ${field('url','私人檔案網址','','type="url" placeholder="https://…/little-days.ld" autocomplete="off"')}
      ${field('user','WebDAV 使用者名稱','','autocomplete="off"')+field('secret','WebDAV 應用程式密碼','','type="password" autocomplete="off"')}
      ${hint('只連線到你信任的私人伺服器。採整本取代，不自動合併，請先下載最新版本再修改。帳密不寫入帳本。')}
      <div class="actions">${btn('pull','從雲端還原')}${btn('push','上傳加密帳本','','soft')}</div></details></section>
    <div class="foot">LITTLE DAYS　·　6.0　｜　本機帳本</div>`;
}
function draw(){
  $('#warning').hidden=!warning;$('#warning').textContent=warning;
  const count=S.inbox.length;
  $('#topImport').innerHTML=icon('import')+'匯入'+(count?' · '+count:'');
  document.querySelectorAll('nav button').forEach(b=>{b.classList.toggle('active',b.dataset.key===(page==='import'?'add':page));b.setAttribute('aria-current',b.classList.contains('active')?'page':'false')});
  view.innerHTML=({home,records,accounts,settings,add:addPage,import:importPage})[page]();
}
function go(p){page=p;draw();window.scrollTo(0,0)}
function finish(m,toInbox=false){
  form=null;review=null;original=null;perType={};term='';filter='';annual=false;
  go(toInbox?'import':'records');toast(m);
}
async function saveOne(){
  readForm();const e=asEntry();
  if(review){
    const dup=matches(S,e);
    check(!e.invoice||!S.entries.some(x=>x.invoice===e.invoice),'這張發票已存在，請配對或略過。');
    if((dup.length||matches({entries:S.inbox.filter(x=>x.id!==review.id)},e).length)&&!confirm('找到可能重複的交易，確定是另一筆消費？'))return;
  }
  const expected=S.version;
  await write(s=>{
    if(review){
      check(s.version===expected&&s.inbox.some(r=>r.id===review.id),'待確認項目已變動，請重新開啟。');
      s.inbox=s.inbox.filter(r=>r.id!==review.id);
    }
    applyEntry(s,e,original);
  });
  month=e.date.slice(0,7);finish('已儲存紀錄',!!review&&!!S.inbox.length);
}
async function matchEntry(key){
  readForm();const e=asEntry(),target=S.entries.find(x=>x.id===key);
  check(target&&review&&matches(S,e).some(x=>x.id===key),'已找不到對應紀錄，請重新選取。');
  check(!e.invoice||!target.invoice||target.invoice===e.invoice,'發票號碼不同，請分開記錄。');
  check(!e.amount||cents(e.amount)===cents(target.amount),'金額與原交易不同，請先核對折抵或費用。');
  if(!confirm('確認配對到 '+target.date+' '+(target.note||types[target.type])+' '+fmt(target.amount)+' 元？不會再扣款。'))return;
  await write(s=>{
    const x=s.entries.find(a=>a.id===key);
    check(same(x,target)&&s.inbox.some(a=>a.id===review.id),'資料已變更，請重新開啟。');
    x.invoice=e.invoice||x.invoice||'';
    x.source=[...new Set([...(x.source||'').split('、'),review.source].filter(Boolean))].join('、');
    s.inbox=s.inbox.filter(a=>a.id!==review.id);
  });
  month=target.date.slice(0,7);finish('已配對，餘額不變',!!S.inbox.length);
}
async function batch(){
  const ids=new Set([...document.querySelectorAll('input[name=batch]:checked')].map(n=>n.value));
  const list=S.inbox.filter(x=>ids.has(x.id));check(list.length,'請先勾選資料完整的項目。');
  if(!confirm('確認將 '+list.length+' 筆資料寫入帳本？'))return;
  await write(s=>{
    for(const r of list){
      check(s.inbox.some(x=>same(x,r))&&!missing(r)&&!matches(s,r).length,'有資料已變更或重複，請重新核對。');
      const e={...r,own:0};delete e.raw;applyEntry(s,e);
    }
    s.inbox=s.inbox.filter(x=>!ids.has(x.id));
  });
  month=list[0].date.slice(0,7);finish('已匯入 '+list.length+' 筆',!!S.inbox.length);
}
async function ingest(files){
  const ctx={s:S,month,account,source},rows=[];let skipped=0;const errors=[];
  const notify=t=>{progress=t;if($('#progress'))$('#progress').textContent=t};
  const parse=(text,csv)=>{const r=parseText(text,ctx,csv);rows.push(...r.rows);skipped+=r.skipped};
  if(!files)parse(importText,false);
  else{
    for(const file of files){
      try{
        check(file.size<32*1024*1024,'請使用小於 32 MB 的檔案。');
        if(file.type.startsWith('image/'))parse(await (await import('./scan.js?v=6')).imageText(file,notify),false);
        else if(/\.pdf$/i.test(file.name))parse(await (await import('./scan.js?v=6')).pdfText(file,notify),false);
        else parse(await readTextFile(file),/\.(csv|tsv)$/i.test(file.name));
      }catch(e){errors.push(file.name+'：'+(e.message||'請改貼文字'))}
    }
  }
  let added=0,dups=0;
  if(rows.length)await write(s=>{
    const known=new Set(s.inbox.map(x=>x.invoice).filter(Boolean));
    for(const r of rows){
      if(r.invoice&&known.has(r.invoice)){dups++;continue}
      s.inbox.push(r);added++;if(r.invoice)known.add(r.invoice);
    }
  });
  notice='加入 '+added+' 筆'+(dups?'，待確認清單已存在 '+dups+' 筆':'')+(skipped?'，略過 '+skipped+' 行，請核對原始明細':'')+'。'+errors.join(' ');
  if(!files&&added)importText='';
  progress='';draw();$('#inbox').scrollIntoView({block:'start'});
}
function download(body,file){
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([body],{type:'application/octet-stream'}));
  a.href=url;a.download='little-days-'+today()+file;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
async function confirmRestore(data,expected){
  const s=normalize(data);
  if(!confirm('備份有 '+s.entries.length+' 筆交易、'+s.accounts.length+' 個帳戶及 '+s.inbox.length+' 筆待確認。確定取代目前 '+S.entries.length+' 筆交易？原帳本會保留在歷史快照。'))return;
  await restore(s,expected);form=review=original=null;go('settings');toast('已還原，原帳本已保留快照');
}
async function accountAction(action,name){
  const a=S.accounts.find(x=>x.name===name),isOpen=action==='opening',bal=balance(S,a);
  check(isOpen||bal!==null,'請先設定期初餘額。');
  const value=prompt(isOpen?'請填第一筆交易之前的餘額，信用卡欠款填負數':'請填目前實際餘額，系統只核對差額',isOpen?a.opening??'':bal);
  if(value===null)return;
  const n=Number(value.replaceAll(',',''));
  check(value.trim()&&okMoney(n)&&(a.kind!=='points'||Number.isInteger(n)),'請輸入有效的餘額。');
  const expected=S.version;
  await write(s=>{
    check(expected===s.version,'帳本剛有異動，請重新核對。');
    if(isOpen)s.accounts.find(x=>x.name===name).opening=n;
    else s.checks={...s.checks,[name]:{actual:n,date:today()}};
  });draw();toast(isOpen?'已儲存期初餘額':n===bal?'餘額相符':'差額 '+whole(cents(n)-cents(bal))+'，帳面餘額未更動');
}


// 事件統一委派，來自備份和文字辨識的內容不會插入可執行的事件字串。
async function action(k,x){
  readForm();
  switch(k){
    case 'nav':
      if(x==='add'&&!form)return edit('expense');
      return go(x);
    case 'shift':shift(Number(x));return draw();
    case 'period':annual=x==='y';return draw();
    case 'month':annual=false;month=month.slice(0,5)+x;return draw();
    case 'all':filter=term='';return go('records');
    case 'new':return edit(x);
    case 'edit':return edit(null,S.entries.find(r=>r.id===x));
    case 'review':return edit(null,null,S.inbox.find(r=>r.id===x));
    case 'card':edit('card');form.to=x;return draw();
    case 'repay':{
      const a=S.entries.find(e=>e.id===x);edit('repay');form.amount=pending(S,a)/100;form.link=x;form.note=a.note;return draw();
    }
    case 'mode':
      if(x==='import')return go('import');
      if(page==='import'){if(!form)return edit(x);page='add';if(group(form.type)===x)return go('add')}
      if(group(form.type)!==x)return switchType(x);
      return;
    case 'type':return switchType(x);
    case 'cancel':{const p=review?'import':original?'records':'home';form=original=review=null;return go(p)}
    case 'save':return saveOne();
    case 'delete':
      if(!confirm('確定刪除此筆交易？'))return;
      await write(s=>{
        check(same(s.entries.find(e=>e.id===original.id),original),'這筆紀錄已變更，請重新開啟。');
        check(!s.entries.some(e=>e.link===original.id),'請先處理這筆代墊的還款。');
        s.entries=s.entries.filter(e=>e.id!==original.id);
      });
      return finish('已刪除交易');
    case 'import':return go('import');
    case 'source':source=x;account='';notice='';return draw();
    case 'parse':return ingest();
    case 'selectValid':{
      const list=[...document.querySelectorAll('input[name=batch]:not(:disabled)')];
      const yes=!list.every(n=>n.checked);list.forEach(n=>n.checked=yes);return;
    }
    case 'match':return matchEntry(x);
    case 'remove':
      await write(s=>{s.inbox=s.inbox.filter(r=>r.id!==x)});return finish('已略過',true);
    case 'clearList':{
      const list=S.inbox;
      if(!confirm('清空待確認清單？已入帳交易會保留。'))return;
      await write(s=>{check(same(list,s.inbox),'待確認項目剛有變更，請重新檢查。');s.inbox=[]});
      notice='';if(review)form=review=null;return draw();
    }
    case 'batch':return batch();
    case 'reconcile':case 'opening':return accountAction(k,x);
    case 'category':case 'account':{
      const isCat=k==='category',name=prompt(isCat?'新增分類名稱':'新增帳戶名稱')?.trim();if(!name)return;
      const kind=isCat?'':({'1':'cash','2':'credit','3':'points'})[prompt('輸入帳戶類型編號，1 存款或現金、2 信用卡、3 點數','1')];
      if(!isCat&&!kind)return;
      await write(s=>{
        check(!s.cats.includes(name)||!isCat,'這個分類已存在。');
        if(isCat)s.cats.push(name);else s.accounts.push({name,kind,opening:null});
      });
      draw();return toast('已新增 '+name);
    }
    case 'export':return download(JSON.stringify(S),'.json');
    case 'rescue':return download(broken,'-original.json');
    case 'encrypted':return download(await seal(S,v('pass')),'.ld');
    case 'snapshot':return confirmRestore(shownSnapshots[Number(x)],S);
    case 'push':case 'pull':{
      const current=S;
      const res=await sync({url:v('url'),user:v('user'),secret:v('secret'),pass:v('pass')},current,k==='push');
      if(k==='pull')return confirmRestore(res,current);
      if(res!==false)toast('已同步加密備份');
    }
  }
}
async function run(fn){
  if(busy){toast('處理中，請稍候');return}
  busy=true;document.body.setAttribute('aria-busy','true');
  const block=$('#upload');if(block)block.disabled=true;
  try{await fn()}catch(e){toast(e.message||'操作無法完成，請再試一次。',true);if($('#progress'))$('#progress').textContent=''}
  finally{if(block)block.disabled=false;busy=false;document.body.removeAttribute('aria-busy')}
}
document.addEventListener('click',e=>{
  const node=e.target.closest('button[data-do]');if(!node)return;
  run(()=>action(node.dataset.do,node.dataset.key));
});
view.addEventListener('input',e=>{
  const el=e.target;
  if(el.id==='search'){term=el.value;$('#rows').innerHTML=filtered()}
  if(el.id==='paste')importText=el.value;
  if(page==='add'){readForm();if(review)$('#matches').innerHTML=duplicateBox()}
});
view.addEventListener('change',e=>{
  const el=e.target;
  if(el.id==='filter'){filter=el.value;$('#rows').innerHTML=filtered()}
  if(el.id==='sourceAccount')account=el.value;
  if(el.id==='period'&&el.value)month=el.value;
  if(el.id==='upload'&&el.files.length){const files=[...el.files];el.value='';run(()=>ingest(files))}
  if(el.id==='restore'&&el.files.length)run(async()=>{
    const current=S,file=el.files[0];el.value='';
    let parsed;try{parsed=JSON.parse(await file.text())}catch{throw Error('無法讀取檔案，請選擇帳本備份。')}
    await confirmRestore(await unpack(parsed,v('pass')),current);
  });
  if(page!=='add')return;
  if(el.id==='from')untouched=false;
  if(el.id==='link'){
    const a=S.entries.find(x=>x.id===el.value);if(a)$('#amount').value=pending(S,a,form.id)/100;
  }
  // 只在使用者尚未自行變更帳戶時提供常用店家帶入，編輯舊交易不重算。
  if(untouched&&['expense','advance'].includes(form.type)){
    if(el.id==='cat'&&el.value==='飲食'&&pay(S).includes(defaults[0]))$('#from').value=defaults[0];
    if(el.id==='note'&&Object.hasOwn(S.rules,el.value.trim())){
      const rule=S.rules[el.value.trim()];
      if(S.cats.includes(rule?.cat))$('#cat').value=rule.cat;
      if(pay(S).includes(rule?.from))$('#from').value=rule.from;
    }
  }
  readForm();
});
await start(()=>{
  if(page==='add'){readForm();if(review)$('#matches').innerHTML=duplicateBox();toast('其他分頁已更新，已保留目前輸入內容。')}
  else if(page==='settings'||page==='import'){toast('帳本已更新，請重新開啟此頁查看最新版本。')}
  else draw();
});
draw();

