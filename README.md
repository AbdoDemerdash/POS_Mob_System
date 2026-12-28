# POS Mobile System

Mobile retail Point of Sale (POS) and inventory management application built with **React Native**, **Expo**, and **SQLite**, tailored for store operations with native **Arabic RTL** support, barcode/thermal printing workflows, and local-first data handling.

## Highlights

- **Inventory & Catalog Control:** Manage items with codes, images, suppliers, categories, subcategories, cost and selling prices, and live stock counts. Search supports both Arabic and Western numerals, alongside multi-filter controls and price sorting (`asc` / `desc`).
- **Invoices, Returns & Holds:** Process sales and return invoices with margin visibility, save suspended invoices for later resumption, and share invoices via **WhatsApp** or system share sheets.
- **Barcode & Thermal Printing:** Supports barcode label workflows and thermal receipt printing integration at the counter.
- **Shifts, Expenses & Advances:** Track shift/daily sales totals, operating expenses, and employee advances in one workflow.
- **RTL & Local Persistence:** Styled with custom `Cairo` fonts (`CairoLight`, `CairoMedium`, `CairoBold`) and theme context support, backed by `expo-sqlite`, `expo-file-system`, and `expo-sharing`.

## Project Layout

```text
├── app/          # Expo Router screens and navigation
├── components/   # Reusable UI components and modals (e.g., QuantityFilterModal)
├── context/      # Application providers (e.g., ThemeContext)
├── database/     # SQLite setup and query module (querys.js)
├── assets/       # Fonts, images, and static files
└── package.json