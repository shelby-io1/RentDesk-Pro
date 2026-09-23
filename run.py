import os
import sys
import time
import socket
import threading
import subprocess
import webbrowser

def is_port_in_use(port: int = 8000) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        return s.connect_ex(('127.0.0.1', port)) == 0

def start_backend_server():
    try:
        import uvicorn
        uvicorn.run("backend.main:app", host="127.0.0.1", port=8000, log_level="warning")
    except Exception as e:
        print(f"Backend server notice: {e}")

if __name__ == "__main__":
    print("=======================================================")
    print("   RENTDESK PRO - NATIVE DESKTOP APPLICATION (PYTHON)  ")
    print("=======================================================")

    # 1. Start FastAPI server if port 8000 is not in use
    if not is_port_in_use(8000):
        print("Starting FastAPI backend server on port 8000...")
        server_thread = threading.Thread(target=start_backend_server, daemon=True)
        server_thread.start()

        # Poll port until server is listening
        for _ in range(30):
            if is_port_in_use(8000):
                break
            time.sleep(0.1)
    else:
        print("Backend server is already running on port 8000!")

    url = "http://127.0.0.1:8000?desktop=true"

    # 2. Try native PyWebView desktop window
    try:
        import webview
        print("Launching Native Desktop Window...")
        window = webview.create_window(
            title="RentDesk Pro",
            url=url,
            width=1360,
            height=860,
            min_size=(900, 600),
            resizable=True
        )
        webview.start()
    except Exception as e:
        print(f"PyWebView notice ({e}). Launching App Window Mode fallback...")
        
        # Fallback 1: Standalone App Window (Edge / Chrome --app)
        app_launched = False
        browser_execs = [
            r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
            r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
            r"C:\Program Files\Google\Chrome\Application\chrome.exe",
            r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        ]
        for app_path in browser_execs:
            if os.path.exists(app_path):
                try:
                    subprocess.Popen([app_path, f"--app={url}"])
                    app_launched = True
                    break
                except Exception:
                    pass
        
        # Fallback 2: Default browser
        if not app_launched:
            webbrowser.open(url)

        # Keep server thread alive
        while True:
            time.sleep(1)
