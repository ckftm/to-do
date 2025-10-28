(() => {
  const STORAGE_KEY = 'todo.items.v1';
  const FILTER_KEY = 'todo.filter.v1';

  /** @type {HTMLFormElement} */
  const form = document.getElementById('todo-form');
  /** @type {HTMLInputElement} */
  const input = document.getElementById('todo-input');
  /** @type {HTMLUListElement} */
  const list = document.getElementById('todo-list');
  /** @type {HTMLElement} */
  const itemsLeft = document.getElementById('items-left');
  /** @type {HTMLElement} */
  const srUpdate = document.getElementById('sr-update');
  /** @type {HTMLElement} */
  const srErrors = document.getElementById('sr-errors');
  /** @type {NodeListOf<HTMLButtonElement>} */
  let filterButtons = document.querySelectorAll('.filter');
  /** @type {HTMLButtonElement} */
  const clearCompletedBtn = document.getElementById('clear-completed');

  /** @typedef {{ id:string; text:string; completed:boolean; createdAt:number }} Todo */
  /** @type {Todo[]} */
  let todos = [];
  /** @type {'all'|'active'|'completed'} */
  let currentFilter = 'all';

  function uid() {
    return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      todos = Array.isArray(parsed)
        ? parsed.map(t => ({
            id: t.id,
            text: t.text,
            completed: !!t.completed,
            createdAt: typeof t.createdAt === 'number' ? t.createdAt : Date.now()
          }))
        : [];
    } catch (_) {
      todos = [];
    }
    try {
      const savedFilter = localStorage.getItem(FILTER_KEY);
      if (savedFilter === 'active' || savedFilter === 'completed' || savedFilter === 'all') {
        currentFilter = savedFilter;
      }
    } catch (_) {}
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
    localStorage.setItem(FILTER_KEY, currentFilter);
  }

  function formatDate(ts) {
    try {
      const d = new Date(ts);
      return new Intl.DateTimeFormat('ko-KR', {
        year: '2-digit', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit'
      }).format(d);
    } catch (_) {
      return '';
    }
  }

  function announce(message) {
    if (!message) return;
    srUpdate.textContent = message;
  }

  function error(message) {
    if (!message) return;
    srErrors.textContent = message;
  }

  function setFilter(filter) {
    currentFilter = filter;
    filterButtons.forEach(btn => {
      const isActive = btn.dataset.filter === filter;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });
    render();
    save();
  }

  function filteredTodos() {
    switch (currentFilter) {
      case 'active':
        return todos.filter(t => !t.completed);
      case 'completed':
        return todos.filter(t => t.completed);
      default:
        return todos;
    }
  }

  function updateItemsLeft() {
    const count = todos.filter(t => !t.completed).length;
    itemsLeft.textContent = String(count);
  }

  function createItemElement(todo) {
    const li = document.createElement('li');
    li.className = 'todo-item';
    li.dataset.id = todo.id;

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'toggle';
    checkbox.checked = todo.completed;
    checkbox.setAttribute('aria-label', '완료 토글');

    const content = document.createElement('div');
    content.className = 'content';

    const label = document.createElement('span');
    label.className = 'label';
    label.textContent = todo.text;

    const meta = document.createElement('span');
    meta.className = 'meta';
    meta.textContent = `작성: ${formatDate(todo.createdAt)}`;
    content.append(label, meta);

    const editInput = document.createElement('input');
    editInput.type = 'text';
    editInput.className = 'edit';
    editInput.value = todo.text;
    editInput.setAttribute('maxlength', '200');

    const actions = document.createElement('div');
    actions.className = 'actions';

    const editBtn = document.createElement('button');
    editBtn.className = 'icon edit-btn';
    editBtn.setAttribute('aria-label', '편집');
    editBtn.textContent = '✏️';

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'icon delete-btn';
    deleteBtn.setAttribute('aria-label', '삭제');
    deleteBtn.textContent = '🗑️';

    actions.append(editBtn, deleteBtn);
    li.append(checkbox, content, editInput, actions);

    if (todo.completed) li.classList.add('completed');

    return li;
  }

  function render() {
    list.innerHTML = '';
    const data = filteredTodos();
    data.forEach(todo => list.appendChild(createItemElement(todo)));
    updateItemsLeft();
  }

  function addTodo(text) {
    const trimmed = text.trim();
    if (!trimmed) {
      error('내용을 입력하세요.');
      return;
    }
    const item = { id: uid(), text: trimmed, completed: false, createdAt: Date.now() };
    todos.unshift(item);
    save();
    render();
    announce('할 일을 추가했습니다.');
  }

  function toggleTodo(id) {
    const t = todos.find(x => x.id === id);
    if (!t) return;
    t.completed = !t.completed;
    save();
    render();
  }

  function deleteTodo(id) {
    const before = todos.length;
    todos = todos.filter(x => x.id !== id);
    if (todos.length !== before) {
      save();
      render();
      announce('할 일을 삭제했습니다.');
    }
  }

  function editTodo(id, text) {
    const trimmed = text.trim();
    if (!trimmed) {
      deleteTodo(id);
      return;
    }
    const t = todos.find(x => x.id === id);
    if (!t) return;
    t.text = trimmed;
    save();
    render();
    announce('할 일을 수정했습니다.');
  }

  function clearCompleted() {
    const before = todos.length;
    todos = todos.filter(t => !t.completed);
    if (todos.length !== before) {
      save();
      render();
      announce('완료 항목을 모두 삭제했습니다.');
    }
  }

  // Event bindings
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    addTodo(input.value);
    input.value = '';
  });

  list.addEventListener('click', (e) => {
    const target = e.target;
    const li = target.closest('li.todo-item');
    if (!li) return;
    const id = li.dataset.id;

    if (target.classList.contains('toggle')) {
      toggleTodo(id);
      return;
    }
    if (target.classList.contains('delete-btn')) {
      deleteTodo(id);
      return;
    }
    if (target.classList.contains('edit-btn')) {
      li.classList.add('editing');
      const editInput = li.querySelector('input.edit');
      editInput.focus();
      editInput.selectionStart = editInput.value.length;
      return;
    }
  });

  list.addEventListener('keydown', (e) => {
    const target = e.target;
    if (!(target instanceof HTMLInputElement) || !target.classList.contains('edit')) return;
    const li = target.closest('li.todo-item');
    if (!li) return;
    const id = li.dataset.id;
    if (e.key === 'Enter') {
      editTodo(id, target.value);
      li.classList.remove('editing');
    } else if (e.key === 'Escape') {
      li.classList.remove('editing');
      render();
    }
  });

  list.addEventListener('focusout', (e) => {
    const target = e.target;
    if (!(target instanceof HTMLInputElement) || !target.classList.contains('edit')) return;
    const li = target.closest('li.todo-item');
    if (!li) return;
    const id = li.dataset.id;
    if (li.classList.contains('editing')) {
      editTodo(id, target.value);
      li.classList.remove('editing');
    }
  });

  filterButtons.forEach(btn => {
    btn.addEventListener('click', () => setFilter(btn.dataset.filter));
  });

  clearCompletedBtn.addEventListener('click', clearCompleted);

  // Init
  load();
  render();
  setFilter(currentFilter);
})();

