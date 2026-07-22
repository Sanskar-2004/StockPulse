# 📈 StockPulse — MERN Real-Time Stock Trading Platform

**StockPulse** is a full-stack, production-ready, real-time simulated stock trading & portfolio management platform built using the **MERN Stack** (MongoDB, Express.js, React 19, Node.js) and **Socket.io**.

It replicates the functionality of modern fintech trading platforms (such as Zerodha, Groww, or Robinhood) with real-time price fluctuation simulation, interactive charting, instant buy/sell trade execution, dynamic portfolio analytics, watchlists, socket-driven notifications, an administrative management panel, and dark/light theme options.

---

## 🛠️ Technology Stack

### **Frontend (Client)**
* **Core Framework:** React 19 (Vite 8 Build Tool)
* **Language:** JavaScript (ES6+)
* **Styling:** Vanilla CSS3 using custom CSS variables (Design System with Dark & Light theme tokens, glassmorphism, custom scrollbars, and fluid responsive layouts)
* **State Management:** Redux Toolkit (`@reduxjs/toolkit`, `react-redux`)
  * `authSlice` — User session, tokens, and wallet balance
  * `stocksSlice` — Live market catalog & memoized selectors (`createSelector`)
  * `portfolioSlice` — Holdings, total investment, P&L, order history
  * `watchlistSlice` — Watched stock symbols list
  * `notificationsSlice` — Real-time notification updates & unread badge counters
  * `uiSlice` — Theme toggle (Dark/Light) and responsive sidebar controls
* **Real-Time Communication:** `socket.io-client` v4 (subscribes to global price updates and private user rooms)
* **Routing & Guards:** `react-router-dom` v7 (`PrivateRoute`, `PublicRoute`, `AdminRoute`)
* **Data Visualization & Charts:** `recharts` v3 (Interactive Area Charts with linear gradients, custom HTML/CSS tooltips, and Donut asset allocation breakdown)
* **Icons & Micro-animations:** `lucide-react`, `framer-motion`
* **Toasts & Feedback:** `react-hot-toast`
* **HTTP Client:** `axios` (configured with request/response interceptors for Bearer JWT injection & automatic token refresh handling)

### **Backend (Server)**
* **Runtime & Framework:** Node.js (v18+) with Express.js (v5) CommonJS architecture
* **Database & ODM:** MongoDB with Mongoose ODM (v9)
  * Dual DB fallback engine: Automatically connects to local MongoDB / MongoDB Atlas, or seamlessly initializes an in-memory database (`mongodb-memory-server`) if no local database service is running.
* **Real-Time WebSockets:** `socket.io` v4 attached to Node HTTP server with room-based event dispatching
* **Authentication & Security:**
  * JSON Web Tokens (`jsonwebtoken`) with dual-token strategy (short-lived Access Tokens + HTTP-Only Cookie Refresh Tokens with rotation)
  * `bcryptjs` for salted password hashing
  * `helmet` for HTTP security headers
  * `cors` for cross-origin resource sharing control
  * `express-rate-limit` for DDoS & API rate limit protection
* **Data Validation & Middleware:** `express-validator`, custom async error handlers
* **Logging & Monitoring:** `morgan` HTTP logger

---

## 🚀 Complete Feature Set

### 1. 🔐 Authentication & Session Security
* **User Registration & Login:** Form validation with error feedback.
* **Token Rotation Mechanism:** Secure access token generation with refresh token validation stored in HTTP-Only cookies.
* **Role-Based Access Control (RBAC):** Differentiates between standard `user` roles and `admin` roles.
* **Route Guards:** Prevents unauthenticated users from accessing trading views and restricts `/admin` to administrators only.

### 2. ⚡ Real-Time Stock Price Simulation Engine
* **Automated Price Fluctuation:** Background simulation engine (`stockSimulator.js`) running a random-walk algorithm every 2 seconds across 31 initial seeded stocks.
* **Live Session Metrics:** Recalculates high/low bounds, net price change, percentage change, and trading volume dynamically.
* **WebSocket Broadcasting:** Emits `price:update` events to all connected clients without page refreshes.
* **Master Admin Control:** Ability to start or pause the price broadcast loop on demand.

