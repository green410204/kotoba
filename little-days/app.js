import {categoryGrid} from './categories.js?v=7.3';
import {openLogos,saveLogo} from './logos.js?v=7.3';
import {openingPage,previewOpenings,saveOpenings} from './positions.js?v=7.2.1';
import {stockPages} from './stock-view.js?v=7.9';
import {refresh,marketDay,setPrice,importOtc} from './quotes.js?v=7.9';
import {portfolio,stockTitle,trades,investmentChange,incomeSources} from './invest.js?v=7.2';
import {state as S,start,write,history,warning,restore,broken} from './store.js?v=7.8';
import {preferredAccount,defaults,types,fmt,cents,today,id,clone,check,points,inflow,pay,balance,cost,totals,okMoney,same,normalize,applyEntry,invCode,matches,validDay} from './ledger.js?v=7.8';
import {recoverable,moveToBin,restoreItem,movements} from './safeguards.js?v=7.8';
import {flow,personLabel,shared,settlement,calcShares,percent,mood,lineAccount,outstanding,paymentGroups,difference,shareChanges,applied,ownCost} from './sharing.js?v=7.6';
import {receiptText,compact} from './receipt.js?v=7.2';
import {seal,unpack,sync} from './backup.js?v=7.8';
import {areas,areaOf,savingsViews,readDeposit,recordDeposit} from './savings.js?v=7.8';
const $=sel=>document.querySelector(sel),v=name=>$('#'+name)?.value??'',view=$('#view');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const iconPaths={
  search:'M20.5 20.5 16 16M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0',
  refresh:'M20 10a8 8 0 1 0-2 7M20 4v6h-6',
  stocks:'M3 3v17h18M7 16v-2m5 2v-5m5 5V9M6 10l5-4 4 1 5-4',
  categories:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  pet:'M4 9 3 3l6 3q3-1 6 0l6-3-1 6q2 3 1 7-2 5-9 5t-9-5q-1-4 1-7M8 12v1m8-1v1m-5 3h2',
  people:'M15 21v-2q0-5-6-5t-6 5v2m10-14a4 4 0 1 1-8 0 4 4 0 0 1 8 0m4-3a4 4 0 0 1 0 7m0 4q5 0 5 6',
  backup:'M12 4v11m-4-4 4 4 4-4M4 14v6h16v-6',
  undo:'M4 10a8.5 8.5 0 1 1 .5 6M4 4v6h6M12 7v6l3 2',
  camera:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  gallery:'M3 3h18v18H3zM3 17l5-5 4 4 4-6 5 7M10 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  home:'M3 10 12 3l9 7v10H3ZM9 20v-7h6v7',
  savings:'M2 9l10-6 10 6H2ZM5 12v6m5-6v6m4-6v6m5-6v6M2 21h20',
  eye:'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  eyeOff:'M3 3l18 18M10 5.2a10 10 0 0 1 2-.2c6.4 0 10 7 10 7a18 18 0 0 1-3.1 4M6.1 7A19 19 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 5-1.3M9.9 9.9a3 3 0 0 0 4.2 4.2',
  add:'M12 4v16M4 12h16',accounts:'M20 8V5L5 4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16V8H5a2 2 0 0 1-2-2m18 6h-5v4h5',
  settings:'M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0m8 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  import:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',prev:'m15 6-6 6 6 6',next:'m9 6 6 6-6 6'
};
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${iconPaths[k]}"/></svg>`;
const btn=(doWhat,label,key='',cls='')=>`<button type="button" data-do="${doWhat}" data-key="${esc(key)}" class="${cls}">${label}</button>`;
const opt=(values,current)=>values.map(i=>{const [value,text]=Array.isArray(i)?i:[i,i];return `<option value="${esc(value)}" ${value===current?'selected':''}>${esc(text)}</option>`}).join('');
const field=(name,label,value='',extra='')=>`<label>${label}<input id="${name}" value="${esc(value)}" ${extra}></label>`;
// 選單顯示最新名稱，值沿用原交易的穩定鍵，保留預設付款、點數折抵和還款關聯。
const accountName=key=>S.accounts.find(a=>a.name===key)?.label||key;
function select(name,label,values,current){
  const list=['from','to','quickAccount'].includes(name)?values.map(k=>Array.isArray(k)?k:[k,accountName(k)]):values;
  return `<label>${label}<select id="${name}">${opt(list,current)}</select></label>`;
}
const hint=t=>`<p class="help">${t}</p>`;
const whole=n=>fmt(n/100);
const pad=n=>String(n).padStart(2,'0');
const sortDate=(a,b)=>b.date.localeCompare(a.date);
const stamp=s=>s.savedAt?new Date(s.savedAt).toLocaleString('zh-TW',{hour12:false}):'初始版本';
const nav={home:'首頁',savings:'存款',add:'記帳',stocks:'股票',settings:'設定'};
$('nav').innerHTML=Object.entries(nav).map(([k,t])=>btn('nav',icon(k)+t,k)).join('');
let page='home',month=today().slice(0,7),annual=false,term='',filter='',busy=false,timer;
let form,original=null,review=null,perType={},untouched=true;
// 名單只在使用者的瀏覽器保存。首次開啟可從網址片段帶入姓名，隨即清除片段。
const namesKey='littleDaysLocalNames';
const cleanNames=text=>[...new Set(String(text).split(/[,，、\n]/).map(n=>n.trim()).filter(n=>n&&n.length<=32))].slice(0,80);
function loadNames(){
  let list=[];
  try{list=cleanNames(localStorage.getItem(namesKey)||'')}catch{}
  const data=new URLSearchParams(location.hash.slice(1)).get('p');
  if(data&&data.length<2500){
    try{
      const raw=atob(data.replaceAll('-','+').replaceAll('_','/'));
      const names=cleanNames(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(raw,c=>c.charCodeAt(0))));
      if(names.length&&!list.length){
        list=names;localStorage.setItem(namesKey,names.join(','));
      }
    }catch{}
    window.history.replaceState(null,'',location.pathname+location.search);
  }
  return list;
}
let nicknames=loadNames();
const roster=()=>[...new Set(['爸爸','媽媽','哥哥','姐姐',...nicknames,'朋友','同事','其他'])];
function personChoice(p,i){
  const list=roster(),custom=p.custom||!!p.name&&!list.includes(p.name)||p.name==='其他';
  return `<div class="choosePerson">${select('pchoice'+i,'對象 '+(i+1),[['','稍後再選'],...list],custom?'其他':p.name)}
    ${custom?field('pname'+i,'自訂稱呼',p.name==='其他'?'':p.name,'autocomplete="off" placeholder="選填" maxlength="32"'):''}</div>`;
}
function nameSettings(){
  return `<section><h2>代墊與分帳對象</h2>
    <label>常用暱稱<textarea id="personalNames" rows="2" placeholder="用頓號隔開">${esc(nicknames.join('、'))}</textarea></label>
    ${hint('家庭成員、朋友、同事和其他已內建。暱稱保存在這個瀏覽器，修改不會變動舊帳。')}
    ${btn('saveNames','儲存名單','','soft full submit')}</section>`;
}
const signed=n=>(n<0?'−':n>0?'+':'')+whole(Math.abs(n));
const savingsUI=savingsViews({btn,field,esc,icon,signed,select,rows});
let depositDraft=null,fromDeposit=null;
// 只暫存檢視位置，返回時以最新帳本重算。單一帳戶的顯示授權不跨帳戶使用。
function returnToDeposit(){
  depositDraft={...fromDeposit,date:today(),masked:maskSavings};fromDeposit=null;
  go('deposit');
}
// 僅在本機記住顯示偏好，不變更帳本、備份或交易版本。
const maskKey='littleDays.savings.hidden';
let maskSavings=false;
try{maskSavings=localStorage.getItem(maskKey)==='1'}catch{/* 無法保存偏好時，這個分頁仍可切換。 */}
window.addEventListener('storage',event=>{
  if(event.key!==maskKey)return;
  maskSavings=event.newValue==='1';
  if(page==='savings')draw();
  if(page==='deposit'&&maskSavings&&depositDraft?.name&&!depositDraft.editing){depositDraft.masked=true;draw()}
});
// 儲存前顯示校正幅度。跨日、其他分頁更新時保留輸入，寫入前另核對帳本版本。
function showDepositPreview(){
  const node=$('#depositPreview'),raw=v('depositAmount');
  if(!node)return;
  node.textContent='';
  if(!raw||depositDraft.before===null)return;
  let n;
  try{n=readDeposit(raw,v('cardSide'))}catch{return}
  const diff=cents(n)-cents(depositDraft.before);
  node.textContent=diff?'儲存後校正 '+signed(diff)+' 元，保留原期初餘額。':'與帳面餘額相符';
}
function bankLine(es){
  const {paid,banks}=movements(S,es);
  if(!paid)return '';
  return `<section class="cardDebits"><div class="spread"><h2>繳卡費扣款</h2><b>−NT$ ${whole(paid)}</b></div>
    ${[...banks].map(([name,n])=>`<div class="spread"><span>${esc(accountName(name))}</span><b>−${whole(n)} 元</b></div>`).join('')}
    <small>已從付款帳戶扣除。刷卡時已記消費，繳款不重複計入個人淨支出。</small>
    ${btn('cardList','查看繳款明細','','flat')}</section>`;
}
function accountChange(a,n){
  if(a.kind!=='cash')return '';
  const date=today(),posted=S.entries.filter(e=>e.date<=date);
  const change=posted.reduce((sum,e)=>sum+flow(e,a.name),0);
  const paid=posted.filter(e=>e.from===a.name&&isCard(e)).sort(sortDate)[0];
  return (n===null?`<small>已記錄的累計異動 ${signed(change)} 元，設定期初後顯示餘額。</small>`:'')+
    (paid?`<small>${paid.date} 繳卡費扣款 −${fmt(paid.amount)} 元</small>`:'');
}
// 回收區與舊版快照都只提供單筆復原，不改動當前帳本的其他交易。
let allDates=false,lastRemoved='',recoveryRows=[];
function recoveryButtons(){
  const candidates=recoverable(S,history);
  const last=candidates.find(r=>r.entry.id===lastRemoved);
  return `${last?`<div class="undoBox"><div>已移至回收區<small>${esc(displayName(last.entry))} · ${fmt(last.entry.amount)} 元</small></div>${btn('undo','復原',last.entry.id,'soft')}</div>`:''}
  <div class="recordTools">${btn('dates',allDates?'回到所選期間':'全部月份 · '+S.entries.length+' 筆','','flat')}
  ${btn('recovery','找回紀錄'+(candidates.length?' · '+candidates.length:''),'','flat')}</div>`;
}
function recovery(){
  recoveryRows=recoverable(S,history);
  return `<section><div class="spread"><h2>找回紀錄</h2>${btn('backRecords','回明細','','flat')}</div>
    <small>帳本目前有 ${S.entries.length} 筆。此處列出回收區，以及最近 ${history.length} 份本機快照中、目前帳本沒有的紀錄。可逐筆復原，不會取代其他資料。</small>
    <div class="actions">${btn('every','查看全部月份','','soft')}${btn('export','備份目前帳本')}</div>
    ${recoveryRows.map(({entry:e,at,source})=>`<div class="line"><div><small>${e.date} · ${esc(types[e.type])} · ${source}</small>
      <b>${esc(displayName(e))}　${fmt(e.amount)}${points(e.type)?' 點':' 元'}</b>
      <small>${esc([e.from,e.to].filter(Boolean).map(accountName).join(' → '))}${e.photo?' · 附照片':''}</small>
      ${at?`<small>${source==='回收區'?'移除':'快照'}時間 ${esc(stamp({savedAt:at}))}</small>`:''}</div>
      ${btn('undo','復原',e.id,'soft')}</div>`).join('')||'<div class="empty">目前沒有可找回的紀錄。請確認正在使用原本記帳的裝置與瀏覽器。</div>'}
    </section>`;
}
async function undoOne(key){
  const target=recoverable(S,history).find(r=>r.entry.id===key);
  check(target,'找不到這筆紀錄，請重新查看明細。');
  const e=target.entry;
  const similar=S.entries.some(x=>x.date===e.date&&x.type===e.type&&x.amount===e.amount&&x.from===e.from&&x.to===e.to);
  if((similar||target.source==='歷史快照')&&!confirm((similar?'帳本內已有同日同額的類似紀錄。':'')+'只復原 '+e.date+' 的「'+displayName(e)+'」 '+fmt(e.amount)+(points(e.type)?' 點':' 元')+'？'))return;
  await write(s=>{restoreItem(s,target)});
  lastRemoved='';filter=term='';allDates=true;showMonthly();toast('已復原這筆紀錄，其他交易保留。');
}
async function removeOne(){
  const target=clone(original);
  if(!target)return;
  const message='將 '+target.date+' 的「'+displayName(target)+'」 '+fmt(target.amount)+(points(target.type)?' 點':' 元')+' 移至回收區？'+(settlement(target)?'這筆收付款會回到待結清。':'');
  if(!confirm(message))return;
  await write(s=>{moveToBin(s,target)},false,target.id);
  lastRemoved=target.id;form=original=review=quick=null;perType={};
  // 沿用原本的年報、月份及搜尋條件，避免其他月份的資料突然從畫面消失。
  showMonthly();
}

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
function chart(es){
  const ms=Array.from({length:12},(_,i)=>[pad(i+1),totals(es.filter(x=>Number(x.date.slice(5,7))===i+1),S.entries).net]);
  const max=Math.max(1,...ms.map(x=>Math.abs(x[1])));
  return `<section><h2>各月淨支出</h2><div class="chart">${ms.map(([k,n])=>btn('month','<i style="height:'+Math.abs(n)/max*80+'%;'+(n<0?'background:#ce936e':'')+'"></i>'+Number(k),k,month.endsWith(k)?'active':'')).join('')}</div>
    <details><summary>查看每月金額</summary>${ms.map(([m,n])=>`<div class="line"><span>${Number(m)} 月</span><b>${whole(n)} 元</b></div>`).join('')}</details></section>`;
}
const moodName={wave:'陪你記帳',happy:'開心',worry:'緊張',sad:'哭哭'};
const kitty=(face='wave',size='')=>`<span role="img" class="pet ${face} ${size}" aria-label="${esc(S.pet.name)} · ${moodName[face]}"></span>`;
function petSettings(){
  return `<section id="companion"><div class="row">${kitty('wave','little')}<div><h2>我的記帳貓</h2><small>愛收集硬幣，最喜歡抱著花花零錢包。</small></div></div>
    ${btn('openLogos','更換貓咪圖示','','soft full submit')}
    ${field('petName','貓咪名字',S.pet.name,'maxlength="14"')}
    ${field('budget','每月預算（元）',S.pet.budget||'','inputmode="decimal" placeholder="留白就用當月收入"')}
    ${field('limit','剩餘多少百分比時開始緊張',S.pet.limit,'type="number" inputmode="numeric" min="1" max="99"')}
    <div class="faces">${['happy','worry','sad'].map((k,i)=>`<div>${kitty(k,'mini')}<small>${['還有餘裕','快見底','結餘為負'][i]}</small></div>`).join('')}</div>
    ${hint('未設預算時，貓咪看當期現金淨變動，扣除股票交割的影響。設定預算後，改按預算減個人淨支出計算，年報使用 12 個月的預算。')}
    ${btn('petSave','儲存設定','','primary full submit')}</section>`;
}
let dueLines=[],quick=null;
const dueKey=p=>JSON.stringify([p.e.id,p.id,p.kind]);
function reminders(){
  dueLines=outstanding(S).sort((a,b)=>a.e.date.localeCompare(b.e.date));
  if(!dueLines.length)return '';
  return `<section class="reminders"><div class="spread"><h2>代墊與分帳</h2><small>所有月份 · ${dueLines.length} 筆</small></div>${['repay','payback'].map(kind=>{
    const list=dueLines.filter(r=>r.kind===kind),incoming=kind==='repay';
    if(!list.length)return '';
    return `${list.map(p=>{
      const i=dueLines.indexOf(p),active=quick?.dueSnapshot===dueSnapshot(p);
      // 提醒只顯示未結餘額。點左側原單即可查看該筆支出的分次還款。
      return `<div class="due"><div class="spread"><button class="dueSource" data-do="source" data-key="${esc(p.e.id)}"><b>${esc(p.name)} · ${whole(p.left)} 元</b><small>${p.e.date.slice(5).replace('-','/')}　${esc(p.e.note||p.e.cat||'未命名')} · ${p.e.type==='advance'?'代墊':'分帳'} ${icon('next')}</small></button>
      <button data-do="quick" data-key="${i}" role="checkbox" aria-checked="${active}" class="paidCheck ${active?'selected':''}"><i>${active?'✓':''}</i>${incoming?'已收款':'已還款'}</button></div>
      ${active?quickPanel(p,i):''}</div>`;
    }).join('')}`;
  }).join('')}</section>`;
}
// 依本機日期選一句，持久化的只有選句序號。相鄰兩天避免同句，分類內容依目前報表重新核對。
let dailyPick=null;
function dailyLine(cats){
  const date=today(),top=[...cats].filter(([k,n])=>n>0&&k!=='未分類'&&k.length<=6).sort((a,b)=>b[1]-a[1])[0]?.[0];
  const lines=['小錢也有自己的去處。','記一筆，心裡有底。','今天也慢慢來，喵。','想買的，先睡一晚再決定。','先留一點給明天的自己。','今天的零錢，回家了嗎？','偶爾犒賞自己也很好。','記得看看昨天的小額支出。','一天一筆，慢慢累積。','喝口水，陪你對對帳。'];
  const period=annual?'這一年':'這個月';
  if(top){
    lines[0]=period+'花最多的是'+top+'。';
    lines[7]=top+'是'+period+'的支出大宗。';
  }
  if(dailyPick?.date!==date){
    const key='littleDays.dailyLine.1';
    try{dailyPick=JSON.parse(localStorage.getItem(key))||dailyPick}catch{}
    if(dailyPick?.date!==date||!Number.isInteger(dailyPick?.i)||!lines[dailyPick.i]){
      const choices=lines.map((_,i)=>i).filter(i=>i!==dailyPick?.i);
      dailyPick={date,i:choices[Math.floor(Math.random()*choices.length)]};
      try{localStorage.setItem(key,JSON.stringify(dailyPick))}catch{/* 儲存受限時，當日仍沿用記憶體內的選句。 */}
    }
  }
  return lines[dailyPick.i];
}
// 跨日只換小語，不重建正在搜尋或輸入還款金額的首頁。
function updateLine(){
  const line=$('.hero .meta');
  if(line&&dailyPick?.date!==today())line.textContent=dailyLine(totals(visible(),S.entries).cats);
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateLine()});
setInterval(updateLine,60000);
function hero(es,t){
  const {change}=movements(S,es);
  // 生活結餘扣除股票交割的影響，避免買進讓貓咪誤報超支。
  const investing=investmentChange(es);
  const {base,budget,left,face}=mood(S,t,annual,change-investing);
  const owed=outstanding(S).filter(p=>p.kind==='repay').reduce((n,p)=>n+p.left,0);
  return bar()+`<section class="hero tone-${left<0?'negative':left>0?'positive':'zero'}"><div class="heroTop"><div>
    <div class="kicker">${annual?'年度':'當月'}${budget?'預算剩餘':investing?'生活結餘':'現金結餘'}</div>
    <div class="amount"><span>NT$</span> ${whole(left)}</div>
    <div class="meta">${esc(dailyLine(t.cats))}</div></div>
    <button class="petButton" data-do="pet" aria-label="調整貓咪與預算">${kitty(face,'heroPet')}</button></div>
    ${base>0?`<div class="meter"><i style="width:${Math.min(100,Math.max(0,100*left/base))}%"></i></div><div class="spread meterText"><span>${budget?'預算':'收入'} ${whole(base)} 元</span><span>剩 ${Math.max(0,Math.floor(left/base*100))}%</span></div>`:''}
    <div class="stats"><div><small>收入</small><b>${whole(t.income)}</b></div><div><small>個人淨支出</small><b>${whole(t.net)}</b></div><div><small>待收款</small><b>${whole(owed)}</b></div></div>
  </section>${bankLine(es)}${reminders()}${annual?chart(es):''}`;
}
// 搜尋只替換結果列，以免中文輸入法失去焦點。原有的跨月份、類型與復原功能收進篩選區。
function monthly(){
  return `<section id="monthly"><div class="spread monthlyHead"><h2>明細</h2>
    <label class="inlineSearch">${icon('search')}<input type="search" id="search" aria-label="搜尋明細" placeholder="搜尋明細" value="${esc(term)}"></label></div>
    <details class="recordFilters" ${filter||allDates||lastRemoved?'open':''}><summary>${allDates?'全部月份':annual?'全年':Number(month.slice(5))+' 月'} · <span id="matchCount" aria-live="polite"></span> 筆 · 篩選</summary>
    ${recoveryButtons()}
    <select id="filter" aria-label="篩選類型">${opt([['','所有類型'],['split','分帳'],['card','繳卡費'],...Object.entries(types).filter(([k])=>!points(k)&&k!=='refund'||S.entries.some(e=>e.type===k))],filter)}</select>
    </details><div id="rows"></div></section>`;
}
function showMonthly(){
  go('home');
  $('#monthly').scrollIntoView({block:'start'});
}
const isCard=e=>e.type==='transfer'&&pay(S,'credit').includes(e.to);
function updateResults(){
  const listed=allDates?S.entries.slice().reverse().sort(sortDate):visible();
  const matched=listed.filter(e=>(!filter||(filter==='split'?e.split:filter==='card'?isCard(e):e.type===filter&&!isCard(e)))&&[e.note,e.cat,types[e.type],isCard(e)?"繳卡費":"",e.person,e.date,fmt(e.amount),e.incomeSource,e.symbol,e.stockName,trades[e.trade],e.tags,accountName(e.from),accountName(e.to),e.invoice,e.amount,e.source,...(e.people||[]).map(p=>p.name),...(e.items||[]).map(i=>i.name)].join(' ').toLowerCase().includes(term.trim().toLowerCase()));
  $('#matchCount').textContent=matched.length;
  $('#rows').innerHTML=rows(matched,'',allDates);
}
function rows(entries,account='',fullDate=false){
  if(!entries.length)return '<div class="empty">這段期間還沒有符合的紀錄</div>';
  const changes=shareChanges(S.entries),date=account?today():null;
  return entries.map(e=>{
    const stock=e.type==='stock',opening=stock&&e.trade==='opening',incoming=inflow(e.type)||stock&&e.trade==='sell',kind=stock?trades[e.trade]:isCard(e)?'繳卡費':e.split?'分帳':types[e.type];
    // 帳戶明細依該帳戶實際流向顯示正負號，轉帳、分帳與卡帳尾差共用餘額公式。
    const change=account?flow(e,account):0;
    const detail=[account||fullDate?e.date.replaceAll('-','/'):e.date.slice(5).replace('-','/'),kind,stock?(e.qty?fmt(e.qty)+' 股':'待補股數'):e.type==='advance'?'':e.cat].filter(Boolean).join(' · ');
    const paid=[e.from,e.to].filter(Boolean).map(accountName).join(' → ');
    const extras=[account&&e.date>date?'尚未計入目前餘額':'',settledDescription(e),stock?'不列入生活收支':'',e.type==='income'&&e.incomeSource?e.note:'',isCard(e)?'付款帳戶已扣款':'',...((e.people||[]).map(p=>personLabel(e.people,p))),e.line?'折抵 '+e.line+' 點':'',e.photo?'明細照片 '+photosOf(e).length+' 張':'',e.adjust?'卡帳調整 '+fmt(e.adjust)+' 元':''].filter(Boolean).join(' · ');
    const amount=account?signed(change):(opening?'成本 ':incoming?'+':isCard(e)?'−':e.type==='transfer'||shared(e)?'':'−')+fmt(e.amount)+(points(e.type)?' 點':'');
    return btn('edit',`<div><b>${esc(isCard(e)?e.note||kind:displayName(e))}</b><small>${esc(detail)}</small><small>${esc(paid)}</small>
      ${extras?'<small class="green">'+esc(extras)+'</small>':''}</div>
      <div class="num ${(account?change>0:incoming)?'green':''}"><strong>${amount}</strong>${shared(e)?'<small>自付 '+whole(cost(e,changes))+'</small>':''}</div>`,e.id,'line record');
  }).join('');
}

