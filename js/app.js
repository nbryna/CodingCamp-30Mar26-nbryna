// js/app.js
// Expense & Budget Visualizer

"use strict";

const STORAGE_KEY = "transactions";

let transactions = [];
let theme = "light";
const DEFAULT_CATEGORIES = ["Food", "Transport", "Fun"];
let customCategories = [];
let budgetLimit = null;

// ── Transactions ──────────────────────────────────────────────────────────────

function loadTransactions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return [];
    return JSON.parse(raw);
  } catch (e) {
    return [];
  }
}

function saveTransactions(txs) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(txs));
    return true;
  } catch (e) {
    return false;
  }
}

// ── Categories ────────────────────────────────────────────────────────────────

function allCategories() {
  return DEFAULT_CATEGORIES.concat(customCategories);
}

function loadCategories() {
  try {
    const raw = localStorage.getItem("categories");
    if (raw === null) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch (e) {
    return [];
  }
}

function saveCategories(categories) {
  try {
    localStorage.setItem("categories", JSON.stringify(categories));
    return true;
  } catch (e) {
    return false;
  }
}

// ── Budget ────────────────────────────────────────────────────────────────────

function loadBudgetLimit() {
  try {
    const raw = localStorage.getItem("budgetLimit");
    if (raw === null) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed === "number" && isFinite(parsed) && parsed > 0) return parsed;
    return null;
  } catch (e) {
    return null;
  }
}

function saveBudgetLimit(value) {
  try {
    if (value === null) {
      localStorage.removeItem("budgetLimit");
    } else {
      localStorage.setItem("budgetLimit", JSON.stringify(value));
    }
    return true;
  } catch (e) {
    return false;
  }
}

function handleSaveBudget(event) {
  event.preventDefault();
  const input = document.getElementById("budget-input");
  const errorEl = document.getElementById("budget-error");
  const raw = input.value;

  if (raw === "" || raw === null || raw === undefined) {
    budgetLimit = null;
    saveBudgetLimit(null);
    errorEl.textContent = "";
    renderAll(transactions, true);
    return;
  }

  const value = parseFloat(raw);
  if (isFinite(value) && value > 0) {
    budgetLimit = value;
    saveBudgetLimit(value);
    errorEl.textContent = "";
    renderAll(transactions, true);
  } else {
    errorEl.textContent = "Budget must be a number greater than 0.";
  }
}

// ── Theme ─────────────────────────────────────────────────────────────────────

function loadTheme() {
  try {
    const saved = localStorage.getItem("theme");
    if (saved === "dark") return "dark";
    return "light";
  } catch (e) {
    return "light";
  }
}

function saveTheme(t) {
  try {
    localStorage.setItem("theme", t);
    return true;
  } catch (e) {
    return false;
  }
}

function applyTheme(t) {
  document.documentElement.setAttribute("data-theme", t);
  const btn = document.getElementById("theme-toggle");
  if (btn) {
    btn.textContent = t === "dark" ? "\u2600\uFE0F Light Mode" : "\uD83C\uDF19 Dark Mode";
  }
}

function handleThemeToggle() {
  theme = theme === "light" ? "dark" : "light";
  saveTheme(theme);
  applyTheme(theme);
}

// ── Render ────────────────────────────────────────────────────────────────────

function renderCategoryManager() {
  const ul = document.getElementById("category-list");
  if (ul) {
    ul.innerHTML = "";
    allCategories().forEach(function (cat) {
      const li = document.createElement("li");
      li.textContent = cat;
      if (!DEFAULT_CATEGORIES.includes(cat)) {
        const btn = document.createElement("button");
        btn.className = "btn-delete-category";
        btn.dataset.category = cat;
        btn.textContent = "Delete";
        li.appendChild(btn);
      }
      ul.appendChild(li);
    });
  }

  const select = document.getElementById("category");
  if (select) {
    select.innerHTML = '<option value="">-- Select --</option>';
    allCategories().forEach(function (cat) {
      const opt = document.createElement("option");
      opt.value = cat;
      opt.textContent = cat;
      select.appendChild(opt);
    });
  }
}

