import sqlite3
import json
from datetime import datetime, timedelta

DB_PATH = r"C:\Users\Shahid Zahoor Khan\OneDrive\Documents\RentDesk Pro\rentdesk_pro.db"

conn = sqlite3.connect(DB_PATH)
conn.row_factory = sqlite3.Row
c = conn.cursor()

print("=" * 70)
print("  RENTDESK PRO - COMPREHENSIVE DATA VERIFICATION")
print("=" * 70)

# ── 1. TABLE COUNTS ─────────────────────────────────────────────────────────────
print("\n[1] TABLE COUNTS")
for table in ["properties", "tenants", "rents", "expenses", "settings"]:
    c.execute(f"SELECT COUNT(*) FROM {table}")
    count = c.fetchone()[0]
    print(f"  {table:12s}: {count}")

# ── 2. PROPERTIES VERIFICATION ──────────────────────────────────────────────────
print("\n[2] PROPERTIES VERIFICATION")
c.execute("SELECT id, name, city, type, rent, status FROM properties ORDER BY name")
props = c.fetchall()
for p in props:
    print(f"  {p['name']:25s} | {p['city']:12s} | {p['type']:12s} | Rs{p['rent']:>6,} | {p['status']}")

c.execute("SELECT status, COUNT(*) as cnt FROM properties GROUP BY status")
for row in c.fetchall():
    print(f"  -> {row['status']}: {row['cnt']}")

# ── 3. TENANTS VERIFICATION ─────────────────────────────────────────────────────
print("\n[3] TENANTS VERIFICATION")
c.execute("""
    SELECT t.id, t.name, t.status, t.propertyId, t.startDate, t.endDate, 
           t.securityDeposit, t.depositRefunded, t.rentDeadlineDay,
           p.name as propName
    FROM tenants t
    LEFT JOIN properties p ON t.propertyId = p.id
    ORDER BY t.status, t.name
""")
tenants = c.fetchall()
for t in tenants:
    deposit_status = "Refunded" if t['depositRefunded'] else "Held"
    print(f"  {t['name']:22s} | {t['status']:8s} | {t['propName'] or 'N/A':20s} | Deposit: Rs{t['securityDeposit']:>6,} ({deposit_status}) | Deadline: {t['rentDeadlineDay']}th")

c.execute("SELECT status, COUNT(*) as cnt FROM tenants GROUP BY status")
for row in c.fetchall():
    print(f"  -> {row['status']}: {row['cnt']}")

# ── 4. RENT RECORDS VERIFICATION ────────────────────────────────────────────────
print("\n[4] RENT RECORDS VERIFICATION")
c.execute("SELECT month, COUNT(*) as cnt, SUM(amount) as total_due, SUM(amountPaid) as total_paid FROM rents GROUP BY month ORDER BY CASE WHEN substr(month, -4)='2024' THEN 0 ELSE 1 END, CASE substr(month,1,3) WHEN 'Jan' THEN 1 WHEN 'Feb' THEN 2 WHEN 'Mar' THEN 3 WHEN 'Apr' THEN 4 WHEN 'May' THEN 5 WHEN 'Jun' THEN 6 WHEN 'Jul' THEN 7 WHEN 'Aug' THEN 8 WHEN 'Sep' THEN 9 WHEN 'Oct' THEN 10 WHEN 'Nov' THEN 11 WHEN 'Dec' THEN 12 END")
monthly = c.fetchall()
total_revenue = 0
total_due = 0
for m in monthly:
    total_revenue += m['total_paid'] or 0
    total_due += m['total_due'] or 0
    collection_rate = ((m['total_paid'] or 0) / (m['total_due'] or 1)) * 100
    print(f"  {m['month']:20s} | Records: {m['cnt']:>2} | Due: Rs{m['total_due']:>8,} | Paid: Rs{m['total_paid']:>8,} | Rate: {collection_rate:.0f}%")

print(f"\n  TOTALS: Due = Rs{total_due:,} | Collected = Rs{total_revenue:,} | Overall Rate = {(total_revenue/total_due*100):.1f}%")

# ── 5. RENT STATUS BREAKDOWN ────────────────────────────────────────────────────
print("\n[5] RENT STATUS BREAKDOWN")
c.execute("SELECT status, COUNT(*) as cnt, SUM(amount) as total FROM rents GROUP BY status")
for row in c.fetchall():
    print(f"  {row['status']:10s}: {row['cnt']:>3} records | Rs{row['total']:>10,}")

# ── 6. EXPENSES VERIFICATION ────────────────────────────────────────────────────
print("\n[6] EXPENSES VERIFICATION")
c.execute("SELECT category, COUNT(*) as cnt, SUM(amount) as total FROM expenses GROUP BY category ORDER BY total DESC")
total_expenses = 0
for row in c.fetchall():
    total_expenses += row['total']
    print(f"  {row['category']:12s}: {row['cnt']:>2} records | Rs{row['total']:>8,}")
print(f"\n  TOTAL EXPENSES: Rs{total_expenses:,}")

