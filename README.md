# Atelier Nord — Full-Stack E-Commerce Website

A modern full-stack e-commerce storefront built with **React 19 + Vite** on the frontend and **Node.js + Express + SQLite** on the backend.

## Technologies Used

- **Frontend:** HTML5, CSS3 (custom design system with CSS variables), JavaScript (ES6+ / JSX), React 19, Vite 6, Lucide React
- **Backend:** Node.js (v24), Express 5, CORS, REST API
- **Database:** SQLite (`node:sqlite` built-in relational database stored at `server/data/ecommerce.db` with foreign keys, transactions, and automatic seeding)
- **Testing:** Vitest, React Testing Library, jsdom

## Features

- Product catalog served from SQLite via REST API with filtering (category, search, max base price, wishlist) and sorting
- Product detail configurator with color finishes, editions, and product-level add-ons
- Persistent shopping bag with quantity controls, promo code validation, global add-ons, shipping tiers, and tax calculation
- Persistent wishlist synced to SQLite (`wishlist_items` table)
- Server-side order checkout (`POST /api/orders`):
  - Recalculates all prices, promo discounts, shipping costs, and taxes on the server from database records
  - Validates inventory and decrements product `stock_count` atomically inside a SQLite transaction
  - Never stores full card numbers or CVCs (only `card_last4` is persisted)
  - Simulated payment confirmation with persistent order receipts

## Database Schema (`server/db.js`)

| Table | Purpose |
|---|---|
| `products` | Product catalog, pricing, stock count, specs, colors, editions, add-ons |
| `promo_codes` | Active discount codes (`NORD15`, `STUDIO25`, `FREESHIP`) |
| `shipping_methods` | Delivery tiers, ETAs, pricing, and free-shipping thresholds |
| `global_addons` | Order-level add-ons (gift wrap, protection plan) |
| `orders` | Persisted customer orders and server-calculated totals |
| `order_items` | Line items linked to `orders` and `products` via foreign keys |
| `wishlist_items` | Saved product IDs linked to `products` |

## REST API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Backend and SQLite database status & record counts |
| `GET` | `/api/catalog-meta` | Categories, shipping methods, global add-ons, promo codes |
| `GET` | `/api/products` | List products (supports `category`, `search`, `maxPrice`, `sort`) |
| `GET` | `/api/products/:id` | Get a single product by ID |
| `GET` | `/api/wishlist` | List saved wishlist product IDs |
| `POST` | `/api/wishlist/:productId` | Toggle a product in the wishlist |
| `POST` | `/api/promo/validate` | Validate a promo code against a subtotal |
| `GET` | `/api/orders` | List recent orders (newest first) |
| `GET` | `/api/orders/:orderNumber` | Get a specific order receipt |
| `POST` | `/api/orders` | Create a new order inside a database transaction |

## Getting Started

### Prerequisites

- **Node.js 24+** (uses built-in `node:sqlite`, so no external MongoDB/MySQL installation is required)

### Install & Run

```bash
npm install
npm run dev
```

This starts both servers concurrently:
- **Frontend (Vite):** http://localhost:5173 (proxies `/api` requests to port `5000`)
- **Backend (Express API):** http://localhost:5000

On Windows, you can also double-click `OPEN-WEBSITE.bat`.

### Other Commands

```bash
npm run server   # Run only the Express API server
npm run client   # Run only the Vite dev server
npm run build    # Build production frontend into dist/
npm start        # Run Express server (serves dist/ if built)
npm test         # Run frontend + backend API integration tests
```

## Notes

- Payment processing is **simulated** for demo purposes. No real charges are made.
- `server/data/*.db` runtime database files are git-ignored and auto-created/seeded on startup.