### 3. 📊 Interactive Charts & Stock Detail Pages (`/stocks/:symbol`)
* **Historical Trajectory Charts:** Recharts Area Chart featuring smooth linear gradients (green for gainers, red/amber for losers).
* **Multiple Timeframes:** `1D`, `1W`, `1M`, `1Y`, and `5Y` timeframes generated via a deterministic, seeded random-walk endpoint (`GET /api/stocks/:symbol/history`).
* **Live Streaming Slices:** In `1D` mode, live socket ticks automatically append to the end of the chart array in real time.
* **Market Fundamentals:** Displays Open, High, Low, Previous Close, Trading Volume, and Market Capitalization.
* **Instant Action Modals:** One-click Buy/Sell order modal triggers directly on the chart view.

### 4. 🧭 Stock Discovery & Markets Page (`/stocks`)
* **Discovery Tabs:** Quick filters for **All Stocks**, **Top Gainers**, **Top Losers**, and **Most Active**.
* **Search & Filters:** Search by ticker symbol or company name with real-time sector dropdown filtering.
* **Sortable Headers:** Sort list by Symbol, Current Price, Change %, or Volume.
* **Pagination Bar:** Sliced table view (8 stocks per page) with page jump controls.
* **Inline Watch Toggle:** Clickable Star icon in every table row to add/remove assets from watchlist.

### 5. 💼 Portfolio Management & Trade Execution Engine (`/portfolio`)
* **Instant Execution:** Buy and Sell limit orders executed against live simulated market prices.
* **Wallet Validation:** Automatic balance verification before trade placement to prevent overdrafts.
* **Holding Averages:** Weighted average buy price calculation on multiple buys of the same asset.
* **Real-time P&L Tracking:** Calculates Unrealized P&L (based on current price vs buy average) and Realized P&L (credited upon selling).
* **Visual Analytics:**
  * Donut Asset Allocation Chart showing percentage holdings per symbol.
  * 30-Day Portfolio Value Trajectory Area Chart.
* **Order History Logs:** Comprehensive list of executed orders with type tags (`BUY`/`SELL`), price, quantity, timestamp, and status.

### 6. ⭐ Watchlist (`/watchlist`) & 🔔 Real-Time Notifications (`/notifications`)
* **Watchlist Cards Grid:** Responsive grid of watched stocks showing live updating prices and quick trade triggers.
* **Sliding Stock Search Drawer:** Easily search and add stocks to watchlist from any screen.
* **Private User Socket Rooms:** Sockets join `user:userId` rooms to receive targeted notifications (`notification:new`).
* **Automated Order Alerts:** Executing a Buy or Sell order automatically generates a persistent notification record and pops up a live toast alert.
* **Notification Center:** Read/Unread status indicators, category badges (`TRADE`, `PRICE_ALERT`, `WATCHLIST`, `SYSTEM`), Mark Read, Mark All Read, and Delete functions.

### 7. 🛡️ Admin Management Dashboard (`/admin`)
* **Platform Analytics:** Displays total registered users, total executed orders, total catalog assets, and active database mode (Memory vs Atlas/Local).
* **Simulator Engine Control Switch:** Start or Stop the global Socket.io pricing broadcast loop with visual indicator status.
* **Full Stock Catalog CRUD:**
  * Create custom stocks with Symbol, Company Name, Sector, Industry, Initial Price, and Market Cap.
  * Edit existing stock parameters.
  * Delete stocks from catalog (cascades cleanly).

### 8. 👤 User Profile & Settings (`/profile`, `/settings`)
* **Profile Management:** Edit name and email address with instant Redux state updates.
* **Security Panel:** Change password with current password verification.
* **Sandbox Wallet Top-Up:** Credit simulated cash to wallet with preset shortcuts (`+₹10,000`, `+₹50,000`, `+₹1,00,000`).
* **Theme Controls:** Dark Mode and Light Mode toggle synced across the entire application with CSS variables.
* **Sandbox Reset Utility:** Danger Zone button to wipe holdings, clear order logs, and restore wallet balance back to default ₹1,00,000.00.

