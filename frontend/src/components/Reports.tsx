import React from 'react';
import {
  Printer, FileDown, CalendarRange, Wallet, Clock,
  Landmark, Receipt, CheckCircle2, TrendingUp, AlertTriangle, ChevronDown, Filter,
  SlidersHorizontal, RotateCcw, Check, X
} from 'lucide-react';
import { dataService } from '../services/dataService';
import { reportService } from '../services/reportService';
import { Rent, Expense, RentStatus, PropertyStatus } from '../types';
import { formatDate } from '../utils/dateUtils';
import { StatusBadge } from './Dashboard';

type PeriodType = 'thisMonth' | 'last6Months' | 'thisYear' | 'allTime' | 'selectedMonth' | 'custom';

interface PeriodWindow {
  label: string;
  start: Date;
  end: Date;
}

const PERIOD_OPTIONS: { id: PeriodType; label: string }[] = [
  { id: 'thisMonth', label: 'This Month' },
  { id: 'last6Months', label: 'Last 6 Months' },
  { id: 'thisYear', label: 'This Year' },
  { id: 'allTime', label: 'All Time' },
  { id: 'selectedMonth', label: 'Selected Month' },
  { id: 'custom', label: 'Custom Range' },
];

const monthToDate = (monthStr: string) => new Date('1 ' + monthStr);

const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];

const pad2 = (v: number) => String(v).padStart(2, '0');

