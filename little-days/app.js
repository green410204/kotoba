import {categoryGrid} from './categories.js?v=7.3';
import {openLogos,saveLogo} from './logos.js?v=7.3';
import {openingPage,previewOpenings,saveOpenings} from './positions.js?v=7.2.1';
import {stockPages} from './stock-view.js?v=7.2.1';
import {portfolio,stockTitle,trades,investmentChange,incomeSources} from './invest.js?v=7.2';
import {state as S,start,write,history,warning,restore,broken} from './store.js?v=7.4';
import {preferredAccount,defaults,types,fmt,cents,today,id,clone,check,points,inflow,pay,balance,cost,totals,okMoney,same,normalize,applyEntry,invCode,matches,validDay} from './ledger.js?v=7.4';
import {recoverable,moveToBin,restoreItem,movements} from './safeguards.js?v=7.4';
import {flow,personLabel,shared,settlement,calcShares,percent,mood,lineAccount,outstanding,difference,shareChanges,applied} from './sharing.js?v=7.4';
import {receiptText,compact} from './receipt.js?v=7.2';
import {seal,unpack,sync} from './backup.js?v=7.4';
const $=sel=>document.querySelector(sel),v=name=>$('#'+name)?.value??'',view=$('#view');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const iconPaths={
  stocks:'M3 3v17h18M7 16v-2m5 2v-5m5 5V9M6 10l5-4 4 1 5-4',
  categories:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  pet:'M4 9 3 3l6 3q3-1 6 0l6-3-1 6q2 3 1 7-2 5-9 5t-9-5q-1-4 1-7M8 12v1m8-1v1m-5 3h2',
  people:'M15 21v-2q0-5-6-5t-6 5v2m10-14a4 4 0 1 1-8 0 4 4 0 0 1 8 0m4-3a4 4 0 0 1 0 7m0 4q5 0 5 6',
  backup:'M12 4v11m-4-4 4 4 4-4M4 14v6h16v-6',
  undo:'M4 10a8.5 8.5 0 1 1 .5 6M4 4v6h6M12 7v6l3 2',
  camera:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  gallery:'M3 3h18v18H3zM3 17l5-5 4 4 4-6 5 7M10 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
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
const nav={home:'首頁',records:'明細',add:'記帳',stocks:'股票',settings:'設定'};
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
function bankLine(es){
  const {paid,banks}=movements(S,es);
  if(!paid)return '';
  return `<section class="cardDebits"><div class="spread"><h2>繳卡費扣款</h2><b>−NT$ ${whole(paid)}</b></div>
    ${[...banks].map(([name,n])=>`<div class="spread"><span>${esc(name)}</span><b>−${whole(n)} 元</b></div>`).join('')}
    <small>已從付款帳戶扣除。刷卡時已記消費，繳款不重複計入個人淨支出。</small>
    ${btn('cardList','查看繳款明細','','flat')}</section>`;
}
function accountChange(a,n){
  if(a.kind!=='cash')return '';
  const change=S.entries.reduce((sum,e)=>sum+flow(e,a.name),0);
  const paid=S.entries.filter(e=>e.from===a.name&&isCard(e)).sort(sortDate)[0];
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
      <small>${esc([e.from,e.to].filter(Boolean).join(' → '))}${e.photo?' · 附照片':''}</small>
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
  lastRemoved='';filter=term='';allDates=true;go('records');toast('已復原這筆紀錄，其他交易保留。');
}
async function removeOne(){
  const target=clone(original);
  if(!target)return;
  const message='將 '+target.date+' 的「'+displayName(target)+'」 '+fmt(target.amount)+(points(target.type)?' 點':' 元')+' 移至回收區？'+(settlement(target)?'這筆收付款會回到待結清。':'');
  if(!confirm(message))return;
  await write(s=>{moveToBin(s,target)},false,target.id);
  lastRemoved=target.id;form=original=review=quick=null;perType={};
  // 沿用原本的年報、月份及搜尋條件，避免其他月份的資料突然從畫面消失。
  go('records');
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
    return `<div class="spread balanceHead"><b>${incoming?'待收款':'待還款'}</b><b>NT$ ${whole(list.reduce((n,p)=>n+p.left,0))}</b></div>${list.map(p=>{
      const i=dueLines.indexOf(p),active=quick===dueKey(p);
      return `<div class="due"><div class="spread"><div><b>${esc(p.name)} · ${whole(p.left)} 元</b><small>${p.e.date.slice(5).replace('-','/')}　${esc(p.e.note||p.e.cat||'未命名')} · ${p.e.type==='advance'?'代墊':'分帳'}</small></div>
      <button data-do="quick" data-key="${i}" role="checkbox" aria-checked="${active}" class="paidCheck ${active?'selected':''}"><i>${active?'✓':''}</i>${incoming?'已收款':'已還款'}</button></div>
      ${active?`<div class="collect">${select('quickAccount',incoming?'入帳帳戶':'付款帳戶',pay(S,'cash'),p.e.from)}
      <div class="spread">${btn('partial','改金額／附照片',i,'flat')}${btn('settle','確認'+(incoming?'收款':'還款'),i,'primary')}</div></div>`:''}</div>`;
    }).join('')}`;
  }).join('')}</section>`;
}
function hero(es,t){
  const {change}=movements(S,es);
  // 生活結餘扣除股票交割的影響，另列含交割的現金總異動，避免買進讓貓咪誤報超支。
  const investing=investmentChange(es);
  const {base,budget,left,face}=mood(S,t,annual,change-investing);
  const words={wave:'今天一起記一筆吧',happy:'還有餘裕，喵！',worry:'快見底了，留一點喔',sad:'超出 '+whole(-left)+' 元了，喵…'};
  const owed=outstanding(S).filter(p=>p.kind==='repay').reduce((n,p)=>n+p.left,0);
  return bar()+`<section class="hero tone-${face}"><div class="heroTop"><div>
    <div class="kicker">${annual?'年度':'當月'}${budget?'預算剩餘':investing?'生活結餘':'現金結餘'}</div>
    <div class="amount"><span>NT$</span> ${whole(left)}</div>
    <div class="meta">${esc(S.pet.name)} · ${words[face]}</div></div>
    <button class="petButton" data-do="pet" aria-label="調整貓咪與預算">${kitty(face,'heroPet')}</button></div>
    ${base>0?`<div class="meter"><i style="width:${Math.min(100,Math.max(0,100*left/base))}%"></i></div><div class="spread meterText"><span>${budget?'預算':'收入'} ${whole(base)} 元</span><span>剩 ${Math.max(0,Math.floor(left/base*100))}%</span></div>`:''}
    <div class="stats"><div><small>收入</small><b>${whole(t.income)}</b></div><div><small>個人淨支出</small><b>${whole(t.net)}</b></div><div><small>待收款</small><b>${whole(owed)}</b></div></div>
      <small class="cashBasis">${investing?'股票交割 '+signed(investing)+' 元 · 現金淨變動 '+signed(change)+' 元':budget?'當期現金淨變動 '+signed(change)+' 元':'銀行、現金與錢包的本期淨變動'}</small>
  </section>${bankLine(es)}${reminders()}${annual?chart(es):''}`;
}
function records(){
  return (allDates?'<div class="allHeading">全部月份</div>':bar())+recoveryButtons()+`<section><div class="spread"><h2>交易明細</h2>${kitty('wave','tiny')}</div>
    <input type="search" id="search" aria-label="搜尋明細" placeholder="店家、品項、人名、金額或帳戶" value="${esc(term)}">
    <select id="filter" aria-label="篩選類型">${opt([['','所有類型'],['split','分帳'],['card','繳卡費'],...Object.entries(types).filter(([k])=>!points(k)&&k!=='refund'||S.entries.some(e=>e.type===k))],filter)}</select>
    <div id="rows">${filtered()}</div></section>`;
}
const isCard=e=>e.type==='transfer'&&pay(S,'credit').includes(e.to);
function filtered(){
  const listed=allDates?S.entries.slice().reverse().sort(sortDate):visible();
  const matched=listed.filter(e=>(!filter||(filter==='split'?e.split:filter==='card'?isCard(e):e.type===filter&&!isCard(e)))&&[e.note,e.cat,e.incomeSource,e.symbol,e.stockName,trades[e.trade],e.tags,e.from,e.to,e.invoice,e.amount,e.source,...(e.people||[]).map(p=>p.name),...(e.items||[]).map(i=>i.name)].join(' ').toLowerCase().includes(term.toLowerCase()));
  const summary=`<div class="spread listCount"><small>顯示 ${matched.length} 筆 · 帳本共 ${S.entries.length} 筆</small>${matched.length<S.entries.length?btn('every','顯示全部','','flat'):''}</div>`;
  return summary+rows(matched);
}
function rows(entries){
  if(!entries.length)return '<div class="empty">這段期間還沒有符合的紀錄</div>';
  const changes=shareChanges(S.entries);
  return entries.map(e=>{
    const stock=e.type==='stock',opening=stock&&e.trade==='opening',incoming=inflow(e.type)||stock&&e.trade==='sell',kind=stock?trades[e.trade]:isCard(e)?'繳卡費':e.split?'分帳':types[e.type];
    const detail=[e.date.slice(5).replace('-','/'),kind,stock?(e.qty?fmt(e.qty)+' 股':'待補股數'):e.type==='advance'?'':e.cat,e.tags].filter(Boolean).join(' · ');
    const paid=[e.from,e.to].filter(Boolean).join(' → ');
    const extras=[settledDescription(e),stock?'不列入生活收支':'',e.type==='income'&&e.incomeSource?e.note:'',isCard(e)?'付款帳戶已扣款':'',...((e.people||[]).map(p=>personLabel(e.people,p))),e.line?'折抵 '+e.line+' 點':'',e.photo?'附照片':'',e.items?.length?e.items.length+' 項':'',e.adjust?'卡帳調整 '+fmt(e.adjust)+' 元':''].filter(Boolean).join(' · ');
    return btn('edit',`<div><b>${esc(isCard(e)?e.note||kind:displayName(e))}</b><small>${esc(detail)}</small><small>${esc(paid)}${e.invoice?' · '+esc(e.invoice):''}</small>
      ${extras?'<small class="green">'+esc(extras)+'</small>':''}</div>
      <div class="num ${incoming?'green':''}"><strong>${opening?'成本 ':incoming?'+':isCard(e)?'−':e.type==='transfer'||shared(e)?'':'−'}${fmt(e.amount)}${points(e.type)?' 點':''}</strong>${shared(e)?'<small>自付 '+whole(cost(e,changes))+'</small>':''}</div>`,e.id,'line record');
  }).join('');
}

function home(){
  const es=visible(),t=totals(es,S.entries),cats=[...t.cats].sort((a,b)=>b[1]-a[1]),total=cats.reduce((n,[,v])=>n+Math.max(0,v),0);
  const colors=['#789675','#d59b71','#c7ae65','#8b9ba3','#b99eaf','#a99d87','#879d94'];
  const distribution=cats.length?`<div class="bar">${cats.map(([,n],i)=>n>0?`<i style="background:${colors[i%7]};flex:${n}"></i>`:'').join('')}</div>${cats.map(([k,n],i)=>`<div class="category"><i class="dot" style="background:${colors[i%7]}"></i>${esc(k)}<b>${whole(n)}</b><small>${n>0?Math.round(n/total*100)+'%':'退款'}</small></div>`).join('')}`:
    `<div class="empty"><p>這${annual?'一年的':'個月的'}消費會依分類顯示在這裡</p>${btn('new','記一筆支出','expense','soft')}</div>`;
  return hero(es,t)+`<section><h2>消費分布</h2>${distribution}</section>
    <section><div class="spread"><h2>近期紀錄</h2>${btn('all','查看明細','','flat')}</div>${rows(es.slice(0,4))}</section>`;
}
function accounts(){
  const groups=[['中國信託',a=>a.name===defaults[0]],['國泰世華',a=>defaults.slice(1,5).includes(a.name)],['信用卡',a=>a.kind==='credit'],['現金與錢包',a=>a.kind==='cash'&&!defaults.slice(0,5).includes(a.name)],['點數',a=>a.kind==='points']];
  return `<section><div class="spread"><h2>帳戶與對帳</h2>${btn('account','新增帳戶','','flat')}</div>${hint('期初餘額請填第一筆紀錄之前的餘額。信用卡欠款填負數，刷卡時累計未繳款，繳卡費才扣銀行餘額。未填信用卡期初時從零計算。')}</section>`+
    groups.map(([title,test])=>{
      const cards=S.accounts.filter(test).map(a=>{
        const n=balance(S,a),c=Object.hasOwn(S.checks,a.name)&&S.checks[a.name],diff=c&&n!==null?cents(c.actual)-cents(n):null;
        const note=diff===null?'尚未核對':esc(c.date)+(diff===0?' 核對相符':' 上次餘額與現值相差 '+whole(diff)+'，請重新核對');
        return `<div class="line"><div><div class="spread"><b>${esc(a.name)}</b><strong>${n===null?'尚未設定':a.kind==='credit'?(n>0?'溢繳 ':'未繳 ')+fmt(Math.abs(n)):fmt(n)+(a.kind==='points'?' 點':'')}</strong></div>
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
    to:t==='card'?pick(pay(S,'credit'),defaults[5]):t==='transfer'?cash.find(a=>a!==pick(cash,defaults[1])):group(t)==='income'?cash[0]:''};
}
let scanNote='',cardOverride=false;
function edit(t,e=null,r=null){
  fromBook=page==='stocks'&&!!e;original=e?clone(e):null;review=r?clone(r):null;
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
    if(p.fixed)p.equalAmount=String(p.amount);
    delete p.fixed;
  }
  if(settlement(form))form.closeShort=difference(form)<0;
  if(!form.payer)form.payer='me';
  if(src?.line)form.amount=(cents(src.amount)+cents(src.line))/100;
  if(src?.adjust)form.statement=(cents(src.amount)+cents(src.adjust))/100;
  form.closeGap=!!src?.adjust;cardOverride=!!form.statement;scanNote='';go('add');
}
function readForm(){
  if(page!=='add'||!form)return;
  for(const k of ['date','amount','symbol','stockName','qty','price','incomeSource','note','tags','from','to','link','person','invoice','line','payer','statement'])if($('#'+k))form[k]=v(k);
  if($('#closeGap'))form.closeGap=$('#closeGap').checked;
  form.people.forEach((p,i)=>{
    if($('#pchoice'+i)){
      p.custom=v('pchoice'+i)==='其他';
      p.name=p.custom?(v('pname'+i).trim()||'其他'):v('pchoice'+i);
    }
    if(!equalMode(form)&&$('#pamt'+i))p.amount=v('pamt'+i);
  });
  form.items.forEach((row,i)=>{
    if($('#item'+i))row.name=v('item'+i);
    if($('#price'+i))row.price=v('price'+i);
    if($('#who'+i))row.who=v('who'+i);
  });
}
function switchType(t){
  readForm();if(t===form.type)return;
  perType[form.type]=clone(form);
  const next=perType[t]||blank(t);
  for(const k of ['id','date','amount','note','tags','invoice','source','items','photo','receipt'])next[k]=form[k];
  if(t==='expense'&&!perType[t])next.from=preferredAccount(S,next.cat);
  form=next;delete form.ownDraft;cardOverride=!!form.statement;draw();
}
// 平均分帳上的金額都可以改。改自己的金額時，只讓最後一位吸收差額，其他人維持原金額。
const equalMode=f=>f.type==='expense'&&f.split==='equal';
const shareValue=(p,value)=>p.equalAmount??(p.fixed?p.amount:value);
const previewTotal=f=>Number.isSafeInteger(net(f))&&net(f)>0?net(f):0;
function choosePrecision(f,unit){
  f.precision=unit;
  delete f.ownDraft;
  for(const p of f.people){delete p.equalAmount;delete p.fixed}
}
function equalControls(f,shares){
  const selected=f.precision||((previewTotal(f)%100)?'cent':'whole');
  const modified=shares.people.some(p=>p.fixed);
  return `<div class="shareTools">
    <div class="spread"><small>重新均分</small>
      <div class="actions">${btn('redivide','整元','whole',!modified&&selected==='whole'?'selected':'')}${btn('redivide','小數兩位','cent',!modified&&selected==='cent'?'selected':'')}</div></div>
    <small>修改對方的金額，會調整我的分攤。修改我的金額，會調整最後一位的分攤。</small>
    <label class="ownShare">我負擔（元）<input id="myShare" inputmode="decimal" placeholder="0" value="${esc(f.ownDraft??shares.own)}"></label>
    </div>`;
}
function readShareInput(el){
  const f=form;
  if(!equalMode(f))return;
  if(el.id.startsWith('pamt')){
    delete f.ownDraft;
    f.people[Number(el.id.slice(4))].equalAmount=el.value;
  }else if(el.id==='myShare'){
    // 暫存原始輸入，避免數字鍵盤尚在輸入小數點時被格式化。
    f.ownDraft=el.value;
    const total=previewTotal(f),others=calcShares(f,total).people.slice(0,-1);
    const rest=total-cents(num(el.value))-others.reduce((s,p)=>s+cents(p.amount),0);
    f.people.at(-1).equalAmount=Number.isFinite(rest)?String(rest/100):'';
  }else if(['amount','line'].includes(el.id))delete f.ownDraft;
}
function equalError(f,shares){
  if(f.ownDraft!=null&&!validNumber(f.ownDraft))return '請確認我的金額，最多兩位小數。';
  if(shares.own<0||shares.people.some(p=>p.amount<0))return '分攤金額超過實付總額，請調整或重新均分。';
  if(f.people.some((p,i)=>!validNumber(shareValue(p,shares.people[i].amount))))return '請填寫每個人的金額，最多兩位小數。';
  return '';
}
function updateShareFields(){
  if(!$('#myShare')||!equalMode(form))return;
  const shares=calcShares(form,previewTotal(form));
  const update=(el,value)=>{if(el!==document.activeElement)el.value=value};
  update($('#myShare'),form.ownDraft??shares.own);
  form.people.forEach((p,i)=>update($('#pamt'+i),shareValue(p,shares.people[i].amount)));
  const unit=form.precision||(previewTotal(form)%100?'cent':'whole');
  for(const b of document.querySelectorAll('[data-do="redivide"]'))b.classList.toggle('selected',!shares.people.some(p=>p.fixed)&&b.dataset.key===unit);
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
      ${suggested?moneyField('pamt'+i,'分攤金額（元）',shareValue(p,suggested.people[i].amount)):custom&&(!a||!other)?moneyField('pamt'+i,'分攤金額',p.amount):''}
      ${f.people.length>1?btn('dropPerson','移除',i,'bare'):''}</div>`).join('')}
    ${a&&other?'':btn('person','＋ 新增一人','','flat')}
    ${select('payer','誰先付款',a&&f.people.length>1?[['me','我先付']]:opts,f.payer)}
    ${custom&&!a?hint('輸入每位對象的金額，餘額歸自己。也可以從品項明細指定每人負擔。'):''}
    <div id="shares" class="smallBox">${sharesPreview()}</div></div>`;
}
function sharesPreview(){
  const f=form,n=net(f);
  if(!isShared(f))return '';
  if(!n||n<0)return '請先輸入金額';
  const {own,people}=calcShares(f,n);
  const error=equalMode(f)&&equalError(f,{own,people});
  if(error)return '<span class="bad">'+error+'</span>';
  const remaining=n-people.reduce((a,r)=>a+cents(r.amount),0)-cents(own);
  if(own<0||remaining<0)return '<span class="bad">分攤金額超過實付總額</span>';
  if(remaining>0)return '還有 '+whole(remaining)+' 元未分配';
  // 編輯原單時只提示尚未結清的金額，已收還的部分不重複列入。
  const linked=S.entries.filter(x=>settlement(x)&&x.link===f.id);
  const change=shareChanges(linked).get(f.id)||0;
  const left=(f.payer==='me'?n-cents(own):cents(own))-linked.reduce((sum,x)=>sum+applied(x),0);
  if(left<0)return '<span class="bad">分攤低於已結清金額，請先核對收付款紀錄。</span>';
  const due=f.payer==='each'?'各自支付，不產生待收款':left===0?'已結清':(f.payer==='me'?'我先付，待收 ':'對方先付，我待還 ')+whole(left)+' 元';
  const note=change?`<small>已結清的分帳差額 ${signed(change)} 元，實際自付 ${whole(cents(own)+change)} 元。</small>`:'';
  return `<b>我負擔 ${fmt(own)} 元</b>${note}${people.map((p,i)=>`<small>${esc(personLabel(people,p))}　${fmt(p.amount)} 元</small>`).join('')}
    <small>${due}</small>`;
}
// 預覽與儲存共用同一筆應收餘額。分帳可多付，也可選擇以較少的實付金額結清。
const splitDue=p=>p?.e.type==='expense'&&!!p.e.split;
const selectedDue=(s,f)=>outstanding(s,f.id).find(p=>p.e.id===f.link&&p.id===f.person&&p.kind===f.type);
const dueSnapshot=p=>p?JSON.stringify([dueKey(p),p.left,p.name,p.e.amount]):'';
function settlementPlan(p,amount,f){
  // 若較早的分次收款已撤銷，單改這筆的備註或日期時，保留原本結清的份額。
  if(!f.reprice&&original?.applied&&original.id===f.id&&original.type===f.type&&original.link===f.link&&original.person===f.person&&
      amount===cents(original.amount)&&applied(original)<p.left){
    const matched=applied(original);
    return {extra:amount-matched,matched,delta:amount-matched,carry:p.left-matched};
  }
  const extra=amount-p.left;
  const matched=splitDue(p)&&(extra>0||f.closeShort)?p.left:amount;
  return {extra,matched,delta:amount-matched};
}
function gapText(f){
  const p=selectedDue(S,f);
  if(!splitDue(p)||!validNumber(f.amount)||num(f.amount)<=0)return '';
  if(f.dueSnapshot!==dueSnapshot(p))return '<small class="bad">待結金額已變更，請重新選擇對象。</small>';
  const incoming=p.kind==='repay',verb=incoming?'收':'還',amount=cents(num(f.amount));
  const {extra,delta,carry,matched}=settlementPlan(p,amount,f);
  if(carry)return `<div class="smallBox splitGap">保留原先結清的 ${whole(matched)} 元，另有 ${whole(carry)} 元待${verb}。<small>重新輸入金額可按目前餘額計算。</small></div>`;
  if(!extra)return '';
  const ownChange=incoming?-delta:delta;
  const detail=delta?'這筆結清，我'+(ownChange>0?'多':'少')+'負擔 '+whole(Math.abs(ownChange))+' 元。':'剩下 '+whole(-extra)+' 元繼續待'+verb+'。';
  return `<div class="smallBox splitGap">
    <b>${extra>0?'多':'少'}${verb} ${whole(Math.abs(extra))} 元</b>
    <small>${detail}</small>
    ${extra<0?`<label class="toggle"><input type="checkbox" id="closeShort" ${f.closeShort?'checked':''}>以實${incoming?'收':'付'} ${whole(amount)} 元結清</label>`:''}
    </div>`;
}
function settledDescription(e){
  const d=difference(e);
  if(!d)return '';
  return '原應'+(e.type==='repay'?'收':'還')+' '+fmt(e.applied)+' 元 · '+(d>0?'多':'少')+(e.type==='repay'?'收':'還')+' '+whole(Math.abs(d))+' 元';
}
function applySettlement(e,f){
  e.link=f.link;e.person=f.person;
  const p=selectedDue(S,f);
  check(p&&f.dueSnapshot===dueSnapshot(p),'待結金額已變更，請重新選擇帳目與對象。');
  const {matched,delta}=settlementPlan(p,cents(e.amount),f);
  check(matched<=p.left,'金額超過這筆代墊的未結餘額，請重新核對。');
  if(delta)e.applied=matched/100;
  if(!e.note)e.note=p.name+' · '+(p.e.note||types[p.e.type]);
}


