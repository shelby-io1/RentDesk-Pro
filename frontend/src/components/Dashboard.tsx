import React from 'react';
import { 
  TrendingUp, TrendingDown, Wallet, Home, UserCheck, AlertTriangle, 
  CheckCircle2, Clock, ArrowUpRight, 
  Calendar, FileText,
  Receipt, Landmark, Download, Handshake, Sprout
} from 'lucide-react';
import { 
  Tooltip, ResponsiveContainer, XAxis, YAxis, CartesianGrid,
  Cell, PieChart, Pie, AreaChart, Area
} from 'recharts';
import { dataService } from '../services/dataService';
import { reportService } from '../services/reportService';
import { PropertyStatus, RentStatus, TenantStatus, Rent, Expense, AppSettings } from '../types';
import { formatDate } from '../utils/dateUtils';

interface DashboardProps {
  onAction?: (action: string) => void;
  settings: AppSettings;
}

export function LiveClock() {
  const [currentTime, setCurrentTime] = React.useState(() => new Date());

  React.useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const timeString = currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  const dayString = currentTime.toLocaleDateString([], { weekday: 'long' });
  const dateString = currentTime.toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' });

  return (
    <div className="p-6 rounded-2xl bg-surface-container-lowest border border-outline-variant/60 text-on-surface shadow-sm hover:shadow-md transition-all flex flex-wrap justify-between items-center gap-6">
      <div className="flex items-center gap-4">
        <div className="p-3.5 bg-primary/10 text-primary border border-primary/20 rounded-2xl">
          <Clock size={28} className="animate-pulse" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            <span className="text-xs font-mono font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">Live System Time</span>
          </div>
          <div className="text-3xl sm:text-4xl font-black font-mono tracking-tight text-on-surface mt-1">
            {timeString}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4 sm:gap-6 border-l border-outline-variant/60 pl-6 sm:pl-8">
        <div className="p-3 bg-surface-container border border-outline-variant/40 rounded-xl text-primary">
          <Calendar size={24} />
        </div>
        <div>
          <div className="text-sm font-bold text-on-surface">{dayString}</div>
          <div className="text-xs text-on-surface-variant font-medium mt-0.5">{dateString}</div>
        </div>
      </div>
    </div>
  );
}

