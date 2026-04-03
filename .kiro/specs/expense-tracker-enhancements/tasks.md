# Implementation Plan: Expense Tracker Enhancements

## Overview

Three additive enhancements to the existing vanilla HTML/CSS/JS app. All changes go in `index.html`, `css/styles.css`, and `js/app.js` only. No new files, no build step, no external libraries. Tests extend `tests/unit.test.js` and `tests/property.test.js`.

## Tasks

- [x] 1. Refactor CSS to use custom properties for theming
  - [x] 1.1 Replace all hardcoded colour values in `css/styles.css` with CSS custom properties
    - Define `:root` block with all `--color-*` variables (bg-gradient-start/end, surface, surface-form, text-primary, text-heading, accent, border, tag-bg, tag-text, item-bg, overspend)
    - Add `[data-theme="dark"]` block overriding all variables with dark-mode values
    - Add `.overspend` class using `var(--color-overspend)` and `.overspend-segment-label` placeholder
    - Update all existing colour references in `body`, `h1`, `h2`, `.form-section`, `input`, `button`, `.balance-display`, `.list-section li`, `.tx-category`, `.tx-amount`, `.btn-delete`, `.chart-section`, `#storage-error` to use the new variables
    - _Requirements: 4.3_

- [x] 2. Add Theme Toggle — HTML, JS, and persistence
  - [x] 2.1 Add `#theme-toggle` button markup to `index.html` before `<main>`
    - `<button id="theme-toggle" aria-label="Toggle dark/light mode">🌙 Dark Mode</button>`
    - _Requirements: 4.1_
  - [x] 2.2 Implement theme functions in `js/app.js`
    - Add module-level `let theme = "light";`
    - Implement `loadTheme()` — reads `"theme"` from localStorage, returns `"light"` if absent or parse error
    - Implement `saveTheme(theme)` — wraps `localStorage.setItem` in try/catch, returns boolean
    - Implement `applyTheme(theme)` — sets `data-theme` on `<html>`, updates `#theme-toggle` label/icon
    - Implement `handleThemeToggle()` — toggles theme, calls `saveTheme`, calls `applyTheme`
    - Wire `#theme-toggle` click listener in `DOMContentLoaded`; call `loadTheme()` and `applyTheme()` on startup
    - _Requirements: 4.2, 4.3, 4.4, 4.5, 4.6_
  - [ ]* 2.3 Write unit tests for theme functions
    - Test `loadTheme()` returns `"light"` when localStorage is empty
    - Test `#theme-toggle` element exists in DOM
    - Test `applyTheme("dark")` sets `data-theme="dark"` on `<html>`
    - _Requirements: 4.1, 4.6_
  - [ ]* 2.4 Write property test for theme toggle round-trip (Property 12)
    - **Property 12: Theme toggle is its own inverse (round-trip)**
    - **Validates: Requirements 4.2, 4.3, 4.4, 4.5**
    - Use `fc.constantFrom("light", "dark")`; toggling twice returns to original; `loadTheme()` matches applied theme

- [x] 3. Checkpoint — Ensure theme tests pass, ask the user if questions arise.

