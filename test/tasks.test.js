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
  deleteTask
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
