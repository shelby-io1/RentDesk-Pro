import sqlite3
import json
import random
import uuid
from datetime import datetime, timedelta

DB_PATH = r"C:\Users\Shahid Zahoor Khan\OneDrive\Documents\RentDesk Pro\rentdesk_pro.db"

def uid():
    return uuid.uuid4().hex[:9].upper()

def rid(prefix):
    return f"{prefix}-{uid()}"

# ─── Properties ────────────────────────────────────────────────────────────────
properties = [
    {"id": rid("PR"), "name": "Sunset Heights", "location": "123 Sky Way", "city": "New York", "type": "Apartment", "rent": 2500, "status": "Occupied", "electricityBill": "EL-8834", "gasBill": "GA-2291", "internetBill": "IN-5567", "waterBill": "WA-1102", "tax": "NYC-PROP-2024-001", "notes": "Corner unit with skyline views. Recently renovated kitchen."},
    {"id": rid("PR"), "name": "Riverside Complex", "location": "45 River Rd", "city": "New York", "type": "Apartment", "rent": 1800, "status": "Occupied", "electricityBill": "EL-9912", "gasBill": "GA-3344", "internetBill": "IN-6678", "waterBill": "WA-2203", "tax": "NYC-PROP-2024-002", "notes": "2BR unit. Quiet building, good tenants."},
    {"id": rid("PR"), "name": "Oak Park Villa", "location": "78 Oak Street", "city": "Brooklyn", "type": "House", "rent": 3200, "status": "Occupied", "electricityBill": "EL-7723", "gasBill": "GA-4455", "internetBill": "IN-8890", "waterBill": "WA-3304", "tax": "BKN-PROP-2024-003", "notes": "3BR detached house with garage. Yard maintenance included."},
    {"id": rid("PR"), "name": "Downtown Loft", "location": "200 Main St", "city": "Manhattan", "type": "Office", "rent": 4500, "status": "Occupied", "electricityBill": "EL-6611", "gasBill": "GA-5566", "internetBill": "IN-9901", "waterBill": "WA-4405", "tax": "MAN-PROP-2024-004", "notes": "Open-plan office space. High-speed internet included."},
    {"id": rid("PR"), "name": "Greenfield Shop", "location": "55 Market Ave", "city": "Queens", "type": "Shop", "rent": 1500, "status": "Occupied", "electricityBill": "EL-5500", "gasBill": "GA-6677", "internetBill": "IN-1122", "waterBill": "WA-5506", "tax": "QUE-PROP-2024-005", "notes": "Ground floor retail unit. High foot traffic area."},
    {"id": rid("PR"), "name": "Maple Court", "location": "33 Maple Dr", "city": "Brooklyn", "type": "Apartment", "rent": 2100, "status": "Occupied", "electricityBill": "EL-4488", "gasBill": "GA-7788", "internetBill": "IN-3344", "waterBill": "WA-6607", "tax": "BKN-PROP-2024-006", "notes": "1BR with balcony. Near subway station."},
    {"id": rid("PR"), "name": "Hillside Retreat", "location": "900 Hill Rd", "city": "Staten Island", "type": "House", "rent": 2800, "status": "Vacant", "electricityBill": "EL-3377", "gasBill": "GA-8899", "internetBill": "IN-5566", "waterBill": "WA-7708", "tax": "STI-PROP-2024-007", "notes": "4BR house with large backyard. Needs new tenants after renovation."},
    {"id": rid("PR"), "name": "Bayview Tower", "location": "150 Bay St", "city": "Manhattan", "type": "Apartment", "rent": 3500, "status": "Occupied", "electricityBill": "EL-2266", "gasBill": "GA-9900", "internetBill": "IN-7788", "waterBill": "WA-8809", "tax": "MAN-PROP-2024-008", "notes": "Penthouse floor unit. Premium finishes throughout."},
    {"id": rid("PR"), "name": "Cedar Lane Plot", "location": "Cedar Lane Block C", "city": "Queens", "type": "Plot", "rent": 800, "status": "Vacant", "tax": "QUE-PROP-2024-009", "size": "2 Kanal 5 Marla", "notes": "Residential plot. Suitable for construction. Currently undeveloped."},
    {"id": rid("PR"), "name": "Harbor View Office", "location": "88 Harbor Blvd", "city": "Manhattan", "type": "Office", "rent": 5000, "status": "Occupied", "electricityBill": "EL-1155", "gasBill": "GA-0011", "internetBill": "IN-2233", "waterBill": "WA-9910", "tax": "MAN-PROP-2024-010", "notes": "Class A office space. 24/7 access. Conference room included."},
]