- [x] 4. Add Custom Categories — HTML, JS, and persistence
  - [x] 4.1 Add `<section class="categories-section">` markup to `index.html`
    - Include `<ul id="category-list">`, `<form id="category-form">` with `#new-category` input, submit button, and `<p id="category-error" aria-live="polite">`
    - _Requirements: 1.1_
  - [x] 4.2 Implement category state and functions in `js/app.js`
    - Add `const DEFAULT_CATEGORIES = ["Food", "Transport", "Fun"];` and `let customCategories = [];`
    - Remove `VALID_CATEGORIES` constant (replaced by `allCategories()`)
    - Implement `allCategories()` — returns `DEFAULT_CATEGORIES.concat(customCategories)`
    - Implement `loadCategories()` — reads `"categories"` from localStorage, returns `[]` on error
    - Implement `saveCategories(categories)` — wraps `localStorage.setItem` in try/catch, returns boolean
    - Implement `renderCategoryManager()` — rebuilds `#category-list` (delete button only on custom categories) and rebuilds `<select id="category">` options from `allCategories()`
    - Implement `handleAddCategory(event)` — validates non-empty and non-duplicate (case-insensitive), calls `saveCategories`, calls `renderAll`
    - Implement `handleDeleteCategory(event)` — event delegation on `#category-list`; blocks delete if any transaction references the category; calls `saveCategories`, calls `renderAll`
    - Update `getFormValues()` to validate against `allCategories()` instead of `VALID_CATEGORIES`
    - Wire `#category-form` submit and `#category-list` click listeners in `DOMContentLoaded`; call `loadCategories()` on startup
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 1.10_
  - [ ]* 4.3 Write unit tests for category functions
    - Test `loadCategories()` returns `[]` on empty storage; `allCategories()` returns default three
    - Test no delete button rendered for Food, Transport, Fun
    - Test `#category-error` shown for empty name and duplicate name
    - Test delete blocked when transaction references category
    - _Requirements: 1.3, 1.4, 1.7, 1.8, 1.9_
  - [ ]* 4.4 Write property test for category list display (Property 1)
    - **Property 1: Category list displays all categories**
    - **Validates: Requirements 1.1, 1.10**
    - Use `fc.array(fc.string({minLength:1}).filter(s => s.trim().length > 0))`; rendered `#category-list` items include all defaults and all custom categories
  - [ ]* 4.5 Write property test for add category round-trip (Property 2)
    - **Property 2: Add category round-trip**
    - **Validates: Requirements 1.2, 1.5, 1.10**
    - Use `fc.string({minLength:1}).filter(s => s.trim().length > 0 && !DEFAULT_CATEGORIES.includes(s))`; after add, name appears in `allCategories()`, DOM, dropdown, and `loadCategories()`
  - [ ]* 4.6 Write property test for whitespace category rejection (Property 3)
    - **Property 3: Whitespace category name is rejected**
    - **Validates: Requirements 1.3**
    - Use `fc.stringOf(fc.constantFrom(' ', '\t', '\n'))`; `allCategories()` unchanged, localStorage not written
  - [ ]* 4.7 Write property test for duplicate category rejection (Property 4)
    - **Property 4: Duplicate category name is rejected (case-insensitive)**
    - **Validates: Requirements 1.4**
    - Pick existing name, vary casing; `allCategories()` unchanged, localStorage not written
  - [ ]* 4.8 Write property test for delete unused custom category (Property 5)
    - **Property 5: Deleting an unused custom category removes it**
    - **Validates: Requirements 1.6**
    - Use `fc.array(validCategoryArb, {minLength:1})` with empty transactions; category removed from `allCategories()` and `loadCategories()`
  - [ ]* 4.9 Write property test for delete blocked with transactions (Property 6)
    - **Property 6: Deleting a custom category with transactions is blocked**
    - **Validates: Requirements 1.7**
    - Use `fc.array(transactionArb, {minLength:1})` with matching category; `allCategories()` unchanged, localStorage not modified

- [x] 5. Checkpoint — Ensure category tests pass, ask the user if questions arise.

