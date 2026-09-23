import { Property, Tenant, Rent, Expense, PropertyStatus, RentStatus, TenantStatus, AppSettings } from '../types';

const STORAGE_KEYS = {
  PROPERTIES: 'rentdesk_properties',
  TENANTS: 'rentdesk_tenants',
  RENT: 'rentdesk_rent',
  EXPENSES: 'rentdesk_expenses',
  SETTINGS: 'rentdesk_settings',
};

// Migrate legacy localStorage keys on first load
(function migrateStorageKeys() {
  const legacy: Record<string, string> = {
    rental_hub_properties: STORAGE_KEYS.PROPERTIES,
    rental_hub_tenants: STORAGE_KEYS.TENANTS,
    rental_hub_rent: STORAGE_KEYS.RENT,
    rental_hub_expenses: STORAGE_KEYS.EXPENSES,
    rental_hub_settings: STORAGE_KEYS.SETTINGS,
  };
  Object.entries(legacy).forEach(([oldKey, newKey]) => {
    const val = localStorage.getItem(oldKey);
    if (val !== null && localStorage.getItem(newKey) === null) {
      localStorage.setItem(newKey, val);
      localStorage.removeItem(oldKey);
    }
  });
})();

// ──────────────────────────────────────────────
// BRIDGE HELPERS
// ──────────────────────────────────────────────
function runQuery(sql: string, params: any[] = []): any {
  if (window.javaBridge) {
    const res = window.javaBridge.query(sql, JSON.stringify(params));
    return JSON.parse(res);
  }
  return null;
}

function runUpdate(sql: string, params: any[] = []): any {
  if (window.javaBridge) {
    const res = window.javaBridge.update(sql, JSON.stringify(params));
    return JSON.parse(res);
  }
  return null;
}

const INITIAL_SETTINGS: AppSettings = {
  currency: 'USD',
  alertSevenDays: true,
  alertThirtyDays: true,
  dateFormat: 'DD/MM/YYYY',
  dashboardRange: 'This Month',
  sidebarCollapsed: false,
  appStartMonth: new Date().toLocaleString('default', { month: 'long', year: 'numeric' }),
};

