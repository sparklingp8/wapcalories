/* ============== Resizable grid sections ============== */
(function(){
  const gridEl = document.querySelector('.grid');
  const MIN_FR = 0.28; // floor so a section never disappears

  function loadGridVars(){
    // set explicit defaults first so getComputedStyle can read custom props even before any drag
    gridEl.style.setProperty('--col1', '0.9fr');
    gridEl.style.setProperty('--col2', '1fr');
    gridEl.style.setProperty('--col3', '1fr');
    gridEl.style.setProperty('--row1', '0.75fr');
    gridEl.style.setProperty('--row2', '1.15fr');
    gridEl.style.setProperty('--row3', '0.65fr');

    const saved = lget('fd_grid_vars', null);
    if(saved){
      try{
        const v = JSON.parse(saved);
        if(v.col1) gridEl.style.setProperty('--col1', v.col1+'fr');
        if(v.col2) gridEl.style.setProperty('--col2', v.col2+'fr');
        if(v.col3) gridEl.style.setProperty('--col3', v.col3+'fr');
        if(v.row1) gridEl.style.setProperty('--row1', v.row1+'fr');
        if(v.row2) gridEl.style.setProperty('--row2', v.row2+'fr');
        if(v.row3) gridEl.style.setProperty('--row3', v.row3+'fr');
      }catch(e){}
    }
  }
  function saveGridVars(vals){
    lset('fd_grid_vars', JSON.stringify(vals));
  }
  function getFrVals(){
    const cs = getComputedStyle(gridEl);
    const parseFr = (name, fallback) => {
      const raw = cs.getPropertyValue(name).trim();
      const n = parseFloat(raw);
      return isNaN(n) ? fallback : n;
    };
    return {
      col1: parseFr('--col1', 0.9),
      col2: parseFr('--col2', 1),
      col3: parseFr('--col3', 1),
      row1: parseFr('--row1', 0.75),
      row2: parseFr('--row2', 1.15),
      row3: parseFr('--row3', 0.65),
    };
  }

  function positionHandles(){
    const cols = getComputedStyle(gridEl).gridTemplateColumns.split(' ').map(parseFloat);
    const rows = getComputedStyle(gridEl).gridTemplateRows.split(' ').map(parseFloat);
    const gapPx = parseFloat(getComputedStyle(gridEl).gap) || 14;

    // column boundary 1 (between col1 and col2) — spans full grid height
    const col1Right = cols[0];
    const handleCol1 = document.getElementById('handleCol1');
    handleCol1.style.left = (col1Right + gapPx/2 - 7) + 'px';
    handleCol1.style.width = '14px';

    // column boundary 2 (between col2 and col3) — spans full grid height
    const col2Right = cols[0] + gapPx + cols[1];
    const handleCol2 = document.getElementById('handleCol2');
    handleCol2.style.left = (col2Right + gapPx/2 - 7) + 'px';
    handleCol2.style.width = '14px';

    // row boundaries (quote / daily countdown / clock) — only column 1 uses the grid rows
    ['handleRow1','handleRow2'].forEach((id, i)=>{
      const handle = document.getElementById(id);
      const rowBottom = rows.slice(0, i+1).reduce((sum, r)=> sum + r, 0) + gapPx*i;
      handle.style.top = (rowBottom + gapPx/2 - 7) + 'px';
      handle.style.left = '0px';
      handle.style.right = 'auto';
      handle.style.width = col1Right + 'px';
    });
  }

  loadGridVars();
  // position after layout settles
  requestAnimationFrame(positionHandles);
  window.addEventListener('resize', positionHandles);

  function dragColumn(boundaryIndex){ // 1 = between col1/col2, 2 = between col2/col3
    return function(e){
      e.preventDefault();
      document.body.classList.add('resizing-col');
      const handleId = boundaryIndex===1 ? 'handleCol1' : 'handleCol2';
      document.getElementById(handleId).classList.add('dragging');
      const rect = gridEl.getBoundingClientRect();
      const startVals = getFrVals();
      const gapPx = parseFloat(getComputedStyle(gridEl).gap) || 14;
      const usableWidth = rect.width - gapPx*2;
      const totalFr = startVals.col1 + startVals.col2 + startVals.col3;

      function onMove(ev){
        const x = ev.clientX - rect.left;
        let frAtX = (x / usableWidth) * totalFr;

        if(boundaryIndex === 1){
          // moving boundary between col1 and col2; col3 stays fixed
          frAtX = Math.max(MIN_FR, Math.min(totalFr - startVals.col3 - MIN_FR, frAtX));
          const col1 = frAtX;
          const col2 = totalFr - startVals.col3 - frAtX;
          gridEl.style.setProperty('--col1', col1.toFixed(3)+'fr');
          gridEl.style.setProperty('--col2', col2.toFixed(3)+'fr');
        } else {
          // moving boundary between col2 and col3; col1 stays fixed
          const minX = startVals.col1 + MIN_FR;
          const maxX = totalFr - MIN_FR;
          frAtX = Math.max(minX, Math.min(maxX, frAtX));
          const col2 = frAtX - startVals.col1;
          const col3 = totalFr - startVals.col1 - col2;
          gridEl.style.setProperty('--col2', col2.toFixed(3)+'fr');
          gridEl.style.setProperty('--col3', col3.toFixed(3)+'fr');
        }
        positionHandles();
      }
      function onUp(){
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
        document.body.classList.remove('resizing-col');
        document.getElementById(handleId).classList.remove('dragging');
        const v = getFrVals();
        saveGridVars(v);
      }
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    };
  }

  function dragRow(boundaryIndex){ // 1 = between quote/daily countdown, 2 = between daily countdown/clock
    return function(e){
      e.preventDefault();
      const handleEl = document.getElementById('handleRow'+boundaryIndex);
      document.body.classList.add('resizing-row');
      handleEl.classList.add('dragging');
      const rect = gridEl.getBoundingClientRect();
      const startVals = getFrVals();
      const gapPx = parseFloat(getComputedStyle(gridEl).gap) || 14;
      const usableHeight = rect.height - gapPx*2;
      const totalFr = startVals.row1 + startVals.row2 + startVals.row3;
      // the two rows either side of the handle share this span; the third row stays fixed
      const above = 'row'+boundaryIndex, below = 'row'+(boundaryIndex+1);
      const startFr = boundaryIndex===1 ? 0 : startVals.row1;
      const spanFr = startVals[above] + startVals[below];

      function onMove(ev){
        const y = ev.clientY - rect.top - gapPx*(boundaryIndex - 0.5);
        const frAtY = (y / usableHeight) * totalFr - startFr;
        const aboveFr = Math.max(MIN_FR, Math.min(spanFr - MIN_FR, frAtY));
        gridEl.style.setProperty('--'+above, aboveFr.toFixed(3)+'fr');
        gridEl.style.setProperty('--'+below, (spanFr - aboveFr).toFixed(3)+'fr');
        positionHandles();
      }
      function onUp(){
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
        document.body.classList.remove('resizing-row');
        handleEl.classList.remove('dragging');
        saveGridVars(getFrVals());
      }
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    };
  }

  document.getElementById('handleCol1').addEventListener('mousedown', dragColumn(1));
  document.getElementById('handleCol2').addEventListener('mousedown', dragColumn(2));
  document.getElementById('handleRow1').addEventListener('mousedown', dragRow(1));
  document.getElementById('handleRow2').addEventListener('mousedown', dragRow(2));

  // touch support
  function toMouseEvent(touchEvent){
    const t = touchEvent.touches[0] || touchEvent.changedTouches[0];
    return { clientX:t.clientX, clientY:t.clientY, preventDefault:()=>touchEvent.preventDefault() };
  }
  document.getElementById('handleCol1').addEventListener('touchstart', e=>dragColumn(1)(toMouseEvent(e)), {passive:false});
  document.getElementById('handleCol2').addEventListener('touchstart', e=>dragColumn(2)(toMouseEvent(e)), {passive:false});
  document.getElementById('handleRow1').addEventListener('touchstart', e=>dragRow(1)(toMouseEvent(e)), {passive:false});
  document.getElementById('handleRow2').addEventListener('touchstart', e=>dragRow(2)(toMouseEvent(e)), {passive:false});
})();
