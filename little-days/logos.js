// 圖示偏好獨立於帳本，換圖不觸發資料庫交易、還原或同步。
const key='littleDaysLogo';
const names=['抱錢白貓','揮手賓士','幾何橘貓','羊毛氈灰貓','墨繪黑貓','像素小貓',
  '黏土嫩芽','北歐藍貓','漫畫布偶','蠟筆橘貓','金線黑貓','復古領巾'];
const labels=new Map(names.map((name,i)=>[String(i+1).padStart(2,'0'),name]));
const path=id=>'./kitty-'+id+'.png';
const picker=document.querySelector('#logoPicker');
const brand=document.querySelector('.brand img');
const defaultId=brand.dataset.default;
let chosen=defaultId;
try{
  const stored=localStorage.getItem(key);
  if(labels.has(stored))chosen=stored;
}catch{/* 瀏覽器限制儲存時，仍可在本頁選圖。 */}

function replaceIcon(id){
  brand.src=path(id);
  document.querySelector('link[rel="icon"]').href=path(id);
  document.querySelector('link[rel="apple-touch-icon"]').href=path(id);
}
if(chosen!==defaultId)replaceIcon(chosen);

// 用原生對話框疊在頁面上，避免重建記帳表單及清掉尚未送出的內容。
export function openLogos(){
  picker.innerHTML=`<div class="spread"><h2 id="logoHeading">選擇貓咪圖示</h2>
    <button type="button" data-do="closeLogos" class="flat">取消</button></div>
    <div class="logoGrid" role="group" aria-label="貓咪圖示">${[...labels].map(([id,name])=>
    `<button type="button" data-do="setLogo" data-key="${id}" aria-pressed="${id===chosen}" aria-label="${id} ${name}">
      <img src="${path(id)}" width="90" height="90" alt=""><span>${id} ${name}</span></button>`).join('')}</div>
    <p class="help">點選立即套用，選擇只保存在此瀏覽器。手機主畫面的圖示可能仍會保留舊版。</p>`;
  picker.showModal();
  picker.scrollTop=0;
}
export function saveLogo(id){
  if(!labels.has(id))return;
  chosen=id;
  replaceIcon(id);
  picker.close();
  try{localStorage.setItem(key,id)}catch{return '已換圖，瀏覽器限制儲存，僅在本次開啟有效。'}
  return '已換成 '+id+' '+labels.get(id);
}
