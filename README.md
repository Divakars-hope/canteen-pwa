# CampusBite — Central College Canteen Ordering PWA

A complete, functional Progressive Web Application (PWA) prototype for college canteen food & snacks ordering, built with **React 18**, **TypeScript**, **Vite**, **Tailwind CSS**, and **Lucide Icons**.

## Quick Start

```bash
npm install
npm run dev
```

Open the local URL shown in your terminal (e.g. `http://localhost:5173`).

To build for production and test the Service Worker + PWA installation:

```bash
npm run build
npm run preview
```

## Demo Credentials

### Student Portal
- **Email:** `student@campus.edu` (or Roll No: `23CSE042`)
- **Password:** `student123`

### Canteen Staff / Admin Dashboard
- **Email:** `canteen@campus.edu` (or Staff ID: `STAFF-001`)
- **Password:** `admin123`

> **Tip:** Open the app in two side-by-side browser tabs — log in as a Student in one tab and Canteen Admin in the other. Because state is persisted and synchronized via `localStorage` storage events, placing an order or updating an order status syncs across tabs immediately.

## Key Features Included

- **Role-Based Portals:** Dedicated Student ordering experience and Canteen Staff/Admin operations dashboard.
- **Time-Based Pickup Scheduling Engine:** Configurable operating hours, meal windows (Breakfast, Morning Snacks, Lunch, Evening Snacks), 15/20/30-min pickup slots, slot capacities, preparation buffer, past-slot blocking, and manual staff slot blocking.
- **Simulated Campus Clock:** Switch the demo clock in the top bar (e.g. Breakfast, Lunch Peak, After Hours) to verify scheduling restrictions in real time.
- **Complete Order Lifecycle:** `Pending → Accepted → Preparing → Ready for Pickup → Completed` (plus `Rejected` and `Cancelled`).
- **PWA Installability:** Includes `public/manifest.webmanifest`, `public/sw.js` offline app-shell caching, 192×192 & 512×512 PNG icons, and an in-app **Install App** button listening to `beforeinstallprompt` with a fallback installation guide.

## Security Disclaimer

This is a **frontend-only demonstration prototype** using browser `localStorage` for persistence. It does not implement production authentication, backend authorization, real payment processing, or multi-device cloud synchronization.
