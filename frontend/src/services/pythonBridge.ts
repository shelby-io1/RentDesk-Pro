const getApiBase = () => {
  if (typeof window === 'undefined') return 'http://127.0.0.1:8000';
  // If running via Vite dev server on port 5173, point to Python backend on port 8000
  if (window.location.port === '5173' || window.location.port === '3000') {
    return 'http://127.0.0.1:8000';
  }
  return window.location.origin;
};

import { showAppAlert } from '../components/ThemedAlert';

export function setupPythonBridge() {
  if (typeof window === 'undefined' || window.javaBridge) return;

  const API_BASE = getApiBase();

  window.javaBridge = {
    query(sql: string, paramsJson: string): string {
      try {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', `${API_BASE}/api/query`, false);
        xhr.setRequestHeader('Content-Type', 'application/json');
        const params = paramsJson ? JSON.parse(paramsJson) : [];
        xhr.send(JSON.stringify({ sql, params }));

        if (xhr.status === 200) {
          return xhr.responseText;
        } else {
          console.error("Python Bridge Query Error:", xhr.statusText, xhr.responseText);
          return "[]";
        }
      } catch (err) {
        console.error("XHR Query failed:", err);
        return "[]";
      }
    },

    update(sql: string, paramsJson: string): string {
      try {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', `${API_BASE}/api/update`, false);
        xhr.setRequestHeader('Content-Type', 'application/json');
        const params = paramsJson ? JSON.parse(paramsJson) : [];
        xhr.send(JSON.stringify({ sql, params }));

        if (xhr.status === 200) {
          return xhr.responseText;
        } else {
          console.error("Python Bridge Update Error:", xhr.statusText, xhr.responseText);
          return JSON.stringify({ success: false, rowsAffected: 0 });
        }
      } catch (err) {
        console.error("XHR Update failed:", err);
        return JSON.stringify({ success: false, rowsAffected: 0 });
      }
    },

    saveFile(defaultFileName: string, base64Content: string): void {
      fetch(`${API_BASE}/api/save-file`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ defaultFileName, base64Content }),
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.path) {
            showAppAlert({ type: 'success', title: 'File Saved', message: `File saved successfully to:\n${data.path}` });
          }
        })
        .catch((err) => console.error("Save file error:", err));
    },

    printFile(defaultFileName: string, base64Content: string): void {
      this.openFile(defaultFileName, base64Content);
    },

    openFile(defaultFileName: string, base64Content: string): void {
      fetch(`${API_BASE}/api/open-file`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ defaultFileName, base64Content }),
      }).catch((err) => console.error("Open file error:", err));
    },
  };

  console.log("Python FastAPI bridge initialized successfully!");
}
