// 以分類名稱對應圖示，保留舊帳的分類文字。自訂分類可直接使用標籤圖示。
const symbols=new Map([
  ['飲食',['honey','M2.5 11.5h19a9.8 9.8 0 0 1-6.8 8.2H9.3a9.8 9.8 0 0 1-6.8-8.2ZM9 21h6M6.8 8c1.9-1.9-1.8-2.2 0-4M12 8c2.2-2.3-2-3.1 0-5.7M17 8c1.9-1.9-1.8-2.2 0-4']],
  ['日常購物',['rose','M5 7h14l1.3 12.2c.1 1-.6 1.8-1.7 1.8H5.4c-1.1 0-1.8-.8-1.7-1.8L5 7ZM8.6 9.6V6a3.4 3.4 0 0 1 6.8 0v3.6M9 14c.8 2.7 5.2 2.7 6 0']],
  ['交通',['blue','M4 15.5v-9q0-4 8-4t8 4v9q0 3-3 3H7q-3 0-3-3ZM4 7h16M4 12h16M12 7v5M8 15.3h.5m7 0h.5M8 18.5l-2.5 3m10.5-3 2.5 3']],
  ['居住',['leaf','M2 11.2l9-8a1.5 1.5 0 0 1 2 0l9 8M4.5 9.5V19a2 2 0 0 0 2 2H10v-7h4v7h3.5a2 2 0 0 0 2-2V9.5']],
  ['休閒娛樂',['plum','M8.5 6.2h7q4-1 5.4 4.7l1.1 5.5c.6 3.8-2.9 4.8-5 2l-2.1-2.5H9.1L7 18.4c-2.1 2.8-5.6 1.8-5-2l1.1-5.5q1.4-5.7 5.4-4.7ZM6.1 11.1h4m-2-2v4m7.4-1h.2m2.2-2.1h.2']],
  ['旅遊',['blue','M20.5 3.5c-1.3-1.3-3.2-.3-4.4 1l-3.7 4L4 6.2 2.3 8l7.2 4.3-3.3 4.2-3.1-.5L2 17.2l3.6 1.6L7.2 22l1.2-1.2-.6-3 4.2-3.3 4.2 7.1 1.8-1.7-2.3-8.3 4-3.7c1.3-1.2 2.1-3.1.8-4.4Z']],
  ['學習工作',['honey','M12 6Q7 3 2 4.6v14Q7 17 12 20q5-3 10-1.4v-14Q17 3 12 6Zm0 0v14M5 9q2-.2 4 .6M5 12.4q2-.2 4 .6M15 9.6q2-.8 4-.6']],
  ['健康醫療',['rose','M12 21S2.3 15 2.3 8.8a5.6 5.6 0 0 1 9.7-3.7 5.6 5.6 0 0 1 9.7 3.7C21.7 15 12 21 12 21ZM9 11h6m-3-3v6']],
  ['人情送禮',['rose','M3 8h18v4H3zM4.7 12v8.5h14.6V12M12 8v12.5M12 8C2 8 5.3-.2 9.2 3.5 10.8 5 12 8 12 8Zm0 0c10 0 6.7-8.2 2.8-4.5C13.2 5 12 8 12 8Z']],
  ['股票',['leaf','M3 4v16.5h18M7.5 16.7v-3m5 3v-5m5 5v-7M6 9.5 10.2 6l4 1.6L20.4 2.9m-4.3.1h4.3v4.3']],
  ['其他',['plum','M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM7.3 12h.3m4.2 0h.4m4.2 0h.3']],
  ['未分類',['grey','M4 12.6a2.5 2.5 0 0 1-.8-1.8V5.4a2.2 2.2 0 0 1 2.2-2.2h5.4a2.5 2.5 0 0 1 1.8.8l8.2 8.2a1.7 1.7 0 0 1 0 2.4l-6.2 6.2a1.7 1.7 0 0 1-2.4 0ZM9 7.6a1.4 1.4 0 1 1-2.8 0 1.4 1.4 0 1 1 2.8 0Z']]
]);
export function categoryGrid(cats,f,esc){
  if(!['expense','stock','refund'].includes(f.type))return '';
  const current=f.type==='stock'?'股票':f.cat||'未分類';
  const names=[...new Set([...cats,current])].filter(x=>x!=='股票'||f.type!=='refund');
  return `<div class="categoryTitle">分類</div><div class="categoryGrid" role="group" aria-label="分類">${names.map(name=>{
    const [tone,path]=symbols.get(name)||['leaf',symbols.get('未分類')[1]];
    return `<button type="button" class="categoryTile ${tone}" data-do="pickCategory" data-key="${esc(name)}"
      aria-label="${esc(name)}" aria-pressed="${name===current}" title="${esc(name)}">
      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg>
      <span>${esc(name)}</span>
    </button>`;
  }).join('')}</div>`;
}