function home(){
  const es=visible(),t=totals(es,S.entries),cats=[...t.cats].sort((a,b)=>b[1]-a[1]),total=cats.reduce((n,[,v])=>n+Math.max(0,v),0);
  const colors=['#789675','#d59b71','#c7ae65','#8b9ba3','#b99eaf','#a99d87','#879d94'];
  const distribution=cats.length?`<div class="bar">${cats.map(([,n],i)=>n>0?`<i style="background:${colors[i%7]};flex:${n}"></i>`:'').join('')}</div>${cats.map(([k,n],i)=>`<div class="category"><i class="dot" style="background:${colors[i%7]}"></i>${esc(k)}<b>${whole(n)}</b><small>${n>0?Math.round(n/total*100)+'%':'退款'}</small></div>`).join('')}`:
    `<div class="empty"><p>這${annual?'一年的':'個月的'}消費會依分類顯示在這裡</p>${btn('new','記一筆支出','expense','soft')}</div>`;
  return hero(es,t)+`<section><h2>消費分布</h2>${distribution}</section>
    ${monthly()}`;
}
function accounts(){
  const groups=Object.entries({...areas,points:'點數'}).map(([k,title])=>[title,a=>areaOf(a)===k]);
  return `<section><div class="spread"><h2>帳戶與對帳</h2>${btn('account','新增帳戶','','flat')}</div>${hint('期初餘額請填第一筆紀錄之前的餘額。信用卡欠款填負數，刷卡時累計未繳款，繳卡費才扣銀行餘額。未填信用卡期初時從零計算。')}</section>`+
    groups.map(([title,test])=>{
      const cards=S.accounts.filter(test).map(a=>{
        const n=balance(S,a),c=Object.hasOwn(S.checks,a.name)&&S.checks[a.name],diff=c&&n!==null?cents(c.actual)-cents(n):null;
        const note=diff===null?'尚未核對':esc(c.date)+(diff===0?' 核對相符':' 上次餘額與現值相差 '+whole(diff)+'，請重新核對');
        return `<div class="line"><div><div class="spread"><b>${esc(a.label||a.name)}</b><strong>${n===null?'尚未設定':a.kind==='credit'?(n>0?'溢繳 ':'未繳 ')+fmt(Math.abs(n)):fmt(n)+(a.kind==='points'?' 點':'')}</strong></div>
          <small class="${diff?'bad':''}">${note}</small>${accountChange(a,n)}<div class="actions">${btn('opening','期初',a.name)}${btn('reconcile','核對',a.name,'soft')}${a.kind==='credit'?btn('card','繳卡費',a.name):''}</div></div></div>`;
      }).join('');
      return cards?`<section><h2>${title}</h2>${cards}</section>`:'';
    }).join('');
}
// 代墊是整筆借付。分帳固定在一般支出內，同一張單據只保存一次。
const groups={expense:['expense','advance','card'],income:['income','repay'],transfer:['transfer']};
const title={...types,expense:'一般支出',income:'一般收入',card:'繳卡費',payback:'還款'};
const group=t=>t==='stock'?'expense':['reward','refund'].includes(t)?'income':['redeem','payback'].includes(t)?'expense':Object.keys(groups).find(g=>groups[g].includes(t));
const modes=()=>`<div class="choice large">${Object.entries({expense:'支出',income:'收入',transfer:'轉帳'}).map(([k,t])=>btn('mode',t,k,group(form.type)===k?'chosen':'')).join('')}</div>`;
const newPerson=()=>({id:id(),name:'',amount:''});
const choices=(arr,text)=>[['',text],...arr];
const validNumber=n=>/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(String(n).trim());
const num=x=>Number(String(x??'').replaceAll(',',''));
const moneyField=(k,label,n,ph='0')=>field(k,label,n,`inputmode="decimal" placeholder="${ph}"`);
const canLine=f=>f.type==='expense'&&lineAccount(f.from)&&(!f.split||f.payer==='me');
const net=f=>cents(num(f.amount))-(canLine(f)?cents(f.line):0);
const isShared=f=>f.type==='advance'||f.type==='expense'&&!!f.split;
const paidElsewhere=f=>isShared(f)&&!['me','each'].includes(f.payer);
function blank(t){
  const cash=pay(S,'cash');
  const pick=(arr,x)=>arr.includes(x)?x:arr[0]||'';
  return {id:id(),type:t,date:today(),amount:'',note:'',cat:t==='stock'?'股票':'未分類',
    incomeSource:incomeSources[0],trade:'buy',symbol:'',stockName:'',qty:'',price:'',explicitAmount:false,tags:'',invoice:'',line:'',split:'',items:[],person:'',link:'',payer:'me',people:[newPerson()],
    from:t==='card'||t==='transfer'?pick(cash,defaults[1]):group(t)==='expense'?preferredAccount(S,t==='stock'?'股票':'未分類'):'',
    to:t==='card'?pick(pay(S,'credit'),defaults[5]):t==='transfer'?cash.find(a=>a!==pick(cash,defaults[1])):t==='repay'?pick(cash,'現金'):group(t)==='income'?cash[0]:''};
}
let scanNote='',cardOverride=false,fromSearch=false,sourceDraft=null;
function edit(t,e=null,r=null){
  fromDeposit=page==='deposit'&&e?depositDraft:null;
  fromSearch=page==='home'&&!!e;sourceDraft=null;
  fromBook=(page==='stocks'||page==='holding')&&!!e;original=e?clone(e):null;review=r?clone(r):null;
  const src=e||r,kind=src?(isCard(src)?'card':src.type||'expense'):t;
  form={...blank(kind),...clone(src||{}),type:kind};perType={};untouched=!src;
  if(kind==='stock'){
    form.explicitAmount=!!src;form.qty=form.qty||'';form.price=form.price||'';
    form.lastSymbol=form.symbol;form.suggestedName=form.stockName;
    if(!form.from)form.from=preferredAccount(S,'股票');
    if(!form.to)form.to=preferredAccount(S,'股票');
  }
  if(kind==='income'&&src&&!src.incomeSource){
    // 舊版使用自由輸入的收入來源，原文字保留在備註。
    form.incomeSource=/薪資|薪水|月薪/.test(src.note||'')?'薪資收入':'其他';
  }
  if(!form.people?.length)form.people=[newPerson()];
  // 讀回手動調整的金額；「分別付帳」另用自己的欄位，不會覆蓋均分時的修改。
  if(equalMode(form))for(const p of form.people){
    // 舊版小數均分的原始金額保留，單改日期、姓名或備註不會重分舊帳。
    if(p.fixed||oldShares(form))p.equalAmount=String(p.amount);
    delete p.fixed;
  }

  if(!form.payer)form.payer='me';
  if(src?.line)form.amount=(cents(src.amount)+cents(src.line))/100;
  if(src?.adjust)form.statement=(cents(src.amount)+cents(src.adjust))/100;
  form.closeGap=!!src?.adjust;cardOverride=!!form.statement;scanNote='';go('add');
}
function readForm(){
  if(page!=='add'||!form)return;
  for(const k of ['date','amount','symbol','stockName','qty','price','incomeSource','note','from','to','link','person','line','payer','statement'])if($('#'+k))form[k]=v(k);
  if($('#closeGap'))form.closeGap=$('#closeGap').checked;
  form.people.forEach((p,i)=>{
    if($('#pchoice'+i)){
      p.custom=v('pchoice'+i)==='其他';
      p.name=p.custom?(v('pname'+i).trim()||'其他'):v('pchoice'+i);
    }
    if(!equalMode(form)&&$('#pamt'+i))p.amount=v('pamt'+i);
  });
}
function switchType(t){
  readForm();if(t===form.type)return;
  perType[form.type]=clone(form);
  const next=perType[t]||blank(t);
  for(const k of ['id','date','amount','note','tags','invoice','source','items','photo','extraPhotos','receipt'])next[k]=form[k];
  if(t==='expense'&&!perType[t])next.from=preferredAccount(S,next.cat);
  form=next;delete form.ownDraft;cardOverride=!!form.statement;draw();
}
// 平均分帳上的金額都可以改。改自己的金額時，只讓最後一位吸收差額，其他人維持原金額。
const equalMode=f=>f.type==='expense'&&f.split==='equal';
const shareValue=(p,value)=>p.equalAmount??(p.fixed?p.amount:value);
const previewTotal=f=>Number.isSafeInteger(net(f))&&net(f)>0?net(f):0;
// 舊小數帳只在原始分攤不變時允許沿用。新分攤與重算均以元為單位。
const oldShares=f=>!!f?.people?.length&&(f.precision==='cent'||!Number.isInteger(f.own)||f.people.some(p=>!Number.isInteger(p.amount)));
function resetShares(f){
  $('#toast').hidden=true;
  delete f.precision;
  delete f.ownDraft;
  for(const p of f.people){delete p.equalAmount;delete p.fixed}
}
const shareField=(i,n)=>field('pamt'+i,'分攤金額（元）',n,'inputmode="numeric" placeholder="0"');
function equalControls(f,shares){
  return `<div class="shareTools">
    <div class="spread"><small>每人金額可直接修改</small>${btn('redivide','重新均分','','flat')}</div>
    <label class="ownShare">我負擔（元）<input id="myShare" inputmode="numeric" placeholder="0" value="${esc(f.ownDraft??shares.own)}"></label>
    </div>`;
}