# ─── Tenants ────────────────────────────────────────────────────────────────────
tenants = [
    # Active tenants (assigned to occupied properties)
    {"id": rid("T"), "name": "Ahmed Khan", "phones": ["+1-212-555-0101", "+1-212-555-0102"], "cnic": "35202-1234567-1", "propertyId": properties[0]["id"], "startDate": "2024-09-01", "endDate": "2025-08-31", "status": "Active", "securityDeposit": 5000, "depositRefunded": False, "rentDeadlineDay": 5, "notes": "Excellent tenant. Always pays on time."},
    {"id": rid("T"), "name": "Sarah Johnson", "phones": ["+1-718-555-0201"], "cnic": "35202-2345678-2", "propertyId": properties[1]["id"], "startDate": "2024-10-01", "endDate": "2025-09-30", "status": "Active", "securityDeposit": 3600, "depositRefunded": False, "rentDeadlineDay": 10, "notes": "Quiet tenant. No complaints."},
    {"id": rid("T"), "name": "Michael Chen", "phones": ["+1-917-555-0301", "+1-917-555-0302"], "cnic": "35202-3456789-3", "propertyId": properties[2]["id"], "startDate": "2024-07-15", "endDate": "2025-07-14", "status": "Active", "securityDeposit": 6400, "depositRefunded": False, "rentDeadlineDay": 1, "notes": "Family of 4. Long-term tenant."},
    {"id": rid("T"), "name": "Fatima Zahra", "phones": ["+1-646-555-0401"], "cnic": "35202-4567890-4", "propertyId": properties[3]["id"], "startDate": "2024-11-01", "endDate": "2025-10-31", "status": "Active", "securityDeposit": 9000, "depositRefunded": False, "rentDeadlineDay": 5, "notes": "Tech startup founder. Business use only."},
    {"id": rid("T"), "name": "James Wilson", "phones": ["+1-347-555-0501", "+1-347-555-0502"], "cnic": "35202-5678901-5", "propertyId": properties[4]["id"], "startDate": "2025-01-01", "endDate": "2025-12-31", "status": "Active", "securityDeposit": 3000, "depositRefunded": False, "rentDeadlineDay": 15, "notes": "Retail shop. Good business."},
    {"id": rid("T"), "name": "Ayesha Malik", "phones": ["+1-212-555-0601"], "cnic": "35202-6789012-6", "propertyId": properties[5]["id"], "startDate": "2025-02-01", "endDate": "2026-01-31", "status": "Active", "securityDeposit": 4200, "depositRefunded": False, "rentDeadlineDay": 5, "notes": "Young professional. Very reliable."},
    {"id": rid("T"), "name": "Robert Davis", "phones": ["+1-917-555-0701", "+1-917-555-0702"], "cnic": "35202-7890123-7", "propertyId": properties[7]["id"], "startDate": "2024-06-01", "endDate": "2025-05-31", "status": "Active", "securityDeposit": 7000, "depositRefunded": False, "rentDeadlineDay": 1, "notes": "Executive tenant. Premium unit."},
    {"id": rid("T"), "name": "Omar Farooq", "phones": ["+1-646-555-0801"], "cnic": "35202-8901234-8", "propertyId": properties[9]["id"], "startDate": "2024-08-01", "endDate": "2025-07-31", "status": "Active", "securityDeposit": 10000, "depositRefunded": False, "rentDeadlineDay": 10, "notes": "Corporate lease. Company pays directly."},
    # Former tenants (history)
    {"id": rid("T"), "name": "David Brown", "phones": ["+1-212-555-0901"], "cnic": "35202-9012345-9", "propertyId": properties[6]["id"], "startDate": "2023-01-01", "endDate": "2024-06-30", "status": "History", "securityDeposit": 5600, "depositRefunded": True, "rentDeadlineDay": 5, "notes": "Moved out after lease ended. Good tenant."},
    {"id": rid("T"), "name": "Lisa Anderson", "phones": ["+1-718-555-1001", "+1-718-555-1002"], "cnic": "35202-0123456-0", "propertyId": properties[0]["id"], "startDate": "2022-03-01", "endDate": "2024-02-28", "status": "History", "securityDeposit": 5000, "depositRefunded": True, "rentDeadlineDay": 5, "notes": "Previous tenant at Sunset Heights. Relocated."},
    {"id": rid("T"), "name": "Hassan Ali", "phones": ["+1-347-555-1101"], "cnic": "35202-1112233-1", "propertyId": properties[1]["id"], "startDate": "2022-06-01", "endDate": "2024-05-31", "status": "History", "securityDeposit": 3600, "depositRefunded": False, "rentDeadlineDay": 10, "notes": "Left due to job relocation. Deposit pending refund."},
    {"id": rid("T"), "name": "Emma Taylor", "phones": ["+1-917-555-1201"], "cnic": "35202-2223344-2", "propertyId": properties[5]["id"], "startDate": "2023-04-01", "endDate": "2024-03-31", "status": "History", "securityDeposit": 4200, "depositRefunded": True, "rentDeadlineDay": 5, "notes": "Temporary stay. Moved to own property."},
    {"id": rid("T"), "name": "Yusuf Patel", "phones": ["+1-212-555-1301", "+1-212-555-1302"], "cnic": "35202-3334455-3", "propertyId": properties[4]["id"], "startDate": "2022-09-01", "endDate": "2024-08-31", "status": "History", "securityDeposit": 3000, "depositRefunded": True, "rentDeadlineDay": 15, "notes": "Former shop tenant. Business closed."},
    {"id": rid("T"), "name": "Maria Garcia", "phones": ["+1-646-555-1401"], "cnic": "35202-4445566-4", "propertyId": properties[7]["id"], "startDate": "2023-08-01", "endDate": "2024-07-31", "status": "History", "securityDeposit": 7000, "depositRefunded": False, "rentDeadlineDay": 1, "notes": "Lease expired. Deposit pending. Moved abroad."},
]

