# POS Mobile System

[![React Native](https://img.shields.io/badge/React%20Native-Expo-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://expo.dev/)
[![SQLite](https://img.shields.io/badge/SQLite-Local%20Storage-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](https://www.sqlite.org/)
[![RTL](https://img.shields.io/badge/UI-Arabic%20RTL-2A7A4D?style=for-the-badge)](#arabic-rtl--ui-design)

A mobile **Point of Sale (POS)** and **Inventory Management** application built with **React Native**, **Expo**, and local **SQLite**. Designed for fast, reliable retail counter operations, it combines offline-first local persistence, structured stock and invoice workflows, barcode/thermal printing support, and a native **Arabic RTL** user interface.

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [Architecture & Project Structure](#architecture--project-structure)
- [Arabic RTL & UI Design](#arabic-rtl--ui-design)
- [Getting Started](#getting-started)
- [Operational Notes](#operational-notes)

---

## Overview

**POS Mobile System** streamlines day-to-day retail workflows directly from a mobile device without requiring continuous cloud connectivity for core store operations. Store staff can manage catalog items, filter stock levels, process sales and return invoices, hold suspended bills, track daily shift totals and expenses, and share invoices effortlessly.

---

## Key Features

### 1. Product & Inventory Management
- **Full Catalog CRUD:** Add and edit products with images, product codes, suppliers, categories, subcategories, cost/selling prices, and stock quantities.
- **Instant Multi-Field Search:** Search across product names, codes, and suppliers with automatic normalization between Arabic-Indic (`٠-٩`) and Western (`0-9`) digits.
- **Advanced Filtering & Sorting:** Filter products by supplier, category, subcategory, and quantity state (negative stock, zero stock, or positive stock), and sort by selling price (`asc` / `desc`).

### 2. Sales, Returns & Invoicing
- **Sales & Return Workflows:** Issue sales and return invoices while tracking cost basis and profit margins.
- **Suspended Invoices:** Park active bills temporarily and resume them later without losing cart progress.
- **Invoice Sharing:** Share generated invoices directly via **WhatsApp** or export/share files using device sharing sheets.

### 3. Barcode & Thermal Printing
- **Label & Receipt Readiness:** Supports product code/barcode workflows and thermal receipt printing integration for retail counters.

### 4. Shifts, Expenses & Cash Tracking
- **Shift & Daily Totals:** Monitor daily/shift sales performance and operational cash movement.
- **Expenses & Employee Advances:** Record store operating expenses and staff advances alongside sales activity.

---

## Tech Stack

| Layer | Technologies & Libraries |
| :--- | :--- |
| **Application Framework** | React Native, Expo, `expo-router` |
| **Local Database & Files** | `expo-sqlite`, `expo-file-system`, `expo-sharing` |
| **UI & Styling** | `react-native-safe-area-context`, `@expo/vector-icons`, custom `Cairo` fonts, theme context |
| **Version Control** | Git & GitHub |

---

## Architecture & Project Structure

```text
POS_Mob_System/
├── app/                 # Screens and route definitions (Expo Router)
├── components/          # Reusable UI components and modals (e.g., QuantityFilterModal)
├── context/             # Global providers such as theme management (ThemeContext)
├── database/            # SQLite initialization, schema, and query helpers (querys.js)
├── assets/              # Fonts (Cairo), images, and static resources
└── package.json         # Project dependencies and scripts