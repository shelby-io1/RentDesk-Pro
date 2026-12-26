import os
import sys
import time
import socket
import logging
import threading
import subprocess
import webbrowser


def configure_logging():
    """Configure file logging when running as a windowed PyInstaller executable."""
    if getattr(sys, "frozen", False):
        appdata = os.environ.get("APPDATA") or os.path.expanduser("~")
        log_dir = os.path.join(appdata, "RentDesk Pro")
        os.makedirs(log_dir, exist_ok=True)
        log_file = os.path.join(log_dir, "rentdesk.log")
        logging.basicConfig(
            filename=log_file,
            level=logging.INFO,
            format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
        )
    else:
        logging.basicConfig(
            level=logging.INFO,
            format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
        )


def is_port_in_use(port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        return s.connect_ex(("127.0.0.1", port)) == 0


def find_available_port(preferred: int = 8000) -> int:
    """Return preferred port if bindable on 127.0.0.1; otherwise pick a free local port."""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        try:
            s.bind(("127.0.0.1", preferred))
            return preferred
        except OSError:
            pass
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def start_backend_server(port: int):
    try:
        import uvicorn
        from backend.main import app

        # log_config=None avoids uvicorn trying to call sys.stdout.isatty() in --noconsole mode
        uvicorn.run(
            app,
            host="127.0.0.1",
            port=port,
            log_level="warning",
            log_config=None,
        )
    except Exception as e:
        logging.getLogger("rentdesk_launcher").exception(f"Backend server error: {e}")


def wait_for_server(port: int, timeout: float = 15.0) -> bool:
    deadline = time.time() + timeout
    while time.time() < deadline:
        if is_port_in_use(port):
            return True
        time.sleep(0.1)
    return False


def launch_browser_fallback(url: str):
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

    if not app_launched:
        webbrowser.open(url)

    while True:
        time.sleep(1)


def main():
    configure_logging()
    logger = logging.getLogger("rentdesk_launcher")

    is_frozen = getattr(sys, "frozen", False)
    if not is_frozen:
        print("=======================================================")
        print("   RENTDESK PRO - NATIVE DESKTOP APPLICATION (PYTHON)  ")
        print("=======================================================")

    # In dev mode, reuse port 8000 if already running; in frozen desktop mode, always bind a free port
    if not is_frozen and is_port_in_use(8000):
        port = 8000
        logger.info("Backend server is already running on port 8000.")
    else:
        port = find_available_port(8000)
        logger.info(f"Starting FastAPI backend server on 127.0.0.1:{port}...")
        server_thread = threading.Thread(
            target=start_backend_server, args=(port,), daemon=True
        )
        server_thread.start()
        if not wait_for_server(port):
            logger.error(f"Backend server failed to start on port {port}.")
            sys.exit(1)

    url = f"http://127.0.0.1:{port}?desktop=true"

    # Optional headless mode for automated verification
    if "--headless" in sys.argv:
        logger.info(f"Running in headless mode at {url}")
        while True:
            time.sleep(1)

    # Launch native PyWebView desktop window (Edge WebView2 on Windows)
    try:
        import webview

        logger.info(f"Launching Native Desktop Window at {url}")
        webview.create_window(
            title="RentDesk Pro",
            url=url,
            width=1360,
            height=860,
            min_size=(900, 600),
            resizable=True,
        )
        webview.start(gui="edgechromium")
    except Exception as e:
        logger.warning(f"PyWebView unavailable ({e}). Falling back to App Window Mode.")
        launch_browser_fallback(url)


if __name__ == "__main__":
    main()
