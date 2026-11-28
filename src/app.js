import {
  loadTasks,
  saveTasks,
  addTask,
  toggleTask,
  deleteTask,
  editTask,
  filterTasks,
  countRemaining
} from "./tasks.js";

const taskForm = document.getElementById("task-form");
const taskTitleInput = document.getElementById("task-title");
const taskCategorySelect = document.getElementById("task-category");
const taskList = document.getElementById("task-list");
const searchInput = document.getElementById("search-input");
const statusButtons = document.querySelectorAll(".filter-btn");
const categoryFilter = document.getElementById("category-filter");
const taskCounter = document.getElementById("task-counter");
const emptyMessage = document.getElementById("empty-message");

let tasks = loadTasks();
let searchTerm = "";
let statusFilter = "all";
let categoryFilterValue = "all";

function updateTasks(nextTasks) {
  tasks = nextTasks;
  saveTasks(tasks);
  renderTasks();
}

function renderTasks() {
  const filteredTasks = filterTasks(tasks, {
    status: statusFilter,
    category: categoryFilterValue,
    search: searchTerm
  });

  const { remaining, total } = countRemaining(tasks);
  taskCounter.textContent = `${remaining} of ${total} ${total === 1 ? "task" : "tasks"} remaining`;
  emptyMessage.hidden = filteredTasks.length > 0;

  taskList.innerHTML = "";

  filteredTasks.forEach((task) => {
    const li = document.createElement("li");
    li.className = "task-item";

    const leftSide = document.createElement("div");
    leftSide.className = "task-left";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.addEventListener("change", () => updateTasks(toggleTask(tasks, task.id)));

    const content = document.createElement("div");

    const title = document.createElement("p");
    title.className = task.completed ? "task-title completed" : "task-title";
    title.textContent = task.title;
    title.title = "Double-click to edit";
    title.addEventListener("dblclick", () => startEditing(task, title));

    const meta = document.createElement("p");
    meta.className = "task-meta";
    meta.textContent = `Category: ${task.category}`;

    content.appendChild(title);
    content.appendChild(meta);

    leftSide.appendChild(checkbox);
    leftSide.appendChild(content);

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const editButton = document.createElement("button");
    editButton.className = "edit-btn";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", () => startEditing(task, title));

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-btn";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => updateTasks(deleteTask(tasks, task.id)));

    actions.appendChild(editButton);
    actions.appendChild(deleteButton);

    li.appendChild(leftSide);
    li.appendChild(actions);

    taskList.appendChild(li);
  });
}

function startEditing(task, titleElement) {
  if (!titleElement.isConnected) return;

  const input = document.createElement("input");
  input.type = "text";
  input.className = "task-title-input";
  input.value = task.title;
  input.setAttribute("aria-label", "Edit task title");

  // Redrawing the list removes the input, which fires blur. Without this flag,
  // Escape would end up saving and Enter would save twice.
  let finished = false;
  const finish = (save) => {
    if (finished) return;
    finished = true;
    if (save) {
      updateTasks(editTask(tasks, task.id, input.value));
    } else {
      renderTasks();
    }
  };

  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      finish(true);
    } else if (event.key === "Escape") {
      finish(false);
    }
  });
  input.addEventListener("blur", () => finish(true));

  titleElement.replaceWith(input);
  input.focus();
  input.select();
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const title = taskTitleInput.value.trim();
  const category = taskCategorySelect.value;

  if (!title) {
    alert("Please enter a task title.");
    return;
  }

  updateTasks(addTask(tasks, title, category));
  taskForm.reset();
});

searchInput.addEventListener("input", (event) => {
  searchTerm = event.target.value;
  renderTasks();
});

statusButtons.forEach((button) => {
  button.addEventListener("click", () => {
    statusFilter = button.dataset.status;
    statusButtons.forEach((other) =>
      other.setAttribute("aria-pressed", String(other === button))
    );
    renderTasks();
  });
});

categoryFilter.addEventListener("change", (event) => {
  categoryFilterValue = event.target.value;
  renderTasks();
});

renderTasks();
