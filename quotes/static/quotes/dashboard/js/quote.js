/* ============== Quote box: manually edited, tracks time since last update ============== */
(function(){
  const UPDATE_INTERVAL_MS = 42 * 60 * 1000; // 42 minutes
  const quoteRawEl = document.getElementById('quoteRaw');
  const quoteFlagEl = document.getElementById('quoteFlag');
  const quoteMetaEl = document.getElementById('quoteMeta');
  const DEFAULT_TEXT = 'Click here and type your quote.';

  // restore last saved quote + when it was last edited
  const savedText = lget('fd_quote_raw', null);
  if(savedText !== null) quoteRawEl.textContent = savedText;
  let lastUpdatedAt = parseInt(lget('fd_quote_updated_at', '0'), 10) || Date.now();
  if(savedText === null) lastUpdatedAt = Date.now();

  function saveQuote(){
    const txt = quoteRawEl.textContent.trim() || DEFAULT_TEXT;
    quoteRawEl.textContent = txt;
    lset('fd_quote_raw', txt);
    lastUpdatedAt = Date.now();
    lset('fd_quote_updated_at', String(lastUpdatedAt));
    renderStatus();
  }

  quoteRawEl.addEventListener('keydown', e=>{
    if(e.key==='Enter' && !e.shiftKey){ e.preventDefault(); quoteRawEl.blur(); }
    if(e.key==='Escape'){ e.preventDefault(); quoteRawEl.textContent = lget('fd_quote_raw', DEFAULT_TEXT); quoteRawEl.blur(); }
  });
  quoteRawEl.addEventListener('blur', saveQuote);

  function fmtAge(ms){
    const totalMin = Math.floor(ms/60000);
    if(totalMin < 1) return 'just now';
    if(totalMin === 1) return '1 min ago';
    if(totalMin < 60) return totalMin + ' min ago';
    const h = Math.floor(totalMin/60), m = totalMin%60;
    return h + 'h ' + m + 'm ago';
  }

  function renderStatus(){
    const age = Date.now() - lastUpdatedAt;
    const minLeft = Math.max(0, Math.ceil((UPDATE_INTERVAL_MS - age)/60000));
    if(age >= UPDATE_INTERVAL_MS){
      quoteFlagEl.textContent = 'update due';
      quoteFlagEl.className = 'state-flag over';
      quoteMetaEl.textContent = 'updated ' + fmtAge(age) + ' — overdue for a new one';
    } else {
      quoteFlagEl.textContent = 'fresh';
      quoteFlagEl.className = 'state-flag';
      quoteMetaEl.textContent = 'updated ' + fmtAge(age) + ' · next change due in ' + minLeft + ' min';
    }
  }

  renderStatus();
  setInterval(renderStatus, 30 * 1000); // recheck twice a minute, cheap and keeps the label fresh
})();