function readShareInput(el){
  const f=form;
  if(!equalMode(f))return;
  if(el.id.startsWith('pamt')){
    delete f.ownDraft;
    f.people[Number(el.id.slice(4))].equalAmount=el.value;
  }else if(el.id==='myShare'){
    // 暫存原始輸入，避免在使用者清空欄位時立刻填回預設金額。
    f.ownDraft=el.value;
    const total=previewTotal(f),others=calcShares(f,total).people.slice(0,-1);
    const rest=total-cents(num(el.value))-others.reduce((s,p)=>s+cents(p.amount),0);
    f.people.at(-1).equalAmount=Number.isFinite(rest)?String(rest/100):'';
  }else if(['amount','line'].includes(el.id))delete f.ownDraft;
}
function unchangedShares(f,shares){
  return !!original?.people&&original.id===f.id&&original.type===f.type&&(original.split||'')===(f.split||'')&&
    original.payer===f.payer&&cents(original.amount)===net(f)&&original.own===shares.own&&
    original.people.length===shares.people.length&&shares.people.every(p=>original.people.some(x=>x.id===p.id&&x.amount===p.amount));
}
function shareError(f,shares){
  if(equalMode(f)){
    if(f.ownDraft!=null&&!validNumber(f.ownDraft))return '請填寫自己的分攤金額。';
    if(f.people.some((p,i)=>!validNumber(shareValue(p,shares.people[i].amount))&&shares.people[i].amount>=0))return '請填寫每個人的分攤金額。';
  }
  if(shares.own<0||shares.people.some(p=>p.amount<0))return '分攤金額超過實付總額，請調整分攤金額。';
  if(unchangedShares(f,shares))return '';
  if(net(f)%100)return '分帳和代墊以整元計算，請將總金額填為整數。';
  if(!Number.isInteger(shares.own)||shares.people.some(p=>!Number.isInteger(p.amount)))return '每人的分攤金額請填整數。';
  return '';
}