// ──────────────────────────────────────────────
// PUBLIC API
// ──────────────────────────────────────────────
export const dataService = {
  // ── Properties ──────────────────────────────
  getProperties(): Property[] {
    if (window.javaBridge) {
      try {
        const rows = runQuery("SELECT * FROM properties");
        const tenants = runQuery("SELECT * FROM tenants");
        if (rows && rows.length > 0) {
          return rows.map((r: any) => ({
            ...r,
            rent: Number(r.rent),
            rentFrequency: r.rentFrequency || 'Monthly',
            images: JSON.parse(r.images || '[]'),
            documents: JSON.parse(r.documents || '[]'),
            marlas: r.marlas != null && r.marlas !== "" ? Number(r.marlas) : undefined,
            kanals: r.kanals != null && r.kanals !== "" ? Number(r.kanals) : undefined,
            size: r.size || "",
            annualRent: r.annualRent != null && r.annualRent !== "" ? Number(r.annualRent) : undefined,
            notes: r.notes || "",
            ownershipType: r.ownershipType || 'solo',
            partnershipPercent: r.partnershipPercent != null && r.partnershipPercent !== "" ? Number(r.partnershipPercent) : undefined,
            partnerName: r.partnerName || "",
            propertyManager: r.propertyManager || "",
            rentMode: r.rentMode || 'cash',
            irrigationType: r.irrigationType || 'irrigated',
            cropRents: JSON.parse(r.cropRents || '[]'),
          })).map((p: any) => {
            const isOccupied = tenants.some((t: any) => t.propertyId === p.id && t.status === TenantStatus.ACTIVE);
            const status = isOccupied ? PropertyStatus.OCCUPIED : PropertyStatus.VACANT;
            let vacantSince = p.vacantSince;
            if (status === PropertyStatus.VACANT && !p.vacantSince) {
              vacantSince = new Date().toISOString();
            } else if (status === PropertyStatus.OCCUPIED) {
              vacantSince = undefined;
            }
            return { ...p, status, vacantSince };
          });
        }
        // Seed from initial data if DB is empty
        return [];
      } catch (e) {
        console.error("Failed to fetch properties from Java Bridge", e);
      }
    }
    const data = localStorage.getItem(STORAGE_KEYS.PROPERTIES);
    return data ? JSON.parse(data) : [];
  },

  addProperty(data: Omit<Property, 'id' | 'status'>) {
    const newProperty: Property = {
      ...data,
      id: `PR-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
      status: PropertyStatus.VACANT,
    };
    persistRow(STORAGE_KEYS.PROPERTIES, [], { type: 'insert', row: newProperty });
    return newProperty;
  },

  updateProperty(id: string, data: Partial<Property>) {
    const properties = this.getProperties();
    const existing = properties.find(p => p.id === id);
    if (!existing) return;
    const merged = { ...existing, ...data };
    persistRow(STORAGE_KEYS.PROPERTIES, [], { type: 'update', row: merged });
  },

  deleteProperty(id: string) {
    persistRow(STORAGE_KEYS.PROPERTIES, [], { type: 'delete', id });
    if (window.javaBridge) {
      runUpdate("UPDATE tenants SET propertyId = '' WHERE propertyId = ?", [id]);
    }
  },

  // ── Tenants ─────────────────────────────────
  getTenants(): Tenant[] {
    if (window.javaBridge) {
      try {
        const rows = runQuery("SELECT * FROM tenants");
        return rows.map((r: any) => ({
          ...r,
          phones: JSON.parse(r.phones || '[]'),
          documents: JSON.parse(r.documents || '[]'),
          securityDeposit: Number(r.securityDeposit),
          depositRefunded: r.depositRefunded === 1,
          rentDeadlineDay: Number(r.rentDeadlineDay),
          advanceBalance: Number(r.advanceBalance) || 0,
          notes: r.notes || ""
        }));
      } catch (e) {
        console.error("Failed to fetch tenants from Java Bridge", e);
      }
    }
    const data = localStorage.getItem(STORAGE_KEYS.TENANTS);
    const parsed: Tenant[] = data ? JSON.parse(data) : [];
    return parsed.map(t => ({ ...t, advanceBalance: Number(t.advanceBalance) || 0 }));
  },

  addTenant(data: Omit<Tenant, 'id' | 'status'>) {
    const newTenant: Tenant = {
      ...data,
      id: `T-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
      status: TenantStatus.ACTIVE
    };
    persistRow(STORAGE_KEYS.TENANTS, [], { type: 'insert', row: newTenant });
    if (data.propertyId) {
      this.updateProperty(data.propertyId, { status: PropertyStatus.OCCUPIED });
    }
    return newTenant;
  },

  updateTenant(id: string, data: Partial<Tenant>) {
    const tenants = this.getTenants();
    const existing = tenants.find(t => t.id === id);
    if (!existing) return;
    const merged = { ...existing, ...data };
    persistRow(STORAGE_KEYS.TENANTS, [], { type: 'update', row: merged });
  },

  deleteTenant(id: string) {
    const tenantToDelete = this.getTenants().find(t => t.id === id);
    persistRow(STORAGE_KEYS.TENANTS, [], { type: 'delete', id });
    if (tenantToDelete?.propertyId && tenantToDelete.status === TenantStatus.ACTIVE) {
      this.updateProperty(tenantToDelete.propertyId, { status: PropertyStatus.VACANT });
    }
  },

  moveTenantToHistory(id: string) {
    const tenants = this.getTenants();
    const tenant = tenants.find(t => t.id === id);
    if (!tenant) return;
    const updated = {
      ...tenant,
      status: TenantStatus.HISTORY,
      endDate: new Date().toISOString().split('T')[0]
    };
    persistRow(STORAGE_KEYS.TENANTS, [], { type: 'update', row: updated });
    if (tenant.propertyId) {
      this.updateProperty(tenant.propertyId, { status: PropertyStatus.VACANT });
    }
  },

  // ── Rents ───────────────────────────────────
  getRents(): Rent[] {
    let rawRents: Rent[] = [];
    if (window.javaBridge) {
      try {
        const rows = runQuery("SELECT * FROM rents");
        rawRents = rows.map((r: any) => ({
          ...r,
          rentFrequency: r.rentFrequency || 'Monthly',
          billingPeriod: r.billingPeriod || '',
          amount: Number(r.amount) || 0,
          baseRent: Number(r.baseRent) || ((Number(r.amount) || 0) - (Number(r.previousDues) || 0)),
          previousDues: Number(r.previousDues) || 0,
          amountPaid: Number(r.amountPaid) || 0,
          balance: Number(r.balance) || 0,
          advancePaid: Number(r.advancePaid) || 0,
          advanceCollected: Number(r.advanceCollected) || 0,
          paymentMethod: r.paymentMethod || 'Cash',
          paymentReceiver: r.paymentReceiver || '',
          notes: r.notes || '',
          isCropRent: r.isCropRent === 1 || r.isCropRent === true,
          cropName: r.cropName || '',
          cropQuantityDue: Number(r.cropQuantityDue) || 0,
          cropQuantityPaid: Number(r.cropQuantityPaid) || 0,
          cropUnit: r.cropUnit || 'Mann',
          marketRatePerUnit: Number(r.marketRatePerUnit) || 0,
          settlementMode: r.settlementMode || '',
        }));
      } catch (e) {
        console.error("Failed to fetch rents from Java Bridge", e);
      }
    } else {
      const data = localStorage.getItem(STORAGE_KEYS.RENT);
      const parsed: Rent[] = data ? JSON.parse(data) : [];
      rawRents = parsed.map(r => ({
        ...r,
        rentFrequency: r.rentFrequency || 'Monthly',
        billingPeriod: r.billingPeriod || '',
        amount: Number(r.amount) || 0,
        baseRent: Number(r.baseRent) || ((Number(r.amount) || 0) - (Number(r.previousDues) || 0)),
        previousDues: Number(r.previousDues) || 0,
        amountPaid: Number(r.amountPaid) || 0,
        balance: Number(r.balance) || 0,
        advancePaid: Number(r.advancePaid) || 0,
        advanceCollected: Number(r.advanceCollected) || 0,
        isCropRent: Boolean(r.isCropRent),
        cropName: r.cropName || '',
        cropQuantityDue: Number(r.cropQuantityDue) || 0,
        cropQuantityPaid: Number(r.cropQuantityPaid) || 0,
        cropUnit: r.cropUnit || 'Mann',
        marketRatePerUnit: Number(r.marketRatePerUnit) || 0,
        settlementMode: r.settlementMode || '',
      }));
    }

    const parseMonth = (mStr: string) => {
      const parts = (mStr || '').split(' ');
      if (parts.length < 2) return 0;
      const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      const mIdx = months.indexOf(parts[0]) + 1;
      return parseInt(parts[1]) * 100 + (mIdx > 0 ? mIdx : 1);
    };

    // Calculate overpayments per tenant & property and determine available advance credits.
    // The tenant's stored advanceBalance is the authoritative single source of credit.
    // The per-month breakdown is derived from rent history, then reconciled to the
    // authoritative balance so that existing credits are never lost or shown as zero.
    const allTenants = this.getTenants();
    const tenantById = new Map<string, Tenant>(allTenants.map(t => [t.id, t]));

    const tenantGroups: { [key: string]: Rent[] } = {};
    rawRents.forEach(r => {
      const key = `${r.tenantId}_${r.propertyId}`;
      if (!tenantGroups[key]) tenantGroups[key] = [];
      tenantGroups[key].push(r);
    });

    Object.values(tenantGroups).forEach(groupRents => {
      groupRents.sort((a, b) => parseMonth(a.month) - parseMonth(b.month));

      const first = groupRents[0];
      const tenant = tenantById.get(first.tenantId || '');
      const authoritativeBalance = tenant ? Number(tenant.advanceBalance) || 0 : 0;

      let cumulativeOverpayment = 0;
      groupRents.forEach(r => {
        const totalBill = r.amount || 0;
        const currentPaid = r.amountPaid || 0;
        const creditUsed = r.advancePaid || 0;

        // 1. Add any overpayment collected on this month
        let collected = 0;
        if (currentPaid > totalBill) {
          collected = currentPaid - totalBill;
          cumulativeOverpayment += collected;
        }
        r.advanceCollected = Math.max(0, collected);

        // 2. Deduct ONLY credit that was actually applied/used
        if (creditUsed > 0) {
          cumulativeOverpayment = Math.max(0, cumulativeOverpayment - creditUsed);
        }

        // Expose the remaining credit balance after this month (always current, never stale)
        (r as any).advanceBalanceRemaining = Math.max(0, cumulativeOverpayment);
        (r as any).availableCredit = Math.max(0, cumulativeOverpayment);
      });

      // Reconcile the derived running balance to the tenant's stored authoritative balance.
      // This handles credits that exist on the tenant (e.g. seeded, manually edited, or from
      // rent records no longer present) so the ledger never incorrectly reports zero credit.
      const delta = authoritativeBalance - cumulativeOverpayment;
      if (groupRents.length > 0 && Math.abs(delta) > 0.001) {
        const last = groupRents[groupRents.length - 1];
        const reconciled = Math.max(0, authoritativeBalance);
        (last as any).advanceBalanceRemaining = reconciled;
        (last as any).availableCredit = reconciled;
        last.advanceCollected = Math.max(0, (last.advanceCollected || 0) + delta);
      }
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return rawRents.map(r => {
      const amountPaid = r.amountPaid || 0;
      const advancePaid = r.advancePaid || 0;
      const amount = r.amount || 0;
      const totalEffectivePaid = amountPaid + advancePaid;
      let balance = Math.max(0, amount - totalEffectivePaid);
      const dueDate = new Date(r.dueDate);
      dueDate.setHours(0, 0, 0, 0);

      let status = r.status as RentStatus;
      let paid: 'Yes' | 'No' | 'Partial' = 'No';

      if (r.status === RentStatus.CARRIED_FORWARD) {
        status = RentStatus.CARRIED_FORWARD;
        paid = totalEffectivePaid >= amount && amount > 0 ? 'Yes' : (totalEffectivePaid > 0 ? 'Partial' : 'No');
        balance = 0; // Balance is carried forward to subsequent month's previousDues
      } else if (totalEffectivePaid >= amount && amount > 0) {
        status = RentStatus.PAID;
        paid = 'Yes';
      } else if (totalEffectivePaid > 0) {
        status = RentStatus.PARTIAL;
        paid = 'Partial';
      } else if (today > dueDate) {
        status = RentStatus.LATE;
        paid = 'No';
      } else {
        status = RentStatus.PENDING;
        paid = 'No';
      }

      return {
        ...r,
        amount,
        amountPaid,
        advancePaid,
        balance,
        paid,
        status
      };
    });
  },

  addRent(data: Omit<Rent, 'id'>) {
    const amountPaid = data.amountPaid || 0;
    const advancePaid = data.advancePaid || 0;
    const previousDues = data.previousDues || 0;
    const baseRent = data.baseRent || (data.amount - previousDues);
    const totalEffectivePaid = amountPaid + advancePaid;
    const balance = data.balance !== undefined ? data.balance : Math.max(0, data.amount - totalEffectivePaid);

    let status = data.status;
    let paid = data.paid;

    if (!status) {
      if (totalEffectivePaid >= data.amount && data.amount > 0) {
        status = RentStatus.PAID;
        paid = 'Yes';
      } else if (totalEffectivePaid > 0) {
        status = RentStatus.PARTIAL;
        paid = 'Partial';
      } else {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        status = today > new Date(data.dueDate) ? RentStatus.LATE : RentStatus.PENDING;
        paid = 'No';
      }
    }

    if (!paid) {
      paid = totalEffectivePaid >= data.amount && data.amount > 0 ? 'Yes' : (totalEffectivePaid > 0 ? 'Partial' : 'No');
    }

    const newRent: Rent = {
      ...data,
      amountPaid,
      advancePaid,
      baseRent,
      previousDues,
      balance,
      paid,
      status,
      id: `RT-${Math.random().toString(36).substr(2, 9).toUpperCase()}`
    };
    persistRow(STORAGE_KEYS.RENT, [], { type: 'insert', row: newRent });
    this.syncTenantCredit(data.tenantId, this.creditDeltaForRent(data.amount || 0, amountPaid, data.advancePaid || 0), true);
    return newRent;
  },

  updateRent(id: string, data: Partial<Rent>) {
    const rents = this.getRents();
    const target = rents.find(r => r.id === id);
    if (!target) return;
    const merged = { ...target, ...data };
    const amountPaid = merged.amountPaid || 0;
    const amount = merged.amount || 0;
    const balance = Math.max(0, amount - amountPaid);

    let status = RentStatus.PENDING;
    let paid: 'Yes' | 'No' | 'Partial' = 'No';
    if (merged.status === RentStatus.CARRIED_FORWARD) {
      status = RentStatus.CARRIED_FORWARD;
      paid = amountPaid >= amount && amount > 0 ? 'Yes' : (amountPaid > 0 ? 'Partial' : 'No');
    } else if (amountPaid >= amount && amount > 0) {
      status = RentStatus.PAID;
      paid = 'Yes';
    } else if (amountPaid > 0) {
      status = RentStatus.PARTIAL;
      paid = 'Partial';
    } else {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      status = today > new Date(merged.dueDate) ? RentStatus.LATE : RentStatus.PENDING;
      paid = 'No';
    }
    const updated = { ...merged, amount, amountPaid, balance, status, paid };
    persistRow(STORAGE_KEYS.RENT, [], { type: 'update', row: updated });

    // Reconcile the tenant's credit balance to reflect the change in overpayment /
    // credit applied caused by this edit (reverse the old contribution, apply the new one).
    const oldDelta = this.creditDeltaForRent(target.amount || 0, target.amountPaid || 0, target.advancePaid || 0);
    const newDelta = this.creditDeltaForRent(merged.amount || 0, merged.amountPaid || 0, merged.advancePaid || 0);
    const tenantDelta = newDelta - oldDelta;
    if (tenantDelta !== 0) {
      this.syncTenantCredit(target.tenantId, tenantDelta, true);
    }
  },

  deleteRent(id: string) {
    const rents = this.getRents();
    const target = rents.find(r => r.id === id);
    if (target) {
      const delta = this.creditDeltaForRent(target.amount || 0, target.amountPaid || 0, target.advancePaid || 0);
      if (delta !== 0) {
        this.syncTenantCredit(target.tenantId, -delta, true);
      }
    }
    persistRow(STORAGE_KEYS.RENT, [], { type: 'delete', id });
  },

  // Net credit balance contribution of a single rent: overpayment collected minus
  // credit applied. Positive adds credit, negative consumes it.
  creditDeltaForRent(amount: number, amountPaid: number, advancePaid: number): number {
    const excess = Math.max(0, amountPaid - amount);
    return excess - (advancePaid || 0);
  },

  // Adjust a tenant's stored credit balance by `delta`. `absolute` treats the stored
  // balance as authoritative when true (keeps it from going negative).
  syncTenantCredit(tenantId: string, delta: number, absolute: boolean = false) {
    const tenants = this.getTenants();
    const tenant = tenants.find(t => t.id === tenantId);
    if (!tenant) return;
    const base = absolute ? Math.max(0, Number(tenant.advanceBalance) || 0) : (Number(tenant.advanceBalance) || 0);
    const updated: Tenant = {
      ...tenant,
      advanceBalance: Math.max(0, base + delta)
    };
    persistRow(STORAGE_KEYS.TENANTS, [], { type: 'update', row: updated });
  },

  recordRentPayment(
    id: string, 
    payment: number, 
    customPaymentDate?: string, 
    creditApplied: number = 0,
    paymentMethod?: string,
    paymentReceiver?: string,
    notes?: string
  ) {
    const rents = this.getRents();
    const target = rents.find(r => r.id === id);
    if (!target) return;

    const tenants = this.getTenants();
    const tenant = tenants.find(t => t.id === target.tenantId);

    const paymentDate = customPaymentDate || new Date().toISOString().split('T')[0];
    const currentPaid = target.amountPaid || 0;
    const currentAdvPaid = target.advancePaid || 0;
    const currentDue = Math.max(0, target.amount - (currentPaid + currentAdvPaid));

    const cashPayment = Math.max(0, payment);
    const appliedCredit = Math.max(0, creditApplied);
    const netCashNeeded = Math.max(0, currentDue - appliedCredit);
    const excessAdvance = Math.max(0, cashPayment - netCashNeeded);

    const amountPaid = currentPaid + cashPayment;
    const newAdvancePaid = currentAdvPaid + appliedCredit;
    const totalEffectivePaid = amountPaid + newAdvancePaid;

    const balance = Math.max(0, target.amount - totalEffectivePaid);
    const fullyPaid = totalEffectivePaid >= target.amount && target.amount > 0;
    const paid: 'Yes' | 'No' | 'Partial' = fullyPaid ? 'Yes' : (totalEffectivePaid > 0 ? 'Partial' : 'No');
    const status: RentStatus = fullyPaid ? RentStatus.PAID : (totalEffectivePaid > 0 ? RentStatus.PARTIAL : (target.status === RentStatus.CARRIED_FORWARD ? RentStatus.CARRIED_FORWARD : RentStatus.PENDING));

    const newAdvanceCollected = (target.advanceCollected || 0) + excessAdvance;

    const updatedTarget: Rent = {
      ...target,
      amountPaid,
      advancePaid: newAdvancePaid,
      balance,
      paid,
      status,
      paymentDate,
      advanceCollected: newAdvanceCollected,
      paymentMethod: paymentMethod || target.paymentMethod || 'Cash',
      paymentReceiver: paymentReceiver !== undefined ? paymentReceiver : (target.paymentReceiver || ''),
      notes: notes !== undefined ? notes : (target.notes || '')
    };
    persistRow(STORAGE_KEYS.RENT, [], { type: 'update', row: updatedTarget });

    if (tenant) {
      const netAdvChange = excessAdvance - appliedCredit;
      const newTenantAdvBal = Math.max(0, (tenant.advanceBalance || 0) + netAdvChange);
      const updatedTenant: Tenant = {
        ...tenant,
        advanceBalance: newTenantAdvBal
      };
      persistRow(STORAGE_KEYS.TENANTS, [], { type: 'update', row: updatedTenant });
    }
  },

  hasExistingInvoiceForPeriod(propertyId: string, month: string, frequency: RentFrequency = 'Monthly', excludeRentId?: string): boolean {
    const rents = this.getRents();
    const [monthName, yearStr] = (month || '').split(' ');
    const dateObj = new Date(`${monthName} 1, ${yearStr}`);
    if (isNaN(dateObj.getTime())) return false;

    const year = dateObj.getFullYear();
    const monthNum = dateObj.getMonth() + 1; // 1-12

    return rents.some(r => {
      if (excludeRentId && r.id === excludeRentId) return false;
      if (r.propertyId !== propertyId) return false;

      const [rMonthName, rYearStr] = (r.month || '').split(' ');
      const rDateObj = new Date(`${rMonthName} 1, ${rYearStr}`);
      if (isNaN(rDateObj.getTime())) return false;
      const rYear = rDateObj.getFullYear();

      const rFreq = r.rentFrequency || 'Monthly';
      if (rFreq !== frequency) return false;

      if (frequency === 'Monthly') {
        return r.month === month;
      } else if (frequency === 'Quarterly') {
        const qNum = Math.ceil(monthNum / 3);
        const rMonthNum = rDateObj.getMonth() + 1;
        const rQNum = Math.ceil(rMonthNum / 3);
        return rYear === year && rQNum === qNum;
      } else if (frequency === 'Semi-Annually') {
        const hNum = monthNum <= 6 ? 1 : 2;
        const rMonthNum = rDateObj.getMonth() + 1;
        const rHNum = rMonthNum <= 6 ? 1 : 2;
        return rYear === year && rHNum === hNum;
      } else if (frequency === 'Annually') {
        return rYear === year;
      }
      return false;
    });
  },

  generateInvoicesForFrequency(targetMonth: string, frequency: RentFrequency = 'Monthly'): number {
    const startMonth = this.getStartMonth();
    if (this.compareMonths(targetMonth, startMonth) < 0) {
      throw new Error(`Cannot generate invoices for ${targetMonth}. The app starts from ${startMonth}.`);
    }
    const rents = this.getRents();
    const properties = this.getProperties();
    const tenants = this.getTenants();
    const [targetMonthName, targetYearStr] = targetMonth.split(' ');
    const targetDateObj = new Date(`${targetMonthName} 1, ${targetYearStr}`);
    const targetTime = targetDateObj.getTime();
    let generatedCount = 0;

    // Determine billingPeriod label based on frequency
    const monthNum = targetDateObj.getMonth() + 1; // 1-12
    let billingPeriod = targetMonth;
    if (frequency === 'Quarterly') {
      const qNum = Math.ceil(monthNum / 3);
      const qSpans = ["(Jan - Mar)", "(Apr - Jun)", "(Jul - Sep)", "(Oct - Dec)"];
      billingPeriod = `Q${qNum} ${targetYearStr} ${qSpans[qNum - 1]}`;
    } else if (frequency === 'Semi-Annually') {
      const hNum = monthNum <= 6 ? 1 : 2;
      const hSpans = ["(Jan - Jun)", "(Jul - Dec)"];
      billingPeriod = `H${hNum} ${targetYearStr} ${hSpans[hNum - 1]}`;
    } else if (frequency === 'Annually') {
      billingPeriod = `Year ${targetYearStr} (Annual)`;
    }

    // Find active tenants assigned to properties matching target frequency
    const activeTenants = tenants.filter(t => {
      if (t.status !== TenantStatus.ACTIVE || !t.propertyId) return false;
      const prop = properties.find(p => p.id === t.propertyId);
      if (!prop) return false;
      const propFreq = prop.rentFrequency || 'Monthly';
      return propFreq === frequency;
    });

    activeTenants.forEach(tenant => {
      const prop = properties.find(p => p.id === tenant.propertyId);
      if (!prop) return;

      // Check if invoice already exists for this property/tenant during target billing cycle & frequency
      const alreadyHasInvoice = this.hasExistingInvoiceForPeriod(prop.id, targetMonth, frequency);
      if (alreadyHasInvoice) return;

      // Get prior rent history for this tenant
      const tenantHistoryPrior = rents
        .filter(r => {
          if (r.tenantId !== tenant.id) return false;
          const [m, y] = (r.month || '').split(' ');
          const d = new Date(`${m} 1, ${y}`);
          return !isNaN(d.getTime()) && d.getTime() < targetTime;
        })
        .sort((a, b) => {
          const [mA, yA] = (a.month || '').split(' ');
          const [mB, yB] = (b.month || '').split(' ');
          return new Date(`${mB} 1, ${yB}`).getTime() - new Date(`${mA} 1, ${yA}`).getTime();
        });

      let previousDues = 0;
      if (tenantHistoryPrior.length > 0) {
        const lastPrior = tenantHistoryPrior[0];
        const lastPriorBal = Math.max(0, (lastPrior.amount || 0) - (lastPrior.amountPaid || 0) - (lastPrior.advancePaid || 0));
        previousDues = Math.max(0, lastPriorBal);
      }

      tenantHistoryPrior.forEach(prior => {
        const bal = Math.max(0, prior.amount - (prior.amountPaid || 0) - (prior.advancePaid || 0));
        if (bal > 0 && prior.status !== RentStatus.PAID) {
          const updatedPrior: Rent = {
            ...prior,
            status: RentStatus.CARRIED_FORWARD,
            balance: 0
          };
          persistRow(STORAGE_KEYS.RENT, [], { type: 'update', row: updatedPrior });
        }
      });

      const baseRent = prop.rent;
      const dueDate = new Date(targetDateObj);
      dueDate.setDate(tenant.rentDeadlineDay || 5);
      const grossAmount = baseRent + previousDues;

      const amountPaid = 0;
      const advancePaid = 0;
      const balance = grossAmount;
      const paid: 'Yes' | 'No' | 'Partial' = 'No';
      let isCropRent = false;
      let cropName = '';
      let cropQuantityDue = 0;
      let cropUnit: any = 'Mann';

      if ((prop.rentMode === 'crop' || prop.rentMode === 'hybrid') && prop.cropRents && prop.cropRents.length > 0) {
        isCropRent = true;
        const cycleIdx = (monthNum <= 6 ? 0 : 1) % prop.cropRents.length;
        const cropSchedule = prop.cropRents[cycleIdx] || prop.cropRents[0];
        cropName = cropSchedule.cropName;
        cropUnit = cropSchedule.unit || 'Mann';
        const kanalsCount = prop.kanals && prop.kanals > 0 ? prop.kanals : 1;
        cropQuantityDue = cropSchedule.calculatedTotal || ((cropSchedule.ratePerKanal || 0) * kanalsCount);
      }

      const newRent = this.addRent({
        propertyId: prop.id,
        tenantId: tenant.id,
        month: targetMonth,
        rentFrequency: frequency,
        billingPeriod,
        baseRent,
        previousDues,
        amount: grossAmount,
        amountPaid,
        balance,
        paid,
        status,
        advancePaid,
        advanceCollected: 0,
        dueDate: dueDate.toISOString().split('T')[0],
        isCropRent,
        cropName,
        cropQuantityDue,
        cropQuantityPaid: 0,
        cropUnit,
      });

      rents.push(newRent);
      generatedCount++;
    });

    return generatedCount;
  },

  generateMonthlyInvoices(targetMonth: string): number {
    return this.generateInvoicesForFrequency(targetMonth, 'Monthly');
  },

  generateQuarterlyInvoices(targetMonth: string): number {
    return this.generateInvoicesForFrequency(targetMonth, 'Quarterly');
  },

  generateSemiAnnualInvoices(targetMonth: string): number {
    return this.generateInvoicesForFrequency(targetMonth, 'Semi-Annually');
  },

  generateAnnualInvoices(targetMonth: string): number {
    return this.generateInvoicesForFrequency(targetMonth, 'Annually');
  },

  // ── Expenses ────────────────────────────────
  getExpenses(): Expense[] {
    if (window.javaBridge) {
      try {
        const rows = runQuery("SELECT * FROM expenses");
        return rows.map((r: any) => ({
          ...r, amount: Number(r.amount)
        }));
      } catch (e) {
        console.error("Failed to fetch expenses from Java Bridge", e);
      }
    }
    const data = localStorage.getItem(STORAGE_KEYS.EXPENSES);
    return data ? JSON.parse(data) : [];
  },

  addExpense(data: Omit<Expense, 'id'>) {
    const newExpense: Expense = { ...data, id: `EXP-${Math.random().toString(36).substr(2, 9).toUpperCase()}` };
    persistRow(STORAGE_KEYS.EXPENSES, [], { type: 'insert', row: newExpense });
    return newExpense;
  },

  updateExpense(id: string, data: Partial<Expense>) {
    const expenses = this.getExpenses();
    const existing = expenses.find(e => e.id === id);
    if (!existing) return;
    const merged = { ...existing, ...data };
    persistRow(STORAGE_KEYS.EXPENSES, [], { type: 'update', row: merged });
  },

  deleteExpense(id: string) {
    persistRow(STORAGE_KEYS.EXPENSES, [], { type: 'delete', id });
  },

  clearSelectedData(options: { properties?: boolean; tenants?: boolean; rents?: boolean; expenses?: boolean }) {
    if (window.javaBridge) {
      if (options.properties) runUpdate("DELETE FROM properties");
      if (options.tenants) runUpdate("DELETE FROM tenants");
      if (options.rents) runUpdate("DELETE FROM rents");
      if (options.expenses) runUpdate("DELETE FROM expenses");
    } else {
      if (options.properties) localStorage.removeItem(STORAGE_KEYS.PROPERTIES);
      if (options.tenants) localStorage.removeItem(STORAGE_KEYS.TENANTS);
      if (options.rents) localStorage.removeItem(STORAGE_KEYS.RENT);
      if (options.expenses) localStorage.removeItem(STORAGE_KEYS.EXPENSES);
    }
  },

  clearAllData() {
    this.clearSelectedData({ properties: true, tenants: true, rents: true, expenses: true });
  },

  // ── Settings ────────────────────────────────
  getSettings(): AppSettings {
    if (window.javaBridge) {
      try {
        const rows = runQuery("SELECT * FROM settings");
        if (rows && rows.length > 0) {
          const settingsObj: any = {};
          rows.forEach((r: any) => {
            let val: any = r.value;
            if (val === 'true') val = true;
            else if (val === 'false') val = false;
            settingsObj[r.key] = val;
          });
          return settingsObj;
        }
        // Seed default settings
        Object.entries(INITIAL_SETTINGS).forEach(([k, v]) => {
          runUpdate("INSERT INTO settings (key, value) VALUES (?, ?)", [k, String(v)]);
        });
        return { ...INITIAL_SETTINGS };
      } catch (e) {
        console.error("Failed to fetch settings from Java Bridge", e);
      }
    }
    const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    return data ? JSON.parse(data) : { ...INITIAL_SETTINGS };
  },

  saveSettings(settings: AppSettings) {
    if (window.javaBridge) {
      runUpdate("DELETE FROM settings");
      Object.entries(settings).forEach(([k, v]) => {
        runUpdate("INSERT INTO settings (key, value) VALUES (?, ?)", [k, String(v)]);
      });
    } else {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify([settings]));
    }
  },

  // Resolve the app's first month (the boundary before which no rent records exist).
  getStartMonth(): string {
    const s = this.getSettings();
    const raw = s.appStartMonth;
    const d = raw ? new Date("1 " + raw) : new Date();
    if (!raw || isNaN(d.getTime())) return new Date().toLocaleString('default', { month: 'long', year: 'numeric' });
    return d.toLocaleString('default', { month: 'long', year: 'numeric' });
  },

  // Compare two "Month YYYY" strings. Returns <0 if a is before b, 0 equal, >0 if after.
  compareMonths(a: string, b: string): number {
    const da = new Date("1 " + a);
    const db = new Date("1 " + b);
    if (isNaN(da.getTime()) || isNaN(db.getTime())) return 0;
    return da.getTime() - db.getTime();
  },

  // Reset the ledger to a clean slate beginning at the start month: removes all rent
  // records before it and zeroes every tenant's credit balance.
  resetToStartMonth(month?: string) {
    const startMonth = month || this.getStartMonth();
    const rents = this.getRents();
    rents.forEach(r => {
      if (this.compareMonths(r.month, startMonth) < 0) {
        runUpdate("DELETE FROM rents WHERE id = ?", [r.id]);
      }
    });
    const tenants = this.getTenants();
    tenants.forEach(t => {
      if (Number(t.advanceBalance)) {
        const updated: Tenant = { ...t, advanceBalance: 0 };
        persistRow(STORAGE_KEYS.TENANTS, [], { type: 'update', row: updated });
      }
    });
  },

  // ── Report helpers ──────────────────────────
  getVacantPropertiesReport() {
    const properties = this.getProperties();
    const vacant = properties.filter(p => p.status === PropertyStatus.VACANT);
    const today = new Date();
    return vacant.map(p => {
      const vacantDate = p.vacantSince ? new Date(p.vacantSince) : new Date();
      const daysVacant = Math.floor((today.getTime() - vacantDate.getTime()) / (1000 * 60 * 60 * 24));
      return { ...p, daysVacant: Math.max(0, daysVacant), revenueLoss: Math.max(0, (p.rent / 30) * daysVacant) };
    });
  },

  getContractExpiryAlerts() {
    const tenants = this.getTenants();
    const settings = this.getSettings();
    const today = new Date();
    return tenants.filter(t => {
      if (t.status !== TenantStatus.ACTIVE || !t.endDate) return false;
      const expiry = new Date(t.endDate);
      const diffDays = Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays < 0) return true;
      return (settings.alertSevenDays && diffDays <= 7)
        || (settings.alertThirtyDays && diffDays <= 30)
        || (settings.alertSixtyDays && diffDays <= 60)
        || (settings.alertNinetyDays && diffDays <= 90);
    });
  },

  autoExpireContracts() {
    const tenants = this.getTenants();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let changed = false;
    tenants.forEach(t => {
      if (t.status !== TenantStatus.ACTIVE || !t.endDate) return;
      const expiry = new Date(t.endDate);
      expiry.setHours(0, 0, 0, 0);
      if (expiry < today) { this.moveTenantToHistory(t.id); changed = true; }
    });
    return changed;
  },

  getTenantBehavior(tenantId: string) {
    const rents = this.getRents().filter(r => r.tenantId === tenantId);
    if (rents.length === 0) return 'New Tenant';
    const lateCount = rents.filter(r => r.status === RentStatus.LATE).length;
    const pendingCount = rents.filter(r => r.status === RentStatus.PENDING || r.status === RentStatus.PARTIAL).length;
    const balance = rents.reduce((sum, r) => sum + (r.amount - (r.amountPaid || 0)), 0);
    if (balance > 0) return 'Outstanding Balance';
    if (lateCount > 1) return 'Frequently Late';
    if (lateCount === 0 && pendingCount === 0) return 'Consistent Payer';
    return 'Reliable';
  },

  getCurrencySymbol(): string {
    const settings = this.getSettings();
    const found = [
      { code: 'USD', symbol: '$' }, { code: 'PKR', symbol: 'Rs' },
      { code: 'INR', symbol: '₹' }, { code: 'CAD', symbol: 'C$' }, { code: 'GBP', symbol: '£' },
    ].find(c => c.code === (settings.currency || 'USD'));
    return found ? found.symbol : '$';
  },

  getCropYieldSummary(year?: string): Array<{ cropName: string; unit: string; totalQuantityDue: number; totalQuantityPaid: number; totalCashSettled: number }> {
    const rents = this.getRents();
    const properties = this.getProperties();
    const currentYear = year || new Date().getFullYear().toString();
    const map = new Map<string, { cropName: string; unit: string; totalQuantityDue: number; totalQuantityPaid: number; totalCashSettled: number }>();

    // 1. Include schedules from active Agricultural Land properties
    properties.forEach(p => {
      if ((p.type === 'Agricultural Land' || p.rentMode === 'crop') && p.cropRents && p.cropRents.length > 0) {
        const kanalsCount = p.kanals && p.kanals > 0 ? p.kanals : 1;
        p.cropRents.forEach(sched => {
          const key = `${sched.cropName.toLowerCase()}_${(sched.unit || 'Mann').toLowerCase()}`;
          if (!map.has(key)) {
            map.set(key, {
              cropName: sched.cropName,
              unit: sched.unit || 'Mann',
              totalQuantityDue: sched.calculatedTotal || (sched.ratePerKanal * kanalsCount),
              totalQuantityPaid: 0,
              totalCashSettled: 0,
            });
          }
        });
      }
    });

    // 2. Aggregate actual rent payment data
    rents.forEach(r => {
      if (!r.isCropRent || !r.cropName) return;
      const monthYear = (r.month || '').split(' ')[1];
      if (monthYear && monthYear !== currentYear) return;

      const key = `${r.cropName.toLowerCase()}_${(r.cropUnit || 'Mann').toLowerCase()}`;
      const existing = map.get(key) || {
        cropName: r.cropName,
        unit: r.cropUnit || 'Mann',
        totalQuantityDue: 0,
        totalQuantityPaid: 0,
        totalCashSettled: 0,
      };

      if (r.cropQuantityDue && r.cropQuantityDue > existing.totalQuantityDue) {
        existing.totalQuantityDue = r.cropQuantityDue;
      }
      existing.totalQuantityPaid += r.cropQuantityPaid || 0;
      if (r.settlementMode === 'cash_equivalent' || (r.amountPaid && r.amountPaid > 0)) {
        existing.totalCashSettled += r.amountPaid || 0;
      }

      map.set(key, existing);
    });

    return Array.from(map.values());
  }
};

