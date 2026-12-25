/* ============== Editable card headings ============== */
document.querySelectorAll('.heading-text').forEach(el=>{
  const headingEl = el.closest('.heading');
  const key = 'fd_heading_' + headingEl.dataset.heading;
  const saved = lget(key, null);
  if(saved !== null) el.textContent = saved;
  el.setAttribute('contenteditable', 'true');
  el.setAttribute('spellcheck', 'false');

  el.addEventListener('keydown', e=>{
    if(e.key==='Enter'){ e.preventDefault(); el.blur(); }
    if(e.key==='Escape'){ e.preventDefault(); el.textContent = lget(key, el.textContent); el.blur(); }
  });
  el.addEventListener('blur', ()=>{
    const txt = el.textContent.trim() || 'Untitled';
    el.textContent = txt;
    lset(key, txt);
  });
});
