/* ============== Timer engine ==============
   Each timer has:
   - setSeconds: the duration it was configured to (what "reset" returns to)
   - remaining: current remaining seconds
   - running: bool
   - lastTick: timestamp for drift-free countdown; saved, so time with the page closed still counts
   - stopAt: when the running task ends, null when no task is running. Time after it never counts.
   The daily timer has no start button: task-card.js runs and pauses it through followTask().
*/
const timers = {
  daily: { setSeconds: 10*3600, remaining: 10*3600, running:false, lastTick:null, stopAt:null },
};

function loadTimer(name){
  const s = lget('fd_'+name+'_set', null);
  const r = lget('fd_'+name+'_remaining', null);
  const tick = parseInt(lget('fd_'+name+'_tick', ''),10);
  if(s!==null) timers[name].setSeconds = parseInt(s,10);
  if(r!==null) timers[name].remaining = parseInt(r,10);
  if(tick) timers[name].lastTick = tick;
}
function saveTimer(name){
  const t = timers[name];
  lset('fd_'+name+'_set', String(t.setSeconds));
  lset('fd_'+name+'_remaining', String(t.remaining));
  lset('fd_'+name+'_tick', t.lastTick==null ? '' : String(t.lastTick));
}
loadTimer('daily');

function fmt(totalSeconds){
  totalSeconds = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(totalSeconds/3600);
  const m = Math.floor((totalSeconds%3600)/60);
  const s = totalSeconds%60;
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

function renderTimer(name){
  const t = timers[name];
  const digitsEl = document.getElementById(name+'Digits');
  const fillEl = document.getElementById(name+'Fill');
  const flagEl = document.getElementById(name+'Flag');

  if(!digitsEl.classList.contains('editing')){
    digitsEl.textContent = fmt(t.remaining);
  }

  const elapsed = Math.max(0, t.setSeconds - t.remaining);
  const pct = t.setSeconds>0 ? Math.min(100, (elapsed/t.setSeconds)*100) : 0;
  fillEl.style.width = pct+'%';

  const card = document.getElementById(name+'Card');
  if(t.remaining<=0){
    flagEl.textContent = 'time up';
    flagEl.className = 'state-flag over';
    fillEl.style.background = 'linear-gradient(90deg, #ff8a8a, var(--red))';
  } else if(t.running){
    flagEl.textContent = 'running';
    flagEl.className = 'state-flag';
    fillEl.style.background = '';
  } else {
    flagEl.textContent = 'paused';
    flagEl.className = 'state-flag paused';
    fillEl.style.background = '';
  }
}

/* take off the time since lastTick, up to the end of the task */
function countDown(t, roundSeconds){
  const whole = Math.max(0, roundSeconds((Math.min(Date.now(), t.stopAt) - t.lastTick)/1000));
  t.remaining = Math.max(0, t.remaining - whole);
  t.lastTick += whole*1000;
  if(t.remaining<=0){ t.running = false; t.lastTick = null; }
  return whole>0;
}

/* stopAt = end time of the running task, or null when it is paused, finished or there is none */
function followTask(name, stopAt){
  const t = timers[name];
  if(stopAt!==null){
    t.stopAt = stopAt;
    t.running = t.remaining>0;
    if(t.lastTick==null) t.lastTick = Date.now();
  } else {
    if(t.running) countDown(t, Math.round);
    t.stopAt = null;
    t.running = false;
    t.lastTick = null;
  }
  saveTimer(name);
  renderTimer(name);
}

/* after a reset or a new duration: carry on only if a task is running */
function restartTimer(name){
  const t = timers[name];
  t.running = t.stopAt!==null && t.remaining>0;
  t.lastTick = t.running ? Date.now() : null;
  saveTimer(name);
  renderTimer(name);
}

function tickAll(){
  ['daily'].forEach(name=>{
    const t = timers[name];
    if(t.running && countDown(t, Math.floor)) saveTimer(name);
    renderTimer(name);
  });
}
setInterval(tickAll, 250);
renderTimer('daily');

/* ---- controls: reset ---- */
document.querySelectorAll('.ctrl-btn[data-timer]').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    const name = btn.dataset.timer;
    timers[name].remaining = timers[name].setSeconds; // "goes back" to the set duration
    restartTimer(name);
  });
});

/* ---- click-to-edit the big digits: type HH:MM:SS, Enter to commit ---- */
function makeDigitsEditable(name){
  const el = document.getElementById(name+'Digits');
  el.addEventListener('click', ()=>{
    if(el.classList.contains('editing')) return;
    el.classList.add('editing');
    const current = fmt(timers[name].remaining);
    el.innerHTML = `<input type="number" min="0" max="99" id="${name}_h" value="${current.slice(0,2)}"><span class="colon">:</span><input type="number" min="0" max="59" id="${name}_m" value="${current.slice(3,5)}"><span class="colon">:</span><input type="number" min="0" max="59" id="${name}_s" value="${current.slice(6,8)}">`;
    const hInp = document.getElementById(name+'_h');
    hInp.focus(); hInp.select();

    function commit(){
      const h = parseInt(document.getElementById(name+'_h').value,10) || 0;
      const m = Math.min(59, parseInt(document.getElementById(name+'_m').value,10) || 0);
      const s = Math.min(59, parseInt(document.getElementById(name+'_s').value,10) || 0);
      const total = Math.max(0, h*3600 + m*60 + s);
      const t = timers[name];
      t.setSeconds = total;   // new duration becomes the "reset" target
      t.remaining = total;
      el.classList.remove('editing');
      restartTimer(name);
    }
    function cancel(){
      el.classList.remove('editing');
      renderTimer(name);
    }

    el.querySelectorAll('input').forEach(inp=>{
      inp.addEventListener('keydown', e=>{
        if(e.key==='Enter'){ commit(); }
        if(e.key==='Escape'){ cancel(); }
        if(e.key===':' || e.key==='Tab'){
          // allow natural tabbing between h/m/s; do nothing special
        }
      });
      inp.addEventListener('click', e=>e.stopPropagation());
    });
    // commit when focus leaves all three inputs
    el.addEventListener('focusout', (e)=>{
      setTimeout(()=>{
        if(!el.contains(document.activeElement)){ commit(); }
      }, 0);
    });
  });
}
makeDigitsEditable('daily');