function updateShareFields(){
  if(!$('#myShare')||!equalMode(form))return;
  const shares=calcShares(form,previewTotal(form));
  const update=(el,value)=>{if(el!==document.activeElement)el.value=value};
  update($('#myShare'),form.ownDraft??shares.own);
  form.people.forEach((p,i)=>update($('#pamt'+i),shareValue(p,shares.people[i].amount)));
}

function splitBlock(){
  const f=form,a=f.type==='advance';
  if(!a&&f.type!=='expense')return '';
  const top=a?'':`<label class="toggle"><input type="checkbox" id="split" ${f.split?'checked':''}>分帳<span>和其他人一起消費</span></label>`;
  if(!a&&!f.split)return top;
  const suggested=equalMode(f)?calcShares(f,previewTotal(f)):null;
  const other=paidElsewhere(f),custom=f.split==='custom'||a&&f.people.length>1;
  const opts=[['me','我先付'],...(!a?[['each','各自付清']]:[]),...f.people.map((p,i)=>[p.id,personLabel(f.people,p)+' 先付'])];
  return top+`<div class="splitBox">${a?'<b>整筆代墊</b>':'<div class="choice">'+btn('division','平均分帳','equal',custom?'':'chosen')+btn('division','分別付帳','custom',custom?'chosen':'')+'</div>'}
    ${a?hint('自己也有消費時，請在「一般支出」勾選分帳。'):''}
    ${suggested?equalControls(f,suggested):''}
    <small>可先儲存，之後再到明細補選對象。</small>
    ${f.people.map((p,i)=>`<div class="personRow">
      ${personChoice(p,i)}
      ${suggested?shareField(i,shareValue(p,suggested.people[i].amount)):custom&&(!a||!other)?shareField(i,p.amount):''}
      ${f.people.length>1?btn('dropPerson','移除',i,'bare'):''}</div>`).join('')}
    ${a&&other?'':btn('person','＋ 新增一人','','flat')}
    ${select('payer','誰先付款',a&&f.people.length>1?[['me','我先付']]:opts,f.payer)}
    ${custom&&!a?hint('輸入每位對象的金額，餘額歸自己。'):''}
    <div id="shares" class="smallBox">${sharesPreview()}</div></div>`;
}
function sharesPreview(){
  const f=form,n=net(f);
  if(!isShared(f))return '';
  if(!n||n<0)return '請先輸入金額';
  const {own,people}=calcShares(f,n);
  const error=shareError(f,{own,people});
  if(error)return '<span class="bad">'+error+'</span>';
  const remaining=n-people.reduce((a,r)=>a+cents(r.amount),0)-cents(own);
  if(own<0||remaining<0)return '<span class="bad">分攤金額超過實付總額</span>';
  if(remaining>0)return '還有 '+whole(remaining)+' 元未分配';
  // 編輯原單時只提示尚未結清的金額，已收還的部分不重複列入。
  const linked=S.entries.filter(x=>settlement(x)&&x.link===f.id);
  const change=shareChanges(linked).get(f.id)||0;
  const left=(f.payer==='me'?n-cents(own):cents(own))-linked.reduce((sum,x)=>sum+applied(x),0);
  if(left<0)return '<span class="bad">分攤低於已結清金額，請先核對收付款紀錄。</span>';
  const held=left===0&&linked.length&&outstanding(S).some(p=>p.e.id===f.id);
  const due=held?'待結清':f.payer==='each'?'各自支付，不產生待收款':left===0?'已結清':(f.payer==='me'?'我先付，待收 ':'對方先付，我待還 ')+whole(left)+' 元';
  const offset=ownCost(own,change)-cents(own);
  const note=change?`<small>結清後實際自付 ${whole(ownCost(own,change))} 元。${change<offset?'另多收 '+whole(offset-change)+' 元，已入帳。':''}</small>`:'';
  return `<b>我負擔 ${fmt(own)} 元</b>${note}${people.map((p,i)=>`<small>${esc(personLabel(people,p))}　${fmt(p.amount)} 元</small>`).join('')}
    <small>${due}</small>`;
}
// 首頁與完整表單共用相同的預覽和寫入規則。核對明細可攔下同一人同額的跨分頁重複操作。
const selectedDue=(s,f)=>outstanding(s,f.id).find(p=>p.e.id===f.link&&p.id===f.person&&p.kind===f.type);
const dueSnapshot=p=>p?JSON.stringify([dueKey(p),p.left,p.name,p.e.amount,p.history.map(x=>[x.id,x.amount,x.date,x.decision])]):'';
function settlementError(p,f){
  if(!p||f.dueSnapshot!==dueSnapshot(p))return '待結金額已變更，請重新選擇帳目與對象。';
  if(!validNumber(f.amount)||num(f.amount)<0)return '請填寫實際金額。';
  // 舊帳可沿用原先的小數金額，新還款以整元為單位。
  const keep=original?.id===f.id&&original.link===f.link&&original.person===f.person&&original.amount===num(f.amount);
  if(!Number.isInteger(num(f.amount))&&cents(num(f.amount))!==p.left&&!keep)return '收付款金額請填整數。';
  return '';
}
function gapText(f){
  if(!f.person||f.amount==='')return '';
  const p=selectedDue(S,f),err=settlementError(p,f);
  if(err)return '<small class="bad">'+err+'</small>';
  const amount=cents(num(f.amount)),diff=amount-p.left,verb=f.type==='repay'?'收':'還';
  if(!diff)return '';
  const detail=diff<0?'部分還款後還剩 '+whole(-diff)+' 元。':'帳戶按實際金額入帳。';
  return `<div class="splitGap"><b>${diff>0?'多':'少'}${verb} ${whole(Math.abs(diff))} 元</b><small>${detail}</small></div>`;
}
function paymentActions(i='',collecting=false){
  // 首頁收款直接選擇是否結清。完整表單與「已還款」沿用原本的操作。
  if(collecting)return `<div class="paymentActions collectionActions">
    ${btn('keep','部分還款，尚未結清',i,'soft')}
    ${btn('settle','結清款項',i,'primary')}
  </div>`;
  const home=i!=='';
  return `<div class="paymentActions">
    ${btn(home?'settle':'closePayment','結清款項',i,'primary')}
    ${btn(home?'keep':'keepPayment','待結清',i,'soft')}
  </div>`;
}
// 僅在原代墊或分帳內列出完整收還款歷程，每筆仍可獨立編輯。
function historyBlock(p){
  if(!p||!p.history.length)return '';
  const rows=p.history.slice().sort((a,b)=>a.date.localeCompare(b.date));
  const date=d=>d.slice(0,4)===today().slice(0,4)?d.slice(5).replace('-','/') : d.replaceAll('-','/');
  return `<div class="paymentHistory">
    <div class="spread"><strong>${p.open?'待結清':'已結清'}</strong><small>${p.kind==='repay'?'已收':'已還'} ${whole(p.received)} 元 · 剩 ${whole(p.left)} 元</small></div>
    ${rows.map(r=>{
      const body=`<span>${date(r.date)} · ${esc(accountName(r.to||r.from))}${r.photo?' · 附照片':''}</span><b>${r.amount?fmt(r.amount)+' 元':'結清註記'}</b>`;
      return btn('paymentDetail',body,r.id,'paymentLine flat');
    }).join('')}
  </div>`;
}
function historyFor(f){
  // 從原支出或代墊也可核對每個人的還款，分人列出，避免把同筆消費的款項混在一起。
  if(isShared(f)&&original){
    return paymentGroups(S).filter(p=>p.e.id===f.id&&p.history.length)
      .map(p=>`<div class="sourceHistory"><b>${esc(p.name)} · 還款紀錄</b>${historyBlock(p)}</div>`).join('');
  }
  return '';
}
function settledDescription(e){
  const d=difference(e);
  if(!d)return '';
  return '原應'+(e.type==='repay'?'收':'還')+' '+fmt(e.applied)+' 元 · '+(d>0?'多':'少')+(e.type==='repay'?'收':'還')+' '+whole(Math.abs(d))+' 元';
}
function applySettlement(e,f,decision){
  check(['settled','pending'].includes(decision),'請選擇結清款項或待結清。');
  e.link=f.link;e.person=f.person;
  const p=selectedDue(S,f),error=settlementError(p,f);
  check(!error,error);
  check(e.amount>0||decision==='settled','請輸入本次收還的金額。');
  // 沖銷額與現金流分開。即使剛好收到全額，也尊重「待結清」的選擇。
  const amount=cents(e.amount),matched=decision==='settled'?p.left:Math.min(amount,p.left);
  e.balanceState=decision;
  e.decision=Math.max(p.decision,original?.id===e.id?original.decision||0:0)+1;
  if(matched!==amount)e.applied=matched/100;
  if(!e.note)e.note=p.name+' · '+(p.e.note||types[p.e.type]);
}
// 已收足又選擇暫不結清時，之後只更改狀態即可，不新增零元還款。
function commitPayment(s,e,before){
  const p=selectedDue(s,e);
  if(!before&&e.amount===0&&p?.left===0&&p.history.length&&!e.photo&&e.note===p.name+' · '+(p.e.note||types[p.e.type])){
    const last=p.history.find(x=>x.decision===p.decision);
    check(last,'請核對原還款紀錄。');
    last.balanceState='settled';last.decision=e.decision;
    return;
  }
  applyEntry(s,e,before);
}

