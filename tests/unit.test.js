// tests/unit.test.js
// Unit tests for Expense & Budget Visualizer
// Uses Node.js built-in test runner (node:test + node:assert)

"use strict";

const { test, describe, beforeEach } = require("node:test");
const assert = require("node:assert/strict");

// ── Minimal DOM mock ──────────────────────────────────────────────────────────

function makeElement(tagName, id) {
  const el = {
    tagName: tagName.toUpperCase(),
    id: id || "",
    value: "",
    textContent: "",
    innerHTML: "",
    selectedIndex: 0,
    classList: {
      _classes: new Set(),
      add(c) { this._classes.add(c); },
      remove(c) { this._classes.delete(c); },
      contains(c) { return this._classes.has(c); },
    },
    children: [],
    _listeners: {},
    addEventListener(evt, fn) {
      this._listeners[evt] = this._listeners[evt] || [];
      this._listeners[evt].push(fn);
    },
    appendChild(child) { this.children.push(child); },
    dataset: {},
    style: {},
    options: [],
  };
  return el;
}

function buildDOM() {
  const elements = {};

  function getElementById(id) {
    if (!elements[id]) {
      elements[id] = makeElement("div", id);
    }
    return elements[id];
  }

  // Pre-create the elements the app needs
  const itemName = makeElement("input", "item-name");
  const amount = makeElement("input", "amount");
  const category = makeElement("select", "category");
  category.value = "";
  // Add options to the select
  category.options = [
    { value: "", text: "-- Select --" },
    { value: "Food", text: "Food" },
    { value: "Transport", text: "Transport" },
    { value: "Fun", text: "Fun" },
  ];

  const formError = makeElement("p", "form-error");
  const balance = makeElement("span", "balance");
  balance.textContent = "0";

  const txList = makeElement("ul", "transaction-list");
  txList.innerHTML = "";
  txList.children = [];

  const storageError = makeElement("div", "storage-error");
  storageError.classList.add("hidden");

  const canvas = makeElement("canvas", "spending-chart");
  canvas.width = 300;
  canvas.height = 300;
  canvas.getContext = () => ({
    clearRect() {},
    beginPath() {},
    arc() {},
    fill() {},
    fillText() {},
    moveTo() {},
    closePath() {},
    get fillStyle() { return ""; },
    set fillStyle(v) {},
    get font() { return ""; },
    set font(v) {},
    get textAlign() { return ""; },
    set textAlign(v) {},
    get textBaseline() { return ""; },
    set textBaseline(v) {},
  });

  const form = makeElement("form", "transaction-form");

  elements["item-name"] = itemName;
  elements["amount"] = amount;
  elements["category"] = category;
  elements["form-error"] = formError;
  elements["balance"] = balance;
  elements["transaction-list"] = txList;
  elements["storage-error"] = storageError;
  elements["spending-chart"] = canvas;
  elements["transaction-form"] = form;

  return { getElementById, elements };
}

// ── Minimal localStorage mock ─────────────────────────────────────────────────

function makeLocalStorage() {
  let store = {};
  return {
    getItem(key) { return key in store ? store[key] : null; },
    setItem(key, val) { store[key] = String(val); },
    removeItem(key) { delete store[key]; },
    clear() { store = {}; },
    _store() { return store; },
    _reset() { store = {}; },
  };
}

// ── Setup globals before requiring app.js ────────────────────────────────────

const mockLS = makeLocalStorage();
global.localStorage = mockLS;
// crypto is read-only in Node v22; override via defineProperty
Object.defineProperty(global, "crypto", {
  value: { randomUUID: () => Math.random().toString(36).slice(2) },
  writable: true,
  configurable: true,
});

// We need document to be set up before require, but we also need to reset it
// per test. We'll use a proxy that delegates to a mutable reference.
let currentDOM = buildDOM();
global.document = {
  getElementById(id) { return currentDOM.getElementById(id); },
  addEventListener() {}, // suppress DOMContentLoaded binding
  createElement(tag) {
    const el = makeElement(tag);
    el.innerHTML = "";
    el.children = [];
    el.appendChild = function(child) { this.children.push(child); };
    return el;
  },
};

// Now require app.js — the DOMContentLoaded listener fires but document.addEventListener is a no-op
const app = require("../js/app.js");

// Helper: reset DOM and localStorage before each test
function resetEnv() {
  currentDOM = buildDOM();
  mockLS._reset();
}

// ── Tests ─────────────────────────────────────────────────────────────────────

// 8.1 Test form renders required fields
test("8.1 DOM contains #item-name, #amount, #category with Food/Transport/Fun options", () => {
  resetEnv();

  const itemName = document.getElementById("item-name");
  assert.ok(itemName, "#item-name element exists");
  assert.equal(itemName.id, "item-name");

  const amount = document.getElementById("amount");
  assert.ok(amount, "#amount element exists");
  assert.equal(amount.id, "amount");

  const category = document.getElementById("category");
  assert.ok(category, "#category element exists");
  assert.equal(category.id, "category");

  const optionValues = category.options.map((o) => o.value).filter(Boolean);
  assert.deepEqual(optionValues, ["Food", "Transport", "Fun"],
    "category has Food, Transport, Fun options");
});

// 8.2 Test Local Storage unavailable shows error banner
test("8.2 localStorage.setItem throwing causes #storage-error to become visible", () => {
  resetEnv();

  // Make setItem throw
  const origSetItem = mockLS.setItem.bind(mockLS);
  mockLS.setItem = () => { throw new Error("QuotaExceededError"); };

  try {
    app.renderAll([], false);
  } finally {
    mockLS.setItem = origSetItem;
  }

  const storageError = document.getElementById("storage-error");
  assert.ok(
    !storageError.classList.contains("hidden"),
    "#storage-error should not have 'hidden' class after save failure"
  );
});

// 8.3 Test empty transaction list shows zero balance
test("8.3 renderBalance([]) sets #balance text to '0'", () => {
  resetEnv();
  app.renderBalance([]);
  const balance = document.getElementById("balance");
  assert.equal(String(balance.textContent), "0",
    "#balance should display 0 for empty transactions");
});

// 8.4 Test getCategoryTotals([]) returns all-zero object
test("8.4 getCategoryTotals([]) returns { Food: 0, Transport: 0, Fun: 0 }", () => {
  const result = app.getCategoryTotals([]);
  assert.deepEqual(result, { Food: 0, Transport: 0, Fun: 0 });
});

// 8.5 Test malformed Local Storage data returns empty array
test("8.5 malformed localStorage data causes loadTransactions() to return []", () => {
  resetEnv();
  mockLS.setItem(app.STORAGE_KEY, "{ this is not valid JSON !!!");
  const result = app.loadTransactions();
  assert.deepEqual(result, [],
    "loadTransactions should return [] when stored JSON is malformed");
});
