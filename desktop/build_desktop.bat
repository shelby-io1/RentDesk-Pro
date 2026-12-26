@echo off
setlocal
cd /d "%~dp0\.."

echo =======================================================
echo    RENTDESK PRO - DESKTOP APP BUILDER
echo =======================================================
echo.

echo [1/3] Building React Frontend...
pushd frontend
call npm run build
if errorlevel 1 (
    popd
    echo ERROR: Frontend build failed.
    exit /b 1
)
popd

echo.
echo [2/3] Packaging Standalone Windows Executable (PyInstaller)...
python -m PyInstaller --clean --noconfirm desktop\RentDeskPro.spec
if errorlevel 1 (
    echo ERROR: PyInstaller build failed.
    exit /b 1
)

echo.
echo [3/3] Checking for Inno Setup 6 (Optional Windows Installer)...
set "ISCC_PATH="
if exist "C:\Program Files (x86)\Inno Setup 6\ISCC.exe" set "ISCC_PATH=C:\Program Files (x86)\Inno Setup 6\ISCC.exe"
if exist "C:\Program Files\Inno Setup 6\ISCC.exe" set "ISCC_PATH=C:\Program Files\Inno Setup 6\ISCC.exe"

if defined ISCC_PATH (
    echo Building Windows Installer with Inno Setup...
    "%ISCC_PATH%" desktop\installer.iss
    if errorlevel 1 (
        echo WARNING: Inno Setup installer build failed.
    ) else (
        echo Installer created: dist\RentDeskPro_Setup.exe
    )
) else (
    echo Inno Setup 6 not found. Skipping installer build.
    echo To build RentDeskPro_Setup.exe later, install Inno Setup 6 and compile desktop\installer.iss
)

echo.
echo =======================================================
echo    BUILD COMPLETE!
echo    Portable EXE: dist\RentDeskPro.exe
echo =======================================================
endlocal
