# RentDesk Pro Frontend 🎨

This directory contains the React 18 / Vite / TypeScript source code for **RentDesk Pro**.

Designed and developed by **Shahid Zahoor Khan** (Instagram: [@shahi.khan.io1](https://instagram.com/shahi.khan.io1)).

---

## 🛠️ Tech Stack & Dependencies

* **Framework**: React 18 + Vite 5/6
* **Language**: TypeScript
* **Styling**: Tailwind CSS v3 with Material 3 design tokens
* **Icons**: Lucide React
* **PDF & Printing**: `jspdf`, `jspdf-autotable`, `html2canvas`
* **Math Rendering**: KaTeX

---

## 🚀 Development Commands

```bash
# Install dependencies
npm install

# Start Vite development server (Port 5173)
npm run dev

# Build production assets for Python FastAPI backend
npm run build
```

The output of `npm run build` is written to `frontend/dist`, which is hosted directly by the Python FastAPI backend in production desktop mode.

For full application architecture, backend details, and launch instructions, please refer to the main project [README.md](../README.md).