function choicesForLink(){
  const due=outstanding(S,form.id).filter(p=>p.kind===form.type);
  const parents=[...new Set(due.map(p=>p.e))];
  const who=due.filter(p=>p.e.id===form.link);
  form.dueSnapshot??=dueSnapshot(who.find(p=>p.id===form.person));
  return `<div class="linkBox">${select('link','對應帳目',choices(parents.map(e=>[e.id,e.date.slice(5)+' · '+(e.note||e.cat||types[e.type])+' · '+fmt(e.amount)+' 元']),parents.length?'先選一筆代墊或分帳':'目前沒有未結帳目'),form.link)}
    ${who.length?select('person',form.type==='repay'?'還款人':'收款人',choices(who.map(p=>[p.id,p.name+' · 尚餘 '+whole(p.left)+' 元']),'再選擇對象'),form.person):''}</div>`;
}
function dueOnCard(){
  const a=S.accounts.find(x=>x.name===form.to);
  if(!a)return 0;
  const n=balance({...S,entries:S.entries.filter(e=>e.id!==form.id&&e.date<=form.date)},a);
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
function itemFields(){
  const f=form,assign=f.type==='expense'&&f.split==='custom';
  return `<details class="items" ${f.items.length||f.photo?'open':''}><summary>品項明細與照片${f.items.length?' · '+f.items.length+' 項':''}</summary>
    ${f.photo?`<a href="#photo" data-do="photo" class="photoLink"><img src="${esc(f.photo)}" alt="帳目照片">查看明細照片</a>${btn('clearPhoto','移除照片','','bare')}`:''}
    ${scanNote?`<div class="notice">${esc(scanNote)}</div>`:''}
    ${f.items.map((item,i)=>`<div class="personRow itemRow">${field('item'+i,'品名 '+(i+1),item.name,'placeholder="品項"')}${moneyField('price'+i,'小計',item.price)}${btn('dropItem','移除',i,'bare')}</div>
      ${assign?select('who'+i,'此項由誰負擔',[['me','自己'],...f.people.map((p,k)=>[p.id,personLabel(f.people,p)])],item.who||'me'):''}`).join('')}
    <div class="actions">${btn('item','＋ 新增品項','','flat')}${f.items.length?btn('sumItems','用小計填金額','','soft'):''}${assign&&f.items.length?btn('assign','按品項分配','','soft'):''}</div>
    <small id="itemSum">${itemSummary()}</small>${f.receipt?`<details><summary>辨識文字</summary><small class="raw">${esc(f.receipt)}</small></details>`:''}
    </details>`;
}
const itemSum=()=>form.items.reduce((n,row)=>n+cents(num(row.price)),0);
function itemSummary(){
  const n=itemSum();
  if(!form.items.length)return '明細附在同一筆帳目內，只計算一次總金額。';
  return '品項小計 '+whole(n)+' 元'+(n!==cents(num(form.amount))?'，與輸入金額差 '+whole(cents(num(form.amount))-n)+' 元，請核對。':'');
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
    ${stock?stockFields(S,form):''}
    <div class="captureRow">
      <label class="amountBox"><span>${points(t)?'點數':t==='card'?'實繳':linked?(t==='repay'?'實收':'實還'):'NT$'}</span><input id="amount" aria-label="金額" placeholder="0" inputmode="decimal" value="${esc(form.amount)}"></label>
      <label class="capture">${icon('gallery')}照片<input id="gallery" type="file" accept="image/*" aria-label="照片"></label>
    </div><div id="progress" class="help" role="status"></div>
    ${linked?`<div id="shareGap" aria-live="polite">${gapText(form)}</div>`:''}
    ${t==='income'?select('incomeSource','收入來源',incomeSources,form.incomeSource):stock?'':field('note',label,form.note,'autocomplete="off" placeholder="選填"')}
    ${paymentFields()}
    ${field('date','日期',form.date,'type="date"')}
    ${stock||t==='income'?`<details ${form.note?'open':''}><summary>備註</summary>${field('note','備註',form.note,'placeholder="選填"')}</details>`:''}
    ${itemFields()}
    <details ${form.invoice||form.tags?'open':''}><summary>標籤與發票號碼</summary>${field('tags','標籤',form.tags)}${field('invoice','發票號碼',form.invoice)}</details>
    ${btn('save',original?'儲存修改':'儲存紀錄','','primary full submit')}
    ${original?btn('delete','刪除這筆交易','','full flat danger'):''}</section>
    <dialog id="zoom"><img alt="明細照片">${btn('hidePhoto','關閉','','primary full')}</dialog>`;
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
    <div class="foot">LITTLE DAYS　·　7.4　｜　本機帳本 · ${S.entries.length} 筆</div>`;
}
function categories(){
  return `<section><div class="spread"><h2>支出分類</h2>${btn('category','＋ 新增分類','','flat')}</div>
    <small>切換分類會帶入預設帳戶，記帳時可再改選。</small>
    ${S.cats.map(cat=>`<div class="line"><b>${esc(cat)}</b><small>${esc(preferredAccount(S,cat))}</small></div>`).join('')}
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
    <div class="foot">LITTLE DAYS　·　7.4　｜　本機帳本</div>`;
}
// 連線狀態只更新提示列，避免重建整份表單而影響輸入中的內容。
function showWarning(){
  $('#warning').hidden=!warning;$('#warning').textContent=warning;
}
function draw(){
  showWarning();
  document.querySelectorAll('nav button').forEach(b=>{b.classList.toggle('active',b.dataset.key===(page==='openings'?'stocks':page==='recovery'?'records':Object.hasOwn(preferences,page)?'settings':page));b.setAttribute('aria-current',b.classList.contains('active')?'page':'false')});
  view.innerHTML=Object.hasOwn(preferences,page)?preferencePage():
    ({home,records,recovery,openings:()=>openingPage({btn,field}),stocks:()=>stocks(S,bookTab==='all'),settings,add:addPage})[page]();
  if(page==='add')updateStockQuote();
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
const {stocks,stockFields}=stockPages({esc,btn,field,select,whole,signed,rows,kitty,icon});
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
    for(const k of ['id','date','note','tags','invoice','source','items','photo','receipt','amount'])form[k]=f[k];
    form.explicitAmount=String(form.amount??'')!=='';
  }
  form.cat=cat;delete form.ownDraft;
  form.from=preferredAccount(S,cat);
  if(!lineAccount(form.from))form.line='';
  draw();
}

