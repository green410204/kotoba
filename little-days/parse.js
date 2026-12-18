import {id,invCode,validDay,check,pay,types,points} from './ledger.js?v=7.2';
// 適用常見台灣銀行與信用卡匯出欄位。無法判斷金流方向的資料需手動選取類型。
const tidy=x=>String(x??'').normalize('NFKC').trim();
const yr=n=>Number(n)<1911?Number(n)+1911:Number(n);
const pad=n=>String(n).padStart(2,'0');
function day(s,month){
  let v=tidy(s).replace(/[年月.]/g,'/').replace('日','').split(/[ T]/)[0].replace(/^(\d{3,4})(\d\d)(\d\d)$/,'$1/$2/$3');
  const m=v.match(/^(?:(\d{3,4})[/-])?(\d{1,2})[/-](\d{1,2})$/);
  if(!m)return '';
  const date=(m[1]?yr(m[1]):month.slice(0,4))+'-'+pad(m[2])+'-'+pad(m[3]);
  return validDay(date)?date:'';
}
function amount(s){
  let a=tidy(s).replace(/(NT\$?|TWD|元|\$|\s)/gi,'').replace(/^\((.*)\)$/,'-$1').replace(/^(.*)-$/,'-$1');
  if(!/^[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?$/.test(a))return null;
  return Number(a.replaceAll(',',''))||null;
}
export function draft(r,ctx){
  const {source,account,month,s}=ctx;
  let type=r.type??'expense',n=amount(r.amount);
  if(!r.type&&n<0)type=source==='銀行'?'expense':'refund';
  if(!r.type&&n>0&&source==='銀行')type='';
  if(!r.type&&/退費|退款|刷退|退貨/.test(r.note))type='refund';
  if(!r.type&&/轉帳|繳卡費|信用卡繳款|自動扣繳|本期繳款/.test(r.note))type='transfer';
  const name=r.account||account;
  const acct=pay(s,points(type)?'points':undefined).includes(name)?name:'';
  return {id:id(),source,type,date:day(r.date,month),note:tidy(r.note),amount:n?Math.abs(n):'',
    from:['expense','transfer','advance','redeem'].includes(type)?acct:'',
    to:['income','refund','repay','reward'].includes(type)?acct:'',
    cat:s.cats.includes(r.cat)?r.cat:'未分類',invoice:invCode(r.invoice),tags:'',link:'',own:'',raw:tidy(r.raw).slice(0,300)};
}
function cells(text,sep){
  // 逐字處理跳脫雙引號、含千分位逗號及跨行的欄位。
  const out=[];let row=[],val='',q=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(c==='"'){
      if(q&&text[i+1]==='"'){val+='"';i++}else q=!q;
    }else if(!q&&(c===sep||c==='\n')){
      row.push(val.trim());val='';
      if(c==='\n'){out.push(row);row=[]}
    }else val+=c;
  }
  check(!q,'CSV 中的引號未關閉，請檢查檔案。');row.push(val.trim());out.push(row);return out;
}
const headers={
  date:/^(日期|交易日期|消費日期|消費日|交易日|入帳日[期]?|帳務日期|交易時間|開立日期|發票日期|date)$/i,
  note:/^(店家|商家名稱|店家名稱|商店名稱|特店名稱|消費明細|交易明細|消費地點|交易摘要|摘要|說明|備註|發票商店|賣方名稱|交易說明|消費說明|merchant|description|note)$/i,
  amount:/^(金額|消費金額|臺幣金額|台幣金額|新[台臺]幣金額|入帳金額|交易金額|發票金額|總金額|amount)$/i,
  account:/^(帳戶|付款帳戶|帳戶名稱|account)$/i,cat:/^(分類|類別|category)$/i,
  input:/^(存入|收入|存款|貸方|存入金額|收入金額|貸方金額|credit)$/i,output:/^(轉出|支出|提款|借方|支出金額|提款金額|提領金額|借方金額|debit)$/i,
  invoice:/^(發票號碼|發票編號|invoice)$/i,kind:/^(交易類型|類型|收支|type)$/i
};
function csv(text,ctx){
  const rows=cells(text,text.includes('\t')?'\t':',');
  let idx,first=rows.findIndex(row=>{
    idx=Object.fromEntries(Object.entries(headers).map(([k,re])=>[k,row.findIndex(t=>re.test(tidy(t).replace(/\(.*?\)|\s/g,'')))]));
    return idx.date>=0&&(idx.amount>=0||idx.input>=0||idx.output>=0);
  });
  check(first>=0,'找不到日期與金額欄位。可使用「日期,店家,金額,帳戶,分類」欄名。');
  const out=[];let skipped=0;
  for(const row of rows.slice(first+1)){
    if(!row.some(Boolean))continue;
    if(row.length!==rows[first].length){skipped++;continue}
    const col=k=>row[idx[k]]||'';
    if(!col('date')&&/合計|總計|小計/.test(row.join(''))){skipped++;continue}
    let type=Object.entries(types).find(([k,v])=>[k,v].includes(col('kind')))?.[0];
    if(['消費','扣款'].includes(col('kind')))type='expense';
    if(['退款','刷退'].includes(col('kind')))type='refund';
    let money=col('amount');
    if(amount(col('input'))){money=col('input');type=type||'income'}
    if(amount(col('output'))){money=col('output');type=type||'expense'}
    if(amount(col('input'))&&amount(col('output'))){skipped++;continue}
    if(/轉帳|繳卡費|信用卡繳款|自動扣繳/.test(col('note')))type='transfer';
    out.push(draft({type,amount:money,date:col('date'),note:col('note'),account:col('account'),cat:col('cat'),invoice:col('invoice'),
      raw:[col('date'),col('note'),money].join(' ')},ctx));
  }
  return {rows:out,skipped};
}
export function parseText(raw,ctx,asCSV=false){
  const text=raw.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').normalize('NFKC');
  if(asCSV||/(日期|date)[,\t]/i.test(text))return csv(text,ctx);
  const lines=text.split('\n').map(x=>x.trim().replace(/\s+/g,' ')).filter(Boolean);
  const rows=[];let skipped=0,y=ctx.month.slice(0,4),m=ctx.month.slice(5);
  // 先用發票號碼定位明細列，避免把月份總計、廣告點數或倒數天數列為支出。
  const re=/\b([a-z]{2})\s*[-‐－]?\s*(\d{8})\b/i;
  const invoiceMode=ctx.source==='發票'&&lines.some(x=>re.test(x));
  for(let i=0;i<lines.length;i++){
    let line=lines[i];
    const year=line.match(/(\d{3,4})\s*年/),mo=line.match(/^(\d{1,2})\s*月(?:$|\s|\$)/);
    if(year)y=yr(year[1]);
    if(mo){m=mo[1];continue}
    if(invoiceMode){
      const ref=line.match(re);if(!ref)continue;
      const detail=line.startsWith(ref[0])||/載具|週[一二三四五六日]/.test(line)?lines[i-1]||'':line.replace(re,'');
      const amt=detail.match(/\$\s*([\d,]+(?:\.\d{1,2})?)(?:\s|$)/);
      const left=detail.split('$')[0].replace(/^[^\d\u3400-\u9fff]+/,'');
      const parts=left.match(/^((?:\d{3,4}[/-])?\d{1,2}[/-]\d{1,2}|\d{1,2})(?!\d)\s*(.*)$/);
      const date=parts?(/^[0-9]+$/.test(parts[1])?y+'/'+m+'/'+parts[1]:parts[1]):'';
      const note=(parts?.[2]||'').replace(/^[”"“]+|[。”"“]+$/g,'').replace(/\s+[十+]$/,'').replace('党業所','營業所');
      rows.push(draft({date,note,invoice:ref[1]+'-'+ref[2],amount:amt?.[1],raw:detail},ctx));continue;
    }
    // 文字帳單只接受以日期開頭的交易列。多個候選金額須由使用者判斷。
    if(/^(合計|總計|本期應繳|開獎日|倒數)/.test(line))continue;
    const match=line.match(/^\D{0,3}((?:\d{3,4}[./-])?\d{1,2}[./-]\d{1,2}|\d{3,4}年\d{1,2}月\d{1,2}日)\s+(.+)$/);
    if(!match){if(/\$\d/.test(line))skipped++;continue}
    const body=match[2].replace(/^(?:\d{3,4}[./-])?\d{1,2}[./-]\d{1,2}\s+/,'');
    const amounts=[...body.matchAll(/(?:^|\s|\$)([+-]?(?:NT\$|\$)?[\d,]+(?:\.\d+)?-?)(?=\s|$)/gi)];
    if(!amounts.length){skipped++;continue}
    rows.push(draft({date:match[1],note:body.slice(0,amounts[0].index).trim(),amount:amounts.length===1?amounts[0][1]:'',raw:line},ctx));
  }
  check(rows.length,'找不到可辨認的明細。請貼上含日期、店名和金額的文字，或使用 CSV。');
  return {rows,skipped};
}
export async function readTextFile(file){
  const data=await file.arrayBuffer();
  try{return new TextDecoder('utf-8',{fatal:true}).decode(data)}catch{return new TextDecoder('big5').decode(data)}
}