function choicesForLink(){
  const due=outstanding(S,form.id).filter(p=>p.kind===form.type);
  const parents=[...new Set(due.map(p=>p.e))];
  const who=due.filter(p=>p.e.id===form.link);
  form.dueSnapshot??=dueSnapshot(who.find(p=>p.id===form.person));
  return `<div class="linkBox">${select('link','對應帳目',choices(parents.map(e=>[e.id,e.date.slice(5)+' · '+(e.note||e.cat||types[e.type])+' · '+fmt(e.amount)+' 元']),parents.length?'先選一筆代墊或分帳':'目前沒有未結帳目'),form.link)}
    ${who.length?select('person',form.type==='repay'?'還款人':'收款人',choices(who.map(p=>[p.id,p.name+(p.kind==='repay'?' · 應收 ':' · 應還 ')+whole(p.left)+' 元']),'再選擇對象'),form.person):''}</div>`;
}
function dueOnCard(){
  const a=S.accounts.find(x=>x.name===form.to);
  if(!a)return 0;
  const n=balance({...S,entries:S.entries.filter(e=>e.id!==form.id)},a,form.date);
  return Math.max(0,-cents(n))/100;
}
function cardDiff(){
  const gap=cents(num(form.statement))-cents(num(form.amount));
  return `<small>差額 ${whole(gap)} 元。請核對小數、未出帳項目或部分繳款。</small>
    <label class="toggle"><input type="checkbox" id="closeGap" ${form.closeGap?'checked':''}>確認這筆差額是尾差</label>${hint('勾選後只調整此卡的未繳金額。銀行仍按實繳扣款，支出不會重算。未勾選的差額留在卡帳。')}`;
}
function paymentFields(){
  const f=form,t=f.type,cash=pay(S,'cash'),money=pay(S);
  let html='';
  if(t==='stock'){
    if(f.trade==='opening')return '';
    const sell=f.trade==='sell',account=preferredAccount(S,'股票');
    return select(sell?'to':'from',sell?'入帳帳戶':'付款帳戶',cash,(sell?f.to:f.from)||account);
  }
  if(!inflow(t)&&!paidElsewhere(f)){
    html+=select('from',t==='redeem'?'點數帳戶':t==='transfer'?'轉出帳戶':t==='card'?'扣款帳戶':'付款帳戶',choices(t==='redeem'?pay(S,'points'):['transfer','card','payback'].includes(t)?cash:money,'請選擇帳戶'),f.from);
    if(['expense','advance'].includes(t)&&pay(S,'credit').includes(f.from))html+=hint('刷卡時只記消費和卡片未繳款，繳卡費時才從銀行扣款。');
  }
  if(canLine(f))html+=`<div class="lineBox">${moneyField('line','LINE POINTS 折抵（點）',f.line||'')}<small id="actual">實付 ${whole(net(f))} 元，分帳按實付計算。</small></div>`;
  if(inflow(t)||['card','transfer'].includes(t))html+=select('to',t==='card'?'繳款信用卡':t==='reward'?'點數帳戶':'入帳帳戶',choices(t==='reward'?pay(S,'points'):t==='card'?pay(S,'credit'):t==='refund'?money:cash,'請選擇帳戶'),f.to);
  if(t==='card'){
    if(!cardOverride)f.statement=dueOnCard()||'';
    html+=`<div class="smallBox">${moneyField('statement','本期帳面應繳',f.statement,'可自行填寫')}
      ${hint('預填至付款日的未繳金額，請依本期帳單調整。')}<div id="cardGap" ${gapVisible()?'':'hidden'}>${cardDiff()}</div></div>`;
  }
  if(!isShared(f)&&t==='expense'&&!f.from)html+=hint('請選擇付款帳戶。');
  return html+splitBlock();
}
function gapVisible(){return num(form.amount)>0&&num(form.statement)>0&&cents(num(form.statement))!==cents(num(form.amount))}
// 第一張相片沿用原有欄位，新增的相片附在同一筆。僅在按下儲存後才寫入帳本。
const photosOf=f=>f.photo?[f.photo,...(f.extraPhotos||[])]:[];
function setPhotos(f,photos){
  f.photo=photos[0]||'';f.extraPhotos=photos.slice(1);
}
function attachmentArea(f){
  const photos=photosOf(f);
  return `<div class="attachments">
    ${btn('choosePhoto',icon('gallery')+'上傳明細','','uploadDetails full')}
    <div id="progress" class="help" role="status">${esc(scanNote)}</div>
    ${photos.length?`<div class="receiptPhotos">${photos.map((src,i)=>`<div>
      ${btn('photo',`<img alt="明細照片 ${i+1}" src="${esc(src)}">`,i,'photoLink')}
      ${btn('clearPhoto','移除',i,'bare')}
    </div>`).join('')}</div>`:''}
  </div>`;
}
function photoDialogs(){
  return `<dialog id="photoPicker" aria-label="上傳明細">
    <h2>上傳明細</h2>
    <label class="capture">${icon('camera')}拍照<input id="camera" type="file" accept="image/*" capture="environment" aria-label="拍照"></label>
    <label class="capture">${icon('gallery')}選取照片<input id="gallery" type="file" accept="image/*" multiple aria-label="選取照片"></label>
    ${btn('cancelPhoto','取消','','bare full')}
  </dialog>
  <dialog id="zoom"><img alt="明細照片">${btn('hidePhoto','關閉','','primary full')}</dialog>`;
}
function removePhoto(i){
  const photos=photosOf(form);photos.splice(i,1);
  if(i===0)form.receipt='';
  setPhotos(form,photos);scanNote='';draw();
}
// 照片先在裝置上縮圖並顯示。辨識過程不會擋住儲存，也不改寫已有的實收金額。
async function addPhotos(files){
  readForm();
  const draft=form,photos=photosOf(draft),initial=photos.length;
  let failures=0,first;
  for(const file of files){
    try{
      const data=await compact(file);
      photos.push(data);
      first??=file;
    }catch{failures++}
  }
  check(photos.length>initial,'照片無法讀取，請重新拍照或選取其他圖片。');
  if(form!==draft)return;
  readForm();setPhotos(draft,photos);
  const detect=!initial&&photos.length===1&&!num(draft.amount);
  scanNote=failures?failures+' 張照片無法讀取，其他照片已附上。':detect?'正在辨識金額，也可以直接填寫。':'';
  draw();
  if(detect)readPhotoAmount(draft,first,photos[0]);
}
async function readPhotoAmount(draft,file,src){
  const active=()=>form===draft&&page==='add'&&draft.photo===src&&photosOf(draft).length===1;
  let timer;
  try{
    const mod=await import('./scan.js?v=7.2');
    const limit=new Promise((_,fail)=>{timer=setTimeout(()=>fail(Error('辨識逾時')),70000)});
    const text=await Promise.race([mod.imageText(file,()=>{}),limit]);
    if(!active())return;
    readForm();
    const {total}=receiptText(text);
    if(total&&!num(draft.amount)&&!settlement(draft)&&(!isShared(draft)||Number.isInteger(total))){
      draft.amount=total;draft.explicitAmount=true;delete draft.ownDraft;
      $('#amount').value=String(total);updateHints();
      scanNote='已帶入 '+fmt(total)+' 元，請核對。';
    }else scanNote=total?'辨識金額 '+fmt(total)+' 元，已保留原本輸入。':'照片已附上，請手動填寫金額。';
  }catch{if(active())scanNote='照片已附上，請手動填寫金額。'}
  finally{clearTimeout(timer);if(active()&&$('#progress'))$('#progress').textContent=scanNote}
}

function addPage(){
  const t=form.type,mode=group(t),options=groups[mode],linked=settlement(form);
  const label=({income:'收入來源',advance:'代墊事項',reward:'回饋來源',refund:'退款店家',transfer:'轉帳備註',card:'繳款備註',repay:'收款備註',payback:'還款備註'})[t]||'店家／備註';
  const stock=t==='stock';
  const list=linked&&t==='payback'||points(t)||t==='refund'?[t]:options;
  return `<section class="entry"><div class="spread"><h2>${original?'編輯紀錄':'快速記帳'}</h2>${btn('cancel','取消','','bare')}</div>
    ${modes()}${list.length>1||list[0]!=='transfer'?`<div class="actions tight">${list.map(k=>btn('type',title[k],k,(stock?'expense':t)===k?'selected':'')).join('')}</div>`:''}
    ${linked?choicesForLink():''}
    ${categoryGrid(S.cats,form,esc)}
    ${stock?stockFields(S,form,!!original):''}
    <div class="captureRow">
      <label class="amountBox"><span>${points(t)?'點數':t==='card'?'實繳':linked?(t==='repay'?'實收':'實還'):'NT$'}</span><input id="amount" aria-label="金額" placeholder="0" inputmode="${linked||isShared(form)?'numeric':'decimal'}" value="${esc(form.amount)}"></label>
    </div>
    ${linked?`<div id="shareGap" aria-live="polite">${gapText(form)}</div>`:''}
    ${t==='income'?select('incomeSource','收入來源',incomeSources,form.incomeSource):stock?'':field('note',label,form.note,'autocomplete="off" placeholder="選填"')}
    ${paymentFields()}
    ${field('date','日期',form.date,'type="date"')}
    ${stock||t==='income'?`<details ${form.note?'open':''}><summary>備註</summary>${field('note','備註',form.note,'placeholder="選填"')}</details>`:''}
    ${historyFor(form)}
    ${attachmentArea(form)}
    ${linked?paymentActions():btn('save',original?'儲存修改':'儲存紀錄','','primary full submit')}
    ${original?btn('delete','刪除這筆交易','','full flat danger'):''}</section>
    ${photoDialogs()}`;
}

