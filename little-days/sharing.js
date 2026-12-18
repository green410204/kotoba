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
// 以實付金額分攤。整元帳單先按整元均分，小數帳單按分均分，尾差依序分給自己、第一人等。
export function divide(total,n){
  const unit=total%100===0?100:1;
  const units=total/unit,share=Math.floor(units/n),extra=units-share*n;
  return Array.from({length:n},(_,i)=>(share+(i<extra?1:0))*unit);
}
export function calcShares(f,total){
  const people=(f.people||[]).map(p=>({id:p.id,name:p.name.trim(),amount:Number(p.amount)}));
  let own=0;
  if(f.type==='advance'){
    if(f.payer!=='me'){own=total;people.forEach(p=>p.amount=0)}
    else if(people.length===1)people[0].amount=total/100;
  }else if(f.split==='equal'){
    const [me,...rest]=divide(total,people.length+1);own=me;
    people.forEach((p,i)=>p.amount=rest[i]/100);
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
export function outstanding(s,ignore=''){
  const paid=new Map();
  for(const x of s.entries){
    if(!settlement(x)||x.id===ignore)continue;
    const k=JSON.stringify([x.link,x.person,x.type]);
    paid.set(k,(paid.get(k)||0)+c(x.amount));
  }
  return s.entries.flatMap(e=>obligations(e).map(p=>({...p,e,left:p.due-(paid.get(JSON.stringify([e.id,p.id,p.kind]))||0)}))).filter(p=>p.left>0);
}
export function validateShares(e){
  if(e.line)ensure(e.type==='expense'&&lineAccount(e.from)&&Number.isSafeInteger(e.line)&&e.line>0,'LINE POINTS 折抵只適用 LINE Pay，請使用整數點。');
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
    const key=JSON.stringify([x.link,x.person,x.type]),n=(paid.get(key)||0)+c(x.amount);
    ensure(n<=p.due,'收付款超過該人的未結金額，請核對分帳及已收還款。');
    paid.set(key,n);
  }
}
