// 將一張照片解析為同一筆帳務的品項。合計、付款與找零都不當成商品重複累加。
export function receiptText(text){
  const lines=text.normalize('NFKC').split(/\r?\n/).map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean);
  const items=[];let total=null,priority=-1;
  for(const row of lines){
    const line=row.replace(/[元圓]$/,'').trim();
    if(!line||/^(?:日期|時間|交易序號|發票|統編|電話|地址|收銀|卡號|會員|載具|授權|編號|找零|現金|收款|應找|應收現金|支付方式|付款方式|稅額|未稅|銷售額|小計|商品數量|件數|折抵點數|剩餘點數|紅利|tel\b)/i.test(line))continue;
    if(/^\d{2,4}[\-/.年]\d{1,2}[\-/.月]\d{1,2}/.test(line)||/^[a-z]{2}[- ]?\d{8}/i.test(line))continue;
    const m=line.match(/^(.*?)(?:NT\$?|TWD|\$|:|\s)?\s*([+-]?\s*(?:\d{1,3}(?:,\d{3})+|\d{1,7})(?:\.\d{1,2})?)\s*(?:[TX])?$/i);
    if(!m)continue;
    let name=m[1].trim().replace(/(?:NT\$?|TWD|[$:])\s*$/i,'').trim();
    const price=Number(m[2].replace(/[,\s]/g,''));if(!Number.isFinite(price))continue;
    const head=name.replace(/\s/g,'');
    const rank=/總計|合計|總金額|消費總額|原價總額|^total|grandtotal/i.test(head)?3:/實付|應付|交易金額|付款金額|轉帳金額|存入金額|繳款金額|總額|本次支付|總價|消費金額|amount/i.test(head)?2:/^(?:金額|支付|付款|NT|TWD|本次消費)$/i.test(head)||!name&&/\$/.test(row)?1:0;
    if(rank){if(rank>=priority&&price>0){priority=rank;total=price}continue}
    if(!name||!/[\p{L}]/u.test(name)||/信用卡|簽單|點數折抵|LINE\s*POINTS|條碼|收據|免稅|[\/:]\d{2}$|小計/i.test(name))continue;
    if(/折扣|折價|優惠/.test(name))items.push({name,price:-Math.abs(price)});
    else items.push({name,price});
  }
  const sum=items.reduce((a,b)=>a+Math.round(b.price*100),0)/100;
  return {total:total??(sum>0?sum:null),items,detected:priority>0};
}
// 照片縮為可閱讀的本機副本並移除定位等原始檔資訊。辨識失敗仍可留圖、手動核對。
export async function compact(file){
  const img=await createImageBitmap(file);
  const scale=Math.min(1,1600/Math.max(img.width,img.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);
  const g=canvas.getContext('2d');
  g.fillStyle='#fff';g.fillRect(0,0,canvas.width,canvas.height);g.drawImage(img,0,0,canvas.width,canvas.height);
  img.close();return canvas.toDataURL('image/jpeg',.8);
}
