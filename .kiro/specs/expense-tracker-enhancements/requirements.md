# Requirements Document

## Introduction

Three enhancements to the existing browser-only Expense & Budget Visualizer (vanilla HTML/CSS/JS, no backend):

1. **Custom Categories** — users can define their own expense categories instead of being limited to the hardcoded set (Food, Transport, Fun).
2. **Budget Limit & Overspend Highlighting** — users can set a spending limit; transactions or category totals that exceed it are visually highlighted.
3. **Dark/Light Mode Toggle** — users can switch between a dark and a light colour scheme, with the preference persisted across sessions.

All features must remain browser-only, use no external libraries, and continue to persist state in `localStorage`.

---

## Glossary

- **App**: The browser-based Expense & Budget Visualizer application
- **Transaction**: A single expense entry consisting of an item name, amount, and category
- **Transaction_List**: The scrollable UI component that displays all stored transactions
- **Form**: The input form used to create a new transaction
- **Balance_Display**: The UI component showing the total sum of all transaction amounts
- **Chart**: The pie chart visualizing spending distribution by category
- **Local_Storage**: The browser's built-in client-side key-value storage API
- **Category**: A user-defined or built-in label assigned to a transaction
- **Category_Manager**: The UI component that allows users to add and delete custom categories
- **Budget_Limit**: A user-defined numeric threshold representing a cumulative total spending limit; because the App stores no date information on transactions, the limit applies to the sum of all transactions currently in Local_Storage
- **Overspend_Indicator**: A visual highlight applied to a transaction or category total that exceeds the Budget_Limit
- **Theme_Toggle**: The UI control that switches the App between dark and light colour schemes
- **Theme**: The active colour scheme of the App — either "dark" or "light"

---

## Requirements

### Requirement 1: Manage Custom Categories

**User Story:** As a user, I want to create and remove my own expense categories, so that I can organise spending in a way that reflects my actual habits rather than a fixed list.

#### Acceptance Criteria

1. THE Category_Manager SHALL display all currently available categories.
2. WHEN the user submits a non-empty category name via the Category_Manager, THE App SHALL add that category to the available category list and persist the updated list to Local_Storage.
3. WHEN the user submits an empty or whitespace-only category name, THE Category_Manager SHALL display a validation error and SHALL NOT add the category.
4. WHEN the user submits a category name that already exists (case-insensitive), THE Category_Manager SHALL display a duplicate error and SHALL NOT add the category.
5. WHEN a new category is added, THE Form's category dropdown SHALL update immediately to include the new category without requiring a page reload.
6. WHEN the user activates the delete control for a custom category that has no associated transactions, THE App SHALL remove that category from the available list and from Local_Storage.
7. IF the user attempts to delete a custom category that has one or more associated transactions, THEN THE App SHALL display an error message and SHALL NOT remove the category.
8. THE Category_Manager SHALL NOT display a delete control for the default categories (Food, Transport, Fun).
9. THE App SHALL preserve the default categories (Food, Transport, Fun) as the initial set when no custom categories are stored in Local_Storage.
10. WHEN the App loads, THE App SHALL restore the full category list (including any custom categories) from Local_Storage.

---

### Requirement 2: Set and Persist a Budget Limit

**User Story:** As a user, I want to define a budget limit, so that I can track whether my cumulative spending is within my planned budget.

#### Acceptance Criteria

1. THE App SHALL provide a Settings section, separate from the Form, Balance_Display, Transaction_List, and Chart sections, that contains an input field where the user can enter a numeric Budget_Limit.
2. WHEN the user saves a Budget_Limit that is a finite number greater than zero, THE App SHALL persist the value to Local_Storage and apply it immediately.
3. WHEN the user saves a Budget_Limit that is zero, negative, or non-numeric, THE App SHALL display a validation error and SHALL NOT update the stored Budget_Limit.
4. WHEN the App loads, THE App SHALL restore the Budget_Limit from Local_Storage if one was previously saved.
5. WHEN the user clears the Budget_Limit input and saves, THE App SHALL remove the Budget_Limit from Local_Storage and remove all Overspend_Indicators.

> Note: The App stores no date or time information on transactions. The Budget_Limit therefore applies to the cumulative total of all transactions currently stored in Local_Storage, not to any time-bounded period such as a month.

---

### Requirement 3: Highlight Overspending

**User Story:** As a user, I want transactions and category totals that exceed my budget limit to be visually highlighted, so that I can immediately identify where I am overspending.

#### Acceptance Criteria

1. WHEN a Budget_Limit is set and the total spending for a category exceeds the Budget_Limit, THE Chart SHALL apply an Overspend_Indicator to that category's segment or label.
2. WHEN a Budget_Limit is set and the total Balance exceeds the Budget_Limit, THE Balance_Display SHALL apply an Overspend_Indicator.
3. WHEN a transaction is added or deleted and a Budget_Limit is set, THE App SHALL re-evaluate and update all Overspend_Indicators without requiring a page reload.
4. WHEN no Budget_Limit is set, THE App SHALL display no Overspend_Indicators.
5. WHEN the Budget_Limit is updated, THE App SHALL immediately re-evaluate and update all Overspend_Indicators.

---

### Requirement 4: Toggle Dark/Light Mode

**User Story:** As a user, I want to switch between a dark and a light colour scheme, so that I can use the app comfortably in different lighting conditions.

#### Acceptance Criteria

1. THE App SHALL display a Theme_Toggle control that is always visible.
2. WHEN the user activates the Theme_Toggle, THE App SHALL switch the Theme from "light" to "dark" or from "dark" to "light".
3. WHEN the Theme changes, THE App SHALL apply the new colour scheme to all visible UI components without requiring a page reload.
4. WHEN the user activates the Theme_Toggle, THE App SHALL persist the selected Theme to Local_Storage.
5. WHEN the App loads, THE App SHALL restore the Theme from Local_Storage if one was previously saved.
6. WHEN no Theme preference is stored in Local_Storage, THE App SHALL default to the "light" Theme.
