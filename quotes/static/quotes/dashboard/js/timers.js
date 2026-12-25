/* ============== Timer engine ==============
   Each timer has:
   - setSeconds: the duration it was configured to (what "reset" returns to)
   - remaining: current remaining seconds
   - running: bool
   - lastTick: timestamp for drift-free countdown
*/
const timers = {
  daily: { setSeconds: 10*3600, remaining: 10*3600, running:false, lastTick:null },
  task:  { setSeconds: 1*3600,  remaining: 1*3600,  running:false, lastTick:null },
};

function loadTimer(name){
  const s = lget('fd_'+name+'_set', null);
  const r = lget('fd_'+name+'_remaining', null);
  const run = lget('fd_'+name+'_running', null);
  if(s!==null) timers[name].setSeconds = parseInt(s,10);
  if(r!==null) timers[name].remaining = parseInt(r,10);
  if(run!==null) timers[name].running = run==='1';
}
function saveTimer(name){
  const t = timers[name];
  lset('fd_'+name+'_set', String(t.setSeconds));
  lset('fd_'+name+'_remaining', String(t.remaining));
  lset('fd_'+name+'_running', t.running ? '1':'0');
}
loadTimer('daily'); loadTimer('task');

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
  const toggleBtn = document.querySelector(`.ctrl-btn[data-action="toggle"][data-timer="${name}"]`);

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
  if(toggleBtn) toggleBtn.innerHTML = t.running ? '⏸ pause' : '⏵ start';
}

function tickAll(){
  const now = Date.now();
  ['daily','task'].forEach(name=>{
    const t = timers[name];
    if(t.running){
      if(t.lastTick==null) t.lastTick = now;
      const deltaSec = (now - t.lastTick)/1000;
      if(deltaSec >= 1){
        const whole = Math.floor(deltaSec);
        t.remaining = Math.max(0, t.remaining - whole);
        t.lastTick += whole*1000;
        if(t.remaining<=0){ t.running=false; }
        saveTimer(name);
      }
    }
    renderTimer(name);
  });
}
setInterval(tickAll, 250);
renderTimer('daily'); renderTimer('task');

/* ---- controls: start/pause, reset ---- */
document.querySelectorAll('.ctrl-btn').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    const name = btn.dataset.timer;
    const action = btn.dataset.action;
    const t = timers[name];
    if(action==='toggle'){
      if(t.remaining<=0){ return; } // nothing to start
      t.running = !t.running;
      t.lastTick = Date.now();
    } else if(action==='reset'){
      t.running = false;
      t.remaining = t.setSeconds;     // "goes back" to the set duration
      t.lastTick = null;
    }
    saveTimer(name);
    renderTimer(name);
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
      t.running = false;
      t.lastTick = null;
      saveTimer(name);
      el.classList.remove('editing');
      renderTimer(name);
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
makeDigitsEditable('task');
