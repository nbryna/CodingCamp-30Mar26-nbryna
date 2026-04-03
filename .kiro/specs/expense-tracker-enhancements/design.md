# Design Document — Expense Tracker Enhancements

## Overview

This document covers three additive enhancements to the existing browser-only Expense & Budget Visualizer (vanilla HTML/CSS/JS, no framework, no build step):

1. **Custom Categories** — a Category_Manager UI lets users add and delete their own categories; the three defaults (Food, Transport, Fun) are locked.
2. **Budget Limit & Overspend Highlighting** — a Settings section lets users set a numeric spending limit; the Balance_Display and Chart segments are highlighted when that limit is exceeded.
3. **Dark/Light Mode Toggle** — a Theme_Toggle control switches the colour scheme via CSS custom properties; the preference is persisted to localStorage.

All three features extend the existing single-file architecture (`index.html`, `css/styles.css`, `js/app.js`) without introducing a build step or external dependencies. State continues to live in module-level variables; every mutation calls `renderAll()`.

Three new localStorage keys are introduced:

| Key | Type | Purpose |
|---|---|---|
| `"categories"` | `string[]` | Custom category names (defaults excluded) |
| `"budgetLimit"` | `number \| null` | User-defined spending limit |
| `"theme"` | `"light" \| "dark"` | Active colour scheme |

---

## Architecture

The existing data → render cycle is extended with two new state variables and one new render pass per feature.

```mermaid
flowchart TD
    A[User Action] --> B[Mutate state\ntransactions / categories / budgetLimit / theme]
    B --> C[Persist to localStorage]
    C --> D[renderTransactionList]
    C --> E[renderBalance + overspend check]
    C --> F[renderChart + overspend check]
    C --> G[renderCategoryManager]
    C --> H[applyTheme]
```

### Updated Startup Sequence

```mermaid
sequenceDiagram
    participant Browser
    participant app.js
    participant localStorage

    Browser->>app.js: DOMContentLoaded
    app.js->>localStorage: getItem("transactions")
    app.js->>localStorage: getItem("categories")
    app.js->>localStorage: getItem("budgetLimit")
    app.js->>localStorage: getItem("theme")
    localStorage-->>app.js: parsed values (or defaults)
    app.js->>app.js: renderAll()
    app.js->>app.js: applyTheme()
```

---

## Components and Interfaces

### 1. Category_Manager Component (new)

**Markup** — added inside a new `<section class="categories-section">` in `index.html`:

```html
<section class="categories-section">
  <h2>Categories</h2>
  <ul id="category-list"></ul>
  <form id="category-form" novalidate>
    <div class="field">
      <label for="new-category">New Category</label>
      <input type="text" id="new-category" autocomplete="off" />
    </div>
    <button type="submit">Add Category</button>
    <p id="category-error" aria-live="polite"></p>
  </form>
</section>
```

Each `<li>` in `#category-list` renders the category name. Custom categories also get a delete button (`data-category` attribute); default categories do not.

**JS interface:**

```js
// Rebuilds #category-list from the allCategories() array
function renderCategoryManager()

// Returns merged array: DEFAULT_CATEGORIES + custom categories from localStorage
function allCategories() → string[]

// Loads custom categories from localStorage (excludes defaults)
function loadCategories() → string[]

// Persists custom categories to localStorage
function saveCategories(categories) → boolean

// Handles category-form submit
function handleAddCategory(event)

// Handles delete click on #category-list (event delegation)
function handleDeleteCategory(event)
```

**Dropdown sync** — `renderCategoryManager()` also rebuilds the `<select id="category">` options in the transaction form so the dropdown always reflects `allCategories()`.

### 2. Settings Section (new)

**Markup** — added as `<section class="settings-section">` in `index.html`:

```html
<section class="settings-section">
  <h2>Settings</h2>
  <form id="budget-form" novalidate>
    <div class="field">
      <label for="budget-input">Budget Limit ($)</label>
      <input type="number" id="budget-input" min="0.01" step="0.01" placeholder="No limit" />
    </div>
    <button type="submit">Save Limit</button>
    <p id="budget-error" aria-live="polite"></p>
  </form>
</section>
```

