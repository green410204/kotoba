// 圖片及 PDF 全程留在本機。只有使用者選檔後才下載固定版號的引擎，先核對雜湊再載入。
import {files} from './resources.js?v=7.1';
import {check} from './ledger.js?v=7.1';
async function load(name){
  const [path,hash]=files[name];
  for(const root of ['https://cdn.jsdelivr.net/npm/','https://unpkg.com/']){
    try{
      const r=await fetch(root+path,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(40000)});
      if(!r.ok)continue;
      const data=await r.arrayBuffer();
      const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',data));
      if(Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('')===hash)return new Uint8Array(data);
    }catch{}
  }
  throw Error('辨識工具下載或驗證失敗，請確認網路或改貼文字。');
}
function script(data){return URL.createObjectURL(new Blob([data],{type:'text/javascript'}))}
async function engine(notify){
  notify('準備繁中辨識工具，首次約 9 MB');
  const [lib,worker,core,zh,en]=await Promise.all(['ocr','worker','core','chi_tra','eng'].map(load));
  const links=[lib,worker,core,zh,en].map(script);
  // 原廠 Worker 以檔名讀取語言包。限定到已驗證的兩個本機語言檔，不允許任意網路請求。
  const boot='const read=self.fetch.bind(self),dict='+JSON.stringify({chi_tra:links[3],eng:links[4]})+
    '; self.fetch=url=>read(dict[String(url).split("/").pop().split(".")[0]]); importScripts('+JSON.stringify(links[1])+');';
  links.push(script(boot));
  try{
    const tess=(await import(links[0])).default;
    // 語言檔直接交給本機 Worker，避免依賴預設的遠端路徑及不同版本的快取。
    const w=await new Promise((ok,fail)=>{
      tess.createWorker('chi_tra+eng',1,{
      langPath:location.origin,errorHandler:()=>fail(Error('初始化辨識失敗，請改貼文字。')),
      workerPath:links[5],workerBlobURL:false,corePath:links[2]+'#core.js',cacheMethod:'none',
      logger:m=>{if(m.status==='recognizing text')notify('正在辨識文字 '+Math.round(m.progress*100)+'%')}
    }).then(ok,fail);
    });
    await w.setParameters({tessedit_pageseg_mode:'6',preserve_interword_spaces:'1'});
    return w;
  }finally{links.forEach(x=>URL.revokeObjectURL(x))}
}
// 限縮畫素量，將深色模式反相並提升對比，原始圖檔不修改，帳本另留縮小副本。
function prepare(img){
  const c=document.createElement('canvas'),scale=Math.min(1.5,1450/img.width,3600/img.height);
  c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);
  const g=c.getContext('2d',{willReadFrequently:true});
  g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);
  const p=g.getImageData(0,0,c.width,c.height),d=p.data;
  let count=0;for(let i=0;i<d.length;i+=80)if(d[i+1]<100)count++;
  const dark=count>d.length/160;
  for(let i=0;i<d.length;i+=4){
    const x=(d[i]+2*d[i+1]+d[i+2])/4;
    d[i]=d[i+1]=d[i+2]=((dark?255-x:x)-120)*1.95+120;
  }
  g.putImageData(p,0,0);return c;
}
export async function imageText(file,notify){
  const img=await createImageBitmap(file),c=prepare(img);img.close();
  const w=await engine(notify);
  try{return (await w.recognize(c)).data.text}finally{await w.terminate()}
}
export async function pdfText(file,notify){
  notify('準備 PDF 文字擷取工具');
  const [lib,worker]=(await Promise.all(['pdf','pdfworker'].map(load))).map(script);
  let task;
  try{
    const pdf=await import(lib);pdf.GlobalWorkerOptions.workerSrc=worker;
    task=pdf.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,disableFontFace:true,stopAtErrors:true});
    task.onPassword=(update,reason)=>{
      const pwd=prompt(reason===2?'密碼不正確，請重新輸入 PDF 密碼':'輸入 PDF 開啟密碼，僅供本次解鎖使用');
      if(pwd===null){task.destroy();return}update(pwd);
    };
    const doc=await task.promise;
    check(doc.numPages<=80,'請先將 PDF 分成每份 80 頁以內。');
    const out=[];
    for(let i=1;i<=doc.numPages;i++){
      notify('讀取 PDF 第 '+i+' / '+doc.numPages+' 頁');
      const p=await doc.getPage(i),lines=[];
      for(const item of (await p.getTextContent()).items){
        if(!item.str?.trim())continue;
        const x=item.transform[4],y=item.transform[5];let row=lines.find(r=>Math.abs(r.y-y)<2.6);
        if(!row){row={y,data:[]};lines.push(row)}
        row.data.push({x,text:item.str.trim()});
      }
      out.push(...lines.sort((a,b)=>b.y-a.y).map(r=>r.data.sort((a,b)=>a.x-b.x).map(a=>a.text).join(' ')));
      p.cleanup();
    }
    check(out.length,'掃描式 PDF 請改用逐頁截圖。');
    return out.join('\n');
  }finally{await task?.destroy();URL.revokeObjectURL(lib);URL.revokeObjectURL(worker)}
}
