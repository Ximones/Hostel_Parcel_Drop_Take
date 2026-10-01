# 📦 Hostel Parcel Management System (Smart Drop & Collect)

A modern, high-throughput campus dormitory and hostel reception desk parcel management web application. Designed for receptionists, counter staff, and student residents to streamline package intake, shelf slot allocation, multi-channel dispatch notifications, and secure, frictionless handover using 4-digit PINs and mobile QR pickup passes.

---

## 📑 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [System Architecture](#-system-architecture)
- [Technology Stack](#-technology-stack)
- [Repository Structure](#-repository-structure)
- [Prerequisites](#-prerequisites)
- [Quick Start Guide](#-quick-start-guide)
- [Available Scripts](#-available-scripts)
- [Hardware & Scanner Support](#-hardware--scanner-support)
- [REST API Endpoints](#-rest-api-endpoints)
- [Automated Testing](#-automated-testing)
- [Database Schema](#-database-schema)
- [Troubleshooting & FAQ](#-troubleshooting--faq)

---

## 🌟 Overview

Hostel reception desks handle hundreds of incoming deliveries daily from major logistics couriers. Traditional manual paper logbooks and messaging apps result in package clutter, misplaced items, long student queues, and delivery disputes.

The **Hostel Parcel Management System** automates the entire parcel lifecycle:
1. **Intake**: Fast parcel scanning via USB barcode gun or webcam, student autocomplete, and automatic shelf/bin slot allocation.
2. **Notification**: Automated dispatch of pickup alerts across Telegram, Email, and SMS with a dedicated digital pickup pass link.
3. **Storage & Tracking**: Visual shelf slot map with real-time occupancy and overdue alerts for packages waiting over 3 days (72 hours).
4. **Handover**: Swift collection verification using either a 4-digit numeric PIN or mobile QR pass, auto-releasing shelf space instantly.

---

## ✨ Key Features

### 1. 📥 High-Speed Parcel Intake
- **Dual Scanning Modes**:
  - **Hardware USB/Bluetooth Barcode Scanner**: Built-in keyboard wedge listener detecting hardware scanner burst cadence (<50ms inter-key delay).
  - **Integrated Camera Scanner**: Real-time webcam barcode & QR code scanning powered by `html5-qrcode`.
- **Student Smart Search**: Real-time fuzzy autocomplete searching by student name, room number, or phone number.
- **Smart Shelf Slot Assignment**: Automatically recommends the next available slot or allows manual placement across Zone A/B shelves, Zone C bins, or Zone D oversized racks.
- **Audio Feedback**: Synthesized Web Audio API sound cues for successful scans and submission alerts.

### 2. ⚡ Fast Handover Desk
- **Frictionless Verification**: Desk staff can verify recipient identity within seconds using:
  - 4-digit secret PIN, or
  - Student Mobile QR pickup pass token (`PKP-...`), or
  - Tracking number lookup.
- **Visual Safety Check**: Displays recipient name, room number, courier name, and exact shelf location.
- **Instant Slot Release**: Automatically frees up the shelf slot upon collection confirmation and triggers celebratory UI confetti.

### 3. 📱 Resident Digital Pickup Pass
- **Mobile-Optimized Web Pass**: Direct resident link (`/pass/:token`) showing:
  - High-contrast dynamic QR Code.
  - Large-format 4-digit PIN badge.
  - Assigned Shelf/Bin location badge (e.g. `SHELF-A03`).
  - Courier, tracking number, intake timestamp, and hostel pickup rules.

### 4. 🗺️ Visual Shelf & Bin Slot Manager
- **Interactive Floor Map**: Live grid breakdown of physical storage:
  - **Zone A & B**: Standard parcel shelves (e.g. `SHELF-A01` to `SHELF-B12`).
  - **Zone C**: Small envelope & parcel bins (`BIN-C01` to `BIN-C08`).
  - **Zone D**: Oversized racks for bulky deliveries (`RACK-D01` to `RACK-D04`).
- **Live Occupancy Telemetry**: Dynamic occupancy percentages, available slot indicators, and overdue slot warnings.

### 5. 📋 Active Inventory & Overdue Nudge System
- **Real-Time Parcel Queue**: Search and filter by courier (Shopee Express, J&T, Pos Laju, Ninja Van, DHL, etc.), room number, or status.
- **Overdue Detection**: Automatic tracking for packages exceeding 72 hours with prominent warning badges.
- **One-Click Nudge**: Resend pickup reminders individually or trigger "Bulk Remind All Overdue" with one click.

### 6. 👥 Resident Directory & CSV Bulk Import
- Comprehensive resident database storing full name, room number, phone number, email, and Telegram chat handle.
- View active parcels held per resident.
- Full CSV bulk import support for semester resident onboarding.

### 7. 🔔 Multi-Channel Notification Simulator
- Live telemetry log simulating outbound alerts across **Telegram Bot**, **Email**, and **SMS**.
- Direct preview of the exact notification messages received by students.

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    subgraph Reception Desk UI [Frontend: React 19 + Vite]
        A[Intake Module] -->|Scan Barcode / Select Resident| B[API Client]
        C[Handover Desk Modal] -->|Verify 4-digit PIN or QR| B
        D[Shelf Slot Grid] -->|Inspect & Filter Shelves| B
        E[Inventory Table] -->|Filter Parcels & Nudge Overdue| B
        F[Resident Pickup Pass] -->|Direct Mobile View| B
    end

    subgraph Backend Server [Express + Node.js 22+]
        B <-->|REST API JSON| G[Express Router]
        G --> H[Parcels Router]
        G --> I[Residents Router]
        G --> J[Slots Router]
        G --> K[Notifications Router]
        G --> L[Stats Router]
        
        H --> M[PinService]
        H --> N[SlotService]
        H --> O[NotificationService]
    end

    subgraph Database Layer [SQLite Engine]
        P[(hostel_parcels.db)]
        P ---|PRAGMA journal_mode = WAL| Q[node:sqlite DatabaseSync]
        M & N & O & H & I & J & K & L --> Q
    end
```

---

## 💻 Technology Stack

### Frontend
- **Framework**: [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- **Bundler & Dev Server**: [Vite 8](https://vite.dev/) with integrated `/api` reverse proxy
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Camera Scanning**: [html5-qrcode](https://github.com/mebjas/html5-qrcode)
- **Delight Effects**: [canvas-confetti](https://www.npmjs.com/package/canvas-confetti)
- **Audio Synthesizer**: Web Audio API (zero external audio asset dependencies)

### Backend
- **Runtime**: [Node.js](https://nodejs.org/) (v22.x+ recommended for native `node:sqlite`)
- **Web Framework**: [Express 4](https://expressjs.com/)
- **Database Engine**: Built-in Node SQLite (`node:sqlite` / `DatabaseSync`) with Write-Ahead Logging (WAL) and foreign keys enabled
- **Execution & Hot Reloading**: [tsx](https://github.com/privatenumber/tsx)
- **Testing**: Native automated assertions with concurrency & wedge timing tests

---

## 📁 Repository Structure

```
Hostel_Parcel_Drop_Take/
├── client/                          # React + TypeScript + Vite Frontend
│   ├── src/
│   │   ├── components/              # UI feature components
│   │   │   ├── BarcodeScannerModal.tsx      # Integrated camera barcode & QR scanner
│   │   │   ├── HandoverModal.tsx            # Fast Handover counter verification modal
│   │   │   ├── IntakeModule.tsx             # Parcel intake form with wedge scanner support
│   │   │   ├── InventoryTable.tsx           # Searchable parcel queue & overdue actions
│   │   │   ├── Navbar.tsx                   # Top navigation with live count badges
│   │   │   ├── NotificationSimulator.tsx    # Telegram/Email/SMS message feed
│   │   │   ├── QRCodeDisplay.tsx            # SVG QR code generator component
│   │   │   ├── ResidentDirectory.tsx        # Resident list & CSV bulk import modal
│   │   │   ├── ResidentPickupPassModal.tsx  # Mobile digital pickup pass preview
│   │   │   ├── ShelfSlotManager.tsx         # Visual floor grid for shelves and bins
│   │   │   └── StatsCards.tsx               # Top counter metric cards
│   │   ├── hooks/
│   │   │   └── useBarcodeWedge.ts           # Hardware USB barcode gun keyboard-wedge listener
│   │   ├── services/
│   │   │   └── api.ts                       # Frontend API client
│   │   ├── utils/
│   │   │   └── soundEffects.ts              # Web Audio synthesizer (success/warning/error)
│   │   ├── App.tsx                          # Root application container & routing
│   │   ├── main.tsx                         # Client DOM mount
│   │   └── types/                           # TypeScript interfaces & types
│   ├── package.json
│   └── vite.config.ts                       # Vite configuration with backend proxy
├── server/                          # Express + SQLite Backend
│   ├── src/
│   │   ├── db/
│   │   │   ├── database.ts                  # node:sqlite connection with WAL mode & dbHelper
│   │   │   ├── schema.sql                   # SQL table schemas, relations, and indexes
│   │   │   └── seed.ts                      # Mock database seeder (residents, slots, parcels)
│   │   ├── routes/
│   │   │   ├── notifications.ts             # Notification history & channels
│   │   │   ├── parcels.ts                   # Intake, verify, handover, and pass endpoints
│   │   │   ├── residents.ts                 # Resident CRUD & CSV bulk importer
│   │   │   ├── slots.ts                     # Shelf slot management & availability
│   │   │   └── stats.ts                     # Dashboard summary metrics
│   │   ├── services/
│   │   │   ├── notificationService.ts       # Multi-channel notification dispatcher
│   │   │   ├── pinService.ts                # Cryptographic 4-digit PIN generator & collision guard
│   │   │   └── slotService.ts               # Concurrency-safe slot allocator & release logic
│   │   ├── tests/
│   │   │   ├── barcode.test.ts              # Barcode scanner wedge cadence testing
│   │   │   ├── pin.test.ts                  # PIN generation & uniqueness validation
│   │   │   ├── slotConcurrency.test.ts      # Concurrent slot reservation tests
│   │   │   └── runAllTests.ts               # Test suite runner
│   │   └── server.ts                        # Express server entry point
│   ├── hostel_parcels.db                    # SQLite database file (WAL mode)
│   ├── package.json
│   └── tsconfig.json
├── dev.js                           # Dual concurrent runner for client and server
├── package.json                     # Root orchestrator package.json
└── README.md                        # Documentation
```

---

## ⚙️ Prerequisites

- **Node.js**: `v22.0.0` or higher (Required for built-in `node:sqlite`).
- **npm**: `v10.0.0` or higher.
- *(Optional)* Hardware USB or Bluetooth Barcode Scanner set to **Keyboard Wedge Mode** (emulates standard keyboard input).
- *(Optional)* Webcam or mobile camera for in-browser barcode scanning.

---

## 🚀 Quick Start Guide

### 1. Clone the Repository
```bash
git clone https://github.com/Ximones/Hostel_Parcel_Drop_Take.git
cd Hostel_Parcel_Drop_Take
```

### 2. Install Dependencies
Install dependencies for both root, server, and client:
```bash
# Install root dependencies
npm install

# Install server dependencies
cd server && npm install && cd ..

# Install client dependencies
cd client && npm install && cd ..
```

### 3. Seed Demo Data
Pre-populate the database with hostel residents, shelf slots (Zones A to D), and sample parcels:
```bash
npm run seed
```

### 4. Run Development Servers
Start both backend and frontend concurrently with a single command:
```bash
npm run dev
```

The terminal will launch:
- 🚀 **Backend API**: [http://localhost:3001](http://localhost:3001)
- 💻 **Frontend Application**: [http://localhost:3000](http://localhost:3000)

---

## 📜 Available Scripts

Run these scripts from the repository root:

| Command | Description |
|---|---|
| `npm run dev` | Starts both the Express API and Vite React client concurrently. |
| `npm run dev:server` | Starts only the backend Express server with `tsx watch` hot-reloading. |
| `npm run dev:client` | Starts only the Vite frontend development server. |
| `npm run build:client` | Compiles and builds the production bundle for the client in `client/dist`. |
| `npm run seed` | Seeds initial residents, shelf slots, and sample parcels into SQLite. |
| `npm test` | Runs the automated backend test suite (PIN, wedge scanner, concurrency). |

---

## 🔫 Hardware & Scanner Support

The application is engineered out-of-the-box for counter desk hardware:

### 1. USB / Bluetooth Barcode Scanners (Keyboard Wedge)
- Most counter scanners (Honeywell, Zebra, Netum, Eyoyo, Datalogic) send scanned characters as rapid keyboard events followed by an `Enter` key.
- The `useBarcodeWedge` hook automatically differentiates between human typing and hardware scans by measuring the inter-keystroke timing (<50ms).
- When a barcode is scanned anywhere in the app:
  - If it is a parcel tracking number (e.g. `SPXMY...`, `JNTMY...`), it auto-populates the tracking input and triggers an audio beep.
  - If it is a pickup QR token (`PKP-...`) or a 4-digit PIN, it instantly opens the **Fast Handover Modal** for verification.

### 2. Integrated Camera Scanner
- Click the **"Scan with Camera"** button on the intake or handover forms.
- Grant camera permissions in your browser.
- Supports 1D barcodes (Code 128, EAN-13, UPC) and 2D QR codes with visual reticle overlay.

---

## 🔌 REST API Endpoints

### Health Check
- `GET /api/health` — Returns server health status and timestamp.

### Dashboard Stats
- `GET /api/stats` — Returns count of pending parcels, overdue count, collected today, active residents, slot occupancy rates, and courier breakdown.

### Parcels API
- `GET /api/parcels/active?courier=&room=&search=` — Returns all parcels with status `pending_pickup` or `overdue`.
- `GET /api/parcels?status=&courier=&search=&limit=` — Returns all parcels (including history).
- `POST /api/parcels/intake` — Registers a new parcel, allocates shelf slot, generates 4-digit PIN & QR token, and dispatches simulated notifications.
- `POST /api/parcels/verify` — Verifies recipient credentials using `pin`, `qr_token`, or `tracking_number`.
- `POST /api/parcels/handover` — Finalizes package pickup, logs handover staff, marks parcel `collected`, and frees shelf slot.
- `GET /api/parcels/:token/pass` — Returns the digital pickup pass data for a resident's mobile pass.
- `POST /api/parcels/:id/remind` — Sends a pickup reminder for a specific parcel.
- `POST /api/parcels/bulk-remind` — Dispatches reminders to all residents with overdue packages (>3 days).

### Residents API
- `GET /api/residents?search=&status=` — Lists active residents with current parcel counts.
- `POST /api/residents` — Registers a new resident.
- `PUT /api/residents/:id` — Updates resident details.
- `POST /api/residents/bulk-import` — Imports residents from CSV string payload.

### Shelf Slots API
- `GET /api/slots?zone=&occupied=` — Lists all slots and occupancy statistics.
- `GET /api/slots/next-available` — Recommends the next unoccupied shelf or bin slot.
- `POST /api/slots` — Creates a new shelf or bin location.

### Notifications API
- `GET /api/notifications?limit=50` — Retrieves the latest dispatched simulated notification logs.

---

## 🧪 Automated Testing

The project includes unit and integration tests verifying core business logic without external mocking dependencies:

```bash
npm test
```

### Test Coverage Highlights:
1. **PIN Generation & Collision Resistance** ([pin.test.ts](file:///c:/Users/User/Documents/GitHub/Hostel_Parcel_Drop_Take/server/src/tests/pin.test.ts)):
   - Verifies 4-digit numeric range (1000–9999).
   - Simulates high-density generations ensuring existing active occupied PINs are never duplicated.
2. **Barcode Scanner Keyboard-Wedge Handling** ([barcode.test.ts](file:///c:/Users/User/Documents/GitHub/Hostel_Parcel_Drop_Take/server/src/tests/barcode.test.ts)):
   - Validates rapid 10ms burst detection for physical scanners.
   - Ensures slow manual typing is not falsely intercepted as a hardware barcode scan.
3. **Slot Reservation & Release Concurrency** ([slotConcurrency.test.ts](file:///c:/Users/User/Documents/GitHub/Hostel_Parcel_Drop_Take/server/src/tests/slotConcurrency.test.ts)):
   - Verifies transaction-level locking preventing two concurrent intakes from booking the same physical slot.
   - Tests slot state transitions from unoccupied (0) to occupied (1) and back upon handover.

---

## 🗄️ Database Schema

The database utilizes SQLite with Write-Ahead Logging (`PRAGMA journal_mode = WAL;`) and strict Foreign Key constraints:

- **`residents`**:
  - `id` (UUID PK), `full_name`, `room_number`, `phone_number`, `email` (UNIQUE), `telegram_chat_id`, `status`, `created_at`.
- **`parcel_slots`**:
  - `id` (UUID PK), `slot_code` (UNIQUE), `zone` (`Zone A`, `Zone B`, `Zone C`, `Zone D`), `location_type` (`Shelf`, `Bin`, `Oversized Rack`), `is_occupied` (0 or 1), `created_at`.
- **`parcels`**:
  - `id` (UUID PK), `tracking_number`, `courier_name`, `resident_id` (FK), `slot_id` (FK), `pickup_pin` (4-digit string), `pickup_qr_token` (UNIQUE string), `status` (`pending_pickup`, `collected`, `overdue`, `returned`), `received_at`, `collected_at`, `collected_by_name`, `staff_intake_user_id`, `staff_handover_user_id`, `notes`.
- **`notification_logs`**:
  - `id` (UUID PK), `parcel_id` (FK), `resident_id` (FK), `channel` (`telegram`, `email`, `sms`), `recipient`, `title`, `message`, `status`, `created_at`.

---

## ❓ Troubleshooting & FAQ

### 1. `node:sqlite` module not found error
- **Cause**: Node.js version is below 22.0.0.
- **Solution**: Upgrade Node.js to version `22.x` or higher using [nvm](https://github.com/nvm-sh/nvm) or download the latest LTS from [nodejs.org](https://nodejs.org).

### 2. Barcode scanner does not register automatically
- Ensure your physical barcode gun is configured with the standard **"CR" (Carriage Return / Enter)** suffix enabled in the scanner's user manual barcode setup.
- Verify the scanner is recognized by your operating system as an HID Keyboard device.

### 3. Camera scanner fails to open
- Ensure your browser has camera access permissions enabled for `http://localhost:3000`.
- If testing on mobile or another local device on the LAN, ensure the connection uses HTTPS or `localhost` to satisfy browser MediaDevices security policies.

---

## 📄 License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.
