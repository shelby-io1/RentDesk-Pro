# RentDesk Pro 🏢⚡

**RentDesk Pro** is a high-performance, offline-first Desktop Application for Property & Tenant Management built with **Python FastAPI** and a modern **React / Vite** user interface.

Designed and developed by **Shahid Zahoor Khan** (Instagram: [@shahi.khan.io1](https://instagram.com/shahi.khan.io1)).

---

## 👨‍💻 Developer & Credits

* **Lead Architect & Developer**: **Shahid Zahoor Khan**
* **Instagram**: [@shahi.khan.io1](https://instagram.com/shahi.khan.io1)
* **Application**: RentDesk Pro Management Suite
* **License**: Private & Proprietary Property Management Software

---

## 🛠️ Complete Technology Stack

### **Backend & System Layer**
* **Language & Runtime**: Python 3.10+ / 3.12+
* **Web Framework**: [FastAPI](https://fastapi.tiangolo.com/) (Asynchronous, high-concurrency API layer)
* **ASGI Server**: [Uvicorn](https://www.uvicorn.org/) (Lightning-fast ASGI web server implementation)
* **Database**: Local SQLite3 (`rentdesk_pro.db`) with parameterized thread-safe connection pooling & automatic handle closing
* **Data Validation**: [Pydantic v2](https://docs.pydantic.dev/) for strict payload schema validation
* **Desktop Application Wrapper**: [PyWebView](https://pywebview.flowrl.com/) + Microsoft Edge WebView2 with automatic Chrome `--app` mode fallback

### **Frontend User Interface**
* **Framework & Build Tool**: React 18 + [Vite 5/6](https://vitejs.dev/)
* **Type System**: TypeScript (Strict typing for components, schemas, and state)
* **Styling & Design System**: Tailwind CSS v3 with custom Material 3 / Radix UI inspired color tokens (`--color-surface`, `--color-primary`, etc.)
* **Icons**: [Lucide React](https://lucide.dev/)
* **Document Export & PDF**: `jspdf`, `jspdf-autotable`, `html2canvas`
* **LaTeX / Math Support**: KaTeX

---

## ⚙️ How the Application Works

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                             RENTDESK PRO ARCHITECTURE                       │
└─────────────────────────────────────────────────────────────────────────────┘

 ┌───────────────────────────┐                     ┌───────────────────────────┐
 │   React / Vite Frontend   │                     │   Python FastAPI Backend  │
 │  (Desktop SPA Window GUI) │                     │     (Port 8000 / Uvicorn) │
 └─────────────┬─────────────┘                     └─────────────┬─────────────┘
               │                                                 │
               │ Synchronous XHR Bridge                          │ Parameterized SQL
               │ (pythonBridge.ts)                               │ (database.py)
               ▼                                                 ▼
┌────────────────────────────┐                     ┌───────────────────────────┐
│ POST /api/query            ├────────────────────►│  SQLite Database          │
│ POST /api/update           │  REST Endpoints     │  (rentdesk_pro.db)        │
│ POST /api/save-file        ├────────────────────►│  - properties             │
│ POST /api/open-file        │                     │  - tenants                │
└────────────────────────────┘                     │  - rents / expenses       │
                                                   └───────────────────────────┘
```

### **1. Startup & Application Lifecycle**
When you launch the app via `python run.py` or double-click `run.bat`:
1. **Port Availability Check**: `run.py` checks if port `8000` is already bound.
2. **Backend Spawning**: If inactive, it launches the FastAPI server in a background daemon thread (`uvicorn.run("backend.main:app")`).
3. **Static File Serving**: FastAPI mounts `frontend/dist` as a StaticFiles directory to serve the SPA bundles natively without requiring Node.js at runtime.
4. **Desktop GUI Container**: PyWebView creates a borderless, native desktop window pointing to `http://127.0.0.1:8000?desktop=true`. If PyWebView is unavailable on the OS, it seamlessly falls back to Standalone App Window Mode (`msedge.exe --app=...`).

### **2. Frontend-to-Backend Bridge (`pythonBridge.ts`)**
The frontend communicates with Python via an integrated bridge adapter:
* All database queries execute parameterized SQL statements against `/api/query` and `/api/update`.
* File saves (e.g. document downloads, reports) convert Base64 file payloads and send them to `/api/save-file`, which saves files directly to the user's local `Downloads/` directory.

### **3. Document Management Logic**
* **Images & PDFs**: Users can both **View** (in a full-featured modal with Zoom In/Out & 90° Rotation) and **Download** directly to disk.
* **Non-Viewable Formats** (`.docx`, `.doc`, `.xlsx`, `.zip`): The viewer modal is skipped and files **download directly to the computer** with one click.

### **4. Minimal Floating Splash Screen**
* Features a text-free, floating building skyline logo with a smooth 2.5s vertical floating animation loop (`animate-floating-building`).
* Uses native system fonts to eliminate FOUT (Flash of Unstyled Text) or font weight shifts.

---

## 🚀 Key Features

* **⚡ Ultra-Fast Performance**: Non-blocking Python FastAPI backend delivering database response speeds of `< 5ms`.
* **🔒 100% Offline & Private**: All data is stored locally in an SQLite database ([`rentdesk_pro.db`](file:///c:/Users/Shahid%20Zahoor%20Khan/OneDrive/Documents/RentDesk%20Pro/rentdesk_pro.db)). Zero cloud dependencies or telemetry.
* **📊 Live Dashboard**: Live ticking digital clock, day of week, full date card, and real-time KPI metrics (Occupancy Rate, Revenue, Dues, Expenses).
* **🏢 Property Management**: Full CRUD for residential/commercial properties, total units, monthly rent rates, and deed document attachments.
* **👤 Tenant Directory**: Lease tracking, security deposits, monthly rent due dates, emergency contacts, and ID document uploads.
* **💰 Rent & Expense Tracking**: Payment logs, automated paid/overdue status calculation, and expense category tracking.
* **📈 Reports & Analytics**: Generate printable summary reports, download PDF receipts, and export dataset tables to CSV.
* **⚙️ System Settings**: Configurable currency symbols ($, €, £, PKR, INR, AED, etc.), custom date formats, alert thresholds, and developer info.

---

## 📦 Project Directory Structure

```
RentDesk Pro/
├── backend/                  # Python FastAPI Backend Package
│   ├── database.py           # SQLite Connection & Query Execution Manager
│   ├── main.py               # FastAPI App & Static File Hosting Server
│   ├── requirements.txt      # Python Dependencies (fastapi, uvicorn, pydantic, pywebview)
│   └── routers/
│       └── api.py            # REST API Endpoints (/api/query, /api/update, /api/save-file, etc.)
│
├── frontend/                 # React Frontend Application
│   ├── public/               # Static Public Assets (icon.png, favicon.ico)
│   ├── src/                  # React Source Code
│   │   ├── components/       # UI Components (Dashboard, Properties, Tenants, RentExpenses, Reports, Settings, DocPreviewModal, SplashScreen)
│   │   ├── services/         # Data Service & Python Bridge Adapter
│   │   ├── utils/            # Date & File Helper Utilities
│   │   ├── App.tsx           # Main Application Layout & Navigation
│   │   └── main.tsx          # Application Entry Point
│   └── dist/                 # Production Minified Build Output (Served by FastAPI)
│
├── rentdesk_pro.db           # Embedded SQLite Database File
├── run.py                    # One-Click Python Application Launcher & Desktop Wrapper
├── run.bat                   # Windows Batch Launcher Script
└── README.md                 # Project Documentation
```

---

## 🏁 How to Run & Build

### **Prerequisites**
* Python 3.10+ installed
* Node.js (only required when modifying frontend React source code)

### **One-Click Launch**
#### Option 1: Double-Click Batch File
Double-click [`run.bat`](file:///c:/Users/Shahid%20Zahoor%20Khan/OneDrive/Documents/RentDesk%20Pro/run.bat) from Windows Explorer.

#### Option 2: Terminal Execution
```bash
python run.py
```

### **Rebuilding Frontend Code**
If you modify any files in `frontend/src`:
```bash
cd frontend
npm run build
```
This updates `frontend/dist`, which FastAPI automatically serves on the next launch.

---

## 📄 License & Contact

* **Developer**: **Shahid Zahoor Khan**
* **Instagram**: [@shahi.khan.io1](https://instagram.com/shahi.khan.io1)
* **Product**: RentDesk Pro Management Suite