function renderTransactionList(txs) {
  const ul = document.getElementById("transaction-list");
  ul.innerHTML = "";
  txs.forEach(function (tx) {
    const li = document.createElement("li");
    const name = document.createElement("span");
    name.className = "tx-name";
    name.textContent = tx.name;
    const amount = document.createElement("span");
    amount.className = "tx-amount";
    amount.textContent = "$" + tx.amount.toFixed(2);
    const cat = document.createElement("span");
    cat.className = "tx-category";
    cat.textContent = tx.category;
    const del = document.createElement("button");
    del.className = "btn-delete";
    del.dataset.id = tx.id;
    del.textContent = "Delete";
    li.appendChild(name);
    li.appendChild(amount);
    li.appendChild(cat);
    li.appendChild(del);
    ul.appendChild(li);
  });
}

function renderBalance(txs, limit) {
  const total = txs.reduce(function (sum, tx) { return sum + tx.amount; }, 0);
  document.getElementById("balance").textContent = Math.round(total * 100) / 100;

  const displayEl = document.querySelector
    ? document.querySelector(".balance-display")
    : null;

  if (displayEl && displayEl.classList) {
    if (limit !== null && total > limit) {
      displayEl.classList.add("overspend");
    } else {
      displayEl.classList.remove("overspend");
    }
  }
}

function getCategoryTotals(txs) {
  const totals = {};
  allCategories().forEach(function (cat) { totals[cat] = 0; });
  txs.forEach(function (tx) {
    if (Object.prototype.hasOwnProperty.call(totals, tx.category)) {
      totals[tx.category] += tx.amount;
    }
  });
  return totals;
}

function renderChart(txs, limit) {
  const canvas = document.getElementById("spending-chart");
  const ctx = canvas.getContext("2d");
  const totals = getCategoryTotals(txs);
  const categories = Object.keys(totals);
  const total = categories.reduce(function (sum, cat) { return sum + totals[cat]; }, 0);

  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const radius = Math.min(cx, cy) - 10;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (total === 0) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, 2 * Math.PI);
    ctx.fillStyle = "#cccccc";
    ctx.fill();
    ctx.fillStyle = "#555555";
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("No data", cx, cy);
    return;
  }

  const defaultColors = { Food: "#f87171", Transport: "#60a5fa", Fun: "#34d399" };
  const fallbackColors = ["#a78bfa", "#fb923c", "#4ade80", "#f472b6", "#38bdf8"];
  let colorIndex = 0;

  function getColor(cat) {
    if (defaultColors[cat]) return defaultColors[cat];
    return fallbackColors[colorIndex++ % fallbackColors.length];
  }

  let startAngle = -Math.PI / 2;
  categories.forEach(function (category) {
    const slice = totals[category];
    if (slice === 0) return;
    const sliceAngle = (slice / total) * 2 * Math.PI;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, startAngle, startAngle + sliceAngle);
    ctx.closePath();
    ctx.fillStyle = getColor(category);
    ctx.fill();
    startAngle += sliceAngle;
  });

  var overspendColor = "#ef4444";
  if (typeof window !== "undefined" && window.getComputedStyle) {
    var cssVar = window.getComputedStyle(document.documentElement).getPropertyValue("--color-overspend");
    if (cssVar && cssVar.trim()) overspendColor = cssVar.trim();
  }

  colorIndex = 0;
  ctx.font = "13px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  startAngle = -Math.PI / 2;
  categories.forEach(function (category) {
    const slice = totals[category];
    if (slice === 0) return;
    const sliceAngle = (slice / total) * 2 * Math.PI;
    const midAngle = startAngle + sliceAngle / 2;
    const lx = cx + (radius * 0.65) * Math.cos(midAngle);
    const ly = cy + (radius * 0.65) * Math.sin(midAngle);
    const isOverspent = limit !== null && slice > limit;
    ctx.fillStyle = isOverspent ? overspendColor : "#ffffff";
    ctx.fillText(category + (isOverspent ? " \u26A0" : ""), lx, ly);
    startAngle += sliceAngle;
  });
}

function renderAll(txs, skipSave) {
  const storageErrorEl = document.getElementById("storage-error");
  if (!skipSave) {
    const saved = saveTransactions(txs);
    if (saved === false) {
      storageErrorEl.classList.remove("hidden");
    } else {
      storageErrorEl.classList.add("hidden");
    }
  }
  renderTransactionList(txs);
  renderBalance(txs, budgetLimit);
  renderChart(txs, budgetLimit);
  renderCategoryManager();
}

