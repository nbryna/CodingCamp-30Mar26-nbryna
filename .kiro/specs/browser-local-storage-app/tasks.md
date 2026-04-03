# Implementation Plan: Expense & Budget Visualizer

## Overview

Implement a single-page, browser-only expense tracker using vanilla HTML, CSS, and JavaScript. The app follows a data → render cycle: every mutation updates the in-memory `transactions` array, persists to Local Storage, and re-renders all UI components. All code lives in three files: `index.html`, `css/styles.css`, and `js/app.js`.

## Tasks

- [x] 1. Scaffold HTML structure and CSS layout
  - Create `index.html` with semantic markup: `<form id="transaction-form">` containing `#item-name`, `#amount`, `#category` (Food/Transport/Fun options), a submit button, and `<p id="form-error" aria-live="polite">`
  - Add `<ul id="transaction-list">`, `<span id="balance">`, `<canvas id="spending-chart">`, and `<div id="storage-error">` (hidden by default)
  - Create `css/styles.css` with base layout, form styles, list styles, balance display, and a hidden utility class for the error banner
  - Link stylesheet and `js/app.js` (as `defer`) in `index.html`
  - [x] 1.1 Include responsive design for mobile devices
    - Add a `<meta name="viewport">` tag in `index.html`
    - Add CSS media queries in `styles.css` to stack the layout vertically on small screens (≤ 600px)
    - Ensure form inputs, buttons, and the canvas are full-width on mobile
    - _Requirements: 7.1_
  - _Requirements: 1.1, 2.1, 2.2, 4.1, 5.1, 7.1, 7.2_
  - _Requirements: 1.1, 2.1, 2.2, 4.1, 5.1, 7.1, 7.2_

- [x] 2. Implement Local Storage module
  - [x] 2.1 Implement `loadTransactions()` and `saveTransactions(transactions)` in `js/app.js`
    - `loadTransactions`: wraps `getItem` and `JSON.parse` in try/catch, returns `[]` on any error
    - `saveTransactions`: wraps `setItem` in try/catch, returns `true` on success and `false` on failure
    - Define `STORAGE_KEY = "transactions"`
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

  - [ ]* 2.2 Write property test for Local Storage round-trip (Property 5)
    - **Property 5: Load from Local Storage round-trip**
    - **Validates: Requirements 2.3, 6.3**
    - Use `fc.array(transactionArbitrary)` in `tests/property.test.js`
    - Tag: `// Feature: browser-local-storage-app, Property 5: Load round-trip`

- [x] 3. Implement form logic and validation
  - [x] 3.1 Implement `getFormValues()` and `resetForm()` in `js/app.js`
    - `getFormValues`: validates name (non-empty trim), amount (finite > 0), category (one of Food/Transport/Fun); populates `#form-error` on failure and returns `null`; returns `{ id, name, amount, category }` on success using `crypto.randomUUID()` with `Date.now()` fallback
    - `resetForm`: clears all form fields to default state
    - _Requirements: 1.1, 1.3, 1.4_

  - [ ]* 3.2 Write property test for invalid form rejection (Property 2)
    - **Property 2: Invalid form submission is rejected**
    - **Validates: Requirements 1.3**
    - Use empty/whitespace name, zero/negative amount variants in `tests/property.test.js`
    - Tag: `// Feature: browser-local-storage-app, Property 2: Invalid submission rejected`

  - [ ]* 3.3 Write property test for form reset after successful add (Property 3)
    - **Property 3: Form resets after successful add**
    - **Validates: Requirements 1.4**
    - Use `fc.record({ name: fc.string({minLength:1}), amount: fc.float({min:0.01}), category: fc.constantFrom(...) })` in `tests/property.test.js`
    - Tag: `// Feature: browser-local-storage-app, Property 3: Form resets after add`

