/* ============== Persistence helpers ============== */
const KEYS = {
  task: 'fd_task_session',
  done: 'fd_done_items',
  todo: 'fd_todo_items',
  breakClosed: 'fd_break_closed',
};
function lget(k, fallback){ try{ const v = localStorage.getItem(k); return v===null?fallback:v; }catch(e){ return fallback; } }
function lset(k, v){ try{ localStorage.setItem(k, v); }catch(e){} }
