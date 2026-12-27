/* ============== Current task card ==============
   Steps: name -> duration -> active (running or paused) -> done -> back to name.
   A running task is stored by its end time, so it stays correct if the page is closed or reloaded.
   Pausing stores the seconds left; resuming works out a new end time from them.
*/
(function(){
  const $ = id => document.getElementById(id);
  const MAX_MINUTES = 24*60;
  const steps = { name:$('taskStepName'), duration:$('taskStepDuration'), active:$('taskStepActive') };
  const flagEl = $('taskFlag');

  const emptyTask = () => ({ step:'name', name:'', totalSec:0, startedAt:0, endAt:0, pausedAt:0, remainingSec:0 });
  let task = loadTask();

  function loadTask(){
    try{
      const saved = JSON.parse(lget(KEYS.task, 'null'));
      if(saved && ['name','duration','running','paused','done'].includes(saved.step)) return Object.assign(emptyTask(), saved);
    }catch(e){}
    return emptyTask();
  }
  function update(changes){
    Object.assign(task, changes);
    lset(KEYS.task, JSON.stringify(task));
    syncMainCountdown();
    render();
    syncBreakPopup();
  }
  // the main 10 hour countdown runs only while a task is running
  function syncMainCountdown(){ followTask('daily', task.step==='running' ? task.endAt : null); }

  // paused or time up = on a break
  function syncBreakPopup(){
    const paused = task.step==='paused';
    syncBreak(paused || task.step==='done'
      ? { since: paused ? task.pausedAt : task.endAt, paused, name:task.name, resume:resumeTask }
      : null);
  }
  function resumeTask(){
    if(task.step==='paused') update({ step:'running', endAt:Date.now() + task.remainingSec*1000 });
  }

  function clock12(ms){
    const d = new Date(ms);
    return pad(d.getHours()%12 || 12) + ':' + pad(d.getMinutes()) + ' ' + (d.getHours()>=12 ? 'PM' : 'AM');
  }
  function secondsLeft(){
    if(task.step==='running') return Math.max(0, Math.ceil((task.endAt - Date.now())/1000));
    return task.step==='paused' ? task.remainingSec : 0;
  }

  /* ---- finishing: log the time worked (pauses excluded) in the done list ---- */
  function hoursWorked(){
    const minutes = (task.totalSec - secondsLeft())/60;
    if(minutes < 1) return 0; // started by mistake
    return Math.max(1, Math.round(minutes/3)) / 20; // nearest 0.05h (3 min)
  }
  function finishTask(nextState){
    // another open tab may have finished this task already; don't log it twice
    const saved = loadTask();
    const isLive = saved.startedAt===task.startedAt && ['running','paused'].includes(saved.step);
    const { name } = task, hours = hoursWorked();
    update(nextState);
    if(isLive && hours>0) addDoneItem(name, hours);
  }

  /* ---- drawing ---- */
  function render(){
    const active = ['running','paused','done'].includes(task.step);
    steps.name.hidden = task.step!=='name';
    steps.duration.hidden = task.step!=='duration';
    steps.active.hidden = !active;
    flagEl.hidden = !active;
    $('taskChosenName').textContent = task.name;
    if(!active) return;

    $('taskTitle').textContent = task.name;
    const range = clock12(task.startedAt) + ' → ' + clock12(task.endAt);
    if(task.step==='running'){
      flagEl.textContent = 'running'; flagEl.className = 'state-flag';
      $('taskWindow').textContent = 'Locked in: ' + range;
    } else if(task.step==='paused'){
      flagEl.textContent = 'paused'; flagEl.className = 'state-flag paused';
      $('taskWindow').textContent = 'Paused at ' + clock12(task.pausedAt) + ' — the end time will move when you resume';
    } else {
      flagEl.textContent = 'time up'; flagEl.className = 'state-flag over';
      $('taskWindow').textContent = 'Finished: ' + range + ' · added to done tasks';
    }
    $('taskPauseBtn').hidden = task.step==='done';
    $('taskPauseBtn').textContent = task.step==='paused' ? '⏵ resume' : '⏸ pause';
    $('taskEndBtn').textContent = task.step==='done' ? '+ start new task' : '✕ end task';
    $('taskEndBtn').classList.toggle('primary', task.step==='done');
    renderCountdown();
  }
  function renderCountdown(){
    const left = secondsLeft();
    $('taskDigits').textContent = fmt(left);
    $('taskFill').style.width = (task.totalSec>0 ? Math.min(100, (1 - left/task.totalSec)*100) : 0) + '%';
  }

  /* ---- step 1: name ---- */
  steps.name.addEventListener('submit', e=>{
    e.preventDefault();
    const name = $('taskNameInput').value.trim();
    if(!name){ $('taskNameInput').focus(); return; }
    showCustom(false);
    update({ step:'duration', name });
  });

  /* ---- step 2: how long ---- */
  function showCustom(show){
    $('taskCustomForm').hidden = !show;
    $('taskCustomBtn').classList.toggle('selected', show);
    if(show) $('taskCustomMin').focus();
  }
  function startTask(minutes){
    const now = Date.now(), totalSec = minutes*60;
    update({ step:'running', totalSec, startedAt:now, endAt:now + totalSec*1000, pausedAt:0, remainingSec:totalSec });
  }
  steps.duration.querySelectorAll('[data-minutes]').forEach(btn=>{
    btn.addEventListener('click', ()=> startTask(Number(btn.dataset.minutes)));
  });
  $('taskCustomBtn').addEventListener('click', ()=> showCustom($('taskCustomForm').hidden));
  $('taskCustomForm').addEventListener('submit', e=>{
    e.preventDefault();
    const minutes = Number($('taskCustomMin').value);
    if(!Number.isInteger(minutes) || minutes<1 || minutes>MAX_MINUTES){ $('taskCustomMin').focus(); return; }
    startTask(minutes);
  });
  $('taskBackBtn').addEventListener('click', ()=>{
    update({ step:'name' });
    $('taskNameInput').value = task.name;
    $('taskNameInput').focus();
  });

  /* ---- step 3: pause / resume / end ---- */
  $('taskPauseBtn').addEventListener('click', ()=>{
    if(task.step==='running'){
      const left = secondsLeft();
      if(left<=0){ finishTask({ step:'done' }); return; }
      update({ step:'paused', pausedAt:Date.now(), remainingSec:left });
    } else resumeTask();
  });
  $('taskEndBtn').addEventListener('click', ()=>{
    if(task.step==='done') update(emptyTask());
    else finishTask(emptyTask());
    $('taskNameInput').value = '';
    $('taskNameInput').focus();
  });

  $('taskNameInput').value = task.name;
  syncMainCountdown();
  render();
  syncBreakPopup();
  setInterval(()=>{
    if(task.step!=='running') return;
    if(secondsLeft()<=0) finishTask({ step:'done' });
    else renderCountdown();
  }, 250);
})();