export function Dashboard({ onAction, settings }: DashboardProps) {
  const [properties, setProperties] = React.useState(() => dataService.getProperties());
  const [tenants, setTenants] = React.useState(() => dataService.getTenants());
  const [rents, setRents] = React.useState(() => dataService.getRents());
  const [expenses, setExpenses] = React.useState(() => dataService.getExpenses());

  const propertyMap = React.useMemo(() => new Map(properties.map(p => [p.id, p])), [properties]);
  const tenantMap = React.useMemo(() => new Map(tenants.map(t => [t.id, t])), [tenants]);
  const propertyNameMap = React.useMemo(() => new Map(properties.map(p => [p.id, p.name])), [properties]);

  React.useEffect(() => {
    dataService.autoExpireContracts();
  }, []);

  const rangeMode = settings.dashboardRange || 'This Month';
  const selectedMonth = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });

  const currencySymbol = React.useMemo(() => dataService.getCurrencySymbol(), [settings.currency]);

  const handleDownloadReceipt = (r: Rent) => {
    reportService.generateReceipt({
      id: r.id,
      tenantName: tenantMap.get(r.tenantId)?.name || 'N/A',
      propertyName: propertyMap.get(r.propertyId)?.name || 'N/A',
      amount: r.amount,
      baseRent: r.baseRent,
      previousDues: r.previousDues,
      amountPaid: r.amountPaid || 0,
      date: r.paymentDate || new Date().toLocaleDateString(),
      month: r.month,
      currency: currencySymbol,
      paymentMethod: r.paymentMethod,
      paymentReceiver: r.paymentReceiver,
    });
  };

  const parseMonthToDate = (monthStr: string): Date => {
    if (!monthStr) return new Date();
    const parts = monthStr.trim().split(' ');
    if (parts.length === 2) {
      const d = new Date(`${parts[0]} 1, ${parts[1]}`);
      if (!isNaN(d.getTime())) return d;
    }
    const d = new Date(monthStr);
    return isNaN(d.getTime()) ? new Date() : d;
  };

  const filteredRents = React.useMemo(() => {
    const baseDate = parseMonthToDate(selectedMonth);
    const year = baseDate.getFullYear();
    const month = baseDate.getMonth();
    const endOfPeriod = new Date(year, month + 1, 0, 23, 59, 59);

    if (rangeMode === 'This Month') {
      return rents.filter(r => r.month === selectedMonth);
    }
    
    if (rangeMode === '6 Months') {
      const sixMonthsAgo = new Date(year, month - 5, 1);
      return rents.filter(r => {
        const rDate = parseMonthToDate(r.month);
        return rDate >= sixMonthsAgo && rDate <= endOfPeriod;
      });
    }
    
    if (rangeMode === 'This Year') {
      const yearStart = new Date(year, 0, 1);
      const yearEnd = new Date(year, 11, 31, 23, 59, 59);
      return rents.filter(r => {
        const rDate = parseMonthToDate(r.month);
        return rDate >= yearStart && rDate <= yearEnd;
      });
    }

    return rents;
  }, [rents, selectedMonth, rangeMode]);

  const filteredExpenses = React.useMemo(() => {
    const baseDate = parseMonthToDate(selectedMonth);
    const year = baseDate.getFullYear();
    const month = baseDate.getMonth();
    const endOfPeriod = new Date(year, month + 1, 0, 23, 59, 59);

    if (rangeMode === 'This Month') {
      return expenses.filter(e => {
        const d = new Date(e.date);
        return d.toLocaleString('default', { month: 'long', year: 'numeric' }) === selectedMonth;
      });
    }

    if (rangeMode === '6 Months') {
      const sixMonthsAgo = new Date(year, month - 5, 1);
      return expenses.filter(e => {
        const eDate = new Date(e.date);
        return eDate >= sixMonthsAgo && eDate <= endOfPeriod;
      });
    }

    if (rangeMode === 'This Year') {
      const yearStart = new Date(year, 0, 1);
      const yearEnd = new Date(year, 11, 31, 23, 59, 59);
      return expenses.filter(e => {
        const eDate = new Date(e.date);
        return eDate >= yearStart && eDate <= yearEnd;
      });
    }

    return expenses;
  }, [expenses, selectedMonth, rangeMode]);

  const calculateRegionStats = React.useCallback((filteredRents: Rent[], filteredExpenses: Expense[]) => {
    const collectedRent = filteredRents.reduce((sum, r) => sum + (r.amountPaid || 0), 0);
    const pendingRent = filteredRents.reduce((sum, r) => {
      if (r.status === RentStatus.CARRIED_FORWARD) return sum;
      return sum + (r.balance !== undefined ? r.balance : Math.max(0, (r.amount || 0) - (r.amountPaid || 0) - (r.advancePaid || 0)));
    }, 0);

    const totalExpected = collectedRent + pendingRent;
    const collectionRate = totalExpected > 0 ? (collectedRent / totalExpected) * 100 : 0;

    const occupied = properties.filter(p => p.status === PropertyStatus.OCCUPIED).length;
    const vacant = properties.length - occupied;
    const totalPeriodExpenses = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);
    const lateCount = filteredRents.filter(r => r.status === RentStatus.LATE).length;

    // Partnership/Shared-ownership figures over the period based on actual cash collected.
    const partnershipProperties = properties.filter(p => p.ownershipType === 'partnership');
    const partnerIncome = filteredRents.reduce((sum, r) => {
      const prop = properties.find(p => p.id === r.propertyId);
      if (prop && prop.ownershipType === 'partnership') {
        const share = prop.partnershipPercent ?? 50;
        return sum + (r.amountPaid || 0) * (100 - share) / 100;
      }
      return sum;
    }, 0);
    const partnerCoveredExpenses = filteredExpenses.reduce((sum, e) => {
      const prop = properties.find(p => p.id === e.propertyId);
      if (prop && prop.ownershipType === 'partnership') {
        const share = prop.partnershipPercent ?? 50;
        return sum + e.amount * (100 - share) / 100;
      }
      return sum;
    }, 0);

    const myRent = collectedRent - partnerIncome;
    const myExpenses = totalPeriodExpenses - partnerCoveredExpenses;
    const myProfit = myRent - myExpenses;

    return {
      totalProperties: properties.length,
      occupiedProperties: occupied,
      vacantProperties: vacant,
      totalRent: collectedRent,
      totalExpenses: totalPeriodExpenses,
      myRent,
      myExpenses,
      profit: myProfit,
      latePaymentsCount: lateCount,
      totalExpected,
      pendingRent,
      collectionRate,
      partnershipProperties: partnershipProperties.length,
      partnerIncome,
      partnerCoveredExpenses
    };
  }, [properties]);

  const monthStats = React.useMemo(() => {
    return calculateRegionStats(filteredRents, filteredExpenses);
  }, [filteredRents, filteredExpenses, calculateRegionStats]);

  const prevPeriodStats = React.useMemo(() => {
    const baseDate = new Date("1 " + selectedMonth);
    let prevStart: Date;
    let prevEnd: Date;

    if (rangeMode === 'This Month') {
      prevStart = new Date(baseDate.getFullYear(), baseDate.getMonth() - 1, 1);
      prevEnd = new Date(baseDate.getFullYear(), baseDate.getMonth(), 0);
    } else if (rangeMode === '6 Months') {
      // Previous 6 months before the current 6-month window
      prevStart = new Date(baseDate.getFullYear(), baseDate.getMonth() - 11, 1);
      prevEnd = new Date(baseDate.getFullYear(), baseDate.getMonth() - 5, 0);
    } else if (rangeMode === 'This Year') {
      // Previous calendar year
      prevStart = new Date(baseDate.getFullYear() - 1, 0, 1);
      prevEnd = new Date(baseDate.getFullYear() - 1, 11, 31, 23, 59, 59);
    } else {
      // All Time - no previous period to compare
      return null;
    }

    const prevRents = rents.filter(r => {
      const rDate = new Date("1 " + r.month);
      return rDate >= prevStart && rDate <= prevEnd;
    });

    const prevExpenses = expenses.filter(e => {
      const eDate = new Date(e.date);
      return eDate >= prevStart && eDate <= prevEnd;
    });

    return calculateRegionStats(prevRents, prevExpenses);
  }, [selectedMonth, rangeMode, rents, expenses, calculateRegionStats]);

  const getTrend = (current: number, prev: number | null | undefined) => {
    if (prev === null || prev === undefined || prev === 0) return { label: 'Neutral', up: true };
    const diff = ((current - prev) / prev) * 100;
    return {
      label: `${diff >= 0 ? '+' : ''}${diff.toFixed(1)}%`,
      up: diff >= 0
    };
  };

  const revenueTrend = getTrend(monthStats.totalRent, prevPeriodStats?.totalRent);
  const profitTrend = getTrend(monthStats.profit, prevPeriodStats?.profit);
  const occupancyTrend = getTrend(monthStats.occupiedProperties, prevPeriodStats?.occupiedProperties);
  const portfolioTrend = getTrend(monthStats.totalProperties, prevPeriodStats?.totalProperties);

  const historicalData = React.useMemo(() => {
    const numMonths = rangeMode === 'This Year' ? 12 : rangeMode === 'All Time' ? 12 : 6;
    const result = [];
    for (let i = numMonths - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - i);
      const monthStr = d.toLocaleString('default', { month: 'short', year: numMonths > 6 ? '2-digit' : undefined });
      const fullMonthStr = d.toLocaleString('default', { month: 'long', year: 'numeric' });
      
      const monthRents = filteredRents.filter(r => r.month === fullMonthStr);
      const monthExpenses = filteredExpenses.filter(e => {
        const expDate = new Date(e.date);
        return expDate.toLocaleString('default', { month: 'long', year: 'numeric' }) === fullMonthStr;
      });

      const revenue = monthRents.reduce((sum, r) => {
        const prop = properties.find(p => p.id === r.propertyId);
        const share = prop && prop.ownershipType === 'partnership' ? (prop.partnershipPercent ?? 50) : 100;
        return sum + ((r.amountPaid || 0) * share / 100);
      }, 0);

      const exp = monthExpenses.reduce((sum, e) => {
        const prop = properties.find(p => p.id === e.propertyId);
        const share = prop && prop.ownershipType === 'partnership' ? (prop.partnershipPercent ?? 50) : 100;
        return sum + (e.amount * share / 100);
      }, 0);
      
      result.push({
        name: monthStr,
        revenue: revenue || 0,
        expenses: exp || 0,
        profit: revenue - exp
      });
    }
    return result;
  }, [filteredRents, filteredExpenses, properties, rangeMode]);

  const expenseBreakdown = React.useMemo(() => {
    const categories: Record<string, number> = {};
    filteredExpenses.forEach(e => {
      categories[e.category] = (categories[e.category] || 0) + e.amount;
    });

    const COLORS = ['#3525cd', '#7e3000', '#bec2ff', '#dad7ff', '#e4e1ee', '#ff6b6b', '#4ecdc4', '#ffe66d', '#1a535c', '#f7fff7', '#ff6b6b'];
    return Object.entries(categories).map(([name, value], index) => ({
      name,
      value,
      color: COLORS[index % COLORS.length]
    })).sort((a,b) => b.value - a.value);
  }, [filteredExpenses]);

  const latePayments = React.useMemo(() => {
    return filteredRents
      .filter(r => r.status === RentStatus.LATE)
      .map(r => ({
        ...r,
        tenant: tenantMap.get(r.tenantId),
        property: propertyMap.get(r.propertyId)
      }));
  }, [filteredRents, tenantMap, propertyMap]);

  const upcomingPayments = React.useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const nextTwoWeeks = new Date();
    nextTwoWeeks.setDate(today.getDate() + 14);

    const results: any[] = [];

    // 1. From existing rent records that have a dueDate and are unpaid
    rents.forEach(r => {
      if (!r.dueDate) return;
      const dueDate = new Date(r.dueDate);
      dueDate.setHours(0, 0, 0, 0);
      const isUnpaid = r.status !== RentStatus.PAID && r.paid !== 'Yes';
      if (isUnpaid && dueDate >= today && dueDate <= nextTwoWeeks) {
        results.push({
          ...r,
          tenant: tenantMap.get(r.tenantId),
          property: propertyMap.get(r.propertyId),
          computedDueDate: dueDate
        });
      }
    });

    // Helper to check if a tenant's billing cycle is already covered by an existing rent record
    const isTenantCycleCovered = (tenantId: string, propertyId: string, targetDate: Date): boolean => {
      const prop = propertyMap.get(propertyId);
      const freq = prop?.rentFrequency || 'Monthly';
      const year = targetDate.getFullYear();
      const monthNum = targetDate.getMonth() + 1; // 1-12
      const monthStr = targetDate.toLocaleString('default', { month: 'long', year: 'numeric' });

      return rents.some(r => {
        if (r.tenantId !== tenantId && r.propertyId !== propertyId) return false;
        
        const [rMonthName, rYearStr] = (r.month || '').split(' ');
        const rDateObj = new Date(`${rMonthName} 1, ${rYearStr}`);
        if (isNaN(rDateObj.getTime())) return false;
        const rYear = rDateObj.getFullYear();
        const rMonthNum = rDateObj.getMonth() + 1;

        if (freq === 'Annually') {
          return rYear === year;
        } else if (freq === 'Semi-Annually') {
          const hNum = monthNum <= 6 ? 1 : 2;
          const rHNum = rMonthNum <= 6 ? 1 : 2;
          return rYear === year && rHNum === hNum;
        } else if (freq === 'Quarterly') {
          const qNum = Math.ceil(monthNum / 3);
          const rQNum = Math.ceil(rMonthNum / 3);
          return rYear === year && rQNum === qNum;
        } else {
          return r.month === monthStr;
        }
      });
    };

    // 2. From active tenants using their rentDeadlineDay (only if billing cycle isn't already covered)
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();

    tenants
      .filter(t => t.status === TenantStatus.ACTIVE && t.rentDeadlineDay && t.propertyId)
      .forEach(t => {
        const prop = propertyMap.get(t.propertyId);
        const freq = prop?.rentFrequency || 'Monthly';

        const alreadyAdded = results.find(r => r.tenantId === t.id);
        if (alreadyAdded) return;

        const deadlineDay = t.rentDeadlineDay || 5;
        const dueThisMonth = new Date(currentYear, currentMonth, deadlineDay);
        dueThisMonth.setHours(0, 0, 0, 0);

        let targetDue = dueThisMonth;
        if (dueThisMonth < today) {
          const dueNextMonth = new Date(currentYear, currentMonth + 1, deadlineDay);
          dueNextMonth.setHours(0, 0, 0, 0);
          targetDue = dueNextMonth;
        }

        if (targetDue >= today && targetDue <= nextTwoWeeks) {
          if (isTenantCycleCovered(t.id, t.propertyId, targetDue)) return;

          results.push({
            id: `synthetic-${t.id}`,
            tenantId: t.id,
            propertyId: t.propertyId,
            dueDate: targetDue.toISOString().split('T')[0],
            computedDueDate: targetDue,
            amount: prop?.rent || 0,
            balance: prop?.rent || 0,
            tenant: t,
            property: prop,
            rentFrequency: freq,
            status: 'Pending'
          });
        }
      });

    return results.sort((a, b) => a.computedDueDate - b.computedDueDate);
  }, [rents, tenants, propertyMap, tenantMap, selectedMonth]);

  const vacantReport = React.useMemo(() => dataService.getVacantPropertiesReport(), [properties]);
  const contractAlerts = React.useMemo(() => dataService.getContractExpiryAlerts(), [tenants]);

  const contractExpiries = React.useMemo(() => {
    return contractAlerts.map(t => ({
      tenant: t,
      property: propertyMap.get(t.propertyId)
    }));
  }, [contractAlerts, propertyMap]);

  const { expiredContractsCount, expiringContractsCount } = React.useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let expired = 0;
    let expiring = 0;
    contractExpiries.forEach(e => {
      const expiryDate = new Date(e.tenant.endDate);
      if (expiryDate < today) expired++;
      else expiring++;
    });
    return { expiredContractsCount: expired, expiringContractsCount: expiring };
  }, [contractExpiries]);

  const pendingRefunds = React.useMemo(() => {
    return tenants.filter(t => t.status === TenantStatus.HISTORY && t.securityDeposit && !t.depositRefunded);
  }, [tenants]);



  const recentTransactions = React.useMemo(() => {
    const combined: any[] = [
      ...filteredRents.map(r => ({ ...r, type: 'Rent' })),
      ...filteredExpenses.map(e => ({ ...e, type: 'Expense' }))
    ];
    return combined.sort((a,b) => new Date(b.date || b.paymentDate || b.dueDate).getTime() - new Date(a.date || a.paymentDate || a.dueDate).getTime()).slice(0, 8);
  }, [filteredRents, filteredExpenses]);

  const cropYieldSummary = React.useMemo(() => {
    return dataService.getCropYieldSummary();
  }, [rents]);

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-12">
      {/* Header & Quick Actions */}
      <div className="flex justify-between items-center flex-wrap gap-6 border-b border-outline-variant pb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Intelligence Hub</h1>
          <p className="text-on-surface-variant font-medium">Holistic portfolio insights for {rangeMode === 'This Month' ? selectedMonth : rangeMode}.</p>
        </div>
      </div>

      {/* Live System Time, Date & Day Card (Theme Matched) */}
      <LiveClock />

      {/* KPI Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <EnhancedKpiCard 
          title="Total Portfolio" 
          value={monthStats.totalProperties} 
          subtitle="All Properties"
          icon={<Home className="text-primary" size={24} />}
          trend={portfolioTrend.label}
          trendUp={portfolioTrend.up}
        />
        <EnhancedKpiCard 
          title="Occupancy" 
          value={`${((monthStats.occupiedProperties / (monthStats.totalProperties || 1)) * 100).toFixed(0)}%`} 
          subtitle={`${monthStats.occupiedProperties} Active Contracts`}
          icon={<UserCheck className="text-emerald-500" size={24} />}
          trend={occupancyTrend.label}
          trendUp={occupancyTrend.up}
        />
        <EnhancedKpiCard 
          title="Net Cashflow" 
          value={`${currencySymbol}${monthStats.profit.toLocaleString()}`} 
          subtitle={rangeMode === 'This Month' ? "Revenue - Expenses" : `Total for ${rangeMode}`}
          icon={<Landmark className="text-primary" size={24} />}
          trend={profitTrend.label}
          trendUp={profitTrend.up}
        />
        <EnhancedKpiCard 
          title="Revenue Growth" 
          value={`${currencySymbol}${monthStats.totalRent.toLocaleString()}`} 
          subtitle={rangeMode === 'This Month' ? "Collected this month" : `Collected in ${rangeMode}`}
          icon={<TrendingUp className="text-primary" size={24} />}
          trend={revenueTrend.label}
          trendUp={revenueTrend.up}
        />
      </div>

      {/* 🌾 CROP YIELD HARVEST SUMMARY CARD (MATCHES DASHBOARD THEME) */}
      <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant shadow-sm overflow-hidden space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="p-3.5 bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 rounded-2xl">
              <Sprout size={26} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-on-surface flex items-center gap-2">
                Agricultural Crop Yield Summary
              </h3>
              <p className="text-xs text-on-surface-variant font-medium mt-0.5">
                Total agricultural crop yield collected or settled at market value this year
              </p>
            </div>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Active Crops</span>
            <span className="text-sm font-bold text-emerald-600">{cropYieldSummary.length} Crop Types</span>
          </div>
        </div>

        {cropYieldSummary.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {cropYieldSummary.map((item, idx) => (
              <div key={idx} className="p-5 rounded-2xl bg-surface-container-lowest border border-outline-variant shadow-xs flex flex-col justify-between space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-md border border-emerald-500/20">
                    {item.cropName}
                  </span>
                  <span className="text-[10px] font-bold uppercase text-on-surface-variant">
                    Unit: {item.unit}
                  </span>
                </div>

                <div>
                  <div className="text-2xl font-black font-mono text-on-surface">
                    {item.totalQuantityPaid} / {item.totalQuantityDue} <span className="text-sm font-bold text-on-surface-variant">{item.unit}</span>
                  </div>
                  <p className="text-[11px] text-on-surface-variant font-medium mt-1">
                    Harvested Yield Collected
                  </p>
                </div>

                {item.totalCashSettled > 0 && (
                  <div className="pt-2 border-t border-outline-variant flex justify-between items-center text-xs">
                    <span className="text-on-surface-variant font-medium">Cash Settled:</span>
                    <span className="font-bold text-emerald-600">{currencySymbol}{item.totalCashSettled.toLocaleString()}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 rounded-xl border border-dashed border-outline-variant bg-surface-container-low/50 text-center flex flex-col items-center justify-center gap-3">
            <Sprout size={36} className="text-on-surface-variant/50" />
            <div>
              <p className="text-sm font-bold text-on-surface">No Agricultural Crop Records Active</p>
              <p className="text-xs text-on-surface-variant mt-1">Register an Agricultural Land property with crop rent to track Wheat, Corn & harvested grain yields.</p>
            </div>
            {onAction && (
              <button
                onClick={() => onAction('add-property')}
                className="mt-1 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition shadow-sm flex items-center gap-1.5 active:scale-95"
              >
                + Add Agricultural Property
              </button>
            )}
          </div>
        )}
      </div>

      {/* Shared Ownership (Partnership) Card */}
      <div className="p-6 rounded-2xl border border-primary/30 shadow-sm bg-gradient-to-br from-surface-container-lowest to-primary/5 overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="p-3.5 bg-primary/10 text-primary border border-primary/20 rounded-2xl">
              <Handshake size={26} />
            </div>
            <div>
              <h3 className="text-lg font-bold">Shared Ownership</h3>
              <p className="text-xs text-on-surface-variant font-medium mt-0.5">
                {monthStats.partnershipProperties} partnership propert{monthStats.partnershipProperties === 1 ? 'y' : 'ies'} · Your share is a percentage; the partner share below settles separately with your partner(s)
              </p>
            </div>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Period</span>
            <span className="text-sm font-bold text-primary">{rangeMode}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
          <div className="p-5 rounded-2xl bg-surface-container-lowest border border-outline-variant shadow-sm flex items-center gap-4">
            <div className="p-3 rounded-xl bg-primary/10 text-primary shrink-0">
              <Wallet size={22} />
            </div>
            <div>
              <p className="text-[10px] font-bold text-primary uppercase tracking-widest">Rent</p>
              <p className="text-2xl font-black text-on-surface mt-1">{currencySymbol}{monthStats.partnerIncome.toLocaleString()}</p>
              <p className="text-[11px] text-on-surface-variant italic mt-0.5">Income to partners (not yours)</p>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-surface-container-lowest border border-outline-variant shadow-sm flex items-center gap-4">
            <div className="p-3 rounded-xl bg-amber-500/10 text-amber-600 shrink-0">
              <Receipt size={22} />
            </div>
            <div>
              <p className="text-[10px] font-bold text-amber-700 uppercase tracking-widest">Expenses</p>
              <p className="text-2xl font-black text-on-surface mt-1">{currencySymbol}{monthStats.partnerCoveredExpenses.toLocaleString()}</p>
              <p className="text-[11px] text-on-surface-variant italic mt-0.5">Share of shared-property expenses your partner(s) pay for you</p>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-surface-container-lowest border border-outline-variant shadow-sm flex items-center gap-4 sm:col-span-2 lg:col-span-1">
            <div className={`p-3 rounded-xl shrink-0 ${monthStats.partnerIncome - monthStats.partnerCoveredExpenses >= 0 ? 'bg-emerald-500/10 text-emerald-600' : 'bg-error/10 text-error'}`}>
              <Landmark size={22} />
            </div>
            <div>
              <p className="text-[10px] font-bold text-emerald-700 uppercase tracking-widest">Cashflow</p>
              <p className="text-2xl font-black text-on-surface mt-1">{currencySymbol}{(monthStats.partnerIncome - monthStats.partnerCoveredExpenses).toLocaleString()}</p>
              <p className="text-[11px] text-on-surface-variant italic mt-0.5">Net to partner (rent − expenses)</p>
            </div>
          </div>
        </div>
      </div>

      {/* Financial & Distribution Layer */}
      <div className="grid grid-cols-12 gap-6">
        {/* Collection Summary Widget */}
        <div className="col-span-12 lg:col-span-4 space-y-6">
          <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant shadow-sm h-full flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold">Rent Collection</h3>
              <CheckCircle2 className="text-primary" size={20} />
            </div>
            
            <div className="space-y-6 flex-1">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-emerald-50 rounded-xl">
                  <p className="text-[10px] font-bold text-emerald-700 uppercase tracking-widest mb-1">Collected</p>
                  <p className="text-xl font-bold">{currencySymbol}{monthStats.totalRent.toLocaleString()}</p>
                </div>
                <div className="p-4 bg-amber-50 rounded-xl">
                  <p className="text-[10px] font-bold text-amber-700 uppercase tracking-widest mb-1">Expected</p>
                  <p className="text-xl font-bold">{currencySymbol}{monthStats.totalExpected.toLocaleString()}</p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm font-bold">
                  <span className="text-on-surface-variant italic">Progress</span>
                  <span className="text-primary">{monthStats.collectionRate.toFixed(1)}%</span>
                </div>
                <div className="w-full bg-surface-container h-3 rounded-full overflow-hidden">
                  <div 
                    className="bg-primary h-full rounded-full transition duration-1000" 
                    style={{ width: `${monthStats.collectionRate}%` }}
                  ></div>
                </div>
              </div>

              <div className="pt-4 border-t border-outline-variant mt-auto">
                <div className="flex justify-between items-center p-3 hover:bg-surface-container-low rounded-lg transition-colors cursor-pointer group" onClick={() => onAction?.('rent')}>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-error/10 flex items-center justify-center text-error">
                      <Clock size={16} />
                    </div>
                    <div>
                      <p className="text-sm font-bold">Pending Balance</p>
                      <p className="text-xs text-on-surface-variant italic">To be collected</p>
                    </div>
                  </div>
                  <span className="text-error font-bold">{currencySymbol}{monthStats.pendingRent.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Profit Trend Analytics */}
        <div className="col-span-12 lg:col-span-8 bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant shadow-sm h-full">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h3 className="text-lg font-bold">Financial Performance</h3>
              <p className="text-xs text-on-surface-variant">Historical revenue vs profit breakdown</p>
            </div>
            <div className="flex gap-4">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-primary/20"></span>
                <span className="text-[10px] font-bold text-on-surface-variant uppercase">Revenue</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-primary"></span>
                <span className="text-[10px] font-bold text-on-surface-variant uppercase">Profit</span>
              </div>
            </div>
          </div>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={historicalData}>
                <defs>
                  <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3525cd" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3525cd" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" strokeOpacity={0.1} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }} />
                <Tooltip 
                  contentStyle={{ 
                    borderRadius: '16px', 
                    border: 'none', 
                    boxShadow: '0 10px 40px rgba(0,0,0,0.1)',
                    backgroundColor: document.documentElement.classList.contains('dark') ? 'rgba(15,15,25,0.95)' : 'rgba(255,255,255,0.95)',
                    color: document.documentElement.classList.contains('dark') ? '#e4e1ee' : '#1b1b24',
                  }} 
                />
                <Area type="monotone" dataKey="revenue" stackId="1" stroke="#3525cd" fillOpacity={0.1} fill="#3525cd" strokeWidth={0} />
                <Area type="monotone" dataKey="profit" stackId="2" stroke="#3525cd" strokeWidth={3} fill="url(#colorProfit)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Middle Grid - Alerts & Dues */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Late Payments */}
        <div className="col-span-1 md:col-span-2 lg:col-span-1 bg-surface-container-lowest p-5 rounded-2xl border border-outline-variant shadow-sm flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-sm font-bold text-error uppercase tracking-widest flex items-center gap-1.5">
              <AlertTriangle size={16} className="text-error" /> Late Payments
            </h3>
            <span className="p-1 px-2 bg-error/10 text-error text-[10px] rounded-full font-bold">{latePayments.length}</span>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto max-h-[220px] custom-scrollbar pr-1">
            {latePayments.length > 0 ? latePayments.map(pay => {
              const freq = pay.rentFrequency || pay.property?.rentFrequency || 'Monthly';
              const isNonMonthly = freq === 'Quarterly' || freq === 'Semi-Annually' || freq === 'Annually';

              return (
                <div 
                  key={pay.id} 
                  className={`p-3 rounded-xl flex justify-between items-center group cursor-pointer transition ${
                    isNonMonthly 
                      ? 'bg-error/10 border-2 border-error text-on-surface shadow-sm hover:bg-error/15' 
                      : 'bg-surface-container-low border border-error/20 hover:border-error'
                  }`}
                  onClick={() => onAction?.('rent')}
                >
                  <div className="overflow-hidden space-y-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-xs font-bold truncate">{pay.tenant?.name || 'Unknown'}</p>
                      {isNonMonthly && (
                        <span className="px-1.5 py-0.5 rounded bg-error text-on-error text-[9px] font-extrabold uppercase tracking-wider">
                          {freq}
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-on-surface-variant truncate">{pay.property?.name}</p>
                    {isNonMonthly && pay.billingPeriod && (
                      <p className="text-[9px] text-error font-bold tracking-tight">{pay.billingPeriod}</p>
                    )}
                  </div>
                  <div className="flex flex-col items-end shrink-0 ml-2">
                    <span className="text-xs font-black text-error">{currencySymbol}{(pay.balance ?? pay.amount).toLocaleString()}</span>
                  </div>
                </div>
              );
            }) : (
              <div className="text-center py-6">
                <CheckCircle2 size={32} className="mx-auto text-emerald-500 opacity-20 transition hover:scale-110" />
                <p className="text-xs text-on-surface-variant font-medium mt-2 italic">All up to date!</p>
              </div>
            )}
          </div>
        </div>

        {/* Upcoming Dues */}
        <div className="col-span-1 md:col-span-2 lg:col-span-1 bg-surface-container-lowest p-5 rounded-2xl border border-outline-variant shadow-sm flex flex-col">
           <div className="flex justify-between items-center mb-4">
            <h3 className="text-sm font-bold text-amber-600 uppercase tracking-widest flex items-center gap-1.5">
              <Clock size={16} className="text-amber-600" /> Upcoming Dues
            </h3>
            <span className="p-1 px-2 bg-amber-50 text-amber-700 text-[10px] rounded-full font-bold">{upcomingPayments.length}</span>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto max-h-[220px] custom-scrollbar pr-1">
            {upcomingPayments.length > 0 ? upcomingPayments.map(pay => {
              const freq = pay.rentFrequency || pay.property?.rentFrequency || 'Monthly';
              const isNonMonthly = freq === 'Quarterly' || freq === 'Semi-Annually' || freq === 'Annually';

              return (
                <div 
                  key={pay.id} 
                  className={`p-3 rounded-xl flex justify-between items-center transition-all ${
                    isNonMonthly 
                      ? 'bg-error/10 border-2 border-error/80 hover:border-error shadow-sm' 
                      : 'bg-surface-container-low border border-outline-variant hover:bg-surface-container'
                  }`}
                >
                  <div className="overflow-hidden space-y-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-xs font-bold truncate">{pay.tenant?.name}</p>
                      {isNonMonthly && (
                        <span className="px-1.5 py-0.5 rounded bg-error text-on-error text-[9px] font-extrabold uppercase tracking-wider shadow-xs">
                          {freq}
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-on-surface-variant italic">Due: {formatDate(pay.dueDate, settings)}</p>
                    {isNonMonthly && pay.billingPeriod && (
                      <p className="text-[9px] text-error font-bold tracking-tight">{pay.billingPeriod}</p>
                    )}
                  </div>
                  <div className="text-right ml-2 shrink-0">
                    <span className={`text-xs font-black block ${isNonMonthly ? 'text-error text-sm' : 'text-on-surface'}`}>
                      {currencySymbol}{(pay.balance ?? pay.amount).toLocaleString()}
                    </span>
                    <span className={`text-[9px] font-extrabold uppercase ${isNonMonthly ? 'text-error' : 'text-amber-600'}`}>
                      {isNonMonthly ? 'HIGH DUES DUE' : 'Pending'}
                    </span>
                  </div>
                </div>
              );
            }) : (
              <p className="text-center py-10 text-xs text-on-surface-variant italic opacity-50">No dues within 14 days.</p>
            )}
          </div>
        </div>

        {/* Vacant Units Analysis */}
        <div className="col-span-1 md:col-span-2 lg:col-span-1 bg-surface-container-lowest p-5 rounded-2xl border border-outline-variant shadow-sm flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-sm font-bold text-on-surface uppercase tracking-widest">Vacancy Watch</h3>
            <span className="p-1 px-2 bg-amber-50 text-amber-700 text-[10px] rounded-full font-bold">{vacantReport.length} Units</span>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto max-h-[180px] custom-scrollbar pr-1">
            {vacantReport.length > 0 ? vacantReport.map(v => (
              <div key={v.id} className="p-2.5 bg-surface-container-low rounded-xl border border-outline-variant">
                <p className="text-xs font-bold truncate">{v.name}</p>
                <div className="flex justify-between items-end mt-1">
                  <p className="text-[10px] text-on-surface-variant">{v.daysVacant} days vacant</p>
                  <p className="text-[10px] text-error font-bold">-{currencySymbol}{v.revenueLoss.toLocaleString()}</p>
                </div>
              </div>
            )) : (
              <div className="text-center py-4">
                <CheckCircle2 size={32} className="mx-auto text-emerald-500 opacity-20 mb-2" />
                <p className="text-[10px] text-on-surface-variant font-medium">100% Occupied</p>
              </div>
            )}
          </div>
          <button 
            onClick={() => onAction?.('view-properties')}
            className="mt-4 w-full py-2 bg-amber-500/10 text-amber-600 text-[10px] font-bold uppercase tracking-widest rounded-lg hover:bg-amber-500/20 transition text-center"
          >
            Fill Vacancies &rarr;
          </button>
        </div>

        {/* Expense Breakdown Pie */}
        <div className="col-span-1 md:col-span-2 lg:col-span-1 bg-surface-container-lowest p-5 rounded-2xl border border-outline-variant shadow-sm">
          <h3 className="text-sm font-bold text-on-surface uppercase tracking-widest mb-4">Expense Categories</h3>
          <div className="h-32 mb-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={expenseBreakdown}
                  cx="50%"
                  cy="50%"
                  innerRadius={35}
                  outerRadius={50}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {expenseBreakdown.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1 overflow-auto max-h-[80px] custom-scrollbar pr-1">
             {expenseBreakdown.map(e => (
               <div key={e.name} className="flex justify-between text-[9px] font-bold uppercase">
                 <div className="flex items-center gap-1.5 line-clamp-1">
                   <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: e.color }}></span>
                   <span className="text-on-surface-variant truncate">{e.name}</span>
                 </div>
                 <span className="shrink-0">{currencySymbol}{e.value.toLocaleString()}</span>
               </div>
             ))}
          </div>
        </div>
      </div>

       {/* Lower Grid - Insights & Transactions */}
       <div className="grid grid-cols-12 gap-6">
        {/* Alerts Panel - Contract Expiries */}
        <div className="col-span-12 lg:col-span-4 space-y-6">
          <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant shadow-sm h-full flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold">Smart Alerts</h3>
              <AlertTriangle className="text-amber-500" size={20} />
            </div>
            
            <div className="flex-1 space-y-4 overflow-y-auto max-h-[300px] custom-scrollbar pr-1">
               {/* Contract Expiry Item */}
                 <div className="space-y-2">
                   <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-3">Contract Management</p>
                   {contractExpiries.length > 0 && (
                     <div className={`p-3 mb-3 border rounded-xl ${expiredContractsCount > 0 ? 'bg-error/5 border-error/20' : 'bg-amber-50 border-amber-200'}`}>
                       <div className="flex items-center gap-3">
                         <AlertTriangle className={expiredContractsCount > 0 ? 'text-error' : 'text-amber-600'} size={18} />
                         <p className={`text-xs font-bold ${expiredContractsCount > 0 ? 'text-error' : 'text-amber-900'}`}>
                           {expiredContractsCount > 0 && <span>⚠️ {expiredContractsCount} contracts have expired! </span>}
                           {expiringContractsCount > 0 && <span>{expiringContractsCount} contracts expiring soon</span>}
                         </p>
                       </div>
                     </div>
                   )}
                    {contractExpiries.length > 0 && contractExpiries.map(expiry => {
                      const expiryDate = new Date(expiry.tenant.endDate);
                      const today = new Date();
                      today.setHours(0, 0, 0, 0);
                      const isExpired = expiryDate < today;
                      const diffDays = Math.ceil((expiryDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
                      
                      return (
                        <div key={expiry.tenant.id} className={`p-4 rounded-xl border flex items-start gap-4 ${isExpired ? 'bg-error/5 border-error/20' : 'bg-tertiary-container/5 border-tertiary/20'}`}>
                         <Calendar className={isExpired ? 'text-error mt-1' : 'text-tertiary mt-1'} size={18} />
                         <div className="flex-1 overflow-hidden">
                           <div className="flex justify-between items-start">
                             <p className={`text-sm font-bold truncate ${isExpired ? 'text-error' : ''}`}>
                               {isExpired ? `Contract Expired: ${expiry.tenant.name}` : `Contract Ending: ${expiry.tenant.name}`}
                             </p>
                             {isExpired && (
                               <span className="text-[10px] bg-error text-on-error px-1.5 py-0.5 rounded font-bold uppercase shrink-0">Overdue</span>
                             )}
                           </div>
                           <p className="text-xs text-on-surface-variant mt-0.5">
                             {isExpired ? 'Expired on ' : 'Expiring on '} {formatDate(expiry.tenant.endDate, settings)}
                             {!isExpired && diffDays > 0 && <span className="ml-1 font-bold text-tertiary">({diffDays} day{diffDays !== 1 ? 's' : ''} left)</span>}
                             {isExpired && <span className="ml-1 font-bold text-error">({Math.abs(diffDays)} day{Math.abs(diffDays) !== 1 ? 's' : ''} ago)</span>}
                           </p>
                           <div className="flex gap-2 mt-3">
                             <button className="px-3 py-1.5 bg-primary text-on-primary text-[10px] font-bold rounded-lg shadow-sm" onClick={() => onAction?.(`renew-contract:${expiry.tenant.id}`)}>
                               {isExpired ? 'Action Required' : 'Renew'}
                             </button>
                           </div>
                         </div>
                       </div>
                      );
                    })}
                   
                   {pendingRefunds.length > 0 && pendingRefunds.map(tenant => (
                      <div key={tenant.id} className="p-4 bg-rose-50 rounded-xl border border-rose-200 flex items-start gap-4 group">
                        <div className="p-2 bg-rose-100 text-rose-600 rounded-lg shrink-0">
                          <Wallet size={18} />
                        </div>
                        <div className="flex-1 overflow-hidden">
                          <div className="flex justify-between items-start">
                            <p className="text-sm font-bold text-rose-700 truncate">Refund Deposit</p>
                            <span className="text-xs font-bold text-rose-700">{currencySymbol}{tenant.securityDeposit?.toLocaleString()}</span>
                          </div>
                          <p className="text-[11px] text-on-surface-variant truncate">Processing required for deposit</p>
                          <div className="flex gap-2 mt-3">
                            <button 
                              className="px-3 py-1.5 bg-rose-600 text-white text-[10px] font-bold rounded-lg shadow-sm hover:bg-rose-700 transition-colors"
                              onClick={() => onAction?.('tenants')}
                            >
                              Go to Tenants
                            </button>
                          </div>
                        </div>
                     </div>
                   ))}

                    {contractExpiries.length === 0 && pendingRefunds.length === 0 && (
                    <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 border-dashed text-center">
                      <CheckCircle2 size={24} className="mx-auto text-emerald-500 opacity-50 mb-2" />
                      <p className="text-xs text-emerald-700 font-bold">No urgent alerts found</p>
                    </div>
                   )}
                 </div>


            </div>
          </div>
        </div>

        {/* Recent Transactions Table */}
        <div className="col-span-12 lg:col-span-8 bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant shadow-sm overflow-hidden">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h3 className="text-lg font-bold">Recent Transactions</h3>
              <p className="text-xs text-on-surface-variant font-medium">Combined ledger for revenue & expenses</p>
            </div>
            <button className="p-2 border border-outline-variant rounded-xl text-on-surface-variant hover:text-primary transition-colors">
              <FileText size={18} />
            </button>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-outline-variant">
                  <th className="pb-4 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest pl-2">Type</th>
                  <th className="pb-4 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Description</th>
                  <th className="pb-4 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Date</th>
                  <th className="pb-4 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest text-right">Amount</th>
                  <th className="pb-4 text-[10px] font-bold text-on-surface-variant uppercase tracking-widest text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {recentTransactions.map((tx, idx) => (
                  <tr key={idx} className="hover:bg-surface-container transition-colors group">
                    <td className="py-4 pl-2">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${tx.type === 'Rent' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                        {tx.type === 'Rent' ? <Landmark size={18} /> : <Receipt size={18} />}
                      </div>
                    </td>
                    <td className="py-4">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold">{tx.type === 'Rent' ? `Rent: ${propertyNameMap.get(tx.propertyId)}` : tx.category}</p>
                        {tx.type === 'Rent' && (
                          <span className="text-[8px] font-bold px-1.5 py-0.5 bg-surface-container-highest text-on-surface-variant rounded uppercase">
                            {dataService.getTenantBehavior(tx.tenantId)}
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-on-surface-variant uppercase tracking-tight font-medium">
                        {tx.type === 'Rent' ? (tenantMap.get(tx.tenantId)?.name || 'Tenant') : (propertyNameMap.get(tx.propertyId) || 'General')}
                      </p>
                    </td>
                    <td className="py-4 text-xs font-medium text-on-surface-variant">
                      {formatDate(tx.paymentDate || tx.date || tx.dueDate, settings)}
                    </td>
                    <td className={`py-4 text-right font-bold text-sm ${tx.type === 'Rent' ? 'text-primary' : 'text-error'}`}>
                      {tx.type === 'Rent' ? '+' : '-'}{currencySymbol}{tx.amount.toLocaleString()}
                    </td>
                    <td className="py-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <StatusBadge status={tx.status || 'Paid'} />
                        {tx.type === 'Rent' && (tx.status === RentStatus.PAID || tx.status === RentStatus.PARTIAL) && (
                          <button 
                            onClick={() => handleDownloadReceipt(tx)}
                            className="p-1.5 hover:bg-emerald-500/10 hover:text-emerald-500 rounded-lg text-on-surface-variant transition-colors"
                            title="Download Receipt"
                          >
                            <Download size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-8 flex justify-center">
            <button 
              onClick={() => onAction?.('rent')}
              className="px-6 py-2 bg-surface-container border border-outline-variant rounded-xl text-xs font-bold uppercase tracking-widest hover:bg-surface-container-high transition"
            >
              View All Ledger Transactions
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const EnhancedKpiCard = React.memo(function EnhancedKpiCard({ title, value, subtitle, trend, icon, trendUp }: {
  title: string; value: string | number; subtitle: string; trend?: string;
  icon: React.ReactNode; trendUp?: boolean;
}) {
  return (
    <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline-variant shadow-sm transition hover:-translate-y-1 hover:shadow-md group">
      <div className="flex justify-between items-start mb-4">
        <div className="p-3 bg-surface-container-low rounded-2xl group-hover:bg-primary/10 transition-colors">
          {icon}
        </div>
        <div className={`flex items-center gap-1 text-[10px] font-bold ${trendUp ? 'text-emerald-500' : 'text-error'}`}>
          {trendUp ? <ArrowUpRight size={12}/> : <TrendingDown size={12}/>}
          {trend}
        </div>
      </div>
      <div>
        <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-1">{title}</p>
        <h3 className="text-2xl font-bold mb-1 tracking-tight">{value}</h3>
        <p className="text-[10px] text-on-surface-variant italic font-medium">{subtitle}</p>
      </div>
    </div>
  );
});

export const StatusBadge = React.memo(function StatusBadge({ status }: { status: string }) {
  const styles = {
    [RentStatus.PAID]: 'bg-emerald-50 text-emerald-600 border-emerald-200',
    [RentStatus.PENDING]: 'bg-amber-50 text-amber-600 border-amber-200',
    [RentStatus.LATE]: 'bg-rose-50 text-rose-600 border-rose-200',
    [RentStatus.PARTIAL]: 'bg-indigo-50 text-indigo-600 border-indigo-200',
    [RentStatus.CARRIED_FORWARD]: 'bg-purple-50 text-purple-700 border-purple-200',
    [PropertyStatus.OCCUPIED]: 'bg-emerald-50 text-emerald-600 border-emerald-200',
    [PropertyStatus.VACANT]: 'bg-amber-50 text-amber-600 border-amber-200',
  };

  const isCarriedForward = status === RentStatus.CARRIED_FORWARD || status === 'Carried Forward';

  return (
    <span className={`inline-flex flex-col items-center justify-center text-center px-2.5 py-1 rounded-lg text-[9px] font-bold uppercase tracking-widest leading-tight ${styles[status as keyof typeof styles] || 'bg-surface-container-high text-on-surface-variant'} border`}>
      {isCarriedForward ? (
        <>
          <span>CARRIED</span>
          <span>FORWARD</span>
        </>
      ) : (
        status
      )}
    </span>
  );
});
