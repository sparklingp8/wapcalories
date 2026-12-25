/* ============== Middle column cards: drag-resizable heights (Task Countdown / To-Do) ============== */
(function(){
  const stack = document.querySelector('.col2-stack');
  const taskCard = document.getElementById('taskCard');
  const handle = document.getElementById('midHandle1');
  const MIN_GROW = 0.35; // floor so a section never disappears

  // mid1 = task, mid3 = to-do (names kept so previously saved sizes still load)
  function loadMidVars(){
    stack.style.setProperty('--mid1', '2');
    stack.style.setProperty('--mid3', '1');
    const saved = lget('fd_mid_vars', null);
    if(saved){
      try{
        const v = JSON.parse(saved);
        if(v.mid1) stack.style.setProperty('--mid1', v.mid1);
        if(v.mid3) stack.style.setProperty('--mid3', v.mid3);
      }catch(e){}
    }
  }
  function saveMidVars(vals){ lset('fd_mid_vars', JSON.stringify(vals)); }
  function getMidVals(){
    const cs = getComputedStyle(stack);
    const parseNum = (name, fallback) => {
      const n = parseFloat(cs.getPropertyValue(name).trim());
      return isNaN(n) ? fallback : n;
    };
    return {
      mid1: parseNum('--mid1', 2),
      mid3: parseNum('--mid3', 1),
    };
  }

  function positionMidHandle(){
    const gapPx = parseFloat(getComputedStyle(stack).gap) || 10;
    const stackRect = stack.getBoundingClientRect();
    const taskRect = taskCard.getBoundingClientRect();
    handle.style.top = ((taskRect.bottom - stackRect.top) + gapPx/2 - 7) + 'px';
  }

  loadMidVars();
  requestAnimationFrame(positionMidHandle);
  window.addEventListener('resize', positionMidHandle);

  function startDrag(e){
    e.preventDefault();
    document.body.classList.add('resizing-row');
    handle.classList.add('dragging');
    const rect = stack.getBoundingClientRect();
    const startVals = getMidVals();
    const gapPx = parseFloat(getComputedStyle(stack).gap) || 10;
    // flex-grow only shares out the space left after each card's own padding and border
    const cs = getComputedStyle(taskCard);
    const edgePx = ['paddingTop','paddingBottom','borderTopWidth','borderBottomWidth'].reduce((sum, k)=> sum + parseFloat(cs[k]), 0);
    const usableHeight = rect.height - gapPx - edgePx*2;
    const totalGrow = startVals.mid1 + startVals.mid3;

    function onMove(ev){
      const y = ev.clientY - rect.top - gapPx/2 - edgePx;
      const mid1 = Math.max(MIN_GROW, Math.min(totalGrow - MIN_GROW, (y / usableHeight) * totalGrow));
      stack.style.setProperty('--mid1', mid1.toFixed(3));
      stack.style.setProperty('--mid3', (totalGrow - mid1).toFixed(3));
      positionMidHandle();
    }
    function onUp(){
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      document.removeEventListener('touchmove', onMoveTouch);
      document.removeEventListener('touchend', onUp);
      document.body.classList.remove('resizing-row');
      handle.classList.remove('dragging');
      saveMidVars(getMidVals());
    }
    function onMoveTouch(ev){ onMove(ev.touches[0]); }

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
    document.addEventListener('touchmove', onMoveTouch, {passive:false});
    document.addEventListener('touchend', onUp);
  }

  handle.addEventListener('mousedown', startDrag);
  handle.addEventListener('touchstart', startDrag, {passive:false});
})();