---

## 📁 Directory Structure Overview

```
real time trading platform/
├── client/                     # Frontend React Application
│   ├── public/                 # Static public assets
│   ├── src/
│   │   ├── components/         # Reusable UI Components
│   │   │   ├── layout/         # Sidebar, Navbar, DashboardLayout
│   │   │   └── trade/          # TradeModal (Buy/Sell modal)
│   │   ├── layouts/            # Layout wrappers
│   │   ├── pages/              # Views & Pages
│   │   │   ├── admin/          # AdminDashboardPage.jsx
│   │   │   ├── auth/           # LoginPage.jsx, RegisterPage.jsx
│   │   │   ├── dashboard/      # DashboardPage.jsx
│   │   │   ├── markets/        # MarketsPage.jsx
│   │   │   ├── notifications/  # NotificationsPage.jsx
│   │   │   ├── portfolio/      # PortfolioPage.jsx
│   │   │   ├── profile/        # ProfilePage.jsx
│   │   │   ├── settings/       # SettingsPage.jsx
│   │   │   ├── stocks/         # StockDetailPage.jsx
│   │   │   └── watchlist/      # WatchlistPage.jsx
│   │   ├── redux/              # Redux Store & Slices
│   │   │   ├── slices/         # authSlice, stocksSlice, portfolioSlice, etc.
│   │   │   └── store.js        # Centralized Redux store setup
│   │   ├── router/             # Protected, Public & Admin Route guards
│   │   ├── services/           # Axios API instances & Socket.io service
│   │   │   ├── api.js          # Axios client with interceptors
│   │   │   ├── socketService.js# Socket.io connection & event subscribers
│   │   │   ├── authService.js
│   │   │   ├── stocksService.js
│   │   │   ├── tradeService.js
│   │   │   ├── watchlistService.js
│   │   │   └── adminService.js
│   │   ├── App.jsx             # Main Application Component & Routing
│   │   ├── index.css           # Global Design System (CSS Variables & Themes)
│   │   └── main.jsx            # React Entry Point
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
└── server/                     # Backend Node.js / Express Server
    ├── config/                 # Database configuration (db.js)
    ├── controllers/            # Request handlers
    │   ├── adminController.js
    │   ├── authController.js
    │   ├── notificationController.js
    │   ├── stockController.js
    │   ├── tradeController.js
    │   └── watchlistController.js
    ├── middleware/             # Auth, error, rate-limiting & validator middlewares
    ├── models/                 # Mongoose Data Schemas
    │   ├── Notification.js
    │   ├── Order.js
    │   ├── Portfolio.js
    │   ├── Stock.js
    │   ├── User.js
    │   └── Watchlist.js
    ├── routes/                 # API Endpoint Routing Definitions
    ├── services/               # Stock price simulator engine (stockSimulator.js)
    ├── utils/                  # API response helpers, JWT generators & seeders
    ├── package.json
    └── server.js               # Express Server & Socket.io entry point
```

---

## 📡 Key API Routes & WebSockets Summary

### **REST API Endpoints**