// 首頁只顯示常用設定入口，進階備份、對帳、分類各自獨立，減少手機捲動。
const preferences={accounts:'帳戶與對帳',categories:'支出分類',petConfig:'記帳貓與預算',peopleConfig:'代墊與分帳對象',backup:'備份與還原'};
function settings(){
  const option=(k,symbol,subtitle)=>btn('pref',`<span class="prefIcon">${icon(symbol)}</span>
    <span>${preferences[k]}<small>${esc(subtitle)}</small></span>${icon('next')}`,k,'prefRow');
  return `<section class="prefs"><h2>設定</h2>
    ${option('accounts','accounts',S.accounts.length+' 個帳戶 · 餘額與繳卡費')}
    ${option('categories','categories','查看預設付款帳戶、新增分類')}
    ${option('petConfig','pet',S.pet.name+' · '+(S.pet.budget?'每月 '+fmt(S.pet.budget)+' 元':'尚未設定預算'))}
    ${option('peopleConfig','people','管理常用暱稱')}
    </section><section class="prefs">
    ${option('backup','backup','匯出、還原與私人雲端同步')}
    ${btn('recovery',`<span class="prefIcon">${icon('undo')}</span><span>找回紀錄<small>回收區與歷史快照</small></span>${icon('next')}`,'','prefRow')}
    </section>
    ${S.inbox.length?`<section><h2>舊版待確認紀錄</h2>${S.inbox.map(r=>btn('review',esc(r.note||r.date)+' · '+fmt(r.amount),r.id,'full')).join('')}</section>`:''}
    <div class="foot">LITTLE DAYS　·　8.0　｜　本機帳本 · ${S.entries.length} 筆</div>`;
}
function categories(){
  return `<section><div class="spread"><h2>支出分類</h2>${btn('category','＋ 新增分類','','flat')}</div>
    <small>切換分類會帶入預設帳戶，記帳時可再改選。</small>
    ${S.cats.map(cat=>`<div class="line"><b>${esc(cat)}</b><small>${esc(accountName(preferredAccount(S,cat)))}</small></div>`).join('')}
    ${hint('股票會記在投資紀錄，不列入生活支出。')}</section>`;
}
function preferencePage(){
  const render={accounts,categories,petConfig:petSettings,peopleConfig:nameSettings,backup:backupSettings};
  return `<div class="prefBack">${btn('nav',icon('prev')+'設定','settings','flat')}</div>`+render[page]();
}

let shownSnapshots=[];
function backupSettings(){
  shownSnapshots=history.slice();
  return `
    <section><h2>備份與還原</h2>${btn('recovery','找回紀錄與回收區','','soft full')}${hint('帳本保存在目前裝置與瀏覽器。網站改版會沿用帳本，清除網站資料前請先另存備份。')}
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
    <div class="foot">LITTLE DAYS　·　8.0　｜　本機帳本</div>`;
}
// 連線狀態只更新提示列，避免重建整份表單而影響輸入中的內容。
function showWarning(){
  $('#warning').hidden=!warning;$('#warning').textContent=warning;
}
function draw(){
  showWarning();
  if(page==='stocks'&&S.entries.some(e=>e.type==='stock'))refresh(redrawStocks);
  const tab=Object.hasOwn(preferences,page)?'settings':({holding:'stocks',openings:'stocks',recovery:'home',deposit:'savings'})[page]||page;
  document.querySelectorAll('nav button').forEach(b=>{b.classList.toggle('active',b.dataset.key===tab);b.setAttribute('aria-current',b.classList.contains('active')?'page':'false')});
  view.innerHTML=Object.hasOwn(preferences,page)?preferencePage():
    ({home,recovery,savings:()=>savingsUI.list(S,maskSavings),deposit:()=>savingsUI.entry(S,depositDraft),
      holding:()=>holdingPage(S,holding.symbol),openings:()=>openingPage({btn,field}),stocks:()=>stocks(S,bookTab==='all'),settings,add:addPage})[page]();
  $('main>header').hidden=page==='home';
  if(page==='home')updateResults();
  if(page==='add')updateStockQuote();

}
// 行情晚到時，只更新仍在顯示的股票總覽。編輯中的表單與使用者展開的說明都要保留。
function redrawStocks(){
  if(page!=='stocks')return;
  // 手機從檔案選擇器返回時會觸發 visibilitychange，必須保留同一個檔案欄位。
  const updated=document.createElement('template');
  updated.innerHTML=stocks(S,bookTab==='all');
  for(const sel of ['.stockSummary','.holdings']){
    const old=view.querySelector(sel),next=updated.content.querySelector(sel);
    if(old&&next)old.replaceWith(next);
  }
}
function go(p){page=p;draw();window.scrollTo(0,0)}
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


// 股票從「一般支出」分類或底部頁籤進入，兩邊都寫入同一筆交易。
const {stocks,stockFields,holdingPage}=stockPages({esc,btn,field,select,whole,signed,rows,icon});
let holding=null;
function openHolding(symbol){
  const p=portfolio(S.entries.filter(e=>e.date<=marketDay())).positions.get(symbol);
  check(p?.qty,'持股已變動，請重新查看。');
  holding={symbol,name:p.name,version:S.version};
  go('holding');
}
// 改名或更正代號時，同步同一代號的歷次交易。禁止意外合併兩檔，金額、日期、股數保持原值。
async function saveHolding(){
  const symbol=v('editSymbol').trim().toUpperCase(),name=v('editStockName').trim(),prev=holding;
  check(/^[A-Z0-9][A-Z0-9._-]{0,17}$/.test(symbol)&&name.length<=50,'請檢查股票代號與名稱。');
  if(symbol===prev.symbol&&name===prev.name)return go('stocks');
  await write(s=>{
    check(s.version===prev.version,'帳本剛有異動，請回股票頁重新核對。');
    check(symbol===prev.symbol||!s.entries.some(e=>e.type==='stock'&&e.symbol===symbol),'此代號已有交易，請核對代號以免合併。');
    for(const e of s.entries){
      if(e.type!=='stock'||e.symbol!==prev.symbol)continue;
      e.symbol=symbol;
      if(name!==prev.name)e.stockName=name;
    }
  });
  go('stocks');toast('已更新持股資料');
}
function storeClose(clear){
  check(v('editSymbol').trim().toUpperCase()===holding.symbol,'請先儲存股票代號。');
  const raw=clear?'':v('manualClose').trim();
  check(clear||raw,'請輸入股價。');
  setPrice(holding.symbol,raw,v('manualDate'));
  // 保存價格時保留尚未送出的名稱，不讓行情變更丟失輸入。
  const name=v('editStockName');
  if(name!==holding.name){draw();$('#editStockName').value=name}
  else go('stocks');
  toast(clear?'已改回自動報價':'已儲存股價');
}
function requestPrices(force=false){
  if(page!=='stocks'||!S.entries.some(e=>e.type==='stock'))return;
  refresh(redrawStocks,force);redrawStocks();
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)requestPrices()});
window.addEventListener('online',()=>requestPrices(true));

let bookTab='held',fromBook=false;
const displayName=e=>e.type==='stock'?[stockTitle(e),e.note].filter(Boolean).join(' · '):
  e.type==='income'?e.incomeSource||e.note||'收入':e.note||((e.type!=='advance'&&e.cat)||types[e.type]);
function tradeForm(side,symbol=''){
  const p=portfolio(S.entries).positions.get(symbol);
  edit('stock');
  fromBook=true;
  Object.assign(form,{trade:side,symbol,lastSymbol:symbol,stockName:p?.name||'',suggestedName:p?.name||''});
  draw();
}
// 股數與單價可換算參考總額。手填過實際交割金額後，不能被自動覆寫。
function estimateStock(){
  if(!/^\d+$/.test(String(form.qty).replaceAll(',',''))||!/^\d+(\.\d{1,6})?$/.test(String(form.price)))return null;
  const shares=num(form.qty),quote=num(form.price);
  if(!(shares>0&&shares<=1e10&&quote>=0&&shares*quote<1e12))return null;
  // 以百萬分之一元為單價最小單位，四捨五入到分。
  const [yuan,fraction='']=String(form.price).split('.');
  const scaled=BigInt(yuan)*1000000n+BigInt(fraction.padEnd(6,'0'));
  return Number((BigInt(shares)*scaled+5000n)/10000n)/100;
}
function updateStockQuote(fill=false){
  if(form?.type!=='stock'||!$('#quote'))return;
  const value=estimateStock();
  $('#quote').textContent=value===null?'輸入股數與單價可試算':'試算 '+fmt(value)+' 元';
  $('[data-do=calculate]').hidden=value===null;
  if(fill&&!form.explicitAmount){
    form.amount=value??'';
    $('#amount').value=form.amount;
  }
}
function setSymbol(raw){
  const symbol=raw.trim().toUpperCase(),p=portfolio(S.entries).positions.get(symbol);
  if(form.lastSymbol!==symbol&&(!form.stockName||form.stockName===form.suggestedName)){
    form.stockName=p?.name||'';
    form.suggestedName=form.stockName;
    $('#stockName').value=form.stockName;
  }
  form.lastSymbol=form.symbol=symbol;
  $('#symbol').value=symbol;
  if($('#heldSymbol'))$('#heldSymbol').value=symbol;
}
function setCategory(cat){
  untouched=false;
  const t=cat==='股票'?'stock':'expense';
  if(t!==form.type){
    if(t==='stock'&&form.split&&!confirm('改成股票後，這筆將不再分帳。確定切換？'))return;
    // 點按圖示時草稿保留原分類，切回一般支出可沿用原分帳資料。
    const f=form;
    perType[f.type]=clone(f);
    form=perType[t]||blank(t);
    for(const k of ['id','date','note','tags','invoice','source','items','photo','extraPhotos','receipt','amount'])form[k]=f[k];
    form.explicitAmount=String(form.amount??'')!=='';
  }
  form.cat=cat;delete form.ownDraft;
  form.from=preferredAccount(S,cat);
  if(!lineAccount(form.from))form.line='';
  draw();
}