- [x] 6. Add Budget Limit — HTML, JS, persistence, and overspend highlighting
  - [x] 6.1 Add `<section class="settings-section">` markup to `index.html`
    - Include `<form id="budget-form">` with `#budget-input` (type number, min 0.01, step 0.01), submit button, and `<p id="budget-error" aria-live="polite">`
    - _Requirements: 2.1_
  - [x] 6.2 Implement budget limit state and functions in `js/app.js`
    - Add `let budgetLimit = null;`
    - Implement `loadBudgetLimit()` — reads `"budgetLimit"` from localStorage, returns `null` on error or absence
    - Implement `saveBudgetLimit(value)` — wraps `localStorage.setItem`/`removeItem` in try/catch, returns boolean; pass `null` to clear
    - Implement `handleSaveBudget(event)` — empty input clears limit; valid positive finite number saves; otherwise shows `#budget-error`
    - Wire `#budget-form` submit listener in `DOMContentLoaded`; call `loadBudgetLimit()` on startup
    - _Requirements: 2.2, 2.3, 2.4, 2.5_
  - [x] 6.3 Update `renderBalance()` to accept `budgetLimit` parameter and apply/remove `.overspend` class
    - Add `.overspend` class to `.balance-display` (or `#balance` parent) when `total > budgetLimit && budgetLimit !== null`
    - Remove class otherwise
    - _Requirements: 3.2, 3.3, 3.4, 3.5_
  - [x] 6.4 Update `renderChart()` to accept `budgetLimit` parameter and mark overspent category labels
    - Update `getCategoryTotals()` to use `allCategories()` dynamically instead of the fixed three keys
    - When `budgetLimit !== null` and a category total exceeds it, draw the label with `--color-overspend` colour (read via `getComputedStyle`) and append `" ⚠"` suffix
    - _Requirements: 3.1, 3.3, 3.4, 3.5_
  - [x] 6.5 Update `renderAll()` to pass `budgetLimit` to `renderBalance` and `renderChart`, and call `renderCategoryManager()`
    - _Requirements: 3.3, 3.5_
  - [ ]* 6.6 Write unit tests for budget functions
    - Test `#budget-input` and `#budget-form` exist in DOM
    - Test `loadBudgetLimit()` returns `null` on empty storage
    - Test clearing budget input removes `.overspend` from all elements
    - _Requirements: 2.1, 2.4, 2.5_
  - [ ]* 6.7 Write property test for budget limit round-trip (Property 7)
    - **Property 7: Budget limit round-trip**
    - **Validates: Requirements 2.2, 2.4**
    - Use `fc.float({min: 0.01, max: 1e6, noNaN: true})`; `loadBudgetLimit()` returns same value after save
  - [ ]* 6.8 Write property test for invalid budget rejection (Property 8)
    - **Property 8: Invalid budget value is rejected**
    - **Validates: Requirements 2.3**
    - Use `fc.oneof(fc.constant(0), fc.float({max: 0}), fc.constant(NaN), fc.constant(Infinity))`; `loadBudgetLimit()` unchanged
  - [ ]* 6.9 Write property test for category overspend indicator (Property 9)
    - **Property 9: Overspend indicator on category total**
    - **Validates: Requirements 3.1, 3.3, 3.5**
    - Use `fc.array(transactionArb, {minLength:1})` with budget below at least one category total; overspent category label marked, others not
  - [ ]* 6.10 Write property test for balance overspend indicator (Property 10)
    - **Property 10: Overspend indicator on balance**
    - **Validates: Requirements 3.2, 3.3, 3.5**
    - Use `fc.array(transactionArb, {minLength:1})` with budget below total sum; `.overspend` class present on balance element
  - [ ]* 6.11 Write property test for no indicators without budget (Property 11)
    - **Property 11: No overspend indicators when no budget is set**
    - **Validates: Requirements 3.4**
    - Use `fc.array(transactionArb)` with null budget; no `.overspend` class or overspend attribute anywhere in DOM

- [x] 7. Update `module.exports` in `js/app.js` to export all new functions
  - Export `loadCategories`, `saveCategories`, `allCategories`, `renderCategoryManager`, `handleAddCategory`, `handleDeleteCategory`, `loadBudgetLimit`, `saveBudgetLimit`, `loadTheme`, `saveTheme`, `applyTheme`, `DEFAULT_CATEGORIES`, `renderBalance`, `renderChart`, `getCategoryTotals`
  - _Requirements: 1.1–1.10, 2.1–2.5, 3.1–3.5, 4.1–4.6_

- [x] 8. Final checkpoint — Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties (Properties 1–12 from design.md)
- Unit tests validate specific examples and edge cases