// ── Form handlers ─────────────────────────────────────────────────────────────

function getFormValues() {
  const nameEl = document.getElementById("item-name");
  const amountEl = document.getElementById("amount");
  const categoryEl = document.getElementById("category");
  const errorEl = document.getElementById("form-error");

  const name = nameEl.value.trim();
  const amount = parseFloat(amountEl.value);
  const category = categoryEl.value;

  if (!name) { errorEl.textContent = "Item name is required."; return null; }
  if (!isFinite(amount) || amount <= 0) { errorEl.textContent = "Amount must be a number greater than 0."; return null; }
  if (!allCategories().includes(category)) { errorEl.textContent = "Please select a valid category."; return null; }

  errorEl.textContent = "";
  const id = (typeof crypto !== "undefined" && crypto.randomUUID)
    ? crypto.randomUUID()
    : Date.now().toString();
  return { id, name, amount, category };
}

function resetForm() {
  document.getElementById("item-name").value = "";
  document.getElementById("amount").value = "";
  document.getElementById("category").selectedIndex = 0;
  document.getElementById("form-error").textContent = "";
}

function handleAddTransaction(event) {
  event.preventDefault();
  const tx = getFormValues();
  if (tx === null) return;
  transactions.push(tx);
  renderAll(transactions);
  resetForm();
}

function handleDeleteTransaction(event) {
  const btn = event.target;
  if (btn.tagName === "BUTTON" && btn.dataset.id) {
    transactions = transactions.filter(function (tx) { return tx.id !== btn.dataset.id; });
    renderAll(transactions);
  }
}

function handleAddCategory(event) {
  event.preventDefault();
  const input = document.getElementById("new-category");
  const errorEl = document.getElementById("category-error");
  const name = input.value;

  if (!name.trim()) { errorEl.textContent = "Category name is required."; return; }
  if (allCategories().some(function (c) { return c.toLowerCase() === name.trim().toLowerCase(); })) {
    errorEl.textContent = "Category already exists.";
    return;
  }

  customCategories.push(name.trim());
  saveCategories(customCategories);
  errorEl.textContent = "";
  input.value = "";
  renderAll(transactions);
}

function handleDeleteCategory(event) {
  const categoryName = event.target.dataset && event.target.dataset.category;
  if (!categoryName) return;

  const errorEl = document.getElementById("category-error");
  if (transactions.some(function (tx) { return tx.category === categoryName; })) {
    errorEl.textContent = "Cannot delete a category that has transactions.";
    return;
  }

  customCategories = customCategories.filter(function (c) { return c !== categoryName; });
  saveCategories(customCategories);
  renderAll(transactions);
}

// ── Startup ───────────────────────────────────────────────────────────────────

document.addEventListener("DOMContentLoaded", function () {
  transactions = loadTransactions();
  customCategories = loadCategories();
  budgetLimit = loadBudgetLimit();
  theme = loadTheme();
  applyTheme(theme);
  renderAll(transactions, true);
  document.getElementById("transaction-form").addEventListener("submit", handleAddTransaction);
  document.getElementById("transaction-list").addEventListener("click", handleDeleteTransaction);
  document.getElementById("theme-toggle").addEventListener("click", handleThemeToggle);
  document.getElementById("category-form").addEventListener("submit", handleAddCategory);
  document.getElementById("category-list").addEventListener("click", handleDeleteCategory);
  document.getElementById("budget-form").addEventListener("submit", handleSaveBudget);
});

// ── Exports (Node.js test runner) ─────────────────────────────────────────────

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    loadTransactions,
    saveTransactions,
    getCategoryTotals,
    renderBalance,
    renderChart,
    renderTransactionList,
    renderAll,
    getFormValues,
    resetForm,
    STORAGE_KEY,
    VALID_CATEGORIES: DEFAULT_CATEGORIES,
    loadTheme,
    saveTheme,
    applyTheme,
    loadCategories,
    saveCategories,
    allCategories,
    renderCategoryManager,
    handleAddCategory,
    handleDeleteCategory,
    loadBudgetLimit,
    saveBudgetLimit,
    DEFAULT_CATEGORIES,
  };
}
