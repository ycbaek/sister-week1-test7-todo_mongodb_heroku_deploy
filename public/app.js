const API_URL = "https://todo-mongodb-heroku-deploy-6c2aec743af7.herokuapp.com/todos";

const todosLink = document.querySelector("#todos-link");
todosLink.href = API_URL;
todosLink.textContent = API_URL;

const addForm = document.querySelector("#add-form");
const newTodo = document.querySelector("#new-todo");
const list = document.querySelector("#list");
const empty = document.querySelector("#empty");
const summary = document.querySelector("#summary");
const statusEl = document.querySelector("#status");

let todos = [];
let editingId = null;
let pending = "";

function showError(message) {
  statusEl.textContent = message;
  statusEl.hidden = !message;
}

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });
  } catch {
    throw new Error("Could not reach the server.");
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "The server could not complete that request.");
  }
  return data;
}

function setSummary() {
  if (todos.length === 0) {
    summary.textContent = "No tasks yet";
    return;
  }
  summary.textContent = todos.length === 1 ? "1 task" : `${todos.length} tasks`;
}

function render() {
  setSummary();
  empty.hidden = todos.length !== 0;
  list.replaceChildren();

  for (const todo of todos) {
    const item = document.createElement("li");
    item.className = "item";

    if (editingId === todo._id) {
      item.append(editForm(todo));
    } else {
      item.append(viewRow(todo));
    }

    list.append(item);
  }
}

function viewRow(todo) {
  const row = document.createElement("div");
  row.className = "item-view";

  const text = document.createElement("p");
  text.className = "task-text";
  text.textContent = todo.text;

  const actions = document.createElement("div");
  actions.className = "item-actions";

  const editButton = document.createElement("button");
  editButton.type = "button";
  editButton.className = "ghost";
  editButton.textContent = "Edit";
  editButton.addEventListener("click", () => {
    editingId = todo._id;
    showError("");
    render();
  });

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.className = "danger";
  deleteButton.textContent = pending === `delete:${todo._id}` ? "Deleting…" : "Delete";
  deleteButton.disabled = pending === `delete:${todo._id}`;
  deleteButton.addEventListener("click", () => removeTodo(todo._id));

  actions.append(editButton, deleteButton);
  row.append(text, actions);
  return row;
}

function editForm(todo) {
  const form = document.createElement("form");
  form.className = "edit-form";

  const input = document.createElement("input");
  input.type = "text";
  input.value = todo.text;
  input.maxLength = 200;
  input.required = true;
  input.setAttribute("aria-label", "Edit task");

  const actions = document.createElement("div");
  actions.className = "item-actions";

  const saveButton = document.createElement("button");
  saveButton.type = "submit";
  saveButton.textContent = pending === `save:${todo._id}` ? "Saving…" : "Save";
  saveButton.disabled = pending === `save:${todo._id}`;

  const cancelButton = document.createElement("button");
  cancelButton.type = "button";
  cancelButton.className = "ghost";
  cancelButton.textContent = "Cancel";
  cancelButton.disabled = pending === `save:${todo._id}`;
  cancelButton.addEventListener("click", () => {
    editingId = null;
    render();
  });

  form.addEventListener("submit", (event) => saveEdit(event, todo._id, input));
  input.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      editingId = null;
      render();
    }
  });

  actions.append(saveButton, cancelButton);
  form.append(input, actions);
  queueMicrotask(() => input.focus());
  return form;
}

async function loadTodos() {
  summary.textContent = "Loading tasks…";
  try {
    todos = await request("");
    showError("");
    render();
  } catch (error) {
    summary.textContent = "Could not load tasks";
    showError(error.message);
  }
}

addForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = newTodo.value.trim();
  if (!text || pending) return;

  pending = "add";
  addForm.querySelector("button").disabled = true;
  showError("");
  try {
    const created = await request("", {
      method: "POST",
      body: JSON.stringify({ text }),
    });
    todos = [...todos, created];
    newTodo.value = "";
    render();
  } catch (error) {
    showError(error.message);
  } finally {
    pending = "";
    addForm.querySelector("button").disabled = false;
    newTodo.focus();
  }
});

async function saveEdit(event, id, input) {
  event.preventDefault();
  const text = input.value.trim();
  if (!text || pending) return;

  const current = todos.find((todo) => todo._id === id);
  if (current && current.text === text) {
    editingId = null;
    render();
    return;
  }

  pending = `save:${id}`;
  const saveButton = event.currentTarget.querySelector("button[type='submit']");
  const cancelButton = event.currentTarget.querySelector("button[type='button']");
  saveButton.disabled = true;
  cancelButton.disabled = true;
  saveButton.textContent = "Saving…";
  showError("");
  try {
    const updated = await request(`/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ text }),
    });
    todos = todos.map((todo) => (todo._id === updated._id ? updated : todo));
    editingId = null;
  } catch (error) {
    showError(error.message);
  } finally {
    pending = "";
    render();
  }
}

async function removeTodo(id) {
  if (pending) return;
  pending = `delete:${id}`;
  showError("");
  render();
  try {
    await request(`/${id}`, { method: "DELETE" });
    todos = todos.filter((todo) => todo._id !== id);
    if (editingId === id) editingId = null;
  } catch (error) {
    showError(error.message);
  } finally {
    pending = "";
    render();
  }
}

loadTodos();