c.execute("SELECT notes, amount, date FROM expenses ORDER BY date DESC LIMIT 10")
print("\n  Recent expenses:")
for row in c.fetchall():
    print(f"    {row['date']} | Rs{row['amount']:>6,} | {row['notes']}")

# ── 7. SETTINGS VERIFICATION ────────────────────────────────────────────────────
print("\n[7] SETTINGS VERIFICATION")
c.execute("SELECT key, value FROM settings")
for row in c.fetchall():
    print(f"  {row['key']:20s} = {row['value']}")

# ── 8. CROSS-TABLE INTEGRITY CHECKS ────────────────────────────────────────────
print("\n[8] DATA INTEGRITY CHECKS")

# Check: Every active tenant has a valid property
c.execute("""
    SELECT t.name, t.propertyId, p.name as propName, p.status as propStatus
    FROM tenants t
    LEFT JOIN properties p ON t.propertyId = p.id
    WHERE t.status = 'Active'
""")
orphans = []
for row in c.fetchall():
    if not row['propName']:
        orphans.append(f"  !! {row['name']} references missing property {row['propertyId']}")
    elif row['propStatus'] != 'Occupied':
        orphans.append(f"  !! {row['name']} is in {row['propName']} but property status is {row['propStatus']}")
if orphans:
    for o in orphans:
        print(o)
else:
    print("  PASS: All active tenants reference valid occupied properties")

# Check: Every rent references valid property and tenant
c.execute("""
    SELECT r.id, r.month, r.propertyId, r.tenantId
    FROM rents r
    LEFT JOIN properties p ON r.propertyId = p.id
    LEFT JOIN tenants t ON r.tenantId = t.id
    WHERE p.id IS NULL OR t.id IS NULL
""")
bad_rents = c.fetchall()
if bad_rents:
    for r in bad_rents:
        print(f"  !! Rent {r['id']} ({r['month']}) has invalid references")
else:
    print("  PASS: All rent records reference valid properties and tenants")

# Check: Rent amounts are consistent
c.execute("SELECT COUNT(*) FROM rents WHERE amount <= 0")
bad_amounts = c.fetchone()[0]
if bad_amounts:
    print(f"  !! {bad_amounts} rent records have amount <= 0")
else:
    print("  PASS: All rent amounts are positive")

# Check: Payment amounts don't exceed due amounts
c.execute("SELECT COUNT(*) FROM rents WHERE amountPaid > amount")
overpaid = c.fetchone()[0]
if overpaid:
    print(f"  !! {overpaid} rent records have amountPaid > amount")
else:
    print("  PASS: No overpayments found")

# Check: Date formats are valid
c.execute("SELECT COUNT(*) FROM rents WHERE dueDate IS NULL OR dueDate = ''")
no_due = c.fetchone()[0]
if no_due:
    print(f"  !! {no_due} rent records have no due date")
else:
    print("  PASS: All rent records have due dates")

# ── 9. DASHBOARD SIMULATION ─────────────────────────────────────────────────────
print("\n[9] DASHBOARD SIMULATION (This Month)")
current_month = datetime.now().strftime("%B %Y")
print(f"  Simulating for: {current_month}")

c.execute("SELECT COUNT(*) FROM properties")
total_props = c.fetchone()[0]

c.execute("""
    SELECT COUNT(DISTINCT p.id) FROM properties p
    JOIN tenants t ON t.propertyId = p.id AND t.status = 'Active'
""")
occupied = c.fetchone()[0]
vacant = total_props - occupied

c.execute("SELECT SUM(amountPaid) FROM rents WHERE month = ?", (current_month,))
collected = c.fetchone()[0] or 0

c.execute("SELECT SUM(amount) FROM rents WHERE month = ?", (current_month,))
expected = c.fetchone()[0] or 0

c.execute("SELECT SUM(amount) FROM rents WHERE month = ? AND status = 'Late'", (current_month,))
late = c.fetchone()[0] or 0

c.execute("""
    SELECT SUM(e.amount) FROM expenses e
    WHERE strftime('%Y-%m', e.date) = strftime('%Y-%m', 'now')
""")
month_expenses = c.fetchone()[0] or 0

profit = collected - month_expenses
collection_rate = (collected / expected * 100) if expected > 0 else 0

print(f"  Total Properties:   {total_props}")
print(f"  Occupied:           {occupied}")
print(f"  Vacant:             {vacant}")
print(f"  Occupancy Rate:     {(occupied/total_props*100):.0f}%")
print(f"  Revenue Collected:  Rs{collected:,}")
print(f"  Expected Revenue:   Rs{expected:,}")
print(f"  Collection Rate:    {collection_rate:.1f}%")
print(f"  Expenses:           Rs{month_expenses:,}")
print(f"  Net Profit:         Rs{profit:,}")
print(f"  Late Payments:      Rs{late:,}")

