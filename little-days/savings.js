// 存款使用現有帳戶與帳本交易，所有金額運算先換成整數分。沒有填過餘額的帳戶視為未知。
import {balance,cents,check,defaults,fmt,okMoney,today} from './ledger.js?v=7.7';
import {flow} from './sharing.js?v=7.6';

const wallet=a=>[defaults[6],defaults[7]].includes(a.name);
const display=n=>fmt(n/100);
const dateText=date=>date.replaceAll('-','/');
function sum(items){
  const known=items.filter(x=>x.value!==null);
  return known.length?display(known.reduce((n,x)=>n+cents(x.value),0)):null;
}

// 資料按帳戶分組。點數、信用卡與持股市值不屬於存款，股票交割戶仍顯示帳上現金。
export function savingsViews({btn,field,esc,icon,signed}){
  function list(s,hidden=false){
    const date=today();
    const items=s.accounts.filter(a=>a.kind==='cash').map(a=>({a,value:balance(s,a,date)}));
    const banks=items.filter(x=>!wallet(x.a)),cash=items.filter(x=>wallet(x.a));
    // 所有金額一律用等長圓點取代，隱藏時不將原始金額放進畫面或無障礙標籤。
    const money=value=>hidden?'<span class="balanceMask" role="img" aria-label="金額已隱藏">••••••</span>':value;
    const total=sum(items),action=hidden?'顯示存款金額':'隱藏存款金額';
    const section=(title,rows)=>{
      if(!rows.length)return '';
      const subtotal=sum(rows);
      return `<section class="savingList">
        <div class="spread"><h2>${title}</h2><small>${subtotal===null?'未設定':'NT$ '+money(subtotal)}</small></div>
        ${rows.map(({a,value})=>{
          const amount=value===null?'<span class="setSaving">設定餘額</span>':'<strong>'+money(fmt(value))+'</strong>';
          return btn('deposit','<span>'+esc(a.name)+'</span>'+amount+icon('next'),a.name,'savingRow');
        }).join('')}</section>`;
    };
    return `<section class="savingTotal">
      <div class="spread"><div class="savingTitle"><h2>存款與現金</h2>
        <button type="button" data-do="toggleSavings" class="icon flat" aria-label="${action}" title="${action}">${icon(hidden?'eyeOff':'eye')}</button></div>
        ${btn('deposit','＋ 新增帳戶','','flat')}</div>
      <div class="savingValue">${total===null?'尚未設定餘額':'<span>NT$</span> '+money(total)}</div>
    </section>`+section('存款帳戶',banks)+section('現金與錢包',cash);
  }
  function entry(s,draft){
    const a=s.accounts.find(a=>a.name===draft.name&&a.kind==='cash');
    // 隱藏時避免誤觸列項就露出餘額紀錄。單獨查看一個帳戶，返回時仍保持遮蔽。
    if(a&&draft.masked)return `<section class="savingEdit">
      <div class="spread"><h2>${esc(a.name)}</h2>${btn('leaveDeposit','返回','','bare')}</div>
      ${btn('revealDeposit',icon('eye')+'顯示此帳戶餘額','','soft full')}</section>`;
    const n=a?balance(s,a,draft.date):null;
    const changes=a?s.entries.reduce((v,e)=>v+(e.date<=draft.date?flow(e,a.name):0),0):0;
    const log=a?.deposits||[];
    return `<section class="savingEdit">
      <div class="spread"><h2>${a?esc(a.name):'新增存款帳戶'}</h2>${btn('leaveDeposit','取消','','bare')}</div>
      ${a?'':field('depositName','帳戶名稱','','autocomplete="off" maxlength="50" placeholder="例如：旅遊存款"')}
      <small>${dateText(draft.date)}${n===null?'':' · 帳面餘額 '+fmt(n)+' 元'}</small>
      ${field('depositAmount','目前實際餘額（元）',n??'','inputmode="decimal" autocomplete="off" placeholder="輸入餘額"')}
      <p id="depositPreview" class="help" aria-live="polite"></p>
      ${n===null&&changes?'<p class="help">已記帳的淨變動為 '+signed(changes)+' 元，會自動回推期初餘額。</p>':''}
      <p class="help">填入今天的餘額，之後記帳會自動更新。儲存餘額不列入收支。</p>
      ${btn('saveDeposit','儲存餘額','','primary full submit')}</section>
      ${!log.length?'':`<section class="savingLog"><h2>餘額紀錄</h2>
        ${log.slice().reverse().map(r=>`<div class="line"><span>${dateText(r.date)}${r.adjust?'<small>校正 '+signed(cents(r.adjust))+' 元</small>':''}</span><b>${fmt(r.actual)} 元</b></div>`).join('')}</section>`}`;
  }
  return {list,entry};
}

export function readDeposit(raw){
  const input=raw.trim(),n=Number(input.replaceAll(',',''));
  check(/^-?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(input)&&okMoney(n),'請輸入有效餘額，最多兩位小數。');
  return n;
}

// 全部在同一次 IndexedDB 寫入內執行。初次設定回推期初，往後保留原期初並逐次記錄校正差額。
export function recordDeposit(s,draft,newName,amount){
  check(draft.date===today()&&draft.version===s.version,'帳本或日期已更新，請回存款頁重新核對餘額。');
  let a;
  if(draft.name){
    a=s.accounts.find(x=>x.name===draft.name&&x.kind==='cash');
    check(a,'找不到此存款帳戶。');
  }else{
    const name=newName.trim();
    check(name&&name.length<=50,'請填寫帳戶名稱。');
    check(!s.accounts.some(x=>x.name===name),'此帳戶名稱已使用。');
    a={name,kind:'cash',opening:null};s.accounts.push(a);
  }
  const before=balance(s,a,draft.date);
  if(before===null){
    const posted=s.entries.reduce((v,e)=>v+(e.date<=draft.date?flow(e,a.name):0),0);
    a.opening=(cents(amount)-posted)/100;
  }
  const adjust=before===null?0:(cents(amount)-cents(before))/100;
  a.deposits??=[];
  const last=a.deposits.at(-1);
  // 同一天、同一餘額且沒有差額，直接沿用紀錄，避免連按造成重複。
  if(adjust||last?.date!==draft.date||last.actual!==amount){
    a.deposits.push({date:draft.date,actual:amount,adjust});
  }
  check(cents(balance(s,a,draft.date))===cents(amount),'餘額核對失敗，請檢查金額。');
}
