/* ============== Quote box: random line from quotes.txt ==============
   The server puts a quote in the page on every load; this swaps in a new one at the start of each hour.
*/
(function(){
  const quoteEl = document.getElementById('quoteRaw');
  const metaEl = document.getElementById('quoteMeta');
  const RETRY_MS = 60 * 1000; // if a change fails, keep the old quote and try again in a minute
  let shownHour = hourKey(new Date());
  let nextTryAt = 0;

  function hourKey(d){ return d.toDateString() + ' ' + d.getHours(); }

  function renderMeta(){
    const next = (new Date().getHours() + 1) % 24;
    metaEl.textContent = 'next quote at ' + (next%12 || 12) + ':00 ' + (next>=12 ? 'PM' : 'AM');
  }

  async function checkHour(){
    const hour = hourKey(new Date());
    if(hour === shownHour || Date.now() < nextTryAt) return;
    nextTryAt = Date.now() + RETRY_MS;
    try{
      const res = await fetch(quoteEl.dataset.url);
      if(!res.ok) return;
      const { quote } = await res.json();
      if(quote) quoteEl.textContent = quote;
      shownHour = hour;
      nextTryAt = 0;
      renderMeta();
    }catch(e){}
  }

  renderMeta();
  setInterval(checkHour, 1000);
})();