**JS interface:**

```js
// Loads budget limit from localStorage; returns null if absent/invalid
function loadBudgetLimit() → number | null

// Persists budget limit; pass null to clear
function saveBudgetLimit(value) → boolean

// Handles budget-form submit
function handleSaveBudget(event)
```

### 3. Theme_Toggle Component (new)

**Markup** — placed in the `<body>` before `<main>`, always visible:

```html
<button id="theme-toggle" aria-label="Toggle dark/light mode">🌙 Dark Mode</button>
```

The button label/icon updates to reflect the current theme.

**JS interface:**

```js
// Reads theme from localStorage; returns "light" if absent
function loadTheme() → "light" | "dark"

// Persists theme to localStorage
function saveTheme(theme) → boolean

// Sets data-theme attribute on <html> and updates button label
function applyTheme(theme)

// Handles theme-toggle click
function handleThemeToggle()
```

### 4. Updated renderAll()

`renderAll()` gains two new parameters and calls the new render functions:

```js
function renderAll(transactions, skipSave)
// internally calls:
//   renderTransactionList(transactions)
//   renderBalance(transactions, budgetLimit)
//   renderChart(transactions, budgetLimit)
//   renderCategoryManager()
```

### 5. Updated renderBalance()

```js
// Adds/removes class "overspend" on #balance's parent element
// when total > budgetLimit (and budgetLimit is not null)
function renderBalance(transactions, budgetLimit)
```

### 6. Updated renderChart()

```js
// Passes budgetLimit to getCategoryTotals-based logic;
// draws a red ring or label suffix on segments where category total > budgetLimit
function renderChart(transactions, budgetLimit)
```

---

## Data Models

### Updated Transaction

Unchanged — `{ id, name, amount, category }` — but `category` is now any string from `allCategories()` rather than a fixed enum.

### Categories

```js
const DEFAULT_CATEGORIES = ["Food", "Transport", "Fun"];

// Stored in localStorage under "categories" — custom names only
// e.g. ["Groceries", "Gym"]
// allCategories() = DEFAULT_CATEGORIES.concat(customCategories)
```

### Budget Limit

```js
// Stored in localStorage under "budgetLimit" as a JSON number
// null means no limit is set
// e.g. 500
```

### Theme

```js
// Stored in localStorage under "theme" as a JSON string
// Valid values: "light" | "dark"
// Default when absent: "light"
```

### Updated localStorage Schema

```
"transactions"  → Transaction[]          (existing)
"categories"    → string[]               (custom category names only)
"budgetLimit"   → number | null
"theme"         → "light" | "dark"
```

### CSS Custom Properties (Dark/Light Mode)

The theme is applied via a `data-theme` attribute on `<html>`. All colour values in `styles.css` are replaced with CSS custom properties defined in two `:root` / `[data-theme="dark"]` blocks:

```css
:root {
  --color-bg-gradient-start: #AD72D4;
  --color-bg-gradient-end:   #D47272;
  --color-surface:           #ffffff;
  --color-surface-form:      #d0cff7;
  --color-text-primary:      #1a1a2e;
  --color-text-heading:      #16213e;
  --color-accent:            #6366f1;
  --color-border:            #d1d5db;
  --color-tag-bg:            #e5e7eb;
  --color-tag-text:          #6b7280;
  --color-item-bg:           #f9fafb;
  --color-overspend:         #ef4444;
}

[data-theme="dark"] {
  --color-bg-gradient-start: #1a1a2e;
  --color-bg-gradient-end:   #16213e;
  --color-surface:           #1e1e2e;
  --color-surface-form:      #2a2a3e;
  --color-text-primary:      #e2e8f0;
  --color-text-heading:      #c7d2fe;
  --color-accent:            #818cf8;
  --color-border:            #374151;
  --color-tag-bg:            #374151;
  --color-tag-text:          #9ca3af;
  --color-item-bg:           #2d2d3f;
  --color-overspend:         #f87171;
}
```

