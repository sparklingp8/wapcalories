/* ============== Completed tasks list (with hours logged) ============== */
const defaultDone = [
  {txt:'Bash', hours:1},
  {txt:'Git', hours:1.5},
  {txt:'Docker', hours:2},
];

function normalizeDoneItem(item){
  // migrate legacy plain-string items to {txt, hours} objects
  if(typeof item === 'string') return {txt:item, hours:0};
  return {txt: item.txt || '', hours: (typeof item.hours==='number' && !isNaN(item.hours)) ? item.hours : 0};
}
function getDoneItems(){
  const raw = lget(KEYS.done, null);
  if(raw===null) return defaultDone;
  try{
    const parsed = JSON.parse(raw);
    return parsed.map(normalizeDoneItem);
  }catch(e){ return defaultDone; }
}
function setDoneItems(arr){ lset(KEYS.done, JSON.stringify(arr)); }

function fmtHours(n){
  // trims trailing .0 but keeps one decimal for fractional hours, e.g. 1.5h, 2h
  const r = Math.round(n*100)/100;
  return (r % 1 === 0 ? r.toFixed(0) : r.toFixed(2).replace(/0+$/,'').replace(/\.$/,'')) + 'h';
}

function renderDoneList(){
  const items = getDoneItems();
  const ul = document.getElementById('doneList');
  ul.innerHTML = '';
  if(items.length===0){
    ul.innerHTML = '<div class="done-empty">No completed tasks yet — add one with “+”.</div>';
  } else {
    items.forEach((item)=>{
      const li = document.createElement('li');
      li.className = 'done-item';
      li.innerHTML = `<span class="ck">✓</span><span class="txt"></span><span class="hrs-badge"></span>`;
      li.querySelector('.txt').textContent = item.txt;
      li.querySelector('.hrs-badge').textContent = fmtHours(item.hours);
      ul.appendChild(li);
    });
  }
  renderTotals();
}
renderDoneList();

// used by the + button and by the current task card
function addDoneItem(txt, hours){
  const cur = getDoneItems();
  cur.push({ txt, hours });
  setDoneItems(cur);
  // if the list is open for editing, add it there too so saving the edit doesn't drop it
  if(doneRaw.style.display !== 'none') doneRaw.value += (doneRaw.value.trim() ? '\n' : '') + txt + ', ' + hours;
  renderDoneList();
}

document.getElementById('doneAddBtn').addEventListener('click', ()=>{
  const txt = prompt('Completed task:');
  if(!txt || !txt.trim()) return;
  const hoursRaw = prompt('Hours spent on this task:', '1');
  const hours = parseFloat(hoursRaw);
  addDoneItem(txt.trim(), isNaN(hours) ? 0 : hours);
});

const doneRaw = document.getElementById('doneRaw');
const doneList = document.getElementById('doneList');
document.getElementById('doneEditBtn').addEventListener('click', ()=>{
  const isRaw = doneRaw.style.display !== 'none';
  if(!isRaw){
    // "Task, hours" per line, e.g. "Docker, 1.5"
    doneRaw.value = getDoneItems().map(it => it.txt + (it.hours ? ', ' + it.hours : '')).join('\n');
    doneList.style.display = 'none';
    doneRaw.style.display = 'block';
    doneRaw.focus();
    document.getElementById('doneEditBtn').textContent = '✓';
  } else {
    const items = doneRaw.value.split('\n').map(s=>s.trim()).filter(Boolean).map(line=>{
      const idx = line.lastIndexOf(',');
      if(idx === -1) return {txt: line, hours: 0};
      const maybeHours = parseFloat(line.slice(idx+1).trim());
      if(isNaN(maybeHours)) return {txt: line, hours: 0};
      return {txt: line.slice(0, idx).trim(), hours: maybeHours};
    });
    setDoneItems(items);
    doneRaw.style.display = 'none';
    doneList.style.display = 'flex';
    document.getElementById('doneEditBtn').textContent = '✎';
    renderDoneList();
  }
});

/* ============== Total hours footer (bottom of Tasks List) ============== */
function renderTotals(){
  const items = getDoneItems();
  const totalHours = items.reduce((sum, it)=> sum + (it.hours || 0), 0);
  const timeEl = document.getElementById('totalHours');
  timeEl.textContent = fmtHours(totalHours);
  timeEl.setAttribute('datetime', 'PT' + totalHours + 'H');
}