- [x] 4. Implement render functions
  - [x] 4.1 Implement `renderTransactionList(transactions)` in `js/app.js`
    - Rebuilds `<ul id="transaction-list">` from scratch on each call
    - Each `<li>` shows name, amount, category, and a delete `<button>` with `data-id` attribute
    - _Requirements: 2.1, 3.1_

  - [ ]* 4.2 Write property test for transaction list rendering (Property 4)
    - **Property 4: Transaction list renders all required fields**
    - **Validates: Requirements 2.1, 3.1**
    - Use `fc.array(transactionArbitrary, {minLength:1})` in `tests/property.test.js`
    - Tag: `// Feature: browser-local-storage-app, Property 4: List renders all fields`

  - [x] 4.3 Implement `renderBalance(transactions)` in `js/app.js`
    - Sums all `amount` fields, rounds to 2 decimal places, writes to `#balance`
    - Displays `0` for empty array
    - _Requirements: 4.1, 4.2, 4.3, 4.4_

  - [ ]* 4.4 Write property test for balance calculation (Property 7)
    - **Property 7: Balance equals sum of all amounts**
    - **Validates: Requirements 4.1, 4.2, 4.3, 4.4**
    - Use `fc.array(transactionArbitrary)` in `tests/property.test.js`
    - Tag: `// Feature: browser-local-storage-app, Property 7: Balance equals sum`

  - [x] 4.5 Implement `getCategoryTotals(transactions)` and `renderChart(transactions)` in `js/app.js`
    - `getCategoryTotals`: returns `{ Food: n, Transport: n, Fun: n }` summing amounts per category; missing categories default to `0`
    - `renderChart`: draws pie chart on `<canvas id="spending-chart">` using Canvas 2D API; renders empty/zero state when all totals are 0
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

  - [ ]* 4.6 Write property test for category totals (Property 8)
    - **Property 8: Category totals are correct**
    - **Validates: Requirements 5.1, 5.2, 5.3, 5.4**
    - Use `fc.array(transactionArbitrary)` in `tests/property.test.js`
    - Tag: `// Feature: browser-local-storage-app, Property 8: Category totals correct`

- [x] 5. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Implement event handlers and orchestration
  - [x] 6.1 Implement `renderAll(transactions)` in `js/app.js`
    - Calls `saveTransactions`, checks return value; on `false` shows `#storage-error` banner
    - Calls `renderTransactionList`, `renderBalance`, and `renderChart`
    - _Requirements: 4.2, 4.3, 5.2, 5.3, 6.1, 6.2, 6.4_

  - [x] 6.2 Implement `handleAddTransaction(event)` in `js/app.js`
    - Prevents default form submission
    - Calls `getFormValues()`; bails out on `null`
    - Pushes new transaction to `transactions` array, calls `renderAll`, then `resetForm`
    - _Requirements: 1.2, 1.4, 6.1_

  - [ ]* 6.3 Write property test for add round-trip (Property 1)
    - **Property 1: Valid transaction add round-trip**
    - **Validates: Requirements 1.2, 6.1**
    - Use `fc.record({ name: fc.string({minLength:1}), amount: fc.float({min:0.01}), category: fc.constantFrom("Food","Transport","Fun") })` in `tests/property.test.js`
    - Tag: `// Feature: browser-local-storage-app, Property 1: Valid transaction add round-trip`

  - [x] 6.4 Implement `handleDeleteTransaction(event)` in `js/app.js`
    - Uses event delegation on `#transaction-list`; checks `event.target` for delete button with `data-id`
    - Filters `transactions` array to remove matching id, calls `renderAll`
    - _Requirements: 3.2, 6.2_

  - [ ]* 6.5 Write property test for delete (Property 6)
    - **Property 6: Delete removes transaction from list and storage**
    - **Validates: Requirements 3.2, 6.2**
    - Use `fc.array(transactionArbitrary, {minLength:1})` + random index pick in `tests/property.test.js`
    - Tag: `// Feature: browser-local-storage-app, Property 6: Delete removes transaction`

- [x] 7. Wire up startup and event listeners
  - Add `DOMContentLoaded` listener: calls `loadTransactions()`, assigns result to `transactions`, calls `renderAll(transactions)` (skip storage write on init), attaches `handleAddTransaction` to form submit and `handleDeleteTransaction` to `#transaction-list` click
  - _Requirements: 2.3, 6.3, 7.3_

- [ ] 8. Write unit tests in `tests/unit.test.js`
  - [ ]* 8.1 Test form renders required fields
    - Assert DOM contains `#item-name`, `#amount`, `#category` with Food/Transport/Fun options
    - _Requirements: 1.1_
  - [ ]* 8.2 Test Local Storage unavailable shows error banner
    - Mock `localStorage.setItem` to throw, call `renderAll`, assert `#storage-error` is visible
    - _Requirements: 6.4_
  - [ ]* 8.3 Test empty transaction list shows zero balance
    - Call `renderBalance([])`, assert `#balance` text is `"0"`
    - _Requirements: 4.4_
  - [ ]* 8.4 Test `getCategoryTotals([])` returns all-zero object
    - Assert result equals `{ Food: 0, Transport: 0, Fun: 0 }`
    - _Requirements: 5.4_
  - [ ]* 8.5 Test malformed Local Storage data returns empty array
    - Seed `localStorage` with invalid JSON, call `loadTransactions()`, assert result is `[]`
    - _Requirements: 6.3_

- [x] 9. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Property tests use fast-check with `numRuns: 100` minimum
- Unit tests use a lightweight runner (e.g. uvu) or plain Node assert
- All logic lives in `js/app.js`; no additional JS files should be created