The `.overspend` CSS class uses `--color-overspend` for the highlight colour so it works in both themes:

```css
.overspend {
  color: var(--color-overspend) !important;
  font-weight: 700;
}

.overspend-segment-label {
  /* applied to canvas text labels for over-budget categories */
}
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Category list displays all categories

*For any* array of custom categories stored in localStorage, `renderCategoryManager()` should produce a `#category-list` whose rendered items include every default category (Food, Transport, Fun) and every custom category.

**Validates: Requirements 1.1, 1.10**

---

### Property 2: Add category round-trip

*For any* non-empty, non-duplicate category name, after it is added via `handleAddCategory`, the name should appear in `allCategories()`, in the `#category-list` DOM, in the `<select id="category">` dropdown options, and in the value returned by `loadCategories()` from localStorage.

**Validates: Requirements 1.2, 1.5, 1.10**

---

### Property 3: Whitespace category name is rejected

*For any* string composed entirely of whitespace characters (including the empty string), submitting it via the category form should leave `allCategories()` unchanged and should not write a new entry to localStorage.

**Validates: Requirements 1.3**

---

### Property 4: Duplicate category name is rejected (case-insensitive)

*For any* existing category name and any casing variant of that name, submitting the variant via the category form should leave `allCategories()` unchanged and should not write a new entry to localStorage.

**Validates: Requirements 1.4**

---

### Property 5: Deleting an unused custom category removes it

*For any* custom category that has no transactions referencing it, activating its delete control should remove it from `allCategories()` and from the value returned by `loadCategories()`.

**Validates: Requirements 1.6**

---

### Property 6: Deleting a custom category with transactions is blocked

*For any* custom category that has at least one transaction referencing it, activating its delete control should leave `allCategories()` unchanged and should not modify localStorage.

**Validates: Requirements 1.7**

---

### Property 7: Budget limit round-trip

*For any* finite number greater than zero, saving it as the budget limit via `handleSaveBudget` and then calling `loadBudgetLimit()` should return the same value.

**Validates: Requirements 2.2, 2.4**

---

### Property 8: Invalid budget value is rejected

*For any* value that is zero, negative, non-finite, or non-numeric, attempting to save it as the budget limit should leave the value returned by `loadBudgetLimit()` unchanged.

**Validates: Requirements 2.3**

---

### Property 9: Overspend indicator on category total

*For any* budget limit and any array of transactions where the sum of amounts for at least one category exceeds the budget limit, `renderChart` should mark that category's label or segment with the overspend indicator; categories whose totals do not exceed the limit should not be marked.

**Validates: Requirements 3.1, 3.3, 3.5**

---

### Property 10: Overspend indicator on balance

*For any* budget limit and any array of transactions whose total sum exceeds the budget limit, `renderBalance` should apply the `.overspend` class to the balance display element; when the total does not exceed the limit the class should be absent.

**Validates: Requirements 3.2, 3.3, 3.5**

---

### Property 11: No overspend indicators when no budget is set

*For any* array of transactions and a null budget limit, neither the balance display nor any chart element should carry the overspend indicator class or attribute.

**Validates: Requirements 3.4**

---

### Property 12: Theme toggle is its own inverse (round-trip)

*For any* starting theme ("light" or "dark"), activating the Theme_Toggle twice should return the `data-theme` attribute on `<html>` to its original value; activating it once should produce the opposite theme. The resulting theme should also be persisted to localStorage so that `loadTheme()` returns the same value.

**Validates: Requirements 4.2, 4.3, 4.4, 4.5**

---

## Error Handling

### localStorage Unavailable

All new `save*` functions (`saveCategories`, `saveBudgetLimit`, `saveTheme`) wrap `localStorage.setItem` in `try/catch` and return `false` on failure. The existing storage-error banner (`#storage-error`) is shown whenever any save returns `false`.