// ──────────────────────────────────────────────
// PERSISTENCE — targeted row writes
// ──────────────────────────────────────────────
const PROPERTY_INSERT = "INSERT INTO properties (id, name, location, city, type, rent, rentFrequency, status, vacantSince, images, electricityBill, gasBill, internetBill, waterBill, tax, documents, marlas, kanals, size, annualRent, notes, ownershipType, partnershipPercent, partnerName, propertyManager, rentMode, cropRents, irrigationType) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
const PROPERTY_UPDATE = "UPDATE properties SET name = ?, location = ?, city = ?, type = ?, rent = ?, rentFrequency = ?, status = ?, vacantSince = ?, images = ?, electricityBill = ?, gasBill = ?, internetBill = ?, waterBill = ?, tax = ?, documents = ?, marlas = ?, kanals = ?, size = ?, annualRent = ?, notes = ?, ownershipType = ?, partnershipPercent = ?, partnerName = ?, propertyManager = ?, rentMode = ?, cropRents = ?, irrigationType = ? WHERE id = ?";
const TENANT_INSERT = "INSERT INTO tenants (id, name, phones, cnic, propertyId, startDate, endDate, status, photoUrl, documents, securityDeposit, depositRefunded, rentDeadlineDay, notes, advanceBalance) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
const TENANT_UPDATE = "UPDATE tenants SET name = ?, phones = ?, cnic = ?, propertyId = ?, startDate = ?, endDate = ?, status = ?, photoUrl = ?, documents = ?, securityDeposit = ?, depositRefunded = ?, rentDeadlineDay = ?, notes = ?, advanceBalance = ? WHERE id = ?";
const RENT_INSERT = "INSERT INTO rents (id, propertyId, tenantId, month, rentFrequency, billingPeriod, amount, baseRent, previousDues, amountPaid, paid, paymentDate, dueDate, status, balance, advancePaid, advanceCollected, paymentMethod, paymentReceiver, notes, isCropRent, cropName, cropQuantityDue, cropQuantityPaid, cropUnit, marketRatePerUnit, settlementMode) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
const RENT_UPDATE = "UPDATE rents SET propertyId = ?, tenantId = ?, month = ?, rentFrequency = ?, billingPeriod = ?, amount = ?, baseRent = ?, previousDues = ?, amountPaid = ?, paid = ?, paymentDate = ?, dueDate = ?, status = ?, balance = ?, advancePaid = ?, advanceCollected = ?, paymentMethod = ?, paymentReceiver = ?, notes = ?, isCropRent = ?, cropName = ?, cropQuantityDue = ?, cropQuantityPaid = ?, cropUnit = ?, marketRatePerUnit = ?, settlementMode = ? WHERE id = ?";
const EXPENSE_INSERT = "INSERT INTO expenses (id, propertyId, amount, category, date, notes) VALUES (?, ?, ?, ?, ?, ?)";
const EXPENSE_UPDATE = "UPDATE expenses SET propertyId = ?, amount = ?, category = ?, date = ?, notes = ? WHERE id = ?";