const toInputValue = (d: Date) =>
  `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

export function Reports() {
  const properties = dataService.getProperties();
  const tenants = dataService.getTenants();
  const settings = dataService.getSettings();
  const currencySymbol = dataService.getCurrencySymbol();

  const [rents] = React.useState<Rent[]>(dataService.getRents());
  const [expenses] = React.useState<Expense[]>(dataService.getExpenses());

  const [periodType, setPeriodType] = React.useState<PeriodType>('thisMonth');
  const [selectedMonth, setSelectedMonth] = React.useState<string>(
    new Date().toLocaleString('default', { month: 'long', year: 'numeric' })
  );
  const [selectedYear, setSelectedYear] = React.useState<number>(() => new Date().getFullYear());
  const [showMonthPicker, setShowMonthPicker] = React.useState(false);
  const [customStart, setCustomStart] = React.useState<string>(() => toInputValue(new Date(new Date().getFullYear(), 0, 1)));
  const [customEnd, setCustomEnd] = React.useState<string>(() => toInputValue(new Date()));

  const [isExporting, setIsExporting] = React.useState(false);

  const [propertyStatusFilter, setPropertyStatusFilter] = React.useState<string>('All');
  const [ownerFilter, setOwnerFilter] = React.useState<string>('All');
  const [rentStatusFilter, setRentStatusFilter] = React.useState<string>('All');
  const [managerFilter, setManagerFilter] = React.useState<string>('All');
  const [collapsed, setCollapsed] = React.useState(false);
  const [isFilterModalOpen, setIsFilterModalOpen] = React.useState(false);

  const activeFilterCount = [
    periodType !== 'thisMonth',
    propertyStatusFilter !== 'All',
    ownerFilter !== 'All',
    rentStatusFilter !== 'All',
    managerFilter !== 'All'
  ].filter(Boolean).length;

  const handleResetFilters = () => {
    setPeriodType('thisMonth');
    setPropertyStatusFilter('All');
    setOwnerFilter('All');
    setRentStatusFilter('All');
    setManagerFilter('All');
  };

  const propertyMap = React.useMemo(() => new Map(properties.map(p => [p.id, p.name])), [properties]);
  const propertyOwnershipMap = React.useMemo(() => new Map(properties.map(p => [p.id, p.ownershipType])), [properties]);
  const propertyStatusMap = React.useMemo(() => new Map(properties.map(p => [p.id, p.status])), [properties]);
  const propertyManagerMap = React.useMemo(() => new Map(properties.map(p => [p.id, (p.propertyManager || '').trim()])), [properties]);
  const tenantMap = React.useMemo(() => new Map(tenants.map(t => [t.id, t.name])), [tenants]);

  const uniquePartners = React.useMemo(() => {
    const set = new Set<string>();
    properties.forEach(p => {
      if (p.partnerName && p.partnerName.trim()) set.add(p.partnerName.trim());
    });
    return Array.from(set);
  }, [properties]);

  const uniqueManagers = React.useMemo(() => {
    const set = new Set<string>();
    properties.forEach(p => {
      if (p.propertyManager && p.propertyManager.trim()) set.add(p.propertyManager.trim());
    });
    return Array.from(set).sort();
  }, [properties]);

  // Build a set of "monthKey" strings like "January 2026" that have data
  const monthsWithData = React.useMemo(() => {
    const s = new Set<string>();
    rents.forEach(r => { if (r.month) s.add(r.month); });
    expenses.forEach(e => {
      const d = new Date(e.date);
      if (!isNaN(d.getTime())) s.add(d.toLocaleString('default', { month: 'long', year: 'numeric' }));
    });
    return s;
  }, [rents, expenses]);

  // Years that have at least one month with data
  const availableYears = React.useMemo(() => {
    const ys = new Set<number>();
    monthsWithData.forEach(mk => {
      const d = monthToDate(mk);
      if (!isNaN(d.getTime())) ys.add(d.getFullYear());
    });
    return Array.from(ys).sort((a, b) => b - a);
  }, [monthsWithData]);

  // The visible month label — for "thisMonth" it's always current month, otherwise selectedMonth
  const displayMonth = React.useMemo(() => {
    if (periodType === 'thisMonth') {
      return new Date().toLocaleString('default', { month: 'long', year: 'numeric' });
    }
    return selectedMonth;
  }, [periodType, selectedMonth]);

  const period: PeriodWindow | null = React.useMemo(() => {
    const now = new Date();
    const monthFmt = (d: Date) => d.toLocaleString('default', { month: 'short', year: 'numeric' });

    switch (periodType) {
      case 'thisMonth': {
        const start = new Date(now.getFullYear(), now.getMonth(), 1);
        const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
        return { label: now.toLocaleString('default', { month: 'long', year: 'numeric' }), start, end };
      }
      case 'last6Months': {
        const start = new Date(now.getFullYear(), now.getMonth() - 5, 1);
        const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
        return { label: `${monthFmt(start)} \u2013 ${monthFmt(end)}`, start, end };
      }
      case 'thisYear': {
        const start = new Date(now.getFullYear(), 0, 1);
        const end = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
        return { label: `Year ${now.getFullYear()}`, start, end };
      }
      case 'allTime':
        return { label: 'All Time', start: new Date(0), end: new Date(8640000000000000) };
      case 'selectedMonth': {
        const base = monthToDate(selectedMonth);
        if (isNaN(base.getTime())) return null;
        const start = new Date(base.getFullYear(), base.getMonth(), 1);
        const end = new Date(base.getFullYear(), base.getMonth() + 1, 0, 23, 59, 59, 999);
        return { label: selectedMonth, start, end };
      }
      case 'custom': {
        if (!customStart || !customEnd) return null;
        const start = new Date(customStart + 'T00:00:00');
        const end = new Date(customEnd + 'T23:59:59.999');
        if (isNaN(start.getTime()) || isNaN(end.getTime())) return null;
        const label = `${formatDate(customStart, settings)} \u2013 ${formatDate(customEnd, settings)}`;
        return { label, start, end };
      }
      default:
        return null;
    }
  }, [periodType, selectedMonth, customStart, customEnd, settings]);

  const rangeInvalid =
    periodType === 'custom' && !!period && period.start > period.end;

  const effectivePeriod = React.useMemo<PeriodWindow | null>(() => {
    if (!period) return null;
    if (!rangeInvalid) return period;
    return { ...period, start: period.end, end: period.start };
  }, [period, rangeInvalid]);

  const periodRents = React.useMemo(() => {
    if (!effectivePeriod) return [];
    return rents
      .filter(r => {
        const d = monthToDate(r.month);
        if (isNaN(d.getTime()) || d < effectivePeriod.start || d > effectivePeriod.end) return false;

        // Property Status filter (Occupied vs Vacant, matching Properties section)
        if (propertyStatusFilter !== 'All' && propertyStatusMap.get(r.propertyId) !== propertyStatusFilter) return false;

        // Rent Payment Status filter
        if (rentStatusFilter !== 'All' && r.status !== rentStatusFilter) return false;

        // Owner / Ownership filter (matching Properties section)
        if (ownerFilter === 'solo' && propertyOwnershipMap.get(r.propertyId) !== 'solo') return false;
        if (ownerFilter === 'partnership' && propertyOwnershipMap.get(r.propertyId) !== 'partnership') return false;
        if (ownerFilter.startsWith('partner:')) {
          const targetPartner = ownerFilter.replace('partner:', '');
          const prop = properties.find(p => p.id === r.propertyId);
          if (!prop || prop.partnerName !== targetPartner) return false;
        }

        // Property Manager filter
        if (managerFilter !== 'All' && propertyManagerMap.get(r.propertyId) !== managerFilter) return false;

        return true;
      })
      .map(r => ({
        ...r,
        tenantName: tenantMap.get(r.tenantId) || 'N/A',
        propertyName: propertyMap.get(r.propertyId) || 'N/A',
      }))
      .sort((a, b) => monthToDate(b.month).getTime() - monthToDate(a.month).getTime());
  }, [rents, tenants, properties, effectivePeriod, propertyStatusFilter, rentStatusFilter, ownerFilter, managerFilter, propertyStatusMap, propertyOwnershipMap, propertyManagerMap]);

  const periodExpenses = React.useMemo(() => {
    if (!effectivePeriod) return [];
    return expenses
      .filter(e => {
        const d = new Date(e.date);
        if (isNaN(d.getTime()) || d < effectivePeriod.start || d > effectivePeriod.end) return false;

        // Property Status filter (Occupied vs Vacant, matching Properties section)
        if (propertyStatusFilter !== 'All' && propertyStatusMap.get(e.propertyId) !== propertyStatusFilter) return false;

        // Owner / Ownership filter for expenses
        if (ownerFilter === 'solo' && propertyOwnershipMap.get(e.propertyId) !== 'solo') return false;
        if (ownerFilter === 'partnership' && propertyOwnershipMap.get(e.propertyId) !== 'partnership') return false;
        if (ownerFilter.startsWith('partner:')) {
          const targetPartner = ownerFilter.replace('partner:', '');
          const prop = properties.find(p => p.id === e.propertyId);
          if (!prop || prop.partnerName !== targetPartner) return false;
        }

        // Property Manager filter
        if (managerFilter !== 'All' && propertyManagerMap.get(e.propertyId) !== managerFilter) return false;

        return true;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [expenses, properties, effectivePeriod, propertyStatusFilter, ownerFilter, managerFilter, propertyStatusMap, propertyOwnershipMap, propertyManagerMap]);

  const stats = React.useMemo(() => {
    const collected = periodRents.reduce((sum, r) => sum + (r.amountPaid || 0), 0);
    const outstanding = periodRents.reduce((sum, r) => {
      if (r.status === RentStatus.CARRIED_FORWARD) return sum;
      return sum + (r.balance !== undefined ? r.balance : Math.max(0, (r.amount || 0) - (r.amountPaid || 0) - (r.advancePaid || 0)));
    }, 0);
    const totalDue = collected + outstanding;
    const expenseTotal = periodExpenses.reduce((sum, e) => sum + e.amount, 0);
    const collectionRate = totalDue > 0 ? (collected / totalDue) * 100 : 0;

    // Deduct partner's share of rent and expenses so Net Profit matches Dashboard Net Cashflow
    const partnerIncome = periodRents.reduce((sum, r) => {
      const prop = properties.find(p => p.id === r.propertyId);
      if (prop && prop.ownershipType === 'partnership') {
        const share = prop.partnershipPercent ?? 50;
        return sum + (r.amountPaid || 0) * (100 - share) / 100;
      }
      return sum;
    }, 0);

    const partnerCoveredExpenses = periodExpenses.reduce((sum, e) => {
      const prop = properties.find(p => p.id === e.propertyId);
      if (prop && prop.ownershipType === 'partnership') {
        const share = prop.partnershipPercent ?? 50;
        return sum + e.amount * (100 - share) / 100;
      }
      return sum;
    }, 0);

    const myRent = collected - partnerIncome;
    const myExpenses = expenseTotal - partnerCoveredExpenses;
    const netProfit = myRent - myExpenses;

    return {
      totalDue,
      collected,
      outstanding,
      expenseTotal,
      profit: netProfit,
      collectionRate,
    };
  }, [periodRents, periodExpenses, properties]);

  const handleExport = async (kind: 'print' | 'pdf') => {
    if (!effectivePeriod) return;
    const reportData = {
      rents: periodRents,
      expenses: periodExpenses,
      summary: {
        totalRevenue: stats.collected,
        totalExpenses: stats.expenseTotal,
        profit: stats.profit,
        collectionRate: stats.collectionRate,
        totalDue: stats.totalDue,
        outstanding: stats.outstanding,
      },
      currency: currencySymbol,
    };
    setIsExporting(true);
    try {
      await reportService.exportToPDF(effectivePeriod.label, reportData, kind === 'print');
    } catch (err) {
      console.error("Export failed:", err);
    } finally {
      setIsExporting(false);
    }
  };

  const hasData = periodRents.length > 0 || periodExpenses.length > 0;

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-12">
      {/* Header */}
      <div className="flex justify-between items-center flex-wrap gap-6 border-b border-outline-variant pb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Reports &amp; Statements</h1>
          <p className="text-on-surface-variant font-medium">
            Generate, print and export financial reports for any period.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setIsFilterModalOpen(true)}
            className={`px-4 py-2.5 rounded-xl border font-bold text-xs flex items-center gap-2 transition-all cursor-pointer ${
              activeFilterCount > 0
                ? 'bg-primary/10 border-primary text-primary shadow-xs'
                : 'bg-surface-container-low border-outline-variant text-on-surface hover:bg-surface-container-high'
            }`}
          >
            <Filter size={16} />
            Filter
            {activeFilterCount > 0 && (
              <span className="w-5 h-5 rounded-full bg-primary text-on-primary text-[10px] font-extrabold flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>

          {activeFilterCount > 0 && (
            <button
              onClick={handleResetFilters}
              className="text-xs font-bold text-error hover:underline transition-colors flex items-center gap-1 mr-2"
              title="Reset all active filters"
            >
              <RotateCcw size={12} />
              Clear Filters
            </button>
          )}

          <button
            onClick={() => handleExport('print')}
            disabled={!hasData || isExporting}
            className="px-4 py-2.5 rounded-xl bg-primary text-on-primary font-bold text-xs flex items-center gap-2 shadow-md hover:opacity-90 transition active:scale-95 disabled:opacity-40 disabled:pointer-events-none"
            title="View report in default PDF viewer"
          >
            <Printer size={16} /> {isExporting ? 'Exporting...' : 'View Report'}
          </button>
          <button
            onClick={() => handleExport('pdf')}
            disabled={!hasData || isExporting}
            className="px-4 py-2.5 rounded-xl border border-primary text-primary font-bold text-xs flex items-center gap-2 hover:bg-primary/5 transition disabled:opacity-40 disabled:pointer-events-none"
            title="Save report as PDF"
          >
            <FileDown size={16} /> {isExporting ? 'Exporting...' : 'Save PDF'}
          </button>
        </div>
      </div>



      {/* Preview */}
      {hasData ? (
        <>
          <div className="flex items-center justify-between flex-wrap gap-3">
            <h2 className="text-lg font-bold flex items-center gap-2">
              Report Preview
              <span className="text-[10px] font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-full uppercase tracking-widest">
                {effectivePeriod?.label}
              </span>
            </h2>
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
              <span className="bg-surface-container-low border border-outline-variant px-2.5 py-1 rounded-full">
                {periodRents.length} Rent Records
              </span>
              <span className="bg-surface-container-low border border-outline-variant px-2.5 py-1 rounded-full">
                {periodExpenses.length} Expenses
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <ReportStat icon={<Landmark size={18} />} title="Collected" value={`${currencySymbol}${stats.collected.toLocaleString()}`} tone="emerald" />
            <ReportStat icon={<Clock size={18} />} title="Outstanding" value={`${currencySymbol}${stats.outstanding.toLocaleString()}`} tone="rose" />
            <ReportStat icon={<Receipt size={18} />} title="Total Billed" value={`${currencySymbol}${stats.totalDue.toLocaleString()}`} tone="indigo" />
            <ReportStat icon={<Wallet size={18} />} title="Expenses" value={`${currencySymbol}${stats.expenseTotal.toLocaleString()}`} tone="rose" />
            <ReportStat icon={<TrendingUp size={18} />} title="Net Profit" value={`${currencySymbol}${stats.profit.toLocaleString()}`} tone={stats.profit >= 0 ? 'emerald' : 'rose'} />
            <ReportStat icon={<CheckCircle2 size={18} />} title="Collection Rate" value={`${stats.collectionRate.toFixed(1)}%`} tone="primary" />
          </div>

          <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant shadow-sm overflow-hidden">
            <h3 className="text-sm font-bold uppercase tracking-widest text-on-surface-variant mb-4">Revenue Ledger</h3>
            {periodRents.length === 0 ? (
              <EmptyRow text="No rent records in this period." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-outline-variant">
                      <Th>Tenant</Th><Th>Property</Th><Th>Month</Th>
                      <Th align="right">Due</Th><Th align="right">Paid</Th><Th align="center">Status</Th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {periodRents.map(r => (
                      <tr key={r.id} className="hover:bg-surface-container transition-colors">
                        <td className="py-3 pl-2 text-sm font-bold">{r.tenantName}</td>
                        <td className="py-3 text-sm text-on-surface-variant">{r.propertyName}</td>
                        <td className="py-3 text-xs font-bold">{r.month}</td>
                        <td className="py-3 text-right text-sm font-bold">{currencySymbol}{(r.amount || 0).toLocaleString()}</td>
                        <td className="py-3 text-right text-sm font-bold text-emerald-600">{currencySymbol}{((r.amountPaid || 0) + (r.advancePaid || 0)).toLocaleString()}</td>
                        <td className="py-3 text-center"><StatusBadge status={r.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant shadow-sm overflow-hidden">
            <h3 className="text-sm font-bold uppercase tracking-widest text-on-surface-variant mb-4">Expense Log</h3>
            {periodExpenses.length === 0 ? (
              <EmptyRow text="No expenses recorded in this period." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-outline-variant">
                      <Th>Date</Th><Th>Category</Th><Th>Description</Th>
                      <Th align="right">Amount</Th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {periodExpenses.map(e => (
                      <tr key={e.id} className="hover:bg-surface-container transition-colors">
                        <td className="py-3 pl-2 text-sm font-medium">{formatDate(e.date, settings)}</td>
                        <td className="py-3"><StatusBadge status={e.category} /></td>
                        <td className="py-3 text-sm text-on-surface-variant">{e.notes || '-'}</td>
                        <td className="py-3 text-right text-sm font-bold text-error">{currencySymbol}{e.amount.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="bg-surface-container-lowest rounded-2xl border border-dashed border-outline-variant py-20 text-center">
          <CalendarRange size={48} className="mx-auto text-on-surface-variant/30 mb-4" />
          <p className="font-bold text-on-surface-variant">No records found for this period.</p>
          <p className="text-xs text-on-surface-variant italic mt-1">
            Try a wider reporting range such as All Time.
          </p>
        </div>
      )}

      {isFilterModalOpen && (
        <ReportFilterModal
          isOpen={isFilterModalOpen}
          onClose={() => setIsFilterModalOpen(false)}
          filters={{
            periodType,
            propertyStatus: propertyStatusFilter,
            owner: ownerFilter,
            rentStatus: rentStatusFilter,
            manager: managerFilter,
            selectedMonth,
            customStart,
            customEnd
          }}
          uniquePartners={uniquePartners}
          uniqueManagers={uniqueManagers}
          availableYears={availableYears}
          onReset={() => {
            handleResetFilters();
            setIsFilterModalOpen(false);
          }}
          onSave={(newFilters) => {
            setPeriodType(newFilters.periodType as PeriodType);
            setPropertyStatusFilter(newFilters.propertyStatus);
            setOwnerFilter(newFilters.owner);
            setRentStatusFilter(newFilters.rentStatus);
            setManagerFilter(newFilters.manager);
            if (newFilters.selectedMonth) setSelectedMonth(newFilters.selectedMonth);
            if (newFilters.customStart) setCustomStart(newFilters.customStart);
            if (newFilters.customEnd) setCustomEnd(newFilters.customEnd);
            setIsFilterModalOpen(false);
          }}
        />
      )}
    </div>
  );
}

function ReportFilterModal({
  isOpen,
  onClose,
  filters,
  uniquePartners,
  uniqueManagers,
  availableYears,
  onReset,
  onSave,
}: {
  isOpen: boolean;
  onClose: () => void;
  filters: {
    periodType: PeriodType;
    propertyStatus: string;
    owner: string;
    rentStatus: string;
    manager: string;
    selectedMonth: string;
    customStart: string;
    customEnd: string;
  };
  uniquePartners: string[];
  uniqueManagers: string[];
  availableYears: number[];
  onReset: () => void;
  onSave: (newFilters: {
    periodType: PeriodType;
    propertyStatus: string;
    owner: string;
    rentStatus: string;
    manager: string;
    selectedMonth: string;
    customStart: string;
    customEnd: string;
  }) => void;
}) {
  const [draft, setDraft] = React.useState(filters);

  React.useEffect(() => {
    setDraft(filters);
  }, [filters, isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-on-surface/40 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
      <div className="bg-surface-container-lowest w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in duration-200 border border-outline-variant">
        {/* Header */}
        <div className="px-6 py-4 border-b border-outline-variant bg-surface-container-low flex justify-between items-center">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal size={20} className="text-primary" />
            <h3 className="text-lg font-bold text-on-surface">Filter Reports</h3>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 hover:bg-surface-container-high rounded-full transition-colors text-on-surface-variant"
          >
            <X size={18} />
          </button>
        </div>

        {/* Filter Controls Grid */}
        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[65vh] overflow-y-auto custom-scrollbar">
          {/* Statement Period */}
          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Statement Period</label>
            <select
              value={draft.periodType}
              onChange={(e) => setDraft({ ...draft, periodType: e.target.value as PeriodType })}
              className="w-full bg-surface-container-low border border-outline-variant rounded-xl p-2.5 text-xs font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/20"
            >
              {PERIOD_OPTIONS.map(opt => (
                <option key={opt.id} value={opt.id}>{opt.label}</option>
              ))}
            </select>
          </div>

          {/* Selected Month (if selectedMonth) */}
          {draft.periodType === 'selectedMonth' && (
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Select Month</label>
              <input
                type="month"
                value={(() => {
                  const m = new Date("1 " + draft.selectedMonth);
                  return isNaN(m.getTime()) ? '' : `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`;
                })()}
                onChange={(e) => {
                  if (!e.target.value) return;
                  const [y, m] = e.target.value.split('-');
                  const monthName = new Date(Number(y), Number(m) - 1, 1).toLocaleString('default', { month: 'long' });
                  setDraft({ ...draft, selectedMonth: `${monthName} ${y}` });
                }}
                className="w-full bg-surface-container-low border border-outline-variant rounded-xl p-2.5 text-xs font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          )}

          {/* Custom Date Range (if custom) */}
          {draft.periodType === 'custom' && (
            <>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Start Date</label>
                <input
                  type="date"
                  value={draft.customStart}
                  onChange={(e) => setDraft({ ...draft, customStart: e.target.value })}
                  className="w-full bg-surface-container-low border border-outline-variant rounded-xl p-2.5 text-xs font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">End Date</label>
                <input
                  type="date"
                  value={draft.customEnd}
                  onChange={(e) => setDraft({ ...draft, customEnd: e.target.value })}
                  className="w-full bg-surface-container-low border border-outline-variant rounded-xl p-2.5 text-xs font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </>
          )}

          {/* Property Status */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Property Status</label>
            <select
              value={draft.propertyStatus}
              onChange={(e) => setDraft({ ...draft, propertyStatus: e.target.value })}
              className="w-full bg-surface-container-low border border-outline-variant rounded-xl p-2.5 text-xs font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="All">All Statuses</option>
              <option value={PropertyStatus.OCCUPIED}>Occupied</option>
              <option value={PropertyStatus.VACANT}>Vacant</option>
            </select>
          </div>

          {/* Owner / Partner */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Owner / Partner</label>
            <select
              value={draft.owner}
              onChange={(e) => setDraft({ ...draft, owner: e.target.value })}
              className="w-full bg-surface-container-low border border-outline-variant rounded-xl p-2.5 text-xs font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="All">All Ownership</option>
              <option value="solo">Solo Ownership</option>
              <option value="partnership">All Partnerships</option>
              {uniquePartners.map(partner => (
                <option key={partner} value={`partner:${partner}`}>Partner: {partner}</option>
              ))}
            </select>
          </div>

          {/* Rent Status Filter */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Rent Status</label>
            <select
              value={draft.rentStatus}
              onChange={(e) => setDraft({ ...draft, rentStatus: e.target.value })}
              className="w-full bg-surface-container-low border border-outline-variant rounded-xl p-2.5 text-xs font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="All">All Rent Statuses</option>
              <option value={RentStatus.PAID}>Paid Invoices</option>
              <option value={RentStatus.PENDING}>Pending Dues</option>
              <option value={RentStatus.LATE}>Late / Overdue</option>
            </select>
          </div>

          {/* Property Manager */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Property Manager</label>
            <select
              value={draft.manager}
              onChange={(e) => setDraft({ ...draft, manager: e.target.value })}
              className="w-full bg-surface-container-low border border-outline-variant rounded-xl p-2.5 text-xs font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="All">All Managers</option>
              {uniqueManagers.map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Footer Actions: Reset & Save */}
        <div className="px-6 py-4 border-t border-outline-variant bg-surface-container-low flex justify-between items-center gap-3">
          <button
            type="button"
            onClick={onReset}
            className="px-4 py-2.5 rounded-xl border border-outline-variant font-bold text-xs text-on-surface hover:bg-surface-container-high transition flex items-center gap-2 active:scale-95"
          >
            <RotateCcw size={14} />
            Reset
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl font-bold text-xs text-on-surface-variant hover:bg-surface-container-high transition"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onSave(draft)}
              className="px-5 py-2.5 rounded-xl bg-primary text-on-primary font-bold text-xs shadow-md hover:opacity-90 transition active:scale-95 flex items-center gap-2"
            >
              <Check size={14} />
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Th({ children, align }: { children: React.ReactNode; align?: 'right' | 'center' }) {
  const extra = align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : '';
  return (
    <th className={`pb-3 pr-2 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest ${extra}`}>
      {children}
    </th>
  );
}

function EmptyRow({ text }: { text: string }) {
  return (
    <div className="py-8 text-center">
      <CheckCircle2 size={28} className="mx-auto text-emerald-500 opacity-30 mb-2" />
      <p className="text-xs text-on-surface-variant italic">{text}</p>
    </div>
  );
}

function ReportStat({ icon, title, value, tone }: { icon: React.ReactNode; title: string; value: string; tone: 'emerald' | 'rose' | 'primary' | 'indigo' }) {
  const tones = {
    emerald: 'bg-emerald-50 text-emerald-600',
    rose: 'bg-rose-50 text-rose-600',
    indigo: 'bg-indigo-50 text-indigo-600',
    primary: 'bg-primary/10 text-primary',
  };
  return (
    <div className="p-4 rounded-xl border border-outline-variant bg-surface-container-lowest shadow-sm">
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-3 ${tones[tone]}`}>
        {icon}
      </div>
      <p className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">{title}</p>
      <p className="text-base font-bold mt-0.5 truncate">{value}</p>
    </div>
  );
}
