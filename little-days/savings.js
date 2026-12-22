// 帳本仍以 a.name 連結每筆交易。顯示名稱及存款頁分類可獨立修改，不回寫歷史交易。
import {balance,cents,check,defaults,fmt,okMoney,today} from './ledger.js?v=7.8';
import {flow} from './sharing.js?v=7.6';

export const areas={bank:'存款帳戶',credit:'信用卡',cash:'現金',wallet:'電子錢包'};
export function areaOf(a){
  if(a.kind!=='cash')return a.kind;
  // 舊版的存款、現金與錢包共用同一種金流，保留既有自訂帳戶的銀行分類。
  return a.area||(a.name===defaults[6]?'wallet':a.name===defaults[7]?'cash':'bank');
}
const dateText=date=>date.replaceAll('-','/');
const cardState=n=>n>0?'溢繳':'未繳';
const labelOf=a=>a.label||a.name;

export function savingsViews({btn,field,esc,icon,signed,select,rows}){
  function list(s,hidden=false){
    const date=today();
    const items=s.accounts.filter(a=>a.kind!=='points').map(a=>({a,value:balance(s,a,date)}));
    // 只計入已有餘額的存款、現金和電子錢包。卡費實繳時才會從付款帳戶扣款。
    const known=items.filter(({a,value})=>a.kind==='cash'&&value!==null);
    const total=known.reduce((n,x)=>n+cents(x.value),0)/100;
    const action=hidden?'顯示存款金額':'隱藏存款金額';
    const mask='<span class="balanceMask" role="img" aria-label="金額已隱藏">••••••</span>';
    function section([key,title]){
      const accounts=items.filter(({a})=>areaOf(a)===key);
      return `<section class="savingList" aria-label="${title}">
        <div class="spread"><h2>${title}</h2>${btn('newDeposit','＋ 新增帳戶',key,'flat')}</div>
        ${accounts.map(({a,value})=>{
          const card=key==='credit';
          // 隱藏時連同未繳及溢繳狀態一起遮住，避免從輔助文字洩漏金額。
          const amount=hidden?mask:value===null?'<span class="setSaving">設定餘額</span>':
            (card?'<span class="cardSide">'+cardState(value)+'</span>':'')+'<strong>'+fmt(card?Math.abs(value):value)+'</strong>';
          return btn('deposit','<span>'+esc(labelOf(a))+'</span><span>'+amount+'</span>'+icon('next'),a.name,'savingRow');
        }).join('')||'<small class="empty">尚無帳戶</small>'}</section>`;
    }
    return `<section class="savingTotal">
      <div class="savingTitle"><h2>存款與現金</h2>
        <button type="button" data-do="toggleSavings" class="icon flat" aria-label="${action}" title="${action}">${icon(hidden?'eyeOff':'eye')}</button></div>
      <div class="savingValue">${!known.length&&!hidden?'尚未設定餘額':'<span>NT$</span> '+(hidden?mask:fmt(total))}</div>
    </section>`+Object.entries(areas).map(section).join('');
  }
  // 消費按實際付款帳戶篩選。全部交易同時查轉入及轉出，涵蓋還款、轉帳、股款與卡費。
  function detail(s,draft,a,n){
    const card=a.kind==='credit',log=a.deposits||[];
    const title=card?cardState(n)+'金額':'目前餘額';
    const amount=n===null?'尚未設定':'<span>NT$</span> '+fmt(card?Math.abs(n):n);
    const entries=s.entries.filter(e=>draft.all?e.from===a.name||e.to===a.name:
      e.from===a.name&&['expense','advance'].includes(e.type)).reverse().sort((x,y)=>y.date.localeCompare(x.date));
    const toggle=(all,text)=>btn('activity',text,all?'all':'spent',draft.all===all?'chosen':'');
    return `<section class="savingTotal accountHead">
      <div class="spread">${btn('leaveDeposit',icon('prev')+'存款','','flat')}${btn('editDeposit','編輯','','flat')}</div>
      <h2>${esc(labelOf(a))}</h2><small>${title}</small><div class="savingValue">${amount}</div>
    </section>
    <section class="accountActivity">
      <div class="choice">${toggle(false,'消費明細')}${toggle(true,'全部交易')}</div>
      ${entries.length?rows(entries,a.name):'<div class="empty">'+(draft.all?'尚無交易紀錄':'尚無消費紀錄')+'</div>'}
    </section>
    ${!log.length?'':`<section class="savingLog"><details><summary>餘額紀錄</summary>
      ${log.slice().reverse().map(r=>`<div class="line"><span>${dateText(r.date)}${r.adjust?'<small>校正 '+signed(cents(r.adjust))+' 元</small>':''}</span><b>${card?cardState(r.actual)+' '+fmt(Math.abs(r.actual)):fmt(r.actual)} 元</b></div>`).join('')}</details></section>`}`;
  }
  function entry(s,draft){
    const a=s.accounts.find(a=>a.name===draft.name&&a.kind!=='points');
    if(draft.name&&!a)return '<section>帳戶已變更。'+btn('leaveDeposit','返回存款','','flat')+'</section>';
    // 單獨查看一個帳戶，返回時仍保持遮蔽。未填餘額的帳戶也可能已有交易。
    if(a&&draft.masked)return `<section class="savingEdit">
      <div class="spread"><h2>${esc(labelOf(a))}</h2>${btn('leaveDeposit','返回','','bare')}</div>
      ${btn('revealDeposit',icon('eye')+'顯示此帳戶餘額','','soft full')}</section>`;
    const n=a?balance(s,a,draft.date):null;
    if(a&&!draft.editing)return detail(s,draft,a,n);
    const card=draft.area==='credit';
    const changes=a&&n===null?s.entries.reduce((v,e)=>v+(e.date<=draft.date?flow(e,a.name):0),0):0;
    const title=a?'編輯帳戶':card?'新增信用卡':'新增帳戶';
    return `<section class="savingEdit">
      <div class="spread"><h2>${title}</h2>${btn(a?'cancelDeposit':'leaveDeposit','取消','','bare')}</div>
      ${field('depositName','帳戶名稱',a?labelOf(a):'','autocomplete="off" maxlength="50" placeholder="輸入帳戶名稱"')}
      ${card?select('cardSide','款項狀態',[['due','未繳'],['over','溢繳']],n>0?'over':'due'):
        select('depositArea','帳戶類別',Object.entries(areas).filter(([k])=>k!=='credit'),draft.area)}
      ${field('depositAmount',card?'目前金額（元）':'目前實際餘額（元）',n===null?'':card?Math.abs(n):n,'inputmode="decimal" autocomplete="off" placeholder="'+(n===null?'可稍後設定':'輸入金額')+'"')}
      <p id="depositPreview" class="help" aria-live="polite"></p>
      ${changes?'<p class="help">已記帳的淨變動為 '+signed(changes)+' 元，會自動回推期初餘額。</p>':''}
      <p class="help">${card?'校正卡帳不會扣銀行存款。實際付款請使用「繳卡費」。':'填入今天的餘額，之後記帳會自動更新。校正餘額不列入收支。'}</p>
      ${btn('saveDeposit',a?'儲存修改':'新增帳戶','','primary full submit')}</section>`;
  }
  return {list,entry};
}