| Category | Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- | :--- |
| **Auth** | `POST` | `/api/auth/register` | Public | Register new user account |
| **Auth** | `POST` | `/api/auth/login` | Public | Authenticate user & issue tokens |
| **Auth** | `POST` | `/api/auth/refresh` | Public | Rotate refresh token & issue access token |
| **Auth** | `POST` | `/api/auth/logout` | Private | Revoke refresh token & clear cookies |
| **Auth** | `GET` | `/api/auth/profile` | Private | Get profile details |
| **Auth** | `PUT` | `/api/auth/profile` | Private | Update user name / email |
| **Auth** | `PUT` | `/api/auth/change-password` | Private | Change password |
| **Stocks** | `GET` | `/api/stocks` | Private | Get paginated stock list with search & sector filter |
| **Stocks** | `GET` | `/api/stocks/gainers` | Private | Get top gainers |
| **Stocks** | `GET` | `/api/stocks/losers` | Private | Get top losers |
| **Stocks** | `GET` | `/api/stocks/trending` | Private | Get most active stocks |
| **Stocks** | `GET` | `/api/stocks/:symbol` | Private | Get single stock details |
| **Stocks** | `GET` | `/api/stocks/:symbol/history` | Private | Get seeded historical trajectory points for charts |
| **Trade** | `POST` | `/api/trade/buy` | Private | Execute Buy order |
| **Trade** | `POST` | `/api/trade/sell` | Private | Execute Sell order |
| **Trade** | `GET` | `/api/trade/portfolio` | Private | Get user holdings and P&L metrics |
| **Trade** | `GET` | `/api/trade/orders` | Private | Get order history log |
| **Trade** | `POST` | `/api/trade/topup` | Private | Deposit mock funds to wallet |
| **Trade** | `POST` | `/api/trade/reset` | Private | Wipe portfolio & reset wallet balance |
| **Watchlist**| `GET` | `/api/watchlist` | Private | Get user watchlist |
| **Watchlist**| `POST` | `/api/watchlist/add` | Private | Add stock to watchlist |
| **Watchlist**| `DELETE`| `/api/watchlist/remove/:symbol`| Private | Remove stock from watchlist |
| **Notifs** | `GET` | `/api/notifications` | Private | Get user notifications |
| **Notifs** | `PUT` | `/api/notifications/:id/read` | Private | Mark notification as read |
| **Notifs** | `PUT` | `/api/notifications/read-all` | Private | Mark all notifications as read |
| **Notifs** | `DELETE`| `/api/notifications/:id` | Private | Delete notification |
| **Admin** | `GET` | `/api/admin/stats` | Admin | Get platform system stats |
| **Admin** | `POST` | `/api/admin/simulation/toggle` | Admin | Toggle price simulation loop |
| **Admin** | `POST` | `/api/admin/stocks` | Admin | Create custom stock in catalog |
| **Admin** | `PUT` | `/api/admin/stocks/:id` | Admin | Update stock parameters |
| **Admin** | `DELETE`| `/api/admin/stocks/:id` | Admin | Delete stock from catalog |

### **WebSocket Events (Socket.io)**

| Event Name | Direction | Payload Description |
| :--- | :--- | :--- |
| `join:user` | Client $\rightarrow$ Server | Joins private user socket room (`user:userId`) |
| `price:update` | Server $\rightarrow$ Client | Broadcasts array of updated stock prices every 2 seconds |
| `trade:executed` | Server $\rightarrow$ Client (Room) | Direct notification packet emitted upon buy/sell execution |
| `notification:new` | Server $\rightarrow$ Client (Room) | Emits real-time notification object for dynamic toast/badge updates |

---

## ⚡ Quick Start Guide

### **Prerequisites**
* Node.js (v18.0.0 or higher)
* npm (v9.0.0 or higher)

### **1. Environment Configuration**
Create a `.env` file in the `server` directory:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/stock_trading_db
JWT_SECRET=stockpulse_super_secret_jwt_key_2026
JWT_REFRESH_SECRET=stockpulse_super_secret_refresh_key_2026
NODE_ENV=development
CLIENT_URL=http://localhost:5173
RATE_LIMIT_MAX=10000
```

### **2. Running the Application**

#### **Start Backend Server:**
```bash
cd server
npm install
npm run dev
```
*(The server automatically seeds 31 stocks and demo users on initial startup. If local MongoDB is unavailable, it automatically initializes an in-memory database fallback.)*

#### **Start Frontend Client:**
Open a second terminal window:
```bash
cd client
npm install
npm run dev
```

Open your browser and navigate to **`http://localhost:5173`**.

---

## 🔑 Demo Account Credentials

You can use the seeded demo accounts to log in immediately:

* **Regular Trader Account:**
  * **Email:** `john@example.com`
  * **Password:** `password123`
  * **Starting Wallet:** ₹1,00,000.00
* **Admin Account:**
  * **Email:** `admin@example.com`
  * **Password:** `admin123`
  * **Role:** `admin` (Access to `/admin` panel)
