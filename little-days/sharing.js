// 分帳只產生一筆主交易。各人以固定識別碼連結收付款，改名不會失去歷史紀錄。
const c=n=>Math.round(Number(n||0)*100);
const ensure=(ok,msg)=>{if(!ok)throw Error(msg)};
export const lineAccount=name=>/line\s*pay/i.test(name||'');
export const shared=e=>e.type==='advance'||(e.type==='expense'&&!!e.split);
export const settlement=e=>['repay','payback'].includes(e.type);
export const percent=(s)=>s.pet?.limit??20;
export function mood(s,t,annual=false,cashChange=t.income-t.net){
  const budget=c(s.pet?.budget)*(annual?12:1);
  const base=budget||t.income,left=budget?budget-t.net:cashChange;
  return {base,left,budget,face:left<0?'sad':(!base&&!left)?'wave':left<=base*percent(s)/100?'worry':'happy'};
}
// 儲存與計算仍以分為單位。均分只分配整元，餘數依序從自己開始每人多一元。
export function divide(total,n){
  const dollars=Math.floor(total/100),each=Math.floor(dollars/n),extra=dollars%n;
  return Array.from({length:n},(_,i)=>(each+(i<extra?1:0))*100);
}
export function calcShares(f,total){
  const people=(f.people||[]).map(p=>({id:p.id,name:p.name.trim(),amount:Number(String(p.amount??0).replaceAll(',',''))}));
  let own=0;
  if(f.type==='advance'){
    if(f.payer!=='me'){own=total;people.forEach(p=>p.amount=0)}
    else if(people.length===1)people[0].amount=total/100;
  }else if(f.split==='equal'){
    // 自動值只負責建議。每個人可以個別指定金額，未指定者繼續依總額和人數均分。
    const parts=divide(total,people.length+1);
    people.forEach((p,i)=>{
      const src=f.people[i],fixed=src.equalAmount??(src.fixed?src.amount:null);
      if(fixed!=null){
        p.amount=Number(String(fixed).replaceAll(',',''));
        p.fixed=true;
      }else p.amount=parts[i+1]/100;
    });
    own=total-people.reduce((sum,p)=>sum+c(p.amount),0);
  }else own=total-people.reduce((n,p)=>n+c(p.amount),0);
  return {own:own/100,people};
}
export function flow(e,name){
  // 信用卡在消費時增加未繳款。繳卡費才從現金帳戶扣款，差額調整只套用於卡帳。
  let n=c(e.amount);
  if(shared(e)&&e.payer!=='me')n=e.payer==='each'?c(e.own):0;
  return (e.to===name?n+c(e.adjust):0)-(e.from===name?n:0)-(name==='LINE POINTS'?c(e.line):0);
}
// 未命名及同名對象靠各自的識別碼區分，改名不會拆散已登記的收付款。
export function personLabel(people,p){
  const index=people.findIndex(x=>x.id===p.id)+1;
  if(!p.name?.trim())return '待補姓名 '+index;
  return people.some(x=>x.id!==p.id&&x.name===p.name)?p.name+' ('+index+')':p.name;
}
export function obligations(e){
  if(!shared(e)||e.payer==='each')return [];
  if(e.payer==='me')return e.people.map(p=>({...p,name:personLabel(e.people,p),due:c(p.amount),kind:'repay'}));
  const p=e.people.find(p=>p.id===e.payer);
  return p?[{...p,name:personLabel(e.people,p),due:c(e.own),kind:'payback'}]:[];
}
// amount 是實際現金流，applied 為這次沖掉的應收或應還金額。舊紀錄兩者相同。
export const applied=e=>c(e.applied??e.amount);
export const difference=e=>settlement(e)?c(e.amount)-applied(e):0;
// 差額歸回原消費及分類，依關聯重算，日後刪除或復原收款時不必改寫任何原單。
export function shareChanges(entries){
  const changes=new Map();
  for(const x of entries){
    const delta=difference(x);
    if(!delta)continue;
    const change=x.type==='repay'?-delta:delta;
    changes.set(x.link,(changes.get(x.link)||0)+change);
  }
  return changes;
}
// 每次還款都是獨立的一筆。按原單、對象識別碼與方向分組，不能靠姓名配對。
export const paymentKey=(link,person,kind)=>JSON.stringify([link,person,kind]);
export function paymentGroups(s,ignore=''){
  const groups=new Map();
  let editing='';
  for(const x of s.entries){
    if(!settlement(x))continue;
    const k=paymentKey(x.link,x.person,x.type);
    if(x.id===ignore){editing=k;continue}
    if(!groups.has(k))groups.set(k,[]);
    groups.get(k).push(x);
  }
  return s.entries.flatMap(e=>obligations(e).map(p=>{
    const key=paymentKey(e.id,p.id,p.kind),history=groups.get(key)||[];
    let left=p.due,received=0,decision=0,held=false;
    for(const row of history){
      left-=applied(row);
      received+=c(row.amount);
      // 還款日可以回填。以最近一次按下的結清決定為準，不受補登日期影響。
      if(row.decision>decision){decision=row.decision;held=row.balanceState==='pending'}
    }
    return {...p,e,left,received,history,decision,open:left>0||held,editing:editing===key};
  }));
}
export const outstanding=(s,ignore='')=>paymentGroups(s,ignore).filter(p=>p.open||p.editing);
export function validateShares(e){
  if(e.line)ensure(e.type==='expense'&&lineAccount(e.from)&&Number.isSafeInteger(e.line)&&e.line>0,'LINE POINTS 折抵只適用 LINE Pay，請使用整數點。');
  if(e.balanceState!=null||e.decision!=null){
    ensure(settlement(e)&&['pending','settled'].includes(e.balanceState)&&Number.isSafeInteger(e.decision)&&e.decision>0,'還款狀態有誤。');
  }
  if(e.applied!=null){
    ensure(settlement(e)&&Number.isFinite(e.applied)&&(e.applied>0||e.applied===0&&e.balanceState)&&e.applied<1e12&&Math.abs(c(e.applied)-e.applied*100)<.0001,'請確認這次結清的原應收或應還金額。');
  }
  if(!shared(e))return;
  ensure(['expense','advance'].includes(e.type)&&Array.isArray(e.people)&&e.people.length,'請新增分帳對象。');
  const ids=new Set();
  for(const p of e.people){
    ensure(typeof p.id==='string'&&p.id&&!ids.has(p.id)&&!['me','each'].includes(p.id)&&typeof p.name==='string','對象資料格式有誤，請重新選取。');
    ensure(Number.isFinite(p.amount)&&p.amount>=0&&Math.abs(c(p.amount)-p.amount*100)<.0001,'每人的金額需為非負數，最多兩位小數。');
    ids.add(p.id);
  }
  ensure(e.payer==='me'||e.payer==='each'||ids.has(e.payer),'請選擇先付款的人。');
  ensure(Number.isFinite(e.own)&&e.own>=0&&c(e.own)+e.people.reduce((n,p)=>n+c(p.amount),0)===c(e.amount),'分帳合計需符合折抵後的實付金額。');
}
export function validateLinks(entries,refs){
  const paid=new Map();
  for(const x of entries.filter(settlement)){
    const source=refs.get(x.link),p=source&&obligations(source).find(p=>p.id===x.person&&p.kind===x.type);
    ensure(p,'請依序選擇對應帳目與人員。已有收付款的對象不可移除或改變付款方向。');
    const key=JSON.stringify([x.link,x.person,x.type]),n=(paid.get(key)||0)+applied(x);
    ensure(n<=p.due,'收付款超過該人的未結金額，請核對分帳及已收還款。');
    paid.set(key,n);
  }
}
// 實收可能超過整筆代墊或自己的分攤。帳戶保留全額，個人支出最低為零。
// 依原單加總所有已結清的差額後再計算，避免結果隨還款順序變化。
export const ownCost=(own,change=0)=>Math.max(0,c(own)+change);
