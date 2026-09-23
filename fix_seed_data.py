import sqlite3
from datetime import datetime, timedelta

DB_PATH = r"C:\Users\Shahid Zahoor Khan\Downloads\OpenCode\File 3\RentDesk Pro\rentdesk_pro.db"

conn = sqlite3.connect(DB_PATH)
conn.row_factory = sqlite3.Row
c = conn.cursor()

print("=" * 60)
print("  RENTDESK PRO - DATABASE FIX SCRIPT")
print("=" * 60)

# ── 1. Fix active tenant endDates (extend to 2027) ──────────────────────────────
print("\n[1] Fixing active tenant expiry dates...")
lease_fixes = [
    ("Ahmed Khan",    "2027-08-31"),
    ("Sarah Johnson", "2027-09-30"),
    ("Michael Chen",  "2027-07-14"),
    ("Fatima Zahra",  "2027-10-31"),
    ("James Wilson",  "2027-12-31"),
    ("Ayesha Malik",  "2027-01-31"),
    ("Robert Davis",  "2027-05-31"),
    ("Omar Farooq",   "2027-07-31"),
]
for name, new_end in lease_fixes:
    c.execute("UPDATE tenants SET endDate = ? WHERE name = ? AND status = 'Active'", (new_end, name))
    print(f"  {name:22s} -> {new_end}")

# ── 2. Fix vacant properties - add vacantSince dates ────────────────────────────
print("\n[2] Adding vacantSince dates...")
c.execute("UPDATE properties SET vacantSince = '2026-06-01' WHERE name = 'Hillside Retreat'")
print("  Hillside Retreat  -> 2026-06-01")
c.execute("UPDATE properties SET vacantSince = '2026-04-15' WHERE name = 'Cedar Lane Plot'")
print("  Cedar Lane Plot   -> 2026-04-15")

# ── 3. Clear and recreate August 2026 rent records ──────────────────────────────
print("\n[3] Clearing existing August 2026 rent records...")
c.execute("DELETE FROM rents WHERE month = 'August 2026'")
print(f"  Deleted {c.rowcount} rows")

# ── 4. Create August 2026 rent records with varied payment status ───────────────
print("\n[4] Creating August 2026 rent records...")
c.execute("""
    SELECT p.id as propId, p.rent, p.name as propName, t.id as tenantId, t.rentDeadlineDay, t.name as tenantName
    FROM properties p
    JOIN tenants t ON t.propertyId = p.id AND t.status = 'Active'
    ORDER BY t.name
""")
active = c.fetchall()

# Assign payment statuses by position for realistic variety:
# Index 0: Full paid on time
# Index 1: Full paid late
# Index 2: Partial payment (60%)
# Index 3: Unpaid (pending, deadline hasn't passed)
# Index 4: Full paid on time
# Index 5: Partial payment (80%)
# Index 6: Full paid on time
# Index 7: Full paid on time
payment_profiles = [
    (1.0,  "Paid",   0),   # on time
    (1.0,  "Paid",   8),   # late
    (0.6,  "Partial", 12), # partial, late
    (0.0,  "Pending", 0),  # unpaid, not due yet
    (1.0,  "Paid",   0),   # on time
    (0.8,  "Partial", 10), # partial, late
    (1.0,  "Paid",   2),   # slightly late
    (1.0,  "Paid",   0),   # on time
]

