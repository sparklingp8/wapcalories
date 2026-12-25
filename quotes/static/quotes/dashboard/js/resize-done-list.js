/* ============== Tasks List card: drag-resizable height ============== */
(function(){
  const cell = document.querySelector('.col3-cell');
  const handle = document.getElementById('doneResizeHandle');
  const MIN_PCT = 20;   // never let it collapse to nothing
  const MAX_PCT = 100;  // never push past the bottom of the column

  function applyPct(pct){
    pct = Math.max(MIN_PCT, Math.min(MAX_PCT, pct));
    cell.style.setProperty('--done-h', pct + '%');
    positionDoneHandle(pct);
    return pct;
  }

  function positionDoneHandle(pct){
    handle.style.top = 'calc(' + pct + '% - 7px)';
  }

  function loadDoneHeight(){
    const saved = parseFloat(lget('fd_done_height_pct', '70'));
    const pct = isNaN(saved) ? 70 : saved;
    applyPct(pct);
  }
  loadDoneHeight();
  requestAnimationFrame(()=>positionDoneHandle(parseFloat(getComputedStyle(cell).getPropertyValue('--done-h')) || 70));
  window.addEventListener('resize', ()=>{
    const cur = parseFloat(cell.style.getPropertyValue('--done-h')) || 70;
    positionDoneHandle(cur);
  });

  function dragDoneHeight(getY){
    return function(e){
      e.preventDefault();
      document.body.classList.add('resizing-row');
      handle.classList.add('dragging');
      const rect = cell.getBoundingClientRect();

      function onMove(ev){
        const y = getY(ev) - rect.top;
        const pct = (y / rect.height) * 100;
        applyPct(pct);
      }
      function onUp(){
        document.removeEventListener('mousemove', onMoveMouse);
        document.removeEventListener('mouseup', onUpMouse);
        document.removeEventListener('touchmove', onMoveTouch);
        document.removeEventListener('touchend', onUpTouch);
        document.body.classList.remove('resizing-row');
        handle.classList.remove('dragging');
        const finalPct = parseFloat(cell.style.getPropertyValue('--done-h')) || 70;
        lset('fd_done_height_pct', String(finalPct));
      }
      function onMoveMouse(ev){ onMove(ev); }
      function onUpMouse(){ onUp(); }
      function onMoveTouch(ev){ onMove(ev.touches[0]); }
      function onUpTouch(){ onUp(); }

      document.addEventListener('mousemove', onMoveMouse);
      document.addEventListener('mouseup', onUpMouse);
      document.addEventListener('touchmove', onMoveTouch, {passive:false});
      document.addEventListener('touchend', onUpTouch);
    };
  }

  handle.addEventListener('mousedown', dragDoneHeight(ev=>ev.clientY));
  handle.addEventListener('touchstart', dragDoneHeight(ev=>ev.clientY), {passive:false});
})();
