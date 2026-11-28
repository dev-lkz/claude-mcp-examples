import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { initialTasks } from "../src/data.js";
import {
  STORAGE_KEY,
  LEGACY_STORAGE_KEY,
  loadTasks,
  saveTasks,
  addTask,
  toggleTask,
  deleteTask,
  editTask,
  filterTasks,
  countRemaining
} from "../src/tasks.js";

function fakeStorage(entries = {}) {
  const data = { ...entries };
  return {
    data,
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => {
      data[key] = String(value);
    },
    removeItem: (key) => {
      delete data[key];
    }
  };
}

const throwingStorage = {
  getItem() {
    throw new Error("storage blocked");
  },
  setItem() {
    throw new Error("storage blocked");
  },
  removeItem() {
    throw new Error("storage blocked");
  }
};

const savedTask = { id: 9, title: "Saved task", category: "Work", completed: true };

describe("loadTasks", () => {
  test("uses the seed tasks when nothing is saved", () => {
    const tasks = loadTasks(fakeStorage());
    assert.deepEqual(tasks, initialTasks);
    assert.notEqual(tasks, initialTasks, "returns a copy, not the seed array itself");
  });

  test("uses the seed tasks when saved data is invalid JSON", () => {
    assert.deepEqual(loadTasks(fakeStorage({ [STORAGE_KEY]: "{not json" })), initialTasks);
  });

  test("uses the seed tasks when saved data is not an array", () => {
    assert.deepEqual(loadTasks(fakeStorage({ [STORAGE_KEY]: '{"a":1}' })), initialTasks);
  });

  test("loads saved tasks", () => {
    const storage = fakeStorage({ [STORAGE_KEY]: JSON.stringify([savedTask]) });
    assert.deepEqual(loadTasks(storage), [savedTask]);
  });

  test("loads data saved under the old key", () => {
    const storage = fakeStorage({ [LEGACY_STORAGE_KEY]: JSON.stringify([savedTask]) });
    assert.deepEqual(loadTasks(storage), [savedTask]);
  });

  test("prefers the new key over the old key", () => {
    const storage = fakeStorage({
      [STORAGE_KEY]: JSON.stringify([savedTask]),
      [LEGACY_STORAGE_KEY]: JSON.stringify([{ ...savedTask, id: 1 }])
    });
    assert.deepEqual(loadTasks(storage), [savedTask]);
  });

  test("keeps an empty saved list instead of restoring the seed tasks", () => {
    assert.deepEqual(loadTasks(fakeStorage({ [STORAGE_KEY]: "[]" })), []);
  });

  test("uses the seed tasks when storage throws", () => {
    assert.deepEqual(loadTasks(throwingStorage), initialTasks);
  });
});

describe("saveTasks", () => {
  test("saves under the new key and removes the old key", () => {
    const storage = fakeStorage({ [LEGACY_STORAGE_KEY]: "[]" });
    saveTasks([savedTask], storage);
    assert.deepEqual(JSON.parse(storage.data[STORAGE_KEY]), [savedTask]);
    assert.equal(LEGACY_STORAGE_KEY in storage.data, false);
  });

  test("does not throw when storage throws", () => {
    assert.doesNotThrow(() => saveTasks([savedTask], throwingStorage));
  });
});

describe("addTask", () => {
  test("puts a new, not-completed task first without changing the original list", () => {
    const original = [savedTask];
    const result = addTask(original, "New task", "Study", 42);
    assert.deepEqual(result, [
      { id: 42, title: "New task", category: "Study", completed: false },
      savedTask
    ]);
    assert.deepEqual(original, [savedTask]);
  });
});

describe("toggleTask", () => {
  test("flips only the matching task", () => {
    const other = { ...savedTask, id: 10, completed: false };
    const result = toggleTask([savedTask, other], savedTask.id);
    assert.deepEqual(result, [{ ...savedTask, completed: false }, other]);
  });
});

describe("deleteTask", () => {
  test("removes only the matching task", () => {
    const other = { ...savedTask, id: 10 };
    assert.deepEqual(deleteTask([savedTask, other], savedTask.id), [other]);
  });
});

describe("filterTasks", () => {
  const sample = [
    { id: 1, title: "Learn Playwright MCP", category: "General", completed: true },
    { id: 2, title: "Prepare GitHub MCP demo", category: "Work", completed: false },
    { id: 3, title: "Review prompts", category: "Study", completed: true },
    { id: 4, title: "Plan video", category: "Work", completed: false }
  ];
  const ids = (tasks) => tasks.map((task) => task.id);

  test("returns every task with the default filters", () => {
    assert.deepEqual(ids(filterTasks(sample)), [1, 2, 3, 4]);
  });

  test("active shows only tasks that are not completed", () => {
    assert.deepEqual(ids(filterTasks(sample, { status: "active" })), [2, 4]);
  });

  test("completed shows only completed tasks", () => {
    assert.deepEqual(ids(filterTasks(sample, { status: "completed" })), [1, 3]);
  });

  test("a category shows only tasks in that category", () => {
    assert.deepEqual(ids(filterTasks(sample, { category: "Work" })), [2, 4]);
  });

  test("search is case-insensitive", () => {
    assert.deepEqual(ids(filterTasks(sample, { search: "mcp" })), [1, 2]);
  });

  test("status, category and search apply together", () => {
    assert.deepEqual(
      ids(filterTasks(sample, { status: "active", category: "Work", search: "mcp" })),
      [2]
    );
  });

  test("returns an empty list when nothing matches", () => {
    assert.deepEqual(filterTasks(sample, { status: "completed", category: "Work" }), []);
  });
});

describe("countRemaining", () => {
  test("counts tasks that are not completed, out of all tasks", () => {
    const tasks = [
      { ...savedTask, id: 1, completed: true },
      { ...savedTask, id: 2, completed: false },
      { ...savedTask, id: 3, completed: false }
    ];
    assert.deepEqual(countRemaining(tasks), { remaining: 2, total: 3 });
  });

  test("returns zeros for an empty list", () => {
    assert.deepEqual(countRemaining([]), { remaining: 0, total: 0 });
  });
});

describe("editTask", () => {
  const other = { ...savedTask, id: 10, title: "Other task", completed: false };

  test("changes only the title of the matching task", () => {
    const result = editTask([savedTask, other], savedTask.id, "Renamed");
    assert.deepEqual(result, [{ ...savedTask, title: "Renamed" }, other]);
  });

  test("keeps the completed state and category", () => {
    const [edited] = editTask([savedTask], savedTask.id, "Renamed");
    assert.equal(edited.completed, savedTask.completed);
    assert.equal(edited.category, savedTask.category);
  });

  test("trims surrounding spaces", () => {
    assert.equal(editTask([savedTask], savedTask.id, "  Renamed  ")[0].title, "Renamed");
  });

  test("keeps the original title when the new title is empty or only spaces", () => {
    assert.deepEqual(editTask([savedTask], savedTask.id, ""), [savedTask]);
    assert.deepEqual(editTask([savedTask], savedTask.id, "   "), [savedTask]);
  });

  test("changes nothing for an unknown id", () => {
    assert.deepEqual(editTask([savedTask, other], 999, "Renamed"), [savedTask, other]);
  });

  test("does not change the original list", () => {
    const original = [savedTask];
    editTask(original, savedTask.id, "Renamed");
    assert.deepEqual(original, [savedTask]);
  });
});