function asEntry(decision){
  const f=form,t=f.type==='card'?'transfer':f.type;
  check(t!=='expense'||f.cat!=='股票'||original?.type==='expense'&&original.cat==='股票','請重新選擇股票分類，避免誤計為支出。');
  const stock=t==='stock',opening=stock&&f.trade==='opening',sale=stock&&f.trade==='sell';
  if(!settlement(f))check(validNumber(f.amount)&&(num(f.amount)>0||opening&&num(f.amount)===0),'請輸入大於零的金額，最多兩位小數。');
  const useLine=canLine(f);
  check(!useLine||!f.line||/^\d+$/.test(String(f.line)),'LINE POINTS 請輸入整數點。');
  check(net(f)>=0,'折抵點數不可超過總金額。');
  check(!settlement(f)||f.link&&f.person,'請選擇對應帳目與人員。');
  const from=inflow(t)||paidElsewhere(f)||opening||sale?'':f.from;
  const to=inflow(t)||t==='transfer'||sale?f.to:'';
  const e={id:f.id,type:t,amount:net(f)/100,line:useLine?num(f.line):0,date:f.date,note:f.note.trim(),from,to,
    cat:stock?'股票':['expense','refund'].includes(t)?f.cat:t==='advance'&&original?.type==='advance'?original.cat||'':'',tags:f.tags||'',invoice:invCode(f.invoice),own:0,link:'',items:[]};
  if(f.source)e.source=f.source;
  if(t==='income')e.incomeSource=f.incomeSource;
  if(stock){
    check(!f.qty||/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(String(f.qty))&&num(f.qty)>0,'請輸入大於零的整數股數。');
    check(!f.price||/^\d+(?:\.\d{1,6})?$/.test(String(f.price)),'單價最多六位小數。');
    Object.assign(e,{trade:f.trade,symbol:f.symbol.trim().toUpperCase(),stockName:f.stockName.trim(),qty:num(f.qty),price:num(f.price)});
  }
  if(isShared(f)){
    if((f.type==='advance'&&f.people.length>1)||f.split==='custom'){
      check(f.people.every(p=>validNumber(p.amount)),'請填寫每位對象的金額。');
    }
    const shares=calcShares(f,net(f));
    const error=shareError(f,shares);check(!error,error);
    if(unchangedShares(f,shares)&&oldShares(original)){
      // 保留舊帳的手動標記，避免單純改名影響舊分攤。
      if(original.precision)e.precision=original.precision;
      for(const p of shares.people)if(!original.people.find(x=>x.id===p.id)?.fixed)delete p.fixed;
    }
    Object.assign(e,shares,{payer:f.payer,split:f.type==='expense'?f.split:''});
  }
  if(settlement(f))applySettlement(e,f,decision);
  if(f.type==='card'){
    check(!f.statement||validNumber(f.statement),'請填寫本期應繳的正確金額。');
    if(f.closeGap&&gapVisible())e.adjust=(cents(num(f.statement))-cents(e.amount))/100;
    e.statement=num(f.statement);
  }
  if(f.photo)e.photo=f.photo;
  if(f.extraPhotos?.length)e.extraPhotos=[...f.extraPhotos];
  if(f.receipt)e.receipt=f.receipt;
  // 舊欄位已從介面移除，修改金額或日期時不會抹掉原來的品項。
  e.items=clone(f.items||[]);
  return e;
}
// 從支出內查看分期還款時，修改子項後回到原單，保留原單尚未存檔的欄位。
function resumeSource(){
  ({form,original,perType,fromSearch,fromDeposit,untouched,scanNote}=sourceDraft);sourceDraft=null;
  draw();$('.sourceHistory')?.scrollIntoView({block:'center'});
}
function finish(message,pending=false){
  if(sourceDraft){resumeSource();return toast(message)}
  const search=fromSearch&&!pending;
  form=original=review=sourceDraft=quick=null;perType={};lastRemoved='';
  if(fromDeposit){returnToDeposit();return toast(message)}
  if(!search){term=filter='';annual=false;allDates=false}
  go('home');
  if(!pending)$('#monthly').scrollIntoView({block:'start'});
  toast(message);
}
async function saveOne(decision){
  const e=asEntry(decision);
  const snapshot=form.dueSnapshot;
  await write(s=>{
    // 同一人若已從其他分頁結清，不可把第二次送出當成「多收」。
    if(settlement(e))check(snapshot===dueSnapshot(selectedDue(s,e)),'這筆待結金額已變更，請重新選擇帳目與對象。');
    if(review){check(s.inbox.some(r=>r.id===review.id),'此舊紀錄已處理。');s.inbox=s.inbox.filter(r=>r.id!==review.id)}
    if(settlement(e))commitPayment(s,e,original);else applyEntry(s,e,original);
  });
  if(e.type==='stock'&&fromBook){
    const pending=!e.symbol||!e.qty;
    form=original=review=null;perType={};bookTab=pending?'all':'held';go('stocks');
    return toast(pending?'已記錄扣款，可稍後補持股資料':'已更新持股');
  }
  if(!fromSearch)month=e.date.slice(0,7);
  if(settlement(e))return finish(decision==='settled'?'款項已結清':'已記錄本次金額，保留待結清',decision==='pending');
  finish(isCard(e)?accountName(e.from)+' 已記錄扣款 '+fmt(e.amount)+' 元':'已儲存紀錄');
}
// 只帶入該人這一筆的未結餘額，分次收款後下一次自動扣掉先前已還的部分。
function settlementEntry(p,account){
  return {...blank(p.kind),person:p.id,link:p.e.id,from:p.kind==='payback'?account:'',to:p.kind==='repay'?account:'',
    note:p.name+' · '+(p.e.note||types[p.e.type]),amount:p.left/100};
}
// 勾選僅展開收款草稿，按下部分還款或結清才寫入帳本。
function toggleQuick(p){
  // 開始下一筆時，避免上一筆成功訊息遮住這一筆的收款選項。
  $('#toast').hidden=true;
  if(quick?.dueSnapshot===dueSnapshot(p))quick=null;
  else{
    const accounts=pay(S,'cash');
    const account=p.kind==='repay'&&accounts.includes('現金')?'現金':accounts.includes(p.e.from)?p.e.from:accounts[0];
    quick=settlementEntry(p,account);
    quick.dueSnapshot=dueSnapshot(p);
  }
  draw();
}
function quickPanel(p,i){
  const incoming=p.kind==='repay';
  return `<div class="collect">
    <label for="quickAmount">${incoming?'還款金額':'實還金額（元）'}</label>
    <div class="quickAmount">
      <input id="quickAmount" inputmode="numeric" value="${esc(quick.amount)}" autocomplete="off" placeholder="0">
    </div>
    <div id="quickGap" aria-live="polite">${gapText(quick)}</div>
    ${select('quickAccount',incoming?'入帳帳戶':'付款帳戶',pay(S,'cash'),incoming?quick.to:quick.from)}
    ${incoming?'':btn('editPayback','日期、備註與上傳明細',i,'flat full morePayment')}
    ${paymentActions(i,incoming)}</div>`;
}
function showQuickGap(){
  if(quick&&$('#quickGap'))$('#quickGap').innerHTML=gapText(quick);
}
function updateQuick(){
  if(!quick)return;
  $('#toast').hidden=true;
  quick.amount=v('quickAmount');
  showQuickGap();
}
async function settle(i,action){
  const p=dueLines[i],f=quick;
  check(f&&f.dueSnapshot===dueSnapshot(p),'待結金額已變更，請重新核對。');
  if(String(f.amount)!==v('quickAmount'))updateQuick();
  f[f.type==='repay'?'to':'from']=v('quickAccount');
  if(action==='editPayback'&&p.kind==='payback'){quick=null;edit(p.kind);form=f;return draw()}
  check(action==='keep'||action==='settle','請選擇部分還款或結清款項。');
  const entry={id:f.id,type:f.type,note:f.note,person:f.person,link:f.link,date:today(),amount:num(f.amount),from:f.from,to:f.to};
  applySettlement(entry,f,action==='settle'?'settled':'pending');
  await write(s=>{
    check(f.dueSnapshot===dueSnapshot(selectedDue(s,entry)),'待結金額已變更，請重新核對。');
    commitPayment(s,entry,null);
  });
  quick=null;draw();toast(action==='settle'?'款項已結清':'已記錄本次金額，保留待結清');
}
function updateHints(){
  if($('#actual'))$('#actual').textContent='實付 '+whole(net(form))+' 元，分帳按實付計算。';
  updateShareFields();
  if($('#shares'))$('#shares').innerHTML=sharesPreview();
  if($('#shareGap'))$('#shareGap').innerHTML=gapText(form);
  if($('#cardGap')){
    $('#cardGap').hidden=!gapVisible();
    $('#cardGap').innerHTML=cardDiff();
  }
}