export function readDeposit(raw,side=''){
  const input=raw.trim(),n=Number(input.replaceAll(',',''));
  check(/^-?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(input)&&okMoney(n),'請輸入有效金額，最多兩位小數。');
  if(side)check(n>=0,'信用卡金額請填正數，並選擇未繳或溢繳。');
  return side==='due'?-n:n;
}

// 名稱、分組和校正差額在同一次 IndexedDB 寫入內檢查，避免跨日或兩個分頁相互覆寫。
export function recordDeposit(s,draft,newName,amount,area=draft.area){
  check(draft.date===today()&&draft.version===s.version,'帳本或日期已更新，請回存款頁重新核對餘額。');
  let a=s.accounts.find(x=>x.name===draft.name);
  check(!draft.name||a&&a.kind!=='points','找不到此帳戶。');
  const name=newName.trim(),card=area==='credit';
  check(name&&(name.length<=50||a&&name===labelOf(a)),'請填寫 50 字以內的帳戶名稱。');
  check(!s.accounts.some(x=>x!==a&&(x.name===name||labelOf(x)===name)),'此帳戶名稱已使用。');
  check(Object.hasOwn(areas,area)&&(!a||(a.kind==='credit')===card),'請確認帳戶類別。');
  if(!a){
    a={name,kind:card?'credit':'cash',opening:null};
    s.accounts.push(a);
  }
  if(name===a.name)delete a.label;else a.label=name;
  if(!card&&areaOf(a)!==area)a.area=area;
  const before=balance(s,a,draft.date);
  // 允許先改名或分類。未填餘額不視為零，也不額外寫一筆相同的餘額。
  if(amount===null){
    check(before===null||!draft.name,'請輸入目前金額。');
    return;
  }
  check(okMoney(amount),'請檢查金額。');
  if(before!==null&&cents(before)===cents(amount))return;
  if(before===null){
    const posted=s.entries.reduce((v,e)=>v+(e.date<=draft.date?flow(e,a.name):0),0);
    a.opening=(cents(amount)-posted)/100;
  }else if(card&&a.opening===null)a.opening=0;
  const adjust=before===null?0:(cents(amount)-cents(before))/100;
  a.deposits??=[];
  a.deposits.push({date:draft.date,actual:amount,adjust});
  check(cents(balance(s,a,draft.date))===cents(amount),'餘額核對失敗，請檢查金額。');
}