### Category Validation Errors

`handleAddCategory` checks:
- `name.trim()` is non-empty → shows "Category name is required."
- `allCategories().some(c => c.toLowerCase() === name.trim().toLowerCase())` → shows "Category already exists."

On failure it populates `#category-error` and returns without mutating state.

### Category Delete Blocked

`handleDeleteCategory` checks whether any transaction in `transactions` has `tx.category === categoryName`. If so it shows an inline error and returns without mutating state.

### Budget Validation Errors

`handleSaveBudget` checks:
- Input is empty → clears budget limit (removes from localStorage, removes all overspend indicators).
- `isFinite(value) && value > 0` → valid; persist and re-render.
- Otherwise → shows "Budget must be a number greater than 0." in `#budget-error`.

### Malformed localStorage Data

`loadCategories`, `loadBudgetLimit`, and `loadTheme` each wrap `JSON.parse` in `try/catch` and return their respective defaults (`[]`, `null`, `"light"`) on any error.

---

## Testing Strategy

### Dual Testing Approach

Both unit tests and property-based tests are required and complementary:
- **Unit tests** cover specific examples, DOM structure checks, and error-condition edge cases.
- **Property tests** verify universal correctness across randomized inputs.

### Property-Based Testing

**Library**: [fast-check](https://github.com/dubzzz/fast-check) (already used in the project).

Each property test runs a minimum of **100 iterations** (`numRuns: 100`).

Each test must include a comment tag:
`// Feature: expense-tracker-enhancements, Property N: <property text>`

| Property | fast-check arbitraries |
|---|---|
| P1 — Category list display | `fc.array(fc.string({minLength:1}).filter(s => s.trim().length > 0))` |
| P2 — Add category round-trip | `fc.string({minLength:1}).filter(s => s.trim().length > 0 && !DEFAULT_CATEGORIES.includes(s))` |
| P3 — Whitespace rejected | `fc.stringOf(fc.constantFrom(' ', '\t', '\n'))` |
| P4 — Duplicate rejected | `fc.array(validCategoryArb, {minLength:1})` + pick existing + vary casing |
| P5 — Delete unused custom | `fc.array(validCategoryArb, {minLength:1})` + empty transactions |
| P6 — Delete with transactions blocked | `fc.array(transactionArb, {minLength:1})` + matching category |
| P7 — Budget round-trip | `fc.float({min: 0.01, max: 1e6, noNaN: true})` |
| P8 — Invalid budget rejected | `fc.oneof(fc.constant(0), fc.float({max: 0}), fc.constant(NaN), fc.constant(Infinity))` |
| P9 — Category overspend indicator | `fc.array(transactionArb, {minLength:1})` + `fc.float({min:0.01})` budget below at least one category total |
| P10 — Balance overspend indicator | `fc.array(transactionArb, {minLength:1})` + budget below total sum |
| P11 — No indicators without budget | `fc.array(transactionArb)` + null budget |
| P12 — Theme toggle round-trip | `fc.constantFrom("light", "dark")` |

### Unit Tests

Unit tests should cover:

- **Settings section exists** — DOM contains `#budget-input` and `#budget-form` (Requirement 2.1)
- **Theme toggle is visible** — DOM contains `#theme-toggle` (Requirement 4.1)
- **Default categories on empty storage** — `loadCategories()` returns `[]`; `allCategories()` returns `["Food","Transport","Fun"]` (Requirement 1.9)
- **Default theme on empty storage** — `loadTheme()` returns `"light"` (Requirement 4.6)
- **No delete control for defaults** — rendered `#category-list` has no delete button for Food, Transport, Fun (Requirement 1.8)
- **Clear budget removes indicators** — set budget, then clear; verify no `.overspend` elements (Requirement 2.5)
- **localStorage unavailable shows error** — mock `setItem` to throw; verify `#storage-error` is visible

### Test File Location

```
tests/
├── unit.test.js       (extend existing)
└── property.test.js   (extend existing)
```