# ─── Rent Records (24 months: Sept 2024 - Aug 2026) ────────────────────────────
MONTH_NAMES = [
    "September 2024", "October 2024", "November 2024", "December 2024",
    "January 2025", "February 2025", "March 2025", "April 2025",
    "May 2025", "June 2025", "July 2025", "August 2025",
    "September 2025", "October 2025", "November 2025", "December 2025",
    "January 2026", "February 2026", "March 2026", "April 2026",
    "May 2026", "June 2026", "July 2026", "August 2026",
]

def get_due_date(month_str, deadline_day):
    parts = month_str.split()
    month_name = parts[0]
    year = int(parts[1])
    month_map = {"January":1,"February":2,"March":3,"April":4,"May":5,"June":6,
                 "July":7,"August":8,"September":9,"October":10,"November":11,"December":12}
    m = month_map[month_name]
    day = min(deadline_day, 28)
    return f"{year}-{m:02d}-{day:02d}"

# Map of property_id -> tenant for active tenants
prop_tenant_map = {}
for t in tenants:
    if t["status"] == "Active":
        prop_tenant_map[t["propertyId"]] = t

# Former tenants used for early months
former_tenant_map = {}
for t in tenants:
    if t["status"] == "History":
        former_tenant_map[t["propertyId"]] = t

