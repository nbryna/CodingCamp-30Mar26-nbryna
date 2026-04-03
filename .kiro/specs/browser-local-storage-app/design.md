# Design Document

## Overview

The Expense & Budget Visualizer is a single-page, browser-only application built with vanilla HTML, CSS, and JavaScript. It lets users record expense transactions (name, amount, category), view them in a list, see a running total balance, and visualize spending by category in a live pie chart. All data is persisted in the browser's Local Storage — no server, no build step, no dependencies.

The app is structured as three files:
- `index.html` — markup and layout
- `css/styles.css` — all styling
- `js/app.js` — all logic

```
browser-local-storage-app/
├── index.html
├── css/
│   └── styles.css
└── js/
    └── app.js
```

---

## Architecture

The app follows a simple **data → render** cycle. All state lives in a single in-memory array (`transactions`). Every mutation (add or delete) updates that array, persists it to Local Storage, and then re-renders all dependent UI components.

```mermaid
flowchart TD
    A[User Action] --> B[Mutate transactions array]
    B --> C[Persist to Local Storage]
    C --> D[Re-render Transaction List]
    C --> E[Re-render Balance Display]
    C --> F[Re-render Pie Chart]
```

There is no virtual DOM, no reactive framework, and no event bus. The render functions are pure: given the current `transactions` array they produce the correct DOM state from scratch (or update in place for the chart).

### Startup Sequence

```mermaid
sequenceDiagram
    participant Browser
    participant app.js
    participant LocalStorage

    Browser->>app.js: DOMContentLoaded
    app.js->>LocalStorage: getItem("transactions")
    LocalStorage-->>app.js: JSON string (or null)
    app.js->>app.js: parse → transactions[]
    app.js->>app.js: renderAll()
```

---

## Components and Interfaces

### 1. Form Component

Markup: a `<form id="transaction-form">` containing:
- `<input type="text" id="item-name">` — item name
- `<input type="number" id="amount" min="0.01" step="0.01">` — amount
- `<select id="category">` — options: Food, Transport, Fun
- `<button type="submit">` — Add Transaction
- `<p id="form-error" aria-live="polite">` — validation error message

JavaScript interface:
```js
// Returns a transaction object or null if validation fails
function getFormValues() → { id, name, amount, category } | null

// Resets all form fields to default
function resetForm()
```

### 2. Transaction List Component

Markup: `<ul id="transaction-list">` — each item is an `<li>` with name, amount, category, and a delete button.

JavaScript interface:
```js
// Rebuilds the entire list from the transactions array
function renderTransactionList(transactions)
```

### 3. Balance Display Component

Markup: `<span id="balance">` inside a summary section.

JavaScript interface:
```js
// Computes sum and updates the DOM element
function renderBalance(transactions)
```

### 4. Pie Chart Component

Rendered on a `<canvas id="spending-chart">` using the Canvas 2D API — no external charting library.

JavaScript interface:
```js
// Draws the pie chart from scratch given category totals
function renderChart(transactions)

// Helper: computes { Food: n, Transport: n, Fun: n } from transactions
function getCategoryTotals(transactions) → { [category]: number }
```

### 5. Local Storage Module

```js
const STORAGE_KEY = "transactions";

// Reads and parses transactions from Local Storage; returns [] on miss/error
function loadTransactions() → Transaction[]

// Serializes and writes transactions to Local Storage
// Returns true on success, false if Local Storage is unavailable
function saveTransactions(transactions) → boolean
```

### 6. Core Orchestration

```js
// Called on every mutation; persists then re-renders everything
function renderAll(transactions)

// Event handler: form submit
function handleAddTransaction(event)

// Event handler: delete button click (event delegation on #transaction-list)
function handleDeleteTransaction(event)
```

---

## Data Models

### Transaction

```js
/**
 * @typedef {Object} Transaction
 * @property {string} id        - UUID (crypto.randomUUID or Date.now fallback)
 * @property {string} name      - Item name (non-empty string)
 * @property {number} amount    - Positive number (> 0)
 * @property {string} category  - One of: "Food" | "Transport" | "Fun"
 */
```

### Local Storage Schema

Key: `"transactions"`
Value: JSON-serialized `Transaction[]`

```json
[
  { "id": "abc123", "name": "Lunch", "amount": 12.50, "category": "Food" },
  { "id": "def456", "name": "Bus pass", "amount": 30.00, "category": "Transport" }
]
```

### Category Totals (derived, not stored)