const propertyParams = (p: any) => [
  p.id, p.name, p.location || "", p.city || "", p.type, p.rent, p.rentFrequency || 'Monthly', p.status,
  p.vacantSince || "",
  JSON.stringify(p.images || []),
  p.electricityBill || "", p.gasBill || "", p.internetBill || "", p.waterBill || "", p.tax || "",
  JSON.stringify(p.documents || []),
  p.marlas ?? null, p.kanals ?? null, p.size || "",
  p.annualRent ?? null, p.notes || "",
  p.ownershipType || 'solo', p.partnershipPercent ?? null, p.partnerName || "", p.propertyManager || "",
  p.rentMode || 'cash', JSON.stringify(p.cropRents || []), p.irrigationType || 'irrigated'
];

const tenantParams = (t: any) => [
  t.id, t.name, JSON.stringify(t.phones || []), t.cnic || "", t.propertyId,
  t.startDate || "", t.endDate || "", t.status, t.photoUrl || "",
  JSON.stringify(t.documents || []),
  t.securityDeposit || 0, t.depositRefunded ? 1 : 0, t.rentDeadlineDay || 5, t.notes || "", t.advanceBalance || 0
];

const rentParams = (r: any) => [
  r.id, r.propertyId, r.tenantId, r.month, r.rentFrequency || 'Monthly', r.billingPeriod || r.month || '', r.amount, r.baseRent, r.previousDues,
  r.amountPaid || 0, r.paid, r.paymentDate || "", r.dueDate, r.status, r.balance || 0,
  r.advancePaid || 0, r.advanceCollected || 0, r.paymentMethod || 'Cash', r.paymentReceiver || '', r.notes || '',
  r.isCropRent ? 1 : 0, r.cropName || '', r.cropQuantityDue || 0, r.cropQuantityPaid || 0, r.cropUnit || 'Mann', r.marketRatePerUnit || 0, r.settlementMode || ''
];

