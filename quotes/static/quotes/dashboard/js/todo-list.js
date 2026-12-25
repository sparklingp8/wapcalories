/* ============== To-Do list (middle column) ============== */
const defaultTodo = ['Tier 2 bash problems','Resume polish pass'];
function getTodoItems(){
  const raw = lget(KEYS.todo, null);
  if(raw===null) return defaultTodo;
  try{ return JSON.parse(raw); }catch(e){ return defaultTodo; }
}
function setTodoItems(arr){ lset(KEYS.todo, JSON.stringify(arr)); }

function renderTodoList(){
  const items = getTodoItems();
  const ul = document.getElementById('todoList');
  ul.innerHTML = '';
  if(items.length===0){
    ul.innerHTML = '<div class="todo-empty">No to-dos yet — add one with “+”.</div>';
    return;
  }
  items.forEach((txt)=>{
    const li = document.createElement('li');
    li.className = 'todo-item';
    li.innerHTML = `<span class="bul">▸</span><span class="txt"></span>`;
    li.querySelector('.txt').textContent = txt;
    ul.appendChild(li);
  });
}
renderTodoList();

document.getElementById('todoAddBtn').addEventListener('click', ()=>{
  const txt = prompt('To-do item:');
  if(txt && txt.trim()){
    const cur = getTodoItems();
    cur.push(txt.trim());
    setTodoItems(cur);
    renderTodoList();
  }
});

const todoRaw = document.getElementById('todoRaw');
const todoList = document.getElementById('todoList');
document.getElementById('todoEditBtn').addEventListener('click', ()=>{
  const isRaw = todoRaw.style.display !== 'none';
  if(!isRaw){
    todoRaw.value = getTodoItems().join('\n');
    todoList.style.display = 'none';
    todoRaw.style.display = 'block';
    todoRaw.focus();
    document.getElementById('todoEditBtn').textContent = '✓';
  } else {
    const items = todoRaw.value.split('\n').map(s=>s.trim()).filter(Boolean);
    setTodoItems(items);
    todoRaw.style.display = 'none';
    todoList.style.display = 'flex';
    document.getElementById('todoEditBtn').textContent = '✎';
    renderTodoList();
  }
});
