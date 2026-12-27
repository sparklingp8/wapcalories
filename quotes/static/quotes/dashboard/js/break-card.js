/* ============== "On break" popup ==============
   task-card.js calls syncBreak() whenever the task changes.
   The break is counted from when the task was paused or ran out, so a reload doesn't restart it.
   A closed popup stays closed for that break (its start time is saved).
*/
const syncBreak = (function(){
  const $ = id => document.getElementById(id);
  const card = $('breakCard');
  let current = null; // { since, paused, name, resume } while a break is on

  function renderTime(){
    const total = Math.max(0, Math.floor((Date.now() - current.since)/1000));
    const h = Math.floor(total/3600), m = Math.floor(total%3600/60), s = total%60;
    $('breakTime').innerHTML = `${h}<small>hr</small>${pad(m)}<small>min</small>${pad(s)}<small>sec</small>`;
  }
  $('breakBackBtn').addEventListener('click', ()=>{
    const { paused, resume } = current;
    lset(KEYS.breakClosed, String(current.since));
    card.close();
    if(paused) resume();
  });
  setInterval(()=>{ if(card.open && current) renderTime(); }, 250);

  return function(info){ // null = not on a break
    current = info;
    if(!info || lget(KEYS.breakClosed, '')===String(info.since)){
      if(card.open) card.close();
      return;
    }
    $('breakWhy').textContent = info.paused ? `“${info.name}” is paused` : `“${info.name}” is finished. Well done!`;
    $('breakBackBtn').textContent = info.paused ? "⏵ I'm back, resume task" : "✓ I'm back";
    renderTime();
    card.open = true; // not show()/showModal(): the page stays usable and typing isn't interrupted
  };
})();