```js
/**
 * @typedef {Object} CategoryTotals
 * @property {number} Food
 * @property {number} Transport
 * @property {number} Fun
 */
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*


### Property 1: Valid transaction add round-trip

*For any* valid transaction (non-empty name, positive amount, valid category), after it is added via `handleAddTransaction`, the transaction should appear in the in-memory `transactions` array and the serialized value in Local Storage should deserialize to an array containing that transaction.

**Validates: Requirements 1.2, 6.1**

---

### Property 2: Invalid form submission is rejected

*For any* form submission where at least one field is empty, zero, or whitespace-only, the `transactions` array should remain unchanged (same length and same contents) and no write to Local Storage should occur.

**Validates: Requirements 1.3**

---

### Property 3: Form resets after successful add

*For any* valid transaction successfully added, all form input fields (name, amount, category) should return to their default empty/initial state immediately after the add.

**Validates: Requirements 1.4**

---

### Property 4: Transaction list renders all required fields

*For any* array of transactions passed to `renderTransactionList`, every transaction's rendered list item should contain its name, amount, and category as visible text, and should contain a delete control element.

**Validates: Requirements 2.1, 3.1**

---

### Property 5: Load from Local Storage round-trip

*For any* array of transactions written to Local Storage via `saveTransactions`, calling `loadTransactions` should return an array that is deeply equal to the original (same ids, names, amounts, categories, same order).

**Validates: Requirements 2.3, 6.3**

---

### Property 6: Delete removes transaction from list and storage

*For any* non-empty `transactions` array and any transaction in that array, after `handleDeleteTransaction` is called for that transaction's id, the resulting array should not contain that transaction, and the serialized Local Storage value should also not contain it.

**Validates: Requirements 3.2, 6.2**

---

### Property 7: Balance equals sum of all amounts

*For any* array of transactions (including the empty array), `renderBalance` should display a value equal to the arithmetic sum of all `amount` fields, rounded to two decimal places. For an empty array the displayed value should be 0.

**Validates: Requirements 4.1, 4.2, 4.3, 4.4**

---

### Property 8: Category totals are correct

*For any* array of transactions, `getCategoryTotals` should return an object where each category's value equals the sum of amounts of all transactions in that category, and categories with no transactions have a value of 0.

**Validates: Requirements 5.1, 5.2, 5.3, 5.4**

---

## Error Handling

### Local Storage Unavailable (Requirement 6.4)

`saveTransactions` wraps the `localStorage.setItem` call in a `try/catch`. If it throws (e.g., storage quota exceeded, private browsing restrictions), it returns `false`. The caller (`renderAll`) checks the return value and, on failure, shows a persistent error banner (`<div id="storage-error">`) informing the user that data cannot be saved.

`loadTransactions` similarly wraps `getItem` and `JSON.parse` in a `try/catch`, returning `[]` on any error so the app still renders in a usable (empty) state.

### Form Validation Errors (Requirement 1.3)

`getFormValues` checks:
- `name.trim()` is non-empty
- `amount` is a finite number greater than 0
- `category` is one of `["Food", "Transport", "Fun"]`

On failure it populates `#form-error` with a descriptive message and returns `null`. The submit handler bails out without mutating state.

### Malformed Local Storage Data

If the stored JSON is malformed or contains unexpected types, `loadTransactions` catches the parse error and returns `[]`, effectively starting fresh without crashing.

---

## Testing Strategy

### Dual Testing Approach

Both unit tests and property-based tests are required. They are complementary:
- Unit tests cover specific examples, integration points, and error conditions.
- Property-based tests verify universal correctness across randomized inputs.

### Property-Based Testing

**Library**: [fast-check](https://github.com/dubzzz/fast-check) (JavaScript, runs in Node with any test runner).

Each property test runs a minimum of **100 iterations** (fast-check default is 100; set `numRuns: 100` explicitly).

Each test must include a comment tag in the format:
`// Feature: browser-local-storage-app, Property N: <property text>`

| Property | Test description | fast-check arbitraries |
|---|---|---|
| P1 | Add round-trip | `fc.record({ name: fc.string({minLength:1}), amount: fc.float({min:0.01}), category: fc.constantFrom("Food","Transport","Fun") })` |
| P2 | Invalid submission rejected | `fc.record({ name: fc.constant(""), amount: fc.float({min:0.01}), category: fc.constantFrom(...) })` and variants |
| P3 | Form resets after add | same as P1 |
| P4 | List renders all fields | `fc.array(transactionArbitrary, {minLength:1})` |
| P5 | Load round-trip | `fc.array(transactionArbitrary)` |
| P6 | Delete removes transaction | `fc.array(transactionArbitrary, {minLength:1})` + pick random index |
| P7 | Balance equals sum | `fc.array(transactionArbitrary)` |
| P8 | Category totals correct | `fc.array(transactionArbitrary)` |

### Unit Tests

Unit tests (using plain `assert` or a lightweight runner like [uvu](https://github.com/lukeed/uvu)) should cover:

- **Form renders required fields** — example test that the DOM contains `#item-name`, `#amount`, `#category` with the three options (Requirement 1.1)
- **Local Storage unavailable shows error** — mock `localStorage.setItem` to throw, verify error banner appears (Requirement 6.4)
- **Empty transaction list shows zero balance** — specific example for the zero-state (Requirement 4.4 edge case)
- **Empty transaction list shows zero-state chart** — `getCategoryTotals([])` returns `{Food:0, Transport:0, Fun:0}` (Requirement 5.4 edge case)
- **Malformed Local Storage data returns empty array** — seed `localStorage` with invalid JSON, call `loadTransactions`, expect `[]`

### Test File Location

```
browser-local-storage-app/
└── tests/
    ├── unit.test.js
    └── property.test.js
```
