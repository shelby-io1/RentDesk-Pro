import sqlite3
import os
import sys
import logging

logger = logging.getLogger("rentdesk_db")

def get_db_path() -> str:
    """Resolve the SQLite database path.
    - Respects RENTDESK_DB_PATH environment variable if set.
    - When running as a packaged desktop app (PyInstaller frozen), stores the DB
      in %APPDATA%\\RentDesk Pro\\rentdesk_pro.db so user data persists across updates.
    - In development, uses rentdesk_pro.db in the project root folder.
    """
    env_path = os.environ.get("RENTDESK_DB_PATH")
    if env_path:
        parent = os.path.dirname(os.path.abspath(env_path))
        if parent:
            os.makedirs(parent, exist_ok=True)
        return env_path

    if getattr(sys, "frozen", False):
        appdata = os.environ.get("APPDATA") or os.path.expanduser("~")
        data_dir = os.path.join(appdata, "RentDesk Pro")
        os.makedirs(data_dir, exist_ok=True)
        return os.path.join(data_dir, "rentdesk_pro.db")

    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    return os.path.join(base_dir, "rentdesk_pro.db")

DB_PATH = get_db_path()

def get_connection():
    conn = sqlite3.connect(DB_PATH, check_same_thread=False, timeout=10.0)
    conn.row_factory = sqlite3.Row
    return conn

def execute_query(sql: str, params: list = None) -> list:
    if params is None:
        params = []
    conn = None
    try:
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute(sql, params)
        rows = cursor.fetchall()
        return [dict(row) for row in rows]
    except Exception as e:
        logger.error(f"Error executing query [{sql}]: {e}")
        raise e
    finally:
        if conn:
            try:
                conn.close()
            except Exception:
                pass

def execute_update(sql: str, params: list = None) -> dict:
    if params is None:
        params = []
    conn = None
    try:
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute(sql, params)
        conn.commit()
        return {
            "success": True,
            "rowsAffected": cursor.rowcount,
            "lastInsertRowId": cursor.lastrowid
        }
    except Exception as e:
        logger.error(f"Error executing update [{sql}]: {e}")
        raise e
    finally:
        if conn:
            try:
                conn.close()
            except Exception:
                pass

def _column_exists(table: str, column: str) -> bool:
    conn = None
    try:
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute(f"PRAGMA table_info({table})")
        return any((row[1] == column) for row in cursor.fetchall())
    finally:
        if conn:
            try:
                conn.close()
            except Exception:
                pass

