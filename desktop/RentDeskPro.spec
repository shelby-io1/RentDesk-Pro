# -*- mode: python ; coding: utf-8 -*-
import os
from PyInstaller.utils.hooks import collect_all

PROJECT_ROOT = os.path.abspath(os.path.join(SPECPATH, ".."))
FRONTEND_DIST = os.path.join(PROJECT_ROOT, "frontend", "dist")
ICON_PATH = os.path.join(PROJECT_ROOT, "frontend", "public", "favicon.ico")

datas = [
    (FRONTEND_DIST, os.path.join("frontend", "dist")),
]
binaries = []
hiddenimports = [
    "backend",
    "backend.main",
    "backend.database",
    "backend.routers",
    "backend.routers.api",
    "uvicorn.logging",
    "uvicorn.loops",
    "uvicorn.loops.auto",
    "uvicorn.protocols",
    "uvicorn.protocols.http",
    "uvicorn.protocols.http.auto",
    "uvicorn.protocols.http.h11_impl",
    "uvicorn.protocols.websockets",
    "uvicorn.protocols.websockets.auto",
    "uvicorn.lifespan",
    "uvicorn.lifespan.on",
    "webview.platforms.winforms",
    "webview.platforms.edgechromium",
]

for pkg in ("webview", "clr_loader", "pythonnet"):
    pkg_datas, pkg_binaries, pkg_hidden = collect_all(pkg)
    datas += pkg_datas
    binaries += pkg_binaries
    hiddenimports += pkg_hidden

excludes = [
    "torch",
    "torchvision",
    "torchaudio",
    "tensorflow",
    "keras",
    "scipy",
    "numpy",
    "pandas",
    "matplotlib",
    "cv2",
    "PIL",
    "PySide6",
    "PyQt5",
    "PyQt6",
    "tkinter",
    "sklearn",
    "skimage",
    "onnx",
    "onnxruntime",
    "paddleocr",
    "paddlex",
    "insightface",
    "pymupdf",
    "fitz",
    "reportlab",
    "openpyxl",
    "lxml",
    "IPython",
    "jupyter",
    "notebook",
    "ipykernel",
    "pytest",
    "sympy",
    "sqlalchemy",
    "alembic",
    "flask",
    "werkzeug",
    "google",
    "mcp",
    "semgrep",
    "bandit",
    "ruff",
    "debugpy",
    "pyzmq",
    "tornado",
    "pypdf",
    "PyPDF2",
    "pypdfium2",
    "docx",
    "pptx",
    "xlsxwriter",
]

a = Analysis(
    [os.path.join(PROJECT_ROOT, "run.py")],
    pathex=[PROJECT_ROOT],
    binaries=binaries,
    datas=datas,
    hiddenimports=hiddenimports,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=excludes,
    noarchive=False,
    optimize=0,
)

pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.datas,
    [],
    name="RentDeskPro",
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=False,
    upx_exclude=[],
    runtime_tmpdir=None,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
    icon=ICON_PATH if os.path.exists(ICON_PATH) else None,
)