rents = []
for month_str in MONTH_NAMES:
    month_num = MONTH_NAMES.index(month_str)
    for prop in properties:
        tenant = prop_tenant_map.get(prop["id"])
        if not tenant:
            continue

        # Skip if tenant's lease doesn't cover this month
        start = datetime.strptime(tenant["startDate"], "%Y-%m-%d")
        end = datetime.strptime(tenant["endDate"], "%Y-%m-%d")
        parts = month_str.split()
        month_map = {"January":1,"February":2,"March":3,"April":4,"May":5,"June":6,
                     "July":7,"August":8,"September":9,"October":10,"November":11,"December":12}
        month_date = datetime(int(parts[1]), month_map[parts[0]], 1)
        if month_date < start or month_date > end:
            continue

        base_rent = prop["rent"]
        due_date = get_due_date(month_str, tenant["rentDeadlineDay"])

        # Simulate realistic payment patterns
        r = random.random()

        if r < 0.55:
            # Fully paid on time
            amount_paid = base_rent
            status = "Paid"
            paid = "Yes"
            balance = 0
            payment_date = due_date
        elif r < 0.70:
            # Paid late (5-15 days after due)
            amount_paid = base_rent
            status = "Paid"
            paid = "Yes"
            balance = 0
            dd = datetime.strptime(due_date, "%Y-%m-%d")
            payment_date = (dd + timedelta(days=random.randint(5, 15))).strftime("%Y-%m-%d")
        elif r < 0.82:
            # Partial payment
            amount_paid = int(base_rent * random.uniform(0.4, 0.8))
            status = "Partial"
            paid = "Partial"
            balance = base_rent - amount_paid
            dd = datetime.strptime(due_date, "%Y-%m-%d")
            payment_date = (dd + timedelta(days=random.randint(1, 10))).strftime("%Y-%m-%d")
        elif r < 0.92:
            # Late - not paid yet (only for recent months)
            if month_num >= 20:
                amount_paid = 0
                status = "Late"
                paid = "No"
                balance = base_rent
                payment_date = ""
            else:
                # For older months, assume eventually paid late
                amount_paid = base_rent
                status = "Paid"
                paid = "Yes"
                balance = 0
                dd = datetime.strptime(due_date, "%Y-%m-%d")
                payment_date = (dd + timedelta(days=random.randint(10, 25))).strftime("%Y-%m-%d")
        else:
            # Pending - current month or next month
            if month_num >= 22:
                amount_paid = 0
                status = "Pending"
                paid = "No"
                balance = base_rent
                payment_date = ""
            else:
                amount_paid = base_rent
                status = "Paid"
                paid = "Yes"
                balance = 0
                payment_date = due_date

        rents.append({
            "id": rid("RT"),
            "propertyId": prop["id"],
            "tenantId": tenant["id"],
            "month": month_str,
            "amount": base_rent,
            "baseRent": base_rent,
            "previousDues": 0,
            "amountPaid": amount_paid,
            "paid": paid,
            "paymentDate": payment_date,
            "dueDate": due_date,
            "status": status,
            "balance": balance,
        })

# ─── Expenses ───────────────────────────────────────────────────────────────────
expense_categories = ["Maintenance", "Utilities", "Tax", "Legal", "Insurance"]
expense_notes = {
    "Maintenance": ["Plumbing repair", "Electrical work", "Roof inspection", "Painting common area", "HVAC servicing", "Appliance replacement", "Landscaping", "Pest control", "Floor refinishing", "Window repair"],
    "Utilities": ["Water bill Q4", "Electric bill Q1", "Gas bill Q2", "Sewer maintenance", "Trash collection fee", "Internet infrastructure"],
    "Tax": ["Annual property tax", "Quarterly tax payment", "Assessment fee", "Municipal tax"],
    "Legal": ["Lease agreement review", "Tenant dispute resolution", "License renewal", "Legal consultation"],
    "Insurance": ["Property insurance annual", "Liability insurance", "Flood insurance rider", "Insurance renewal"],
}

expenses = []
for i in range(25):
    cat = random.choice(expense_categories)
    prop = random.choice(properties)
    # Spread expenses over 24 months
    months_back = random.randint(0, 23)
    exp_date = (datetime(2026, 8, 25) - timedelta(days=months_back * 30 + random.randint(0, 29))).strftime("%Y-%m-%d")

    if cat == "Maintenance":
        amount = random.randint(100, 2500)
    elif cat == "Utilities":
        amount = random.randint(150, 800)
    elif cat == "Tax":
        amount = random.randint(500, 5000)
    elif cat == "Legal":
        amount = random.randint(200, 3000)
    else:
        amount = random.randint(300, 2000)

    expenses.append({
        "id": rid("EXP"),
        "propertyId": prop["id"],
        "amount": amount,
        "category": cat,
        "date": exp_date,
        "notes": random.choice(expense_notes[cat]),
    })