async function action(k,x){
  readForm();
  switch(k){
    case 'openLogos':return openLogos();
    case 'closeLogos':return $('#logoPicker').close();
    case 'setLogo':return toast(saveLogo(x));
    case 'pickCategory':{
      if(page!=='add'||!S.cats.includes(x)||!['expense','stock','refund'].includes(form.type))return;
      untouched=false;
      // 再次點選同一分類時保留使用者手動指定的帳戶。
      if(x===form.cat)return;
      if(form.type==='refund'){form.cat=x;draw()}
      else setCategory(x);
      $('.categoryTile[aria-pressed="true"]')?.focus({preventScroll:true});
      return;
    }
    case 'nav':
      if(x!=='home')quick=null;
      else {allDates=false;term=filter=''}
      if(x==='add'&&!form)return edit('expense');
      return go(x);
    case 'toggleSavings':{
      maskSavings=!maskSavings;
      try{localStorage.setItem(maskKey,maskSavings?'1':'0')}catch{/* 此次切換仍有效。 */}
      draw();$('[data-do="toggleSavings"]').focus({preventScroll:true});return;
    }
    case 'revealDeposit':depositDraft.masked=false;return draw();
    case 'newDeposit':
      check(Object.hasOwn(areas,x),'請選擇帳戶類別。');
      depositDraft={name:'',area:x,date:today(),version:S.version,before:null,editing:true};
      return go('deposit');
    case 'deposit':{
      const a=S.accounts.find(a=>a.name===x&&a.kind!=='points');
      check(a,'帳戶已更新，請重新開啟存款頁。');
      depositDraft={name:x,area:areaOf(a),date:today(),masked:maskSavings,all:false};
      return go('deposit');
    }
    case 'activity':
      depositDraft.all=x==='all';draw();
      return $('[data-do="activity"].chosen')?.focus({preventScroll:true});
    case 'editDeposit':{
      const a=S.accounts.find(a=>a.name===depositDraft.name),date=today();
      check(a&&!depositDraft.masked,'請重新開啟帳戶。');
      depositDraft={...depositDraft,area:areaOf(a),date,version:S.version,before:balance(S,a,date),editing:true};
      return go('deposit');
    }
    case 'cancelDeposit':
      depositDraft.editing=false;depositDraft.date=today();return go('deposit');
    case 'leaveDeposit':depositDraft=null;return go('savings');
    case 'saveDeposit':{
      const draft=depositDraft,raw=v('depositAmount').trim(),name=v('depositName');
      const amount=raw?readDeposit(raw,v('cardSide')):null,area=v('depositArea')||draft.area;
      await write(s=>{recordDeposit(s,draft,name,amount,area)});
      if(draft.name&&!maskSavings){depositDraft.editing=false;go('deposit')}
      else {depositDraft=null;go('savings')}
      return toast(draft.name?'已更新帳戶':'已新增帳戶');
    }
    case 'pref':if(Object.hasOwn(preferences,x))return go(x);return;
    case 'holding':return openHolding(x);
    case 'saveHolding':return saveHolding();
    case 'setClose':case 'clearClose':return storeClose(k==='clearClose');
    case 'refreshPrices':return requestPrices(true);
    case 'openings':return go('openings');
    case 'saveOpenings':{
      const count=await saveOpenings(S,write,esc);
      form=original=review=null;perType={};bookTab='held';go('stocks');return toast('已補登 '+count+' 檔持股，帳戶餘額不變');
    }
    case 'trade':return tradeForm(x);
    case 'side':form.trade=x;return draw();
    case 'book':bookTab=x;return draw();
    case 'calculate':form.explicitAmount=false;updateStockQuote(true);return updateHints();
    case 'shift':allDates=false;shift(Number(x));quick=null;return draw();
    case 'period':allDates=false;annual=x==='y';return draw();
    case 'month':allDates=false;annual=false;month=month.slice(0,5)+x;return draw();
    case 'cardList':allDates=false;filter='card';term='';return showMonthly();
    case 'saveNames':{
      const names=cleanNames(v('personalNames'));
      localStorage.setItem(namesKey,names.join(','));nicknames=names;
      $('#personalNames').value=names.join('、');return toast('已更新這個瀏覽器的名單');
    }
    case 'recovery':return go('recovery');
    case 'backRecords':return showMonthly();
    case 'undo':return undoOne(x);
    case 'every':allDates=true;term=filter='';return showMonthly();
    case 'dates':allDates=!allDates;return showMonthly();
    case 'new':return edit(x);
    case 'edit':return edit(null,S.entries.find(r=>r.id===x));
    case 'source':{
      quick=null;edit(null,S.entries.find(r=>r.id===x));fromSearch=false;
      return $('.sourceHistory')?.scrollIntoView({block:'center'});
    }
    case 'paymentDetail':{
      // 檢視分次收款後按取消，回到剛才的支出並保留尚未儲存的編輯。
      const draft={form,original,perType,fromSearch,fromDeposit,untouched,scanNote};
      edit(null,S.entries.find(r=>r.id===x));sourceDraft=draft;return;
    }
    case 'review':return edit(null,null,S.inbox.find(r=>r.id===x));
    case 'card':edit('card');form.to=x;return draw();
    case 'mode':if(group(form.type)!==x||points(form.type)||form.type==='payback')return switchType(x);return;
    case 'type':if(form.type==='stock'&&x==='expense')return;return switchType(x);
    case 'cancel':{
      if(sourceDraft)return resumeSource();
      if(fromDeposit){form=original=review=null;return returnToDeposit()}
      const p=fromBook?'stocks':review?'settings':'home';form=original=review=null;return fromSearch?showMonthly():go(p);
    }
    case 'save':return saveOne();
    case 'closePayment':return saveOne('settled');
    case 'keepPayment':return saveOne('pending');
    case 'delete':return removeOne();
    case 'quick':return toggleQuick(dueLines[x]);
    case 'editPayback':case 'settle':case 'keep':return settle(x,k);
    case 'redivide':resetShares(form);return draw();
    case 'division':form.split=x;delete form.ownDraft;return draw();
    case 'person':delete form.ownDraft;form.people.push(newPerson());return draw();
    case 'dropPerson':{
      delete form.ownDraft;
      const [gone]=form.people.splice(+x,1);if(form.payer===gone.id)form.payer='me';
      for(const it of form.items)if(it.who===gone.id)it.who='me';
      return draw();
    }
    case 'choosePhoto':return $('#photoPicker').showModal();
    case 'cancelPhoto':return $('#photoPicker').close();
    case 'clearPhoto':return removePhoto(+x);
    case 'photo':$('#zoom img').src=photosOf(form)[+x];return $('#zoom').showModal();
    case 'hidePhoto':return $('#zoom').close();
    case 'pet':return go('petConfig');
    case 'petSave':{
      const pet={name:v('petName').trim(),budget:num(v('budget')),limit:num(v('limit'))};
      check(pet.name&&pet.name.length<=14&&(!v('budget')||validNumber(v('budget')))&&pet.budget>=0&&Number.isInteger(pet.limit)&&pet.limit>=1&&pet.limit<=99,'請輸入名字、有效預算及 1 至 99 的提醒百分比。');
      await write(s=>{s.pet=pet});go('home');return toast('已更新 '+pet.name+' 的設定');
    }

    case 'reconcile':case 'opening':return accountAction(k,x);
    case 'category':case 'account':{
      const isCat=k==='category',name=prompt(isCat?'新增分類名稱':'新增帳戶名稱')?.trim();if(!name)return;
      const area=isCat?'':({'1':'bank','2':'credit','3':'points','4':'cash','5':'wallet'})[prompt('1 存款帳戶、2 信用卡、3 點數、4 現金、5 電子錢包','1')];
      if(!isCat&&!area)return;
      const kind=['credit','points'].includes(area)?area:'cash';
      await write(s=>{
        check(!s.cats.includes(name)||!isCat,'這個分類已存在。');
        if(isCat)s.cats.push(name);else s.accounts.push({name,kind,opening:null,...(kind==='cash'?{area}:{})});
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
  if(busy){toast('正在處理，請稍候');return}
  busy=true;document.body.setAttribute('aria-busy','true');
  try{await fn()}catch(e){toast(e.message||'操作無法完成，請再試一次。',true);if($('#progress'))$('#progress').textContent=''}
  finally{busy=false;document.body.removeAttribute('aria-busy')}
}
document.addEventListener('click',e=>{
  const node=e.target.closest('[data-do]');if(!node)return;
  e.preventDefault();run(()=>action(node.dataset.do,node.dataset.key));
});
// 手動選分類優先。避免店家備註失焦時先帶入過去分類，重畫表單使這次點按落空。
view.addEventListener('mousedown',e=>{
  if(e.button===0&&document.activeElement?.id==='note'&&e.target.closest('.categoryTile'))e.preventDefault();
});
view.addEventListener('input',e=>{
  const el=e.target;
  if(el.id==='depositAmount'||el.id==='depositName'){$('#toast').hidden=true;return showDepositPreview()}
  // 使用者已自行修正金額，交由欄位旁的即時提示呈現目前狀態。
  if(page==='add'&&(el.id==='amount'||el.id==='myShare'||el.id.startsWith('pamt')))$('#toast').hidden=true;
  if(el.id==='quickAmount')return updateQuick();
  if(el.id==='holdingsText')return previewOpenings(S,esc);
  if(el.id==='search'){term=el.value;updateResults()}
  if(page!=='add'||el.type==='file'||el.type==='checkbox'||el.tagName==='SELECT')return;
  readForm();
  if(form.type==='stock'){
    if(el.id==='amount')form.explicitAmount=el.value!=='';
    if(['price','qty'].includes(el.id))updateStockQuote(true);
  }
  readShareInput(el);
  if(el.id==='statement')cardOverride=true;
  if(['amount','statement'].includes(el.id))form.closeGap=false;
  if(el.id.startsWith('pname')){
    form.people.forEach((p,i)=>{
      for(const o of document.querySelectorAll('#payer option,select[id^=who] option'))if(o.value===p.id)o.textContent=personLabel(form.people,p)+(o.parentElement.id==='payer'?' 先付':'');
    });
  }
  updateHints();
});
view.addEventListener('change',e=>{
  const el=e.target;
  if(el.id==='otcFile'&&el.files.length){
    const file=el.files[0];el.value='';
    return run(async()=>{const d=await importOtc(file);redrawStocks();toast('已讀取 '+d+' 上櫃報價')});
  }
  if(el.id==='cardSide')return showDepositPreview();
  if(page==='home'&&quick){
    if(el.id==='quickAccount')quick[quick.type==='repay'?'to':'from']=el.value;
    if(el.id==='quickAmount'&&String(quick.amount)!==el.value)updateQuick();
    return;
  }
  if(el.id==='filter'){filter=el.value;updateResults()}
  if(el.id==='restore'&&el.files.length)run(async()=>{
    const current=S,file=el.files[0];el.value='';
    let parsed;try{parsed=JSON.parse(await file.text())}catch{throw Error('請選擇帳本備份。')}
    await confirmRestore(await unpack(parsed,v('pass')),current);
  });
  if(page!=='add')return;
  if(['camera','gallery'].includes(el.id)&&el.files.length){
    const files=Array.from(el.files);el.value='';$('#photoPicker').close();
    run(()=>addPhotos(files));return;
  }
  readForm();
  if(el.id==='heldSymbol'||el.id==='symbol'){
    if(el.id==='heldSymbol'){form.stockName='';form.lastSymbol=null}
    setSymbol(el.value);return;
  }
  if(el.id.startsWith('pchoice')){draw();return}
  if(['link','person'].includes(el.id))delete form.dueSnapshot;
  if(['split','from','payer'].includes(el.id))delete form.ownDraft;
  if(el.id==='split'){form.split=el.checked?'equal':'';if(!el.checked)form.payer='me';return draw()}
  if(el.id==='from'){untouched=false;if(!lineAccount(form.from))form.line='';return draw()}
  if(el.id==='payer'){
    if(!paidElsewhere(form)&&!form.from)form.from=preferredAccount(S,form.cat);
    return draw();
  }
  if(el.id==='link'){form.person='';form.amount='';form.note='';return draw()}
  if(el.id==='person'){
    const item=outstanding(S,form.id).find(p=>p.id===el.value&&p.e.id===form.link&&p.kind===form.type);
    form.amount=item?item.left/100:'';form.note='';return draw();
  }
  if(form.type==='card'&&['date','to'].includes(el.id)){cardOverride=false;form.closeGap=false;return draw()}
  // 店家只建議分類，付款帳戶一律套用新的分類規則，不沿用舊店家選過的卡。
  if(untouched&&form.type==='expense'&&!paidElsewhere(form)&&el.id==='note'&&Object.hasOwn(S.rules,el.value.trim())){
    const cat=S.rules[el.value.trim()]?.cat;
    if(cat&&cat!=='股票'&&S.cats.includes(cat)&&cat!==form.cat)return setCategory(cat);
  }
  readForm();
});
await start(()=>{
  if(page==='openings'){previewOpenings(S,esc);toast('帳本已變更，已重新檢查重複代號。')}
  else if(page==='add'){readForm();toast('其他分頁已更新，已保留目前輸入內容。')}
  else if(page==='holding'){toast('帳本已更新，請回股票頁重新核對。')}
  else if(page==='deposit'&&!depositDraft.editing){depositDraft.date=today();draw()}
  else if(page==='deposit'){toast('帳本已更新，請回存款頁重新核對餘額。')}
  else if(page==='settings'||Object.hasOwn(preferences,page)){toast('帳本已更新，請重新開啟設定查看最新快照。')}
  else {quick=null;draw()}
},showWarning);
// 網址只控制開啟哪一頁，不能從網址帶入或自動寫入持股。
const launchURL=new URL(location.href);
const target=launchURL.searchParams.get('open');
if(['holdings','expense','logos','savings','stocks'].includes(target)){
  launchURL.searchParams.delete('open');
  window.history.replaceState(null,'',launchURL.pathname+launchURL.search+launchURL.hash);
}
if(target==='holdings')page='openings';
if(target==='savings'||target==='stocks')page=target;
if(target==='expense')edit('expense');
else draw();
if(target==='logos')openLogos();
