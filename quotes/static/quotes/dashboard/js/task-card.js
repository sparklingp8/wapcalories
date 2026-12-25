/* ============== Task countdown: set by target end-time (clock icon) ============== */
(function(){
  const btn = document.getElementById('taskClockBtn');
  const timeInput = document.getElementById('taskEndTimeInput');

  btn.addEventListener('click', ()=>{
    // pre-fill with the current time so the picker opens near "now"
    const now = new Date();
    timeInput.value = pad(now.getHours()) + ':' + pad(now.getMinutes());
    if(timeInput.showPicker){ timeInput.showPicker(); } else { timeInput.focus(); timeInput.click(); }
  });

  timeInput.addEventListener('change', ()=>{
    const val = timeInput.value; // "HH:MM" in 24h, e.g. "16:00"
    if(!val) return;
    const [hh, mm] = val.split(':').map(n=>parseInt(n,10));

    const now = new Date();
    const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0, 0);
    if(target <= now) target.setDate(target.getDate()+1); // target already passed today → assume tomorrow

    const diffSeconds = Math.round((target - now) / 1000);

    const t = timers.task;
    t.setSeconds = diffSeconds;
    t.remaining = diffSeconds;
    t.running = true;          // auto-start as soon as a target time is chosen
    t.lastTick = Date.now();
    saveTimer('task');
    renderTimer('task');

    // reflect the chosen window in the task-time line, e.g. "02:00 PM → 04:00 PM"
    const fmtClock = d => {
      let h = d.getHours(), suffix = h>=12 ? 'PM':'AM';
      h = h % 12; if(h===0) h = 12;
      return pad(h) + ':' + pad(d.getMinutes()) + ' ' + suffix;
    };
    const taskTimeEl = document.getElementById('taskTime');
    const newRange = fmtClock(now) + ' → ' + fmtClock(target);
    taskTimeEl.textContent = newRange;
    lset(KEYS.taskTime, newRange);
  });
})();

/* ============== Current task editing (always-editable, like headings) ============== */
const taskTitleEl = document.getElementById('taskTitle');
const taskTimeEl = document.getElementById('taskTime');
taskTitleEl.textContent = lget(KEYS.task, 'Reading Docker');
taskTimeEl.textContent = lget(KEYS.taskTime, '09:30 AM → 10:30 AM');

function wireEditableField(el, key, fallback){
  el.addEventListener('keydown', e=>{
    if(e.key==='Enter'){ e.preventDefault(); el.blur(); }
    if(e.key==='Escape'){ e.preventDefault(); el.textContent = lget(key, fallback); el.blur(); }
  });
  el.addEventListener('blur', ()=>{
    const txt = el.textContent.trim() || fallback;
    el.textContent = txt;
    lset(key, txt);
  });
}
wireEditableField(taskTitleEl, KEYS.task, 'Reading Docker');
wireEditableField(taskTimeEl, KEYS.taskTime, '09:30 AM → 10:30 AM');
