# 🌾 AGRHI - Smart Agricultural Marketplace
**Academic Project Orientation Guide (DA2 Review)**

Welcome to the **AGRHI Platform**, a premium, full-stack agricultural ecosystem designed for direct farmer-to-consumer trade, automated farm advisories, and pro-level data analytics.

---

## 🚀 Quick Start Guide

### 1. Database Setup & Demo Data
Ensure you have MySQL running.
```bash
cd backend
node setup_db.js
```
*This script will initialize all 12 tables, apply 5 automated triggers, and inject **DA2 Demo Data** for a flawless presentation.*

### 2. Demo Credentials
- **Farmer Dashboard**: Use `ravi` / `ravi123` (Pre-loaded with farms and analytics).
- **Customer Dashboard**: Use your own signup or `ravi` (as a customer).

### 2. Start Backend Server
```bash
cd backend
node server.js
```
*Server runs on port 5000. Features MySQL connection pooling and JSON error handling.*

### 3. Start Frontend Dashboard
```bash
cd frontend
npm start
```
*Frontend runs on port 3000. Features a 14-section premium SaaS dashboard.*

---

## 💎 Pro-Level Features to Demo

### 🤖 1. AGRHI AI Assistant (Floating)
- Click the pulsing bot icon in the bottom-right.
- Ask about "Yield", "Soil", or "Orders" to see the rule-based response logic.

### 📈 2. Real-Time Analytics Dashboard
- Go to the **Analytics** tab.
- View spending trends and category breakdowns generated via **SQL Aggregation** (`SUM`, `GROUP BY`).

### 🛒 3. Smart Cart & Bulk Discounts
- Add **5 or more** of any product to your cart.
- Observe the **10% Bulk Discount** automatically applied in the summary card.

### 📦 4. Itemized Order Tracking
- Complete a checkout and go to **My Orders**.
- See the visual stepper (Ordered → Delivered) and itemized persistence in the `ORDER_ITEM` table.

### 🔔 5. Notification Center
- Check the bell icon in the topbar for live status updates, price drops, and low-stock alerts.

### 🔥 6. Database Triggers (The Technical Highlight)
- Placing an order automatically decrements product stock (`trg_update_stock`).
- Low stock levels (< 10) automatically generate alerts in the `NOTIFICATION` table.

---

## 🛠️ Project Structure
- **Backend**: Node.js, Express, MySQL2 (Promises & Pools).
- **Frontend**: React, Recharts (Analytics), Lucide-React (Icons), Vanilla CSS.
- **Database**: 12 Tables, 5 Triggers, 3NF Normalized.

---
**Verified & Oriented for Handoff ✅**
