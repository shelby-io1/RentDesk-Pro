import React from 'react';
import { Plus, CheckCircle, Calendar, ArrowRight, Trash2, Edit2, X, Download, Banknote, Filter, SlidersHorizontal, RotateCcw, Check } from 'lucide-react';
import { SearchBar } from './SearchBar';
import { dataService } from '../services/dataService';
import { reportService } from '../services/reportService';
import { Rent, Property, RentStatus, Expense, Tenant, TenantStatus } from '../types';
import { StatusBadge } from './Dashboard';
import { formatDate } from '../utils/dateUtils';
import { ThemedAlert, AlertType } from './ThemedAlert';

export function RentManagement() {
  const [rents, setRents] = React.useState<Rent[]>(dataService.getRents());
  const [properties, setProperties] = React.useState<Property[]>(dataService.getProperties());
  const [tenants] = React.useState<Tenant[]>(dataService.getTenants());
  const settings = dataService.getSettings();
  const startMonth = dataService.getStartMonth();
  const [localSearch, setLocalSearch] = React.useState('');
  const [filterMonth, setFilterMonth] = React.useState(() => {
    const today = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });
    return dataService.compareMonths(today, startMonth) < 0 ? startMonth : today;
  });
  const [isAddModalOpen, setIsAddModalOpen] = React.useState(false);
  const [editingRent, setEditingRent] = React.useState<Rent | null>(null);
  const [deleteConfirmRentId, setDeleteConfirmRentId] = React.useState<string | null>(null);
  const [payingRent, setPayingRent] = React.useState<Rent | null>(null);
  const [alert, setAlert] = React.useState<{ title?: string; message: string; type?: AlertType } | null>(null);

  const propertyMap = React.useMemo(() => new Map(properties.map(p => [p.id, p.name])), [properties]);
  const tenantMap = React.useMemo(() => new Map(tenants.map(t => [t.id, t.name])), [tenants]);

  const filteredRents = React.useMemo(() => {
    return rents.filter(r => {
      const propName = propertyMap.get(r.propertyId) || '';
      const searchLower = (localSearch || '').toLowerCase();
      const matchesSearch = 
        propName.toLowerCase().includes(searchLower) ||
        (r.id?.toLowerCase() || '').includes(searchLower);
      const matchesMonth = r.month === filterMonth;
      return matchesSearch && matchesMonth;
    });
  }, [rents, localSearch, filterMonth, properties, propertyMap]);

  const months: string[] = React.useMemo(() => {
    const m = new Set<string>();
    const startDate = new Date("1 " + startMonth);
    
    // Only include months that have data AND are at/after the app start month
    rents.forEach(r => {
      if (dataService.compareMonths(r.month, startMonth) >= 0) m.add(r.month);
    });
    
    // Generate range: from the app's first month to 24 months forward
    if (!isNaN(startDate.getTime())) {
      for (let i = 0; i <= 24; i++) {
        const d = new Date(startDate.getFullYear(), startDate.getMonth() + i, 1);
        m.add(d.toLocaleString('default', { month: 'long', year: 'numeric' }));
      }
    } else {
      const today = new Date();
      for (let i = 0; i <= 24; i++) {
        const d = new Date(today.getFullYear(), today.getMonth() + i, 1);
        m.add(d.toLocaleString('default', { month: 'long', year: 'numeric' }));
      }
    }
    
    return Array.from(m).sort((a, b) => {
      const dateA = new Date("1 " + a);
      const dateB = new Date("1 " + b);
      // Fallback if parsing fails
      if (isNaN(dateA.getTime())) return 1;
      if (isNaN(dateB.getTime())) return -1;
      return dateB.getTime() - dateA.getTime();
    });
  }, [rents, startMonth]);

  const handlePrevMonth = () => {
    const currentIndex = months.indexOf(filterMonth);
    if (currentIndex < months.length - 1) {
      setFilterMonth(months[currentIndex + 1]);
    }
  };

  const handleNextMonth = () => {
    const currentIndex = months.indexOf(filterMonth);
    if (currentIndex > 0) {
      setFilterMonth(months[currentIndex - 1]);
    }
  };

  const getPropertyName = (id: string) => propertyMap.get(id) || 'N/A';
  const getTenantName = (id: string) => tenantMap.get(id) || 'N/A';
  const currencySymbol = dataService.getCurrencySymbol();

  const handleDownloadReceipt = (r: Rent) => {
    reportService.generateReceipt({
      id: r.id,
      tenantName: getTenantName(r.tenantId || ''),
      propertyName: getPropertyName(r.propertyId),
      amount: r.amount,
      baseRent: r.baseRent,
      previousDues: r.previousDues,
      amountPaid: r.amountPaid || 0,
      advancePaid: r.advancePaid || 0,
      advanceCollected: r.advanceCollected || 0,
      date: r.paymentDate || new Date().toLocaleDateString(),
      month: r.month,
      currency: currencySymbol,
      status: r.status
    });
  };

  const handleConfirmPayment = (
    payment: number, 
    paymentDate: string, 
    creditApplied: number = 0,
    paymentMethod?: string,
    paymentReceiver?: string,
    notes?: string
  ) => {
    if (!payingRent) return;
    dataService.recordRentPayment(payingRent.id, payment, paymentDate, creditApplied, paymentMethod, paymentReceiver, notes);
    setPayingRent(null);
    setRents(dataService.getRents());
  };

  const handleSaveRent = (data: any) => {
    const amountPaid = Number(data.amountPaid) || 0;
    const amount = Number(data.amount) || 0;
    
    const processedData = {
      ...data,
      amount,
      amountPaid,
      paid: amountPaid >= amount ? 'Yes' : (amountPaid > 0 ? 'Partial' : 'No')
    };

    try {
      if (editingRent) {
        dataService.updateRent(editingRent.id, processedData);
      } else {
        dataService.addRent(processedData);
      }
      setRents(dataService.getRents());
      setIsAddModalOpen(false);
      setEditingRent(null);
    } catch (error) {
      setAlert({ type: 'error', title: 'Cannot Save Rent', message: error instanceof Error ? error.message : 'An error occurred while saving the rent record.' });
    }
  };

  const handleDeleteRent = (id: string) => {
    dataService.deleteRent(id);
    setRents(prev => prev.filter(r => r.id !== id));
    setDeleteConfirmRentId(null);
  };

  const openEditModal = (r: Rent) => {
    setEditingRent(r);
    setIsAddModalOpen(true);
  };

  const [activeFrequencyTab, setActiveFrequencyTab] = React.useState<'All' | 'Monthly' | 'Quarterly' | 'Semi-Annually' | 'Annually'>('All');

  const runAutomationFor = (freq: 'Monthly' | 'Quarterly' | 'Semi-Annually' | 'Annually') => {
    if (dataService.compareMonths(filterMonth, startMonth) < 0) {
      setAlert({ type: 'warning', title: 'Cannot Automate', message: `Cannot generate invoices for ${filterMonth}. The app starts from ${startMonth}.` });
      return;
    }
    try {
      let count = 0;
      if (freq === 'Monthly') count = dataService.generateMonthlyInvoices(filterMonth);
      else if (freq === 'Quarterly') count = dataService.generateQuarterlyInvoices(filterMonth);
      else if (freq === 'Semi-Annually') count = dataService.generateSemiAnnualInvoices(filterMonth);
      else if (freq === 'Annually') count = dataService.generateAnnualInvoices(filterMonth);

      setRents(dataService.getRents());
      if (count > 0) {
        setAlert({ type: 'success', title: `${freq} Invoices Generated`, message: `Successfully generated ${count} ${freq.toLowerCase()} invoice(s) for ${filterMonth}.` });
      } else {
        setAlert({ type: 'info', title: `${freq} Invoices Up To Date`, message: `No new ${freq.toLowerCase()} invoices were needed for ${filterMonth}.` });
      }
    } catch (e) {
      setAlert({ type: 'error', title: 'Automation Error', message: e instanceof Error ? e.message : 'An error occurred during invoice generation.' });
    }
  };

  const monthlyRents = React.useMemo(() => filteredRents.filter(r => (r.rentFrequency || 'Monthly') === 'Monthly'), [filteredRents]);
  const quarterlyRents = React.useMemo(() => filteredRents.filter(r => r.rentFrequency === 'Quarterly'), [filteredRents]);
  const semiAnnualRents = React.useMemo(() => filteredRents.filter(r => r.rentFrequency === 'Semi-Annually'), [filteredRents]);
  const annualRents = React.useMemo(() => filteredRents.filter(r => r.rentFrequency === 'Annually'), [filteredRents]);

  const renderRentTable = (
    tableRents: Rent[], 
    title: string, 
    cardThemeClass: string,
    headerBannerClass: string,
    headerBadgeClass: string,
    tableHeadClass: string,
    tableHeadTextClass: string,
    rowHoverClass: string,
    emptyMsg: string
  ) => (
    <div className={`bg-surface-container-lowest rounded-2xl border-2 card-shadow overflow-hidden ${cardThemeClass}`}>
      <div className={`px-6 py-4 flex justify-between items-center flex-wrap gap-2 ${headerBannerClass}`}>
        <div className="flex items-center gap-3">
          <span className={`px-3 py-1 rounded-lg text-xs font-extrabold uppercase tracking-wider ${headerBadgeClass}`}>
            {title}
          </span>
          <span className="text-xs font-bold text-white/90">
            ({tableRents.length} {tableRents.length === 1 ? 'Record' : 'Records'})
          </span>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className={tableHeadClass}>
              <th className={`px-6 py-4 text-[10px] font-extrabold uppercase tracking-widest ${tableHeadTextClass}`}>Rent ID</th>
              <th className={`px-6 py-4 text-[10px] font-extrabold uppercase tracking-widest ${tableHeadTextClass}`}>Property & Period</th>
              <th className={`px-6 py-4 text-[10px] font-extrabold uppercase tracking-widest text-right ${tableHeadTextClass}`}>Rent</th>
              <th className={`px-6 py-4 text-[10px] font-extrabold uppercase tracking-widest text-right ${tableHeadTextClass}`}>Prev Dues</th>
              <th className={`px-6 py-4 text-[10px] font-extrabold uppercase tracking-widest text-right ${tableHeadTextClass}`}>Credits</th>
              <th className={`px-6 py-4 text-[10px] font-extrabold uppercase tracking-widest text-right ${tableHeadTextClass}`}>Paid</th>
              <th className={`px-6 py-4 text-[10px] font-extrabold uppercase tracking-widest text-right ${tableHeadTextClass}`}>Total Dues</th>
              <th className={`px-6 py-4 text-[10px] font-extrabold uppercase tracking-widest text-center ${tableHeadTextClass}`}>Status</th>
              <th className={`px-6 py-4 text-[10px] font-extrabold uppercase tracking-widest text-right ${tableHeadTextClass}`}>Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/60">
            {tableRents.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-6 py-10 text-center text-on-surface-variant italic text-xs font-medium">{emptyMsg}</td>
              </tr>
            ) : tableRents.map((r) => (
              <tr key={r.id} className={`transition-colors group ${rowHoverClass}`}>
                <td className="px-6 py-4 text-sm font-bold text-primary">#{r.id}</td>
                <td className="px-6 py-4">
                  <div className="font-bold text-sm text-on-surface">{getPropertyName(r.propertyId)}</div>
                  <div className="text-[10px] text-on-surface-variant font-semibold mt-0.5">
                    {r.billingPeriod || r.month}
                  </div>
                </td>
                <td className="px-6 py-4 text-right font-medium text-sm text-on-surface">{currencySymbol}{(r.baseRent || r.amount).toLocaleString()}.00</td>
                <td className="px-6 py-4 text-right font-medium text-sm text-on-surface-variant">{currencySymbol}{(r.previousDues || 0).toLocaleString()}.00</td>
                <td className="px-6 py-4 text-right font-bold text-sm">
                  {r.advanceCollected && r.advanceCollected > 0 ? (
                    <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded text-[10px] font-bold" title="Advance Credit Collected">
                      +{currencySymbol}{r.advanceCollected.toLocaleString()}.00
                    </span>
                  ) : r.advancePaid && r.advancePaid > 0 ? (
                    <div className="flex flex-col items-end">
                      <span className="bg-purple-50 text-purple-700 border border-purple-200 px-2 py-0.5 rounded text-[10px] font-bold" title="Advance Credit Applied">
                        -{currencySymbol}{r.advancePaid.toLocaleString()}.00
                      </span>
                      {(r as any).advanceBalanceRemaining && (r as any).advanceBalanceRemaining > 0 ? (
                        <span className="text-[9px] text-purple-600 font-medium mt-0.5" title="Remaining Credit Balance">
                          Rem: {currencySymbol}{(r as any).advanceBalanceRemaining.toLocaleString()}.00
                        </span>
                      ) : null}
                    </div>
                  ) : (r as any).availableCredit && (r as any).availableCredit > 0 ? (
                    <span className="bg-purple-50 text-purple-700 border border-purple-200 px-2 py-0.5 rounded text-[10px] font-bold" title="Available Credit Ready to Use">
                      {currencySymbol}{(r as any).availableCredit.toLocaleString()}.00
                    </span>
                  ) : (
                    <span className="text-on-surface-variant text-xs font-normal">{currencySymbol}0.00</span>
                  )}
                </td>
                <td className="px-6 py-4 text-right font-bold text-sm text-primary">
                  {r.advancePaid && r.advancePaid > 0 ? (
                    <div className="flex flex-col items-end">
                      <span>{currencySymbol}{(r.amountPaid + r.advancePaid).toLocaleString()}.00</span>
                      <span className="text-[9px] text-on-surface-variant font-normal">
                        {r.amountPaid > 0 
                          ? `${currencySymbol}${r.amountPaid.toLocaleString()} cash + ${currencySymbol}${r.advancePaid.toLocaleString()} credit`
                          : `via Credit`
                        }
                      </span>
                    </div>
                  ) : (
                    <span>{currencySymbol}{(r.amountPaid || 0).toLocaleString()}.00</span>
                  )}
                </td>
                <td className="px-6 py-4 text-right font-bold text-sm text-error">
                  {r.paid === 'Yes' ? (
                    <span className="text-emerald-500 font-bold">0.00</span>
                  ) : (
                    <span>{currencySymbol}{(r.balance ?? (r.amount - (r.amountPaid || 0))).toLocaleString()}.00</span>
                  )}
                </td>
                <td className="px-6 py-4 text-center">
                  <StatusBadge status={r.status} />
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex justify-end gap-1">
                     {r.paid === 'No' && r.status !== RentStatus.CARRIED_FORWARD && (
                       <button
                         onClick={() => setPayingRent(r)}
                        className="bg-primary/10 text-primary p-2 rounded-lg hover:bg-primary transition-colors hover:text-on-primary"
                        title="Mark as Paid"
                       >
                        <CheckCircle size={16} />
                      </button>
                    )}
                    {(r.paid === 'Yes' || r.paid === 'Partial' || r.status === RentStatus.CARRIED_FORWARD) && (
                      <button 
                        onClick={() => handleDownloadReceipt(r)}
                        className="p-2 hover:bg-emerald-500/10 hover:text-emerald-500 rounded-lg transition text-on-surface-variant"
                        title="Download Receipt / Statement"
                      >
                        <Download size={16} />
                      </button>
                    )}
                    <button 
                      onClick={() => openEditModal(r)}
                      className="p-2 hover:bg-primary/10 hover:text-primary rounded-lg transition text-on-surface-variant"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button 
                      onClick={() => setDeleteConfirmRentId(r.id)}
                      className="p-2 hover:bg-error/10 hover:text-error rounded-lg transition text-on-surface-variant"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl text-primary font-bold">Rent Management</h1>
          <p className="text-on-surface-variant text-sm">Manage, automate, and track rent ledgers across all frequency cycles.</p>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={() => {
              setEditingRent(null);
              setIsAddModalOpen(true);
            }}
            className="bg-primary text-on-primary px-6 py-2.5 rounded-lg font-bold text-sm shadow-sm hover:opacity-90 transition-opacity flex items-center gap-2"
          >
            <Plus size={18} />
            Add Rent Record
          </button>
        </div>
      </div>

      {/* Invoice Generator Automation Action Bar */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex justify-between items-center flex-wrap gap-4 border-b border-outline-variant/60 pb-4">
          <div>
            <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider flex items-center gap-2">
              <Calendar size={18} className="text-primary" /> Invoice Automation Control Bar
            </h3>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Click a button below to generate invoices for properties matching that specific billing frequency for <span className="font-bold text-primary">{filterMonth}</span>.
            </p>
          </div>
          <div className="flex bg-surface-container-low border border-outline-variant rounded-lg overflow-hidden shrink-0">
            <button 
              onClick={handlePrevMonth}
              disabled={months.indexOf(filterMonth) === months.length - 1}
              className="px-2.5 py-1.5 hover:bg-surface-container-high transition-colors disabled:opacity-30 flex items-center justify-center border-r border-outline-variant"
              title="Previous Month"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
            </button>
            <select 
              value={filterMonth}
              onChange={(e) => setFilterMonth(e.target.value)}
              className="px-3 py-1.5 text-xs font-bold outline-none bg-transparent"
            >
              {months.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
            <button 
              onClick={handleNextMonth}
              disabled={months.indexOf(filterMonth) === 0}
              className="px-2.5 py-1.5 hover:bg-surface-container-high transition-colors disabled:opacity-30 flex items-center justify-center border-l border-outline-variant"
              title="Next Month"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button 
            onClick={() => runAutomationFor('Monthly')}
            className="px-4 py-3 bg-indigo-700 hover:bg-indigo-800 text-white rounded-xl font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 active:scale-95 border border-indigo-600"
          >
            <Plus size={16} /> Monthly Invoices
          </button>
          <button 
            onClick={() => runAutomationFor('Quarterly')}
            className="px-4 py-3 bg-purple-700 hover:bg-purple-800 text-white rounded-xl font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 active:scale-95 border border-purple-600"
          >
            <Plus size={16} /> Quarterly Invoices
          </button>
          <button 
            onClick={() => runAutomationFor('Semi-Annually')}
            className="px-4 py-3 bg-teal-700 hover:bg-teal-800 text-white rounded-xl font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 active:scale-95 border border-teal-600"
          >
            <Plus size={16} /> Semi-Annually Invoices
          </button>
          <button 
            onClick={() => runAutomationFor('Annually')}
            className="px-4 py-3 bg-rose-700 hover:bg-rose-800 text-white rounded-xl font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 active:scale-95 border border-rose-600"
          >
            <Plus size={16} /> Annually Invoices
          </button>
        </div>
      </div>

      {/* Filter Navigation Sub-Tabs and Search */}
      <div className="flex justify-between items-center flex-wrap gap-4 bg-surface-container-lowest p-3 border border-outline-variant rounded-xl">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => setActiveFrequencyTab('All')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
              activeFrequencyTab === 'All'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-on-surface-variant hover:bg-surface-container-high'
            }`}
          >
            All Invoices ({filteredRents.length})
          </button>
          <button
            onClick={() => setActiveFrequencyTab('Monthly')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
              activeFrequencyTab === 'Monthly'
                ? 'bg-indigo-700 text-white shadow-sm'
                : 'text-indigo-900 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
            Monthly ({monthlyRents.length})
          </button>
          <button
            onClick={() => setActiveFrequencyTab('Quarterly')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
              activeFrequencyTab === 'Quarterly'
                ? 'bg-purple-700 text-white shadow-sm'
                : 'text-purple-900 bg-purple-50 hover:bg-purple-100 border border-purple-200'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-purple-500"></span>
            Quarterly ({quarterlyRents.length})
          </button>
          <button
            onClick={() => setActiveFrequencyTab('Semi-Annually')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
              activeFrequencyTab === 'Semi-Annually'
                ? 'bg-teal-700 text-white shadow-sm'
                : 'text-teal-900 bg-teal-50 hover:bg-teal-100 border border-teal-200'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-teal-500"></span>
            Semi-Annually ({semiAnnualRents.length})
          </button>
          <button
            onClick={() => setActiveFrequencyTab('Annually')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
              activeFrequencyTab === 'Annually'
                ? 'bg-rose-700 text-white shadow-sm'
                : 'text-rose-900 bg-rose-50 hover:bg-rose-100 border border-rose-200'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-rose-500"></span>
            Annually ({annualRents.length})
          </button>
        </div>
        <div className="w-full sm:w-64">
          <SearchBar
            className="w-full"
            placeholder="Search ledgers..."
            value={localSearch}
            onChange={setLocalSearch}
          />
        </div>
      </div>

      {/* 4 Dedicated Color-Coded Table Sections */}
      <div className="space-y-6">
        {(activeFrequencyTab === 'All' || activeFrequencyTab === 'Monthly') &&
          renderRentTable(
            monthlyRents, 
            "MONTHLY INVOICES", 
            "border-indigo-500/40",
            "bg-gradient-to-r from-indigo-900 via-indigo-800 to-indigo-700 text-white",
            "bg-white/20 text-white",
            "bg-indigo-50/80 border-b border-indigo-200",
            "text-indigo-950 font-bold",
            "hover:bg-indigo-50/30",
            "No monthly invoices found for this period."
          )
        }

        {(activeFrequencyTab === 'All' || activeFrequencyTab === 'Quarterly') &&
          renderRentTable(
            quarterlyRents, 
            "QUARTERLY INVOICES", 
            "border-purple-500/40",
            "bg-gradient-to-r from-purple-900 via-purple-800 to-purple-700 text-white",
            "bg-white/20 text-white",
            "bg-purple-50/80 border-b border-purple-200",
            "text-purple-950 font-bold",
            "hover:bg-purple-50/30",
            "No quarterly invoices found for this period."
          )
        }

        {(activeFrequencyTab === 'All' || activeFrequencyTab === 'Semi-Annually') &&
          renderRentTable(
            semiAnnualRents, 
            "SEMI-ANNUALLY INVOICES", 
            "border-teal-500/40",
            "bg-gradient-to-r from-teal-900 via-teal-800 to-teal-700 text-white",
            "bg-white/20 text-white",
            "bg-teal-50/80 border-b border-teal-200",
            "text-teal-950 font-bold",
            "hover:bg-teal-50/30",
            "No semi-annual invoices found for this period."
          )
        }

        {(activeFrequencyTab === 'All' || activeFrequencyTab === 'Annually') &&
          renderRentTable(
            annualRents, 
            "ANNUALLY INVOICES", 
            "border-rose-500/40",
            "bg-gradient-to-r from-rose-900 via-rose-800 to-rose-700 text-white",
            "bg-white/20 text-white",
            "bg-rose-50/80 border-b border-rose-200",
            "text-rose-950 font-bold",
            "hover:bg-rose-50/30",
            "No annual invoices found for this period."
          )
        }
      </div>

        {deleteConfirmRentId && (
          <div className="fixed inset-0 bg-on-surface/40 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
            <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-2xl max-w-sm w-full animate-in zoom-in duration-200">
              <h3 className="text-xl font-bold mb-2">Delete Rent Record?</h3>
              <p className="text-on-surface-variant text-sm mb-6">This will permanently remove this rent entry. This action cannot be undone.</p>
              <div className="flex gap-3 justify-end">
                <button 
                  onClick={() => setDeleteConfirmRentId(null)} 
                  className="px-4 py-2 font-bold text-sm text-on-surface hover:bg-surface-container-high rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => handleDeleteRent(deleteConfirmRentId)} 
                  className="px-4 py-2 bg-error text-on-error rounded-lg font-bold text-sm hover:opacity-90 shadow-md transition active:scale-95"
                >
                  Delete Record
                </button>
              </div>
            </div>
          </div>
        )}

        {payingRent && (
          <PaymentDialog
            rent={payingRent}
            propertyName={getPropertyName(payingRent.propertyId)}
            currencySymbol={currencySymbol}
            tenants={tenants}
            onClose={() => setPayingRent(null)}
            onConfirm={handleConfirmPayment}
          />
        )}

        <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant card-shadow">
          <h4 className="text-xs font-bold text-on-surface-variant uppercase tracking-widest mb-4">{filterMonth} Summary</h4>
          <div className="space-y-4">
            <div className="flex justify-between items-center text-sm">
              <span className="text-on-surface-variant">Total Collections Expected</span>
              <span className="font-bold">{currencySymbol}{filteredRents.reduce((s,r) => s+r.amount, 0).toLocaleString()}.00</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-on-surface-variant">Received Balance</span>
              <span className="font-bold text-primary">{currencySymbol}{filteredRents.reduce((s,r) => s+((r.amountPaid || 0) + (r.advancePaid || 0)), 0).toLocaleString()}.00</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-on-surface-variant">Outstanding Dues</span>
              <span className="font-bold text-error">{currencySymbol}{filteredRents.reduce((s,r) => s+(r.balance ?? (r.amount - (r.amountPaid || 0) - (r.advancePaid || 0))), 0).toLocaleString()}.00</span>
            </div>
            <div className="w-full bg-surface-container h-2 rounded-full overflow-hidden">
              <div className="bg-primary h-full rounded-full transition" style={{ width: `${(filteredRents.reduce((s,r) => s+((r.amountPaid || 0) + (r.advancePaid || 0)), 0) / (filteredRents.reduce((s,r) => s+r.amount, 0) || 1) * 100)}%` }}></div>
            </div>
          </div>
        </div>

        {isAddModalOpen && (
        <AddRentModal 
          rent={editingRent}
          onClose={() => {
            setIsAddModalOpen(false);
            setEditingRent(null);
          }} 
          onSave={handleSaveRent}
          properties={properties}
          tenants={tenants}
          existingRents={rents}
        />
      )}

      <ThemedAlert
        open={!!alert}
        title={alert?.title}
        message={alert?.message || ''}
        type={alert?.type}
        onClose={() => setAlert(null)}
      />
    </div>
  );
}

function AddRentModal({ rent, onClose, onSave, properties, tenants, existingRents }: { rent?: Rent | null, onClose: () => void, onSave: (data: any) => void, properties: Property[], tenants: Tenant[], existingRents: Rent[] }) {
  const [formData, setFormData] = React.useState({
    propertyId: rent?.propertyId || properties[0]?.id || '',
    tenantId: rent?.tenantId || (properties[0] ? tenants.find(t => t.propertyId === properties[0].id && t.status === TenantStatus.ACTIVE)?.id : '') || 'T-LOCAL',
    month: rent?.month || new Date().toLocaleString('default', { month: 'long', year: 'numeric' }),
    amount: rent?.amount || properties[0]?.rent || 0,
    baseRent: rent?.baseRent || rent?.amount || properties[0]?.rent || 0,
    previousDues: rent?.previousDues || 0,
    amountPaid: rent?.amountPaid || 0,
    paid: rent?.paid || 'No' as const,
    dueDate: rent?.dueDate || new Date().toISOString().split('T')[0],
    paymentMethod: rent?.paymentMethod || 'Cash',
    paymentReceiver: rent?.paymentReceiver || '',
  });

  const [isDuplicate, setIsDuplicate] = React.useState(false);
  const [isVacant, setIsVacant] = React.useState(false);

  React.useEffect(() => {
    if (!rent && properties.length > 0) {
      handlePropertyChange(formData.propertyId);
    }
  }, []);

  // Check for duplicate whenever property or month changes using period-aware logic
  React.useEffect(() => {
    if (rent) {
      setIsDuplicate(false);
      return;
    }
    const prop = properties.find(p => p.id === formData.propertyId);
    const freq = prop?.rentFrequency || 'Monthly';
    const exists = dataService.hasExistingInvoiceForPeriod(formData.propertyId, formData.month, freq);
    setIsDuplicate(exists);
  }, [formData.propertyId, formData.month, rent, properties, existingRents]);

  const handlePropertyChange = (pid: string) => {
    const prop = properties.find(p => p.id === pid);
    const tenant = tenants.find(t => t.propertyId === pid && t.status === TenantStatus.ACTIVE);
    
    setIsVacant(!tenant);

    let dues = 0;
    let dueDateStr = formData.dueDate;

    if (tenant) {
      const tenantRents = (existingRents || []).filter(r => r.tenantId === tenant.id);
      dues = tenantRents.reduce((sum, r) => sum + (r.baseRent || r.amount) - (r.amountPaid || 0), 0);

      // Calculate due date based on tenant's deadline day
      try {
        const [monthName, yearStr] = formData.month.split(' ');
        const dateObj = new Date(`${monthName} 1, ${yearStr}`);
        dateObj.setDate(tenant.rentDeadlineDay || 5);
        dueDateStr = dateObj.toISOString().split('T')[0];
      } catch (e) {
        console.error("Invalid month format for date calculation", e);
      }
    }

    setFormData({ 
      ...formData, 
      propertyId: pid,
      tenantId: tenant?.id || 'T-LOCAL',
      amount: (prop?.rent || 0) + Math.max(0, dues), 
      baseRent: prop?.rent || 0,
      previousDues: Math.max(0, dues),
      amountPaid: 0,
      dueDate: dueDateStr
    });
  };

  const handleAmountChange = (field: 'baseRent' | 'previousDues', val: number) => {
    const newData = { ...formData, [field]: val };
    const total = newData.baseRent + newData.previousDues;
    setFormData({ ...newData, amount: total });
  };

  return (
    <div className="fixed inset-0 bg-on-surface/50 z-[100] flex items-center justify-center p-4">
      <div className="bg-surface-container-lowest w-full max-w-lg rounded-2xl shadow-2xl animate-in zoom-in duration-200">
        <div className="p-6 border-b border-outline-variant flex justify-between items-center bg-surface-container-low">
          <h3 className="text-xl font-bold">{rent ? 'Edit Rent Ledger' : 'Add Rent Ledger'}</h3>
          <button onClick={onClose}><X size={20}/></button>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); onSave(formData); }} className="p-8 space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-bold uppercase">Property</label>
            <select className="w-full border p-2 rounded-lg" value={formData.propertyId} onChange={e => handlePropertyChange(e.target.value)}>
              {properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase">Month</label>
              <input className="w-full border p-2 rounded-lg" value={formData.month} onChange={e => setFormData({...formData, month: e.target.value})} />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase">Due Date</label>
              <input type="date" className="w-full border p-2 rounded-lg" value={formData.dueDate} onChange={e => setFormData({...formData, dueDate: e.target.value})} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase">Rent</label>
              <input type="number" className="w-full border p-2 rounded-lg" value={formData.baseRent} onChange={e => handleAmountChange('baseRent', Number(e.target.value))} />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase">Prev Dues</label>
              <input type="number" className="w-full border p-2 rounded-lg" value={formData.previousDues} onChange={e => handleAmountChange('previousDues', Number(e.target.value))} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase text-error">Total Due</label>
              <div className="w-full bg-surface-container-low border p-2 rounded-lg font-bold">{dataService.getCurrencySymbol()}{formData.amount.toLocaleString()}.00</div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase text-primary">Amount Paid</label>
              <input type="number" className="w-full border p-2 rounded-lg" value={formData.amountPaid} onChange={e => setFormData({...formData, amountPaid: Number(e.target.value)})} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase">Payment Method</label>
              <select 
                className="w-full border p-2 rounded-lg bg-surface-container-low text-on-surface" 
                value={formData.paymentMethod} 
                onChange={e => setFormData({ ...formData, paymentMethod: e.target.value })}
              >
                <option value="Cash">Cash</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="EasyPaisa / JazzCash">EasyPaisa / JazzCash</option>
                <option value="Cheque">Cheque</option>
                <option value="Credit Card">Credit Card</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase">Payment Receiver <span className="text-[10px] text-on-surface-variant font-normal">(Optional)</span></label>
              <input 
                type="text" 
                placeholder="e.g. Owner / Manager Name" 
                className="w-full border p-2 rounded-lg bg-surface-container-low text-on-surface" 
                value={formData.paymentReceiver} 
                onChange={e => setFormData({ ...formData, paymentReceiver: e.target.value })} 
              />
            </div>
          </div>
          <div className="pt-4">
            {isVacant && (
              <p className="text-xs text-error font-bold mb-3 bg-error/10 p-2 rounded text-center">
                âš  Cannot add rent for a vacant property. Please assign a tenant first.
              </p>
            )}
            {isDuplicate && !isVacant && (
              <p className="text-xs text-error font-bold mb-3 bg-error/10 p-2 rounded text-center">
                âš  A rent record for {formData.month} already exists for this property.
              </p>
            )}
            <button 
              type="submit" 
              disabled={isDuplicate || isVacant}
              className={`w-full bg-primary text-on-primary py-3 rounded-lg font-bold hover:opacity-90 transition-opacity ${(isDuplicate || isVacant) ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {rent ? 'Update Ledger' : 'Create Invoice'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function Expenses() {
  const [expenses, setExpenses] = React.useState(dataService.getExpenses());
  const [properties] = React.useState(dataService.getProperties());
  const settings = dataService.getSettings();

  const [localSearch, setLocalSearch] = React.useState('');
  const [filterOwner, setFilterOwner] = React.useState('All');
  const [filterProperty, setFilterProperty] = React.useState('All');
  const [filterPeriod, setFilterPeriod] = React.useState('This Month');
  const [filterCategory, setFilterCategory] = React.useState('All');
  const [selectedMonth, setSelectedMonth] = React.useState(() => new Date().toLocaleString('default', { month: 'long', year: 'numeric' }));
  const [isAddModalOpen, setIsAddModalOpen] = React.useState(false);
  const [editingExpense, setEditingExpense] = React.useState<Expense | null>(null);
  const [deleteConfirmExpenseId, setDeleteConfirmExpenseId] = React.useState<string | null>(null);
  const [isFilterModalOpen, setIsFilterModalOpen] = React.useState(false);

  const currencySymbol = dataService.getCurrencySymbol();

  const propertyMap = React.useMemo(() => new Map(properties.map(p => [p.id, p.name])), [properties]);
  const YOU_OWNER = '__you__';
  const propertyOwnersMap = React.useMemo(() => {
    const m = new Map<string, string[]>();
    properties.forEach(p => {
      if (p.ownershipType === 'partnership') {
        m.set(p.id, [YOU_OWNER, (p.partnerName || '').trim()].filter(Boolean));
      } else {
        m.set(p.id, [YOU_OWNER]);
      }
    });
    return m;
  }, [properties]);

  const categoryOptions = React.useMemo(() => {
    const categories = new Set<string>();
    expenses.forEach(e => {
      if (e.category && e.category.trim()) categories.add(e.category.trim());
    });
    return Array.from(categories).sort();
  }, [expenses]);

  const ownerOptions = React.useMemo(() => {
    const partners = new Set<string>();
    properties.forEach(p => {
      if (p.ownershipType === 'partnership' && p.partnerName && p.partnerName.trim()) {
        partners.add(p.partnerName.trim());
      }
    });
    return [
      { value: 'All', label: 'All Owners' },
      { value: YOU_OWNER, label: 'You' },
      ...Array.from(partners).map(name => ({ value: name, label: `${name} (Partner)` })),
    ];
  }, [properties, YOU_OWNER]);

  const activeFilterCount = [
    filterOwner !== 'All',
    filterProperty !== 'All',
    filterPeriod !== 'This Month',
    filterCategory !== 'All'
  ].filter(Boolean).length;

  const handleResetFilters = () => {
    setFilterOwner('All');
    setFilterProperty('All');
    setFilterPeriod('This Month');
    setFilterCategory('All');
  };

  const filteredExpenses = React.useMemo(() => {
    const now = new Date();
    const periodMonth = (d: Date) => d.toLocaleString('default', { month: 'long', year: 'numeric' });

    return expenses.filter(e => {
      const propName = propertyMap.get(e.propertyId) || '';
      const searchLower = (localSearch || '').toLowerCase();
      const matchesSearch = (
        propName.toLowerCase().includes(searchLower) ||
        (e.id?.toLowerCase() || '').includes(searchLower) ||
        (e.category?.toLowerCase() || '').includes(searchLower)
      );
      const owners = propertyOwnersMap.get(e.propertyId) || [];
      const matchesOwner = filterOwner === 'All' || owners.includes(filterOwner);
      const matchesProperty = filterProperty === 'All' || e.propertyId === filterProperty;
      const matchesCategory = filterCategory === 'All' || e.category === filterCategory;

      const expDate = new Date(e.date);
      let matchesPeriod = true;
      if (filterPeriod === 'This Month') {
        matchesPeriod = !isNaN(expDate.getTime()) && periodMonth(expDate) === periodMonth(now);
      } else if (filterPeriod === 'This Year') {
        matchesPeriod = !isNaN(expDate.getTime()) && expDate.getFullYear() === now.getFullYear();
      } else if (filterPeriod === 'Selected Month') {
        matchesPeriod = !isNaN(expDate.getTime()) && periodMonth(expDate) === selectedMonth;
      }

      return matchesSearch && matchesOwner && matchesProperty && matchesPeriod && matchesCategory;
    });
  }, [expenses, localSearch, properties, propertyMap, propertyOwnersMap, filterOwner, filterProperty, filterPeriod, filterCategory, selectedMonth]);

  const handleSaveExpense = (data: any) => {
    if (editingExpense) {
      dataService.updateExpense(editingExpense.id, data);
    } else {
      dataService.addExpense(data);
    }
    setExpenses(dataService.getExpenses());
    setIsAddModalOpen(false);
    setEditingExpense(null);
  };

  const handleDeleteExpense = (id: string) => {
    dataService.deleteExpense(id);
    setExpenses(prev => prev.filter(e => e.id !== id));
    setDeleteConfirmExpenseId(null);
  };

  const openEditModal = (e: Expense) => {
    setEditingExpense(e);
    setIsAddModalOpen(true);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl">Expense Management</h1>
          <p className="text-on-surface-variant text-sm">Track and categorize property-related expenditures.</p>
        </div>
        <button 
          onClick={() => {
            setEditingExpense(null);
            setIsAddModalOpen(true);
          }}
          className="bg-primary text-on-primary px-6 py-2.5 rounded-lg font-bold text-sm shadow-sm hover:opacity-90 transition-opacity flex items-center gap-2"
        >
          <Plus size={18} />
          Add Expense
        </button>
      </div>

      <div className="bg-surface-container-lowest rounded-xl border border-outline-variant card-shadow overflow-hidden">
        <div className="p-4 border-b border-outline-variant flex justify-between items-center bg-surface-container-low/30">
          <div className="flex flex-wrap gap-3 items-center">
            <SearchBar
              className="w-80 max-w-full"
              placeholder="Search expenses by property or category..."
              value={localSearch}
              onChange={setLocalSearch}
            />
            <button
              onClick={() => setIsFilterModalOpen(true)}
              className={`px-4 py-2 rounded-lg border font-bold text-xs flex items-center gap-2 transition-all cursor-pointer ${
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
                className="text-xs font-bold text-error hover:underline transition-colors flex items-center gap-1"
                title="Reset all active filters"
              >
                <RotateCcw size={12} />
                Clear Filters
              </button>
            )}
          </div>
          <div className="text-xs font-bold text-on-surface-variant uppercase tracking-widest">
            Showing <span className="text-on-surface font-extrabold">{filteredExpenses.length}</span> expenses
          </div>
        </div>
        <table className="w-full text-left">
          <thead>
            <tr className="bg-surface-container-low/50">
              <th className="px-6 py-4 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">ID</th>
              <th className="px-6 py-4 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Property</th>
              <th className="px-6 py-4 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Category</th>
              <th className="px-6 py-4 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest text-right">Amount</th>
              <th className="px-6 py-4 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Date</th>
              <th className="px-6 py-4 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Notes</th>
              <th className="px-6 py-4 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {filteredExpenses.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-10 text-center text-on-surface-variant italic">No expenses found.</td>
              </tr>
            ) : (
              filteredExpenses.map((e) => (
                <tr key={e.id} className="hover:bg-surface-container-low transition-colors group">
                  <td className="px-6 py-5 text-sm font-bold text-primary">#{e.id}</td>
                  <td className="px-6 py-5 text-sm font-bold">{propertyMap.get(e.propertyId)}</td>
                  <td className="px-6 py-5">
                    <span className="px-2 py-1 rounded bg-tertiary-container/10 text-tertiary text-[10px] font-bold uppercase tracking-wider">{e.category}</span>
                  </td>
                  <td className="px-6 py-5 text-right font-bold text-sm text-error">{currencySymbol}{e.amount.toLocaleString()}.00</td>
                  <td className="px-6 py-5 text-xs text-on-surface-variant">{formatDate(e.date, settings)}</td>
                  <td className="px-6 py-5 text-xs text-on-surface-variant italic truncate max-w-[150px]">{e.notes || '-'}</td>
                  <td className="px-6 py-5 text-right">
                    <div className="flex justify-end gap-1 transition-opacity">
                      <button 
                        onClick={() => openEditModal(e)}
                        className="p-2 hover:bg-primary/10 hover:text-primary rounded-lg transition text-on-surface-variant"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button 
                        onClick={() => setDeleteConfirmExpenseId(e.id)}
                        className="p-2 hover:bg-error/10 hover:text-error rounded-lg transition text-on-surface-variant"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {deleteConfirmExpenseId && (
        <div className="fixed inset-0 bg-on-surface/50 z-[200] flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-2xl max-w-sm w-full animate-in zoom-in duration-200">
            <h3 className="text-xl font-bold mb-2">Delete Expense?</h3>
            <p className="text-on-surface-variant text-sm mb-6">This will permanently remove this expense record. This action cannot be undone.</p>
            <div className="flex gap-3 justify-end">
              <button 
                onClick={() => setDeleteConfirmExpenseId(null)} 
                className="px-4 py-2 font-bold text-sm text-on-surface hover:bg-surface-container-high rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={() => handleDeleteExpense(deleteConfirmExpenseId)} 
                className="px-4 py-2 bg-error text-on-error rounded-lg font-bold text-sm hover:opacity-90 shadow-md transition active:scale-95"
              >
                Delete Expense
              </button>
            </div>
          </div>
        </div>
      )}

      {isAddModalOpen && (
        <AddExpenseModal 
          expense={editingExpense}
          onClose={() => {
            setIsAddModalOpen(false);
            setEditingExpense(null);
          }} 
          onSave={handleSaveExpense}
          properties={properties}
        />
      )}

      {isFilterModalOpen && (
        <ExpenseFilterModal
          isOpen={isFilterModalOpen}
          onClose={() => setIsFilterModalOpen(false)}
          filters={{
            owner: filterOwner,
            property: filterProperty,
            period: filterPeriod,
            category: filterCategory,
            selectedMonth: selectedMonth
          }}
          ownerOptions={ownerOptions}
          properties={properties}
          categoryOptions={categoryOptions}
          onReset={() => {
            handleResetFilters();
            setIsFilterModalOpen(false);
          }}
          onSave={(newFilters) => {
            setFilterOwner(newFilters.owner);
            setFilterProperty(newFilters.property);
            setFilterPeriod(newFilters.period);
            setFilterCategory(newFilters.category);
            if (newFilters.selectedMonth) setSelectedMonth(newFilters.selectedMonth);
            setIsFilterModalOpen(false);
          }}
        />
      )}
    </div>
  );
}

function ExpenseFilterModal({
  isOpen,
  onClose,
  filters,
  ownerOptions,
  properties,
  categoryOptions,
  onReset,
  onSave,
}: {
  isOpen: boolean;
  onClose: () => void;
  filters: {
    owner: string;
    property: string;
    period: string;
    category: string;
    selectedMonth: string;
  };
  ownerOptions: { value: string; label: string }[];
  properties: Property[];
  categoryOptions: string[];
  onReset: () => void;
  onSave: (newFilters: {
    owner: string;
    property: string;
    period: string;
    category: string;
    selectedMonth: string;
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
            <h3 className="text-lg font-bold text-on-surface">Filter Expenses</h3>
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
          {/* Time Period */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Time Period</label>
            <select
              value={draft.period}
              onChange={(e) => setDraft({ ...draft, period: e.target.value })}
              className="w-full bg-surface-container-low border border-outline-variant rounded-xl p-2.5 text-xs font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="This Month">This Month</option>
              <option value="This Year">This Year</option>
              <option value="All Time">All Time</option>
              <option value="Selected Month">Selected Month</option>
            </select>
          </div>

          {/* Selected Month (if period === 'Selected Month') */}
          {draft.period === 'Selected Month' && (
            <div className="space-y-1.5">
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

          {/* Expense Category */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Expense Category</label>
            <select
              value={draft.category}
              onChange={(e) => setDraft({ ...draft, category: e.target.value })}
              className="w-full bg-surface-container-low border border-outline-variant rounded-xl p-2.5 text-xs font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="All">All Categories</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Utility">Utility</option>
              <option value="Tax">Tax</option>
              <option value="Commission">Commission</option>
              <option value="Miscellaneous">Miscellaneous</option>
              {categoryOptions.filter(c => !['Maintenance','Utility','Tax','Commission','Miscellaneous'].includes(c)).map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Property */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Property</label>
            <select
              value={draft.property}
              onChange={(e) => setDraft({ ...draft, property: e.target.value })}
              className="w-full bg-surface-container-low border border-outline-variant rounded-xl p-2.5 text-xs font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="All">All Properties</option>
              {properties.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          {/* Ownership */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Property Owner</label>
            <select
              value={draft.owner}
              onChange={(e) => setDraft({ ...draft, owner: e.target.value })}
              className="w-full bg-surface-container-low border border-outline-variant rounded-xl p-2.5 text-xs font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/20"
            >
              {ownerOptions.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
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

function AddExpenseModal({ expense, onClose, onSave, properties }: { expense?: Expense | null, onClose: () => void, onSave: (data: any) => void, properties: Property[] }) {
  const [formData, setFormData] = React.useState({
    propertyId: expense?.propertyId || properties[0]?.id || '',
    category: expense?.category || 'Maintenance',
    amount: expense?.amount || 0,
    date: expense?.date || new Date().toISOString().split('T')[0],
    notes: expense?.notes || '',
  });

  return (
    <div className="fixed inset-0 bg-on-surface/50 z-[100] flex items-center justify-center p-4">
      <div className="bg-surface-container-lowest w-full max-w-lg rounded-2xl shadow-2xl animate-in zoom-in duration-200">
        <div className="p-6 border-b border-outline-variant flex justify-between items-center bg-surface-container-low">
          <h3 className="text-xl font-bold">{expense ? 'Edit Expense' : 'Log New Expense'}</h3>
          <button onClick={onClose}><X size={20}/></button>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); onSave(formData); }} className="p-8 space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-bold uppercase">Property</label>
            <select className="w-full border p-2 rounded-lg" value={formData.propertyId} onChange={e => setFormData({...formData, propertyId: e.target.value})}>
              {properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase">Category</label>
              <select className="w-full border p-2 rounded-lg" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}>
                <option>Maintenance</option>
                <option>Utilities</option>
                <option>Tax</option>
                <option>Legal</option>
                <option>Insurance</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase">Amount</label>
              <input type="number" className="w-full border p-2 rounded-lg" value={formData.amount} onChange={e => setFormData({...formData, amount: Number(e.target.value)})} />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold uppercase">Date</label>
            <input type="date" className="w-full border p-2 rounded-lg" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold uppercase">Notes (Optional)</label>
            <textarea 
              className="w-full border p-2 rounded-lg text-sm" 
              placeholder="Add details or reminders..."
              rows={3}
              value={formData.notes} 
              onChange={e => setFormData({...formData, notes: e.target.value})} 
            />
          </div>
          <div className="pt-4">
            <button type="submit" className="w-full bg-error text-on-error py-3 rounded-lg font-bold hover:opacity-90 transition-opacity">
              {expense ? 'Update Expense' : 'Log Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function PaymentDialog({ rent, propertyName, currencySymbol, tenants, onClose, onConfirm }: {
  rent: Rent;
  propertyName: string;
  currencySymbol: string;
  tenants: Tenant[];
  onClose: () => void;
  onConfirm: (payment: number, paymentDate: string, creditApplied: number, paymentMethod?: string, paymentReceiver?: string, notes?: string) => void;
}) {
  const tenant = (tenants || []).find(t => t.id === rent.tenantId);
  const availableCredit = Math.max(0, Number(tenant?.advanceBalance)) || Math.max(0, Number((rent as any).availableCredit) || 0);
  const grossRentDue = Math.max(0, (rent.amount || 0) - (rent.amountPaid || 0) - (rent.advancePaid || 0));

  const todayStr = new Date().toISOString().split('T')[0];
  const [paymentDate, setPaymentDate] = React.useState(todayStr);
  const [paymentMethod, setPaymentMethod] = React.useState(rent.paymentMethod || 'Cash');
  const [paymentReceiver, setPaymentReceiver] = React.useState(rent.paymentReceiver || '');
  const [notes, setNotes] = React.useState(rent.notes || '');
  const [useCredit, setUseCredit] = React.useState(availableCredit > 0);
  const [mode, setMode] = React.useState<'full' | 'custom'>('full');
  const [amount, setAmount] = React.useState('');

  const [cropSettlementMode, setCropSettlementMode] = React.useState<'physical_grain' | 'cash_equivalent'>('physical_grain');
  const [marketRateInput, setMarketRateInput] = React.useState(rent.marketRatePerUnit ? String(rent.marketRatePerUnit) : '4000');

  const creditToApply = useCredit ? Math.min(grossRentDue, availableCredit) : 0;
  const netCashDue = Math.max(0, grossRentDue - creditToApply);

  const parsedCash = Number(amount);
  const valid = (rent.isCropRent || (mode === 'full' ? grossRentDue > 0 : (parsedCash > 0 || creditToApply > 0))) && Boolean(paymentDate);

  const handleConfirm = () => {
    let cashVal = mode === 'full' ? netCashDue : parsedCash;
    let computedNotes = notes;

    if (rent.isCropRent) {
      if (cropSettlementMode === 'physical_grain') {
        cashVal = grossRentDue > 0 ? grossRentDue : (rent.amount || 1);
        computedNotes = `[Physical Grain Delivered: ${rent.cropQuantityDue} ${rent.cropUnit} ${rent.cropName}] ${notes}`.trim();
      } else {
        const rate = Number(marketRateInput) || 0;
        const totalCash = rate * (rent.cropQuantityDue || 0);
        cashVal = totalCash > 0 ? totalCash : grossRentDue;
        computedNotes = `[Cash Settlement @ ${currencySymbol}${rate}/${rent.cropUnit} for ${rent.cropQuantityDue} ${rent.cropUnit} ${rent.cropName}] ${notes}`.trim();
      }
    }

    onConfirm(cashVal, paymentDate, creditToApply, paymentMethod, paymentReceiver, computedNotes);
  };

  return (
    <div className="fixed inset-0 bg-on-surface/50 z-[200] flex items-center justify-center p-4">
      <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-2xl max-w-md w-full animate-in zoom-in duration-200">
        <h3 className="text-xl font-bold mb-1">{rent.isCropRent ? 'Settle Crop Rent Harvest' : 'Mark as Paid'}</h3>
        <p className="text-on-surface-variant text-sm mb-4">{propertyName} &middot; {rent.month}</p>

        {rent.isCropRent && (
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4 mb-4 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-emerald-900 dark:text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
                🌾 Crop Rent Yield Due
              </span>
              <span className="text-sm font-black text-emerald-700 dark:text-emerald-300 bg-emerald-500/20 px-2.5 py-0.5 rounded-lg border border-emerald-500/30">
                {rent.cropQuantityDue || 0} {rent.cropUnit || 'Mann'} {rent.cropName || 'Crop'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setCropSettlementMode('physical_grain')}
                className={`px-3 py-2 rounded-lg text-xs font-bold border transition ${
                  cropSettlementMode === 'physical_grain'
                    ? 'bg-emerald-700 text-white border-emerald-800 shadow-sm'
                    : 'bg-white text-emerald-900 border-emerald-200 hover:bg-emerald-100'
                }`}
              >
                🌾 Grain Received
              </button>
              <button
                type="button"
                onClick={() => setCropSettlementMode('cash_equivalent')}
                className={`px-3 py-2 rounded-lg text-xs font-bold border transition ${
                  cropSettlementMode === 'cash_equivalent'
                    ? 'bg-emerald-700 text-white border-emerald-800 shadow-sm'
                    : 'bg-white text-emerald-900 border-emerald-200 hover:bg-emerald-100'
                }`}
              >
                💵 Market Cash Rate
              </button>
            </div>

            {cropSettlementMode === 'cash_equivalent' && (
              <div className="pt-2 space-y-1">
                <label className="text-[10px] font-bold text-emerald-900 dark:text-emerald-300 uppercase">Market Rate per {rent.cropUnit || 'Mann'}</label>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-emerald-800 dark:text-emerald-200">{currencySymbol}</span>
                  <input
                    type="number"
                    min={1}
                    value={marketRateInput}
                    onChange={(e) => setMarketRateInput(e.target.value)}
                    placeholder="e.g. 4000"
                    className="w-full bg-surface-container-lowest border border-emerald-400 rounded-lg px-3 py-1.5 text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                {Number(marketRateInput) > 0 && (
                  <p className="text-[10px] text-emerald-800 dark:text-emerald-200 font-bold mt-1">
                    Calculated Cash Total ({rent.cropQuantityDue} {rent.cropUnit} × {currencySymbol}{marketRateInput}): <span className="text-sm font-black">{currencySymbol}{(Number(marketRateInput) * (rent.cropQuantityDue || 0)).toLocaleString()}</span>
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        <div className="bg-surface-container-low rounded-xl p-4 mb-4 flex justify-between items-center">
          <span className="text-xs font-bold text-on-surface-variant uppercase tracking-widest">Total Dues</span>
          <span className="text-xl font-bold text-error">{currencySymbol}{netCashDue.toLocaleString()}.00</span>
        </div>

        {availableCredit > 0 && (
          <div className="bg-purple-50 border border-purple-200 rounded-xl p-3 mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="applyCredit"
                checked={useCredit}
                onChange={(e) => setUseCredit(e.target.checked)}
                className="w-4 h-4 text-purple-600 rounded cursor-pointer"
              />
              <label htmlFor="applyCredit" className="text-xs font-bold text-purple-900 cursor-pointer">
                Apply Advance Credit ({currencySymbol}{availableCredit.toLocaleString()})
              </label>
            </div>
            {useCredit && (
              <span className="text-xs font-bold text-purple-700">-{currencySymbol}{creditToApply.toLocaleString()}.00</span>
            )}
          </div>
        )}

        {/* Transaction Date Selector (Default: Today) */}
        <div className="mb-4">
          <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-1.5 block">
            Transaction Date
          </label>
          <input
            type="date"
            value={paymentDate}
            onChange={(e) => setPaymentDate(e.target.value)}
            className="w-full bg-surface-container-low border border-outline-variant rounded-xl py-2.5 px-3 text-sm font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition cursor-pointer"
          />
        </div>

        {/* Payment Method & Payment Receiver */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-1 block">
              Payment Method
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full bg-surface-container-low border border-outline-variant rounded-xl py-2 px-3 text-xs font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition cursor-pointer"
            >
              <option value="Cash">Cash</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="EasyPaisa / JazzCash">EasyPaisa / JazzCash</option>
              <option value="Cheque">Cheque</option>
              <option value="Credit Card">Credit Card</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-1 block">
              Receiver <span className="text-[10px] text-on-surface-variant font-normal">(Optional)</span>
            </label>
            <input
              type="text"
              value={paymentReceiver}
              onChange={(e) => setPaymentReceiver(e.target.value)}
              placeholder="e.g. Owner / Manager"
              className="w-full bg-surface-container-low border border-outline-variant rounded-xl py-2 px-3 text-xs font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
            />
          </div>
        </div>

        {/* Notes Field (Optional) */}
        <div className="mb-4">
          <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-1 block">
            Notes <span className="text-[10px] text-on-surface-variant font-normal">(Optional)</span>
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Transaction ref # or payment note"
            className="w-full bg-surface-container-low border border-outline-variant rounded-xl py-2 px-3 text-xs font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
          />
        </div>

        <div className="space-y-2 mb-4">
          <button
            type="button"
            onClick={() => setMode('full')}
            className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition ${mode === 'full' ? 'border-primary bg-primary/5 ring-1 ring-primary/30' : 'border-outline-variant hover:bg-surface-container-low'}`}
          >
            <span className={`p-2 rounded-lg shrink-0 ${mode === 'full' ? 'bg-primary text-on-primary' : 'bg-surface-container-high text-on-surface-variant'}`}>
              <CheckCircle size={18} />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-bold">Full Payment</span>
              <span className="block text-xs text-on-surface-variant">
                {creditToApply > 0
                  ? `Pay remaining ${currencySymbol}${netCashDue.toLocaleString()} in cash after credit`
                  : `Clear the entire ${currencySymbol}${grossRentDue.toLocaleString()} balance`}
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMode('custom')}
            className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition ${mode === 'custom' ? 'border-primary bg-primary/5 ring-1 ring-primary/30' : 'border-outline-variant hover:bg-surface-container-low'}`}
          >
            <span className={`p-2 rounded-lg shrink-0 ${mode === 'custom' ? 'bg-primary text-on-primary' : 'bg-surface-container-high text-on-surface-variant'}`}>
              <Banknote size={18} />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-bold">Specific Amount</span>
              <span className="block text-xs text-on-surface-variant">Enter a specific amount received</span>
            </span>
          </button>

          {mode === 'custom' && (
            <div className="pt-2">
              <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Cash Amount Received</label>
              <div className="relative mt-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-on-surface-variant">{currencySymbol}</span>
                <input
                  autoFocus
                  type="number"
                  min="0"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="e.g. 12000"
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg py-2 pl-8 pr-4 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
                />
              </div>
              {parsedCash > 0 && (
                <p className={`text-[10px] font-bold mt-1.5 p-2 rounded-lg ${parsedCash > netCashDue ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'text-on-surface-variant'}`}>
                  {parsedCash > netCashDue
                    ? `✨ Overpayment Detected: ${currencySymbol}${netCashDue.toLocaleString()} clears current dues, and ${currencySymbol}${(parsedCash - netCashDue).toLocaleString()} will be saved as Advance Credit for next month!`
                    : `Remaining after payment: ${currencySymbol}${(netCashDue - parsedCash).toLocaleString()}`}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex gap-3 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 font-bold text-sm text-on-surface hover:bg-surface-container-high rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            disabled={!valid}
            onClick={handleConfirm}
            className="px-5 py-2 font-bold text-sm bg-primary text-on-primary rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            Confirm Payment
          </button>
        </div>
      </div>
    </div>
  );
}