# ─── Write to SQLite ────────────────────────────────────────────────────────────
conn = sqlite3.connect(DB_PATH)
c = conn.cursor()

# Clear existing data
c.execute("DELETE FROM properties")
c.execute("DELETE FROM tenants")
c.execute("DELETE FROM rents")
c.execute("DELETE FROM expenses")
c.execute("DELETE FROM settings")

# Insert properties
for p in properties:
    c.execute(
        "INSERT INTO properties (id, name, location, city, type, rent, status, vacantSince, images, electricityBill, gasBill, internetBill, waterBill, tax, documents, marlas, kanals, size, annualRent, notes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        [p["id"], p["name"], p["location"], p["city"], p["type"], p["rent"], p["status"], p.get("vacantSince", ""),
         "[]", p.get("electricityBill", ""), p.get("gasBill", ""), p.get("internetBill", ""), p.get("waterBill", ""),
         p.get("tax", ""), "[]", None, None, p.get("size", ""), None, p.get("notes", "")]
    )

# Insert tenants
for t in tenants:
    c.execute(
        "INSERT INTO tenants (id, name, phones, cnic, propertyId, startDate, endDate, status, photoUrl, documents, securityDeposit, depositRefunded, rentDeadlineDay, notes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        [t["id"], t["name"], json.dumps(t["phones"]), t["cnic"], t["propertyId"],
         t["startDate"], t["endDate"], t["status"], "", "[]",
         t["securityDeposit"], 1 if t["depositRefunded"] else 0, t["rentDeadlineDay"], t.get("notes", "")]
    )

# Insert rents
for r in rents:
    c.execute(
        "INSERT INTO rents (id, propertyId, tenantId, month, amount, baseRent, previousDues, amountPaid, paid, paymentDate, dueDate, status, balance, advancePaid, advanceCollected, paymentMethod, paymentReceiver, notes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        [r["id"], r["propertyId"], r["tenantId"], r["month"], r["amount"], r["baseRent"],
         r["previousDues"], r["amountPaid"], r["paid"], r["paymentDate"], r["dueDate"],
         r["status"], r["balance"], r.get("advancePaid", 0), r.get("advanceCollected", 0),
         r.get("paymentMethod", "Cash"), r.get("paymentReceiver", ""), r.get("notes", "")]
    )

# Insert expenses
for e in expenses:
    c.execute(
        "INSERT INTO expenses (id, propertyId, amount, category, date, notes) VALUES (?,?,?,?,?,?)",
        [e["id"], e["propertyId"], e["amount"], e["category"], e["date"], e["notes"]]
    )

# Insert default settings
settings = {
    "currency": "PKR",
    "alertSevenDays": "true",
    "alertThirtyDays": "true",
    "dateFormat": "DD/MM/YYYY",
    "dashboardRange": "All Time",
    "sidebarCollapsed": "false",
}
for k, v in settings.items():
    c.execute("INSERT INTO settings (key, value) VALUES (?,?)", [k, v])

conn.commit()

# Verify
c.execute("SELECT COUNT(*) FROM properties")
prop_count = c.fetchone()[0]
c.execute("SELECT COUNT(*) FROM tenants")
tenant_count = c.fetchone()[0]
c.execute("SELECT COUNT(*) FROM rents")
rent_count = c.fetchone()[0]
c.execute("SELECT COUNT(*) FROM expenses")
exp_count = c.fetchone()[0]
c.execute("SELECT COUNT(*) FROM settings")
set_count = c.fetchone()[0]

conn.close()

print(f"=== SEED COMPLETE ===")
print(f"Properties: {prop_count}")
print(f"Tenants:    {tenant_count}")
print(f"Rents:      {rent_count}")
print(f"Expenses:   {exp_count}")
print(f"Settings:   {set_count}")
print(f"Total records: {prop_count + tenant_count + rent_count + exp_count + set_count}")