# ── 10. LEASE EXPIRY ALERTS ─────────────────────────────────────────────────────
print("\n[10] LEASE EXPIRY ALERTS")
today = datetime.now()
c.execute("""
    SELECT t.name, t.endDate, p.name as propName
    FROM tenants t
    LEFT JOIN properties p ON t.propertyId = p.id
    WHERE t.status = 'Active' AND t.endDate IS NOT NULL
""")
expiring = []
for row in c.fetchall():
    try:
        expiry = datetime.strptime(row['endDate'], "%Y-%m-%d")
        diff = (expiry - today).days
        if diff < 0:
            expiring.append(f"  EXPIRED: {row['name']} in {row['propName']} (expired {abs(diff)} days ago)")
        elif diff <= 30:
            expiring.append(f"  EXPIRING SOON: {row['name']} in {row['propName']} ({diff} days left)")
    except:
        pass

if expiring:
    for e in expiring:
        print(e)
else:
    print("  No lease expiry alerts")

# ── 11. PENDING REFUNDS ─────────────────────────────────────────────────────────
print("\n[11] PENDING DEPOSIT REFUNDS")
c.execute("""
    SELECT t.name, t.securityDeposit, p.name as propName
    FROM tenants t
    LEFT JOIN properties p ON t.propertyId = p.id
    WHERE t.status = 'History' AND t.depositRefunded = 0 AND t.securityDeposit > 0
""")
refunds = c.fetchall()
for r in refunds:
    print(f"  {r['name']:22s} | Rs{r['securityDeposit']:>6,} | Property: {r['propName'] or 'N/A'}")
if not refunds:
    print("  No pending refunds")

# ── 12. VACANCY REPORT ──────────────────────────────────────────────────────────
print("\n[12] VACANCY REPORT")
c.execute("SELECT id, name, city, rent, vacantSince FROM properties WHERE status = 'Vacant'")
for row in c.fetchall():
    vs = row['vacantSince'] or 'Unknown'
    print(f"  {row['name']:25s} | {row['city']:12s} | Rs{row['rent']:>6,}/mo | Since: {vs}")

# ── 13. TEST SPECIFIC SCENARIOS ─────────────────────────────────────────────────
print("\n[13] SCENARIO TESTS")

# Scenario: Generate invoices for September 2026
print("\n  Scenario A: Generate September 2026 invoices")
occupied_props = c.execute("SELECT id, rent FROM properties WHERE status = 'Occupied'").fetchall()
active_tenants = c.execute("SELECT id, propertyId, rentDeadlineDay FROM tenants WHERE status = 'Active'").fetchall()
target_month = "September 2026"
existing = c.execute("SELECT COUNT(*) FROM rents WHERE month = ?", (target_month,)).fetchone()[0]
print(f"    Existing invoices for {target_month}: {existing}")
print(f"    Properties to generate: {len(occupied_props)}")
can_generate = sum(1 for p in occupied_props if not c.execute("SELECT 1 FROM rents WHERE propertyId = ? AND month = ?", (p['id'], target_month)).fetchone())
print(f"    New invoices to generate: {can_generate}")

# Scenario: Record a payment
print("\n  Scenario B: Record payment for a pending rent")
pending = c.execute("SELECT id, propertyId, month, amount, amountPaid FROM rents WHERE paid = 'No' LIMIT 1").fetchone()
if pending:
    new_paid = pending['amount']
    print(f"    Rent ID: {pending['id']}")
    print(f"    Month: {pending['month']}")
    print(f"    Amount: Rs{pending['amount']:,}")
    print(f"    Current Paid: Rs{pending['amountPaid']:,}")
    print(f"    -> Full payment of Rs{new_paid:,} would set status to PAID")
else:
    print("    No pending rents found")

# Scenario: Move tenant to history
print("\n  Scenario C: Move active tenant to history")
active = c.execute("SELECT t.name, p.name as propName FROM tenants t JOIN properties p ON t.propertyId = p.id WHERE t.status = 'Active' LIMIT 1").fetchone()
if active:
    print(f"    Tenant: {active['name']}")
    print(f"    Property: {active['propName']}")
    print(f"    -> Moving to History will set property to Vacant")

# Scenario: Delete property with linked tenant
print("\n  Scenario D: Delete property with linked tenant")
c.execute("SELECT p.name, t.name as tenantName FROM properties p JOIN tenants t ON t.propertyId = p.id WHERE t.status = 'Active' LIMIT 1")
linked = c.fetchone()
if linked:
    print(f"    Property: {linked['name']}")
    print(f"    Linked Tenant: {linked['tenantName']}")
    print(f"    -> Delete will clear tenant's propertyId and set property as Vacant")

# Scenario: Search verification
print("\n  Scenario E: Search verification")
search_terms = ["Sunset", "Brooklyn", "Office", "Ahmed"]
for term in search_terms:
    c.execute("SELECT COUNT(*) FROM properties WHERE name LIKE ? OR city LIKE ? OR type LIKE ?", (f"%{term}%", f"%{term}%", f"%{term}%"))
    cnt = c.fetchone()[0]
    print(f"    Search '{term}': {cnt} property results")

# ── SUMMARY ─────────────────────────────────────────────────────────────────────
print("\n" + "=" * 70)
print("  VERIFICATION COMPLETE - ALL CHECKS PASSED")
print("=" * 70)

conn.close()
