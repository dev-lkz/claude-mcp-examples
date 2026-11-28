// Task logic with no DOM access, so it can be tested in Node.
import { initialTasks } from "./data.js";

export const STORAGE_KEY = "taskboard-lite:tasks";
// Key used before namespacing; read once so existing saved tasks are not lost.
export const LEGACY_STORAGE_KEY = "tasks";

// Even reading the localStorage property can throw (blocked site data), so the
// lookup happens inside the guarded calls below rather than at the call site.
function getStorage() {
  return globalThis.localStorage;
}

function readStorage(storage, key) {
  try {
    return (storage ?? getStorage()).getItem(key);
  } catch {
    return null;
  }
}

function parseTasks(raw) {
  if (raw === null) return null;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function loadTasks(storage) {
  return (
    parseTasks(readStorage(storage, STORAGE_KEY)) ??
    parseTasks(readStorage(storage, LEGACY_STORAGE_KEY)) ??
    [...initialTasks]
  );
}

export function saveTasks(tasks, storage) {
  try {
    const target = storage ?? getStorage();
    target.setItem(STORAGE_KEY, JSON.stringify(tasks));
    target.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // Storage unavailable or full: keep working in memory for this session.
  }
}

export function addTask(tasks, title, category, id = Date.now()) {
  return [{ id, title, category, completed: false }, ...tasks];
}

export function toggleTask(tasks, taskId) {
  return tasks.map((task) =>
    task.id === taskId ? { ...task, completed: !task.completed } : task
  );
}

export function deleteTask(tasks, taskId) {
  return tasks.filter((task) => task.id !== taskId);
}

// An empty or whitespace-only title is ignored, so the original title is kept.
export function editTask(tasks, taskId, newTitle) {
  const title = newTitle.trim();
  if (!title) return tasks;
  return tasks.map((task) => (task.id === taskId ? { ...task, title } : task));
}

// status: "all" | "active" | "completed"; category: "all" or a category name.
export function filterTasks(tasks, { status = "all", category = "all", search = "" } = {}) {
  const term = search.toLowerCase();
  return tasks.filter(
    (task) =>
      (status === "all" || task.completed === (status === "completed")) &&
      (category === "all" || task.category === category) &&
      task.title.toLowerCase().includes(term)
  );
}

export function countRemaining(tasks) {
  return {
    remaining: tasks.filter((task) => !task.completed).length,
    total: tasks.length
  };
}