function asEntry(){
  const f=form,t=f.type==='card'?'transfer':f.type;
  check(t!=='expense'||f.cat!=='股票'||original?.type==='expense'&&original.cat==='股票','請重新選擇股票分類，避免誤計為支出。');
  const stock=t==='stock',opening=stock&&f.trade==='opening',sale=stock&&f.trade==='sell';
  check(validNumber(f.amount)&&(num(f.amount)>0||opening&&num(f.amount)===0),'請輸入大於零的金額，最多兩位小數。');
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
    if(equalMode(f)){
      const error=equalError(f,shares);check(!error,error);
      if(f.precision)e.precision=f.precision;
    }
    Object.assign(e,shares,{payer:f.payer,split:f.type==='expense'?f.split:''});
  }
  if(settlement(f))applySettlement(e,f);
  if(f.type==='card'){
    check(!f.statement||validNumber(f.statement),'請填寫本期應繳的正確金額。');
    if(f.closeGap&&gapVisible())e.adjust=(cents(num(f.statement))-cents(e.amount))/100;
    e.statement=num(f.statement);
  }
  if(f.photo)e.photo=f.photo;
  if(f.receipt)e.receipt=f.receipt;
  e.items=f.items.filter(i=>i.name.trim()||String(i.price).length).map(i=>{
    check(i.price===''||/^-?\d+(?:\.\d{1,2})?$/.test(String(i.price).replaceAll(',','')),'品項小計格式錯誤。');
    return {name:i.name.trim(),price:i.price===''?'':num(i.price),who:i.who||'me'};
  });
  return e;
}
function finish(message,home=false){
  form=original=review=null;quick=null;perType={};term=filter='';annual=false;allDates=false;lastRemoved='';
  go(home?'home':'records');toast(message);
}
async function saveOne(){
  const e=asEntry();
  const snapshot=form.dueSnapshot;
  await write(s=>{
    // 同一人若已從其他分頁結清，不可把第二次送出當成「多收」。
    if(settlement(e))check(snapshot===dueSnapshot(selectedDue(s,e)),'這筆待結金額已變更，請重新選擇帳目與對象。');
    if(review){check(s.inbox.some(r=>r.id===review.id),'此舊紀錄已處理。');s.inbox=s.inbox.filter(r=>r.id!==review.id)}
    applyEntry(s,e,original);
  });
  if(e.type==='stock'&&fromBook){
    const pending=!e.symbol||!e.qty;
    form=original=review=null;perType={};bookTab=pending?'all':'held';go('stocks');
    return toast(pending?'已記錄扣款，可稍後補持股資料':'已更新持股');
  }
  month=e.date.slice(0,7);finish(isCard(e)?e.from+' 已記錄扣款 '+fmt(e.amount)+' 元':'已儲存紀錄');
}
// 提供快速結清或切換完整表單。再次從資料庫核對未結金額，避免連點或多分頁重複收款。
function settlementEntry(p,account){
  return {...blank(p.kind),person:p.id,link:p.e.id,from:p.kind==='payback'?account:'',to:p.kind==='repay'?account:'',
    note:p.name+' · '+(p.e.note||types[p.e.type]),amount:p.left/100};
}
async function settle(i,partial){
  const p=dueLines[i],a=v('quickAccount')||pay(S,'cash')[0],e=settlementEntry(p,a);
  if(partial){edit(p.kind);form=e;return draw()}
  const entry={id:e.id,type:e.type,note:e.note,person:e.person,link:e.link,date:e.date,amount:e.amount,from:e.from,to:e.to};
  await write(s=>{
    const due=outstanding(s).find(x=>dueKey(x)===dueKey(p));
    check(due&&due.left===p.left&&due.name===p.name,'待結金額已變更，請重新核對。');
    applyEntry(s,entry,null);
  });
  quick=null;draw();toast(p.kind==='repay'?'已收款，可至明細編輯或刪除':'已還款，可至明細編輯或刪除');
}
function updateHints(){
  if($('#actual'))$('#actual').textContent='實付 '+whole(net(form))+' 元，分帳按實付計算。';
  updateShareFields();
  if($('#shares'))$('#shares').innerHTML=sharesPreview();
  if($('#shareGap'))$('#shareGap').innerHTML=gapText(form);
  if($('#itemSum'))$('#itemSum').textContent=itemSummary();
  if($('#cardGap')){
    $('#cardGap').hidden=!gapVisible();
    $('#cardGap').innerHTML=cardDiff();
  }
}
async function scanPhoto(file){
  readForm();
  if(form.photo&&!confirm('以新照片取代原本的明細照片？'))return;
  const notify=t=>{if($('#progress'))$('#progress').textContent=t};
  notify('正在讀取照片…');
  const image=await compact(file);
  form.photo=image;form.receipt='';scanNote='已保留照片，請核對明細。';
  try{
    const mod=await import('./scan.js?v=7.2');
    // 載入異常時仍保留照片，避免整份表單長時間無法操作。
    let timeout;
    const limit=new Promise((_,fail)=>{timeout=setTimeout(()=>fail(Error('辨識逾時')),90000)});
    const text=await Promise.race([mod.imageText(file,notify),limit]).finally(()=>clearTimeout(timeout));readForm();form.receipt=text;
    const r=receiptText(text);
    if(r.total&&(!num(form.amount)||num(form.amount)===r.total||confirm('辨識到 '+fmt(r.total)+' 元，要更新原先的金額嗎？'))){form.amount=r.total;form.explicitAmount=true;delete form.ownDraft;form.closeShort=false;}
    if(r.items.length&&(!form.items.length||confirm('用辨識結果取代原本的明細嗎？')))form.items=r.items;
    scanNote=(r.total?'辨識金額 '+fmt(r.total)+' 元':'未辨識到金額')+'，讀到 '+r.items.length+' 個品項。請核對後儲存。';
  }catch{scanNote='照片已附上，辨識未完成。請確認網路或手動輸入。'}
  draw();toast(scanNote);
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
      if(x==='records'&&page==='home'){allDates=false;term=filter=''}
      if(x==='add'&&!form)return edit('expense');
      return go(x);
    case 'pref':if(Object.hasOwn(preferences,x))return go(x);return;
    case 'openings':return go('openings');
    case 'saveOpenings':{
      const count=await saveOpenings(S,write,esc);
      bookTab='held';go('stocks');return toast('已補登 '+count+' 檔持股，帳戶餘額不變');
    }
    case 'trade':return tradeForm(x);
    case 'buyMore':return tradeForm('buy',x);
    case 'sellSome':return tradeForm('sell',x);
    case 'side':form.trade=x;return draw();
    case 'book':bookTab=x;return draw();
    case 'calculate':form.explicitAmount=false;updateStockQuote(true);return updateHints();
    case 'shift':allDates=false;shift(Number(x));quick=null;return draw();
    case 'period':allDates=false;annual=x==='y';return draw();
    case 'month':allDates=false;annual=false;month=month.slice(0,5)+x;return draw();
    case 'all':allDates=false;filter=term='';return go('records');
    case 'cardList':allDates=false;filter='card';term='';return go('records');
    case 'saveNames':{
      const names=cleanNames(v('personalNames'));
      localStorage.setItem(namesKey,names.join(','));nicknames=names;
      $('#personalNames').value=names.join('、');return toast('已更新這個瀏覽器的名單');
    }
    case 'recovery':return go('recovery');
    case 'backRecords':return go('records');
    case 'undo':return undoOne(x);
    case 'every':allDates=true;term=filter='';return go('records');
    case 'dates':allDates=!allDates;term=filter='';return go('records');
    case 'new':return edit(x);
    case 'edit':return edit(null,S.entries.find(r=>r.id===x));
    case 'review':return edit(null,null,S.inbox.find(r=>r.id===x));
    case 'card':edit('card');form.to=x;return draw();
    case 'mode':if(group(form.type)!==x||points(form.type)||form.type==='payback')return switchType(x);return;
    case 'type':if(form.type==='stock'&&x==='expense')return;return switchType(x);
    case 'cancel':{const p=fromBook?'stocks':review?'settings':original?'records':'home';form=original=review=null;return go(p)}
    case 'save':return saveOne();
    case 'delete':return removeOne();
    case 'quick':quick=quick===dueKey(dueLines[x])?null:dueKey(dueLines[x]);return draw();
    case 'partial':case 'settle':return settle(x,k==='partial');
    case 'redivide':choosePrecision(form,x);return draw();
    case 'division':form.split=x;delete form.ownDraft;return draw();
    case 'person':delete form.ownDraft;form.people.push(newPerson());return draw();
    case 'dropPerson':{
      delete form.ownDraft;
      const [gone]=form.people.splice(+x,1);if(form.payer===gone.id)form.payer='me';
      for(const it of form.items)if(it.who===gone.id)it.who='me';
      return draw();
    }
    case 'item':form.items.push({name:'',price:''});draw();return $('#item'+(form.items.length-1)).focus();
    case 'dropItem':form.items.splice(+x,1);return draw();
    case 'sumItems':check(itemSum()>0,'請填寫品項金額。');form.amount=itemSum()/100;form.explicitAmount=true;delete form.ownDraft;form.closeShort=false;return draw();
    case 'assign':{
      check(itemSum()>0&&form.items.every(i=>i.price!==''&&okMoney(num(i.price))),'請確認各品項小計。');
      if(!num(form.amount))form.amount=itemSum()/100;
      check(cents(num(form.amount))===itemSum(),'品項小計需符合折抵前總額。');
      for(const p of form.people)p.amount=form.items.filter(r=>r.who===p.id).reduce((n,r)=>n+cents(num(r.price)),0)/100;
      draw();$('#shares').scrollIntoView({block:'center'});return;
    }
    case 'clearPhoto':form.photo='';form.receipt='';scanNote='';return draw();
    case 'photo':$('#zoom img').src=form.photo;return $('#zoom').showModal();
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
  if(el.id==='holdingsText')return previewOpenings(S,esc);
  if(el.id==='search'){term=el.value;$('#rows').innerHTML=filtered()}
  if(page!=='add'||el.type==='file'||el.type==='checkbox'||el.tagName==='SELECT')return;
  readForm();
  if(form.type==='stock'){
    if(el.id==='amount')form.explicitAmount=el.value!=='';
    if(['price','qty'].includes(el.id))updateStockQuote(true);
  }
  readShareInput(el);
  if(el.id==='amount'){form.closeShort=false;form.reprice=true}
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
  if(el.id==='filter'){filter=el.value;$('#rows').innerHTML=filtered()}
  if(el.id==='restore'&&el.files.length)run(async()=>{
    const current=S,file=el.files[0];el.value='';
    let parsed;try{parsed=JSON.parse(await file.text())}catch{throw Error('請選擇帳本備份。')}
    await confirmRestore(await unpack(parsed,v('pass')),current);
  });
  if(page!=='add')return;
  if(el.id==='gallery'&&el.files.length){
    const file=el.files[0];el.value='';run(()=>scanPhoto(file));return;
  }
  readForm();
  if(el.id==='heldSymbol'||el.id==='symbol'){
    if(el.id==='heldSymbol'){form.stockName='';form.lastSymbol=null}
    setSymbol(el.value);return;
  }
  if(el.id.startsWith('pchoice')){draw();return}
  if(el.id==='closeShort'){form.closeShort=el.checked;return updateHints()}
  if(['link','person'].includes(el.id)){delete form.dueSnapshot;form.closeShort=false;form.reprice=true}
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
  else if(page==='settings'||Object.hasOwn(preferences,page)){toast('帳本已更新，請重新開啟設定查看最新快照。')}
  else {quick=null;draw()}
},showWarning);
// 網址只控制開啟哪一頁，不能從網址帶入或自動寫入持股。
const launchURL=new URL(location.href);
const target=launchURL.searchParams.get('open');
if(['holdings','expense','logos'].includes(target)){
  launchURL.searchParams.delete('open');
  window.history.replaceState(null,'',launchURL.pathname+launchURL.search+launchURL.hash);
}
if(target==='holdings')page='openings';
if(target==='expense')edit('expense');
else draw();
if(target==='logos')openLogos();