def migrate():
    """Create tables if starting with a fresh DB and add any missing columns."""
    conn = None
    try:
        conn = get_connection()
        cursor = conn.cursor()

        # Create base tables for clean first-run installations
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS properties (
                id TEXT PRIMARY KEY,
                name TEXT,
                location TEXT,
                city TEXT,
                type TEXT,
                rent REAL,
                status TEXT,
                vacantSince TEXT,
                images TEXT,
                electricityBill TEXT,
                gasBill TEXT,
                internetBill TEXT,
                waterBill TEXT,
                tax TEXT,
                documents TEXT,
                marlas REAL,
                kanals REAL,
                size TEXT,
                annualRent REAL,
                notes TEXT,
                ownershipType TEXT DEFAULT 'solo',
                partnershipPercent REAL,
                partnerName TEXT,
                propertyManager TEXT,
                rentFrequency TEXT DEFAULT 'Monthly',
                rentMode TEXT DEFAULT 'cash',
                cropRents TEXT DEFAULT '[]',
                irrigationType TEXT DEFAULT 'irrigated'
            )
        """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS tenants (
                id TEXT PRIMARY KEY,
                name TEXT,
                phones TEXT,
                cnic TEXT,
                propertyId TEXT,
                startDate TEXT,
                endDate TEXT,
                status TEXT,
                photoUrl TEXT,
                documents TEXT,
                securityDeposit REAL,
                depositRefunded INTEGER,
                rentDeadlineDay INTEGER,
                notes TEXT,
                advanceBalance REAL DEFAULT 0.0
            )
        """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS rents (
                id TEXT PRIMARY KEY,
                propertyId TEXT,
                tenantId TEXT,
                month TEXT,
                amount REAL,
                baseRent REAL,
                previousDues REAL,
                amountPaid REAL,
                paid TEXT,
                paymentDate TEXT,
                dueDate TEXT,
                status TEXT,
                balance REAL,
                advancePaid REAL DEFAULT 0.0,
                advanceCollected REAL DEFAULT 0.0,
                paymentMethod TEXT,
                paymentReceiver TEXT,
                notes TEXT,
                rentFrequency TEXT DEFAULT 'Monthly',
                billingPeriod TEXT DEFAULT '',
                isCropRent INTEGER DEFAULT 0,
                cropName TEXT DEFAULT '',
                cropQuantityDue REAL DEFAULT 0,
                cropQuantityPaid REAL DEFAULT 0,
                cropUnit TEXT DEFAULT 'Mann',
                marketRatePerUnit REAL DEFAULT 0,
                settlementMode TEXT DEFAULT ''
            )
        """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS expenses (
                id TEXT PRIMARY KEY,
                propertyId TEXT,
                amount REAL,
                category TEXT,
                date TEXT,
                notes TEXT
            )
        """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT
            )
        """)
        conn.commit()

        if not _column_exists("properties", "ownershipType"):
            cursor.execute("ALTER TABLE properties ADD COLUMN ownershipType TEXT DEFAULT 'solo'")
        if not _column_exists("properties", "partnershipPercent"):
            cursor.execute("ALTER TABLE properties ADD COLUMN partnershipPercent REAL")
        if not _column_exists("properties", "partnerName"):
            cursor.execute("ALTER TABLE properties ADD COLUMN partnerName TEXT")
        if not _column_exists("properties", "propertyManager"):
            cursor.execute("ALTER TABLE properties ADD COLUMN propertyManager TEXT")

        if not _column_exists("rents", "paymentMethod"):
            cursor.execute("ALTER TABLE rents ADD COLUMN paymentMethod TEXT")
        if not _column_exists("rents", "paymentReceiver"):
            cursor.execute("ALTER TABLE rents ADD COLUMN paymentReceiver TEXT")
        if not _column_exists("rents", "notes"):
            cursor.execute("ALTER TABLE rents ADD COLUMN notes TEXT")

        if not _column_exists("properties", "rentFrequency"):
            cursor.execute("ALTER TABLE properties ADD COLUMN rentFrequency TEXT DEFAULT 'Monthly'")
        if not _column_exists("rents", "rentFrequency"):
            cursor.execute("ALTER TABLE rents ADD COLUMN rentFrequency TEXT DEFAULT 'Monthly'")
        if not _column_exists("rents", "billingPeriod"):
            cursor.execute("ALTER TABLE rents ADD COLUMN billingPeriod TEXT DEFAULT ''")

        # Crop / In-kind Rent Schema Additions
        if not _column_exists("properties", "rentMode"):
            cursor.execute("ALTER TABLE properties ADD COLUMN rentMode TEXT DEFAULT 'cash'")
        if not _column_exists("properties", "cropRents"):
            cursor.execute("ALTER TABLE properties ADD COLUMN cropRents TEXT DEFAULT '[]'")
        if not _column_exists("properties", "irrigationType"):
            cursor.execute("ALTER TABLE properties ADD COLUMN irrigationType TEXT DEFAULT 'irrigated'")

        if not _column_exists("rents", "isCropRent"):
            cursor.execute("ALTER TABLE rents ADD COLUMN isCropRent INTEGER DEFAULT 0")
        if not _column_exists("rents", "cropName"):
            cursor.execute("ALTER TABLE rents ADD COLUMN cropName TEXT DEFAULT ''")
        if not _column_exists("rents", "cropQuantityDue"):
            cursor.execute("ALTER TABLE rents ADD COLUMN cropQuantityDue REAL DEFAULT 0")
        if not _column_exists("rents", "cropQuantityPaid"):
            cursor.execute("ALTER TABLE rents ADD COLUMN cropQuantityPaid REAL DEFAULT 0")
        if not _column_exists("rents", "cropUnit"):
            cursor.execute("ALTER TABLE rents ADD COLUMN cropUnit TEXT DEFAULT 'Mann'")
        if not _column_exists("rents", "marketRatePerUnit"):
            cursor.execute("ALTER TABLE rents ADD COLUMN marketRatePerUnit REAL DEFAULT 0")
        if not _column_exists("rents", "settlementMode"):
            cursor.execute("ALTER TABLE rents ADD COLUMN settlementMode TEXT DEFAULT ''")

        conn.commit()
    except Exception as e:
        logger.error(f"Migration error: {e}")
        raise e
    finally:
        if conn:
            try:
                conn.close()
            except Exception:
                pass
