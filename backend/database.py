import sqlite3
import os
import logging

logger = logging.getLogger("rentdesk_db")

# Path to rentdesk_pro.db in the root project folder
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_PATH = os.path.join(BASE_DIR, "rentdesk_pro.db")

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
    """Add any missing columns to keep the DB schema in sync with the frontend."""
    conn = None
    try:
        conn = get_connection()
        cursor = conn.cursor()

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