for i, row in enumerate(active):
    prop_id = row['propId']
    rent = row['rent']
    tenant_id = row['tenantId']
    deadline = row['rentDeadlineDay']
    prop_name = row['propName']
    tenant_name = row['tenantName']
    
    ratio, status, delay_days = payment_profiles[i % len(payment_profiles)]
    paid = int(rent * ratio)
    due_date = f"2026-08-{min(deadline, 28):02d}"
    
    if status == "Paid" and delay_days > 0:
        payment_date = f"2026-08-{min(deadline + delay_days, 28):02d}"
    elif status == "Paid":
        payment_date = f"2026-08-{min(deadline, 28):02d}"
    elif status == "Partial":
        payment_date = f"2026-08-{min(deadline + delay_days, 28):02d}"
    else:
        payment_date = None
    
    paid_flag = "Yes" if status == "Paid" else "No"
    balance = rent - paid
    
    c.execute("""
        INSERT INTO rents (id, propertyId, tenantId, month, amount, baseRent, previousDues, amountPaid, paid, paymentDate, dueDate, status, balance)
        VALUES (?, ?, ?, 'August 2026', ?, ?, 0, ?, ?, ?, ?, ?, ?)
    """, (f"R-AUG26-{prop_id[-4:]}", prop_id, tenant_id, rent, rent, paid, paid_flag, payment_date, due_date, status, balance))
    
    print(f"  {prop_name:25s} | Rs{rent:>6,} | Paid: Rs{paid:>6,} | {status:8s} | Due: {due_date}")

# ── 5. Create September 2026 rent records (all pending) ─────────────────────────
print("\n[5] Creating September 2026 rent records (all pending)...")
for row in active:
    prop_id = row['propId']
    rent = row['rent']
    tenant_id = row['tenantId']
    deadline = row['rentDeadlineDay']
    prop_name = row['propName']
    due_date = f"2026-09-{min(deadline, 28):02d}"
    
    c.execute("""
        INSERT INTO rents (id, propertyId, tenantId, month, amount, baseRent, previousDues, amountPaid, paid, paymentDate, dueDate, status, balance)
        VALUES (?, ?, ?, 'September 2026', ?, ?, 0, 0, 'No', NULL, ?, 'Pending', ?)
    """, (f"R-SEP26-{prop_id[-4:]}", prop_id, tenant_id, rent, rent, due_date, rent))
    print(f"  {prop_name:25s} | Rs{rent:>6,} | Pending | Due: {due_date}")

conn.commit()

# ── 6. Verification ─────────────────────────────────────────────────────────────
print("\n" + "=" * 60)
print("  VERIFICATION")
print("=" * 60)

print("\n  Active Tenant Lease Dates:")
c.execute("SELECT name, startDate, endDate FROM tenants WHERE status = 'Active' ORDER BY name")
for row in c.fetchall():
    end = datetime.strptime(row['endDate'], "%Y-%m-%d")
    days_left = (end - datetime.now()).days
    print(f"    {row['name']:22s} | {row['startDate']} to {row['endDate']} | {days_left} days left")

print("\n  Vacant Properties:")
c.execute("SELECT name, vacantSince FROM properties WHERE status = 'Vacant'")
for row in c.fetchall():
    print(f"    {row['name']:25s} | Since: {row['vacantSince']}")

print("\n  Rent Summary (Aug 2026):")
c.execute("SELECT status, COUNT(*) as cnt, SUM(amount) as due, SUM(amountPaid) as paid FROM rents WHERE month = 'August 2026' GROUP BY status")
for row in c.fetchall():
    print(f"    {row['status']:10s}: {row['cnt']} records | Due: Rs{row['due']:>8,} | Paid: Rs{row['paid']:>8,}")

print("\n  Rent Summary (Sep 2026):")
c.execute("SELECT status, COUNT(*) as cnt, SUM(amount) as due FROM rents WHERE month = 'September 2026' GROUP BY status")
for row in c.fetchall():
    print(f"    {row['status']:10s}: {row['cnt']} records | Due: Rs{row['due']:>8,}")

print("\n  Total Records:")
for t in ["properties", "tenants", "rents", "expenses", "settings"]:
    c.execute(f"SELECT COUNT(*) FROM {t}")
    print(f"    {t:12s}: {c.fetchone()[0]}")

print("\n  Deposit Refund Status:")
c.execute("""
    SELECT t.name, t.securityDeposit, t.depositRefunded, p.name as propName
    FROM tenants t LEFT JOIN properties p ON t.propertyId = p.id
    WHERE t.status = 'History' AND t.depositRefunded = 0
""")
for row in c.fetchall():
    print(f"    {row['name']:22s} | Rs{row['securityDeposit']:>6,} | Property: {row['propName'] or 'N/A'}")

conn.close()
print("\n=== FIX COMPLETE ===")
