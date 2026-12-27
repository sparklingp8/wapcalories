/* ============== System clock ============== */
function pad(n){ return String(n).padStart(2,'0'); }

function renderClock(){
  const now = new Date();
  const h = pad(now.getHours()%12 || 12), m = pad(now.getMinutes()), s = pad(now.getSeconds());
  const ampm = now.getHours()>=12 ? 'PM' : 'AM';
  document.getElementById('clockTime').innerHTML = `${h}:${m}<span class="secs">:${s}</span><span class="ampm">${ampm}</span>`;
  document.getElementById('clockDate').textContent = now.toLocaleDateString(undefined,{weekday:'long', year:'numeric', month:'long', day:'numeric'});

  const secsInDay = now.getHours()*3600+now.getMinutes()*60+now.getSeconds();
  const pct = Math.round((secsInDay/86400)*100);
  const minsLeft = 1440 - (now.getHours()*60 + now.getMinutes());
  document.getElementById('dayProgress').textContent = pct+'%';
  document.getElementById('dayLeft').textContent = `${Math.floor(minsLeft/60)}h ${pad(minsLeft%60)}m`;
  document.getElementById('dayTrack').style.setProperty('--day', (secsInDay/864)+'%');
}
renderClock();
setInterval(renderClock, 1000);