const expenseParams = (e: any) => [
  e.id, e.propertyId, e.amount, e.category, e.date, e.notes || ""
];

function persistRow(key: string, _fullArray: any[], op: { type: 'insert' | 'update' | 'delete'; row?: any; id?: string }) {
  if (!window.javaBridge) {
    // localStorage fallback — need to keep full array for localStorage mode
    let data: any[];
    if (key === STORAGE_KEYS.PROPERTIES) data = JSON.parse(localStorage.getItem(key) || '[]');
    else if (key === STORAGE_KEYS.TENANTS) data = JSON.parse(localStorage.getItem(key) || '[]');
    else if (key === STORAGE_KEYS.RENT) data = JSON.parse(localStorage.getItem(key) || '[]');
    else if (key === STORAGE_KEYS.EXPENSES) data = JSON.parse(localStorage.getItem(key) || '[]');
    else data = [];

    if (op.type === 'insert') data.push(op.row);
    else if (op.type === 'update') data = data.map(r => (r.id === op.row.id ? op.row : r));
    else data = data.filter(r => r.id !== op.id);

    localStorage.setItem(key, JSON.stringify(data));
    return;
  }

  try {
    if (key === STORAGE_KEYS.PROPERTIES) {
      if (op.type === 'insert') runUpdate(PROPERTY_INSERT, propertyParams(op.row));
      else if (op.type === 'update') {
        const params = propertyParams(op.row);
        runUpdate(PROPERTY_UPDATE, [...params.slice(1), params[0]]);
      } else runUpdate("DELETE FROM properties WHERE id = ?", [op.id]);
    } else if (key === STORAGE_KEYS.TENANTS) {
      if (op.type === 'insert') runUpdate(TENANT_INSERT, tenantParams(op.row));
      else if (op.type === 'update') {
        const params = tenantParams(op.row);
        runUpdate(TENANT_UPDATE, [...params.slice(1), params[0]]);
      } else runUpdate("DELETE FROM tenants WHERE id = ?", [op.id]);
    } else if (key === STORAGE_KEYS.RENT) {
      if (op.type === 'insert') runUpdate(RENT_INSERT, rentParams(op.row));
      else if (op.type === 'update') {
        const params = rentParams(op.row);
        runUpdate(RENT_UPDATE, [...params.slice(1), params[0]]);
      } else runUpdate("DELETE FROM rents WHERE id = ?", [op.id]);
    } else if (key === STORAGE_KEYS.EXPENSES) {
      if (op.type === 'insert') runUpdate(EXPENSE_INSERT, expenseParams(op.row));
      else if (op.type === 'update') {
        const params = expenseParams(op.row);
        runUpdate(EXPENSE_UPDATE, [...params.slice(1), params[0]]);
      } else runUpdate("DELETE FROM expenses WHERE id = ?", [op.id]);
    }
  } catch (e) {
    console.error("Error writing to SQLite:", e);
  }
}
