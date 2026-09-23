import { Tenant, Rent, Expense, TenantStatus } from '../types';

// Heavy export libraries are dynamically imported so they never
// bloat the startup bundle (they load only when an export runs).
async function loadPdfLibs() {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);
  return { jsPDF, autoTable };
}

// Turns any period label ("August 2026", "Jan 2026 - Jun 2026", "All Time")
// into a safe single-token filename fragment.
function safeFileLabel(label: string): string {
  return (
    label
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'Report'
  );
}

export const reportService = {
  async exportToPDF(
    month: string, 
    data: {
      rents: (Rent & { tenantName?: string; propertyName?: string })[];
      expenses: Expense[];
      summary: {
        totalRevenue: number;
        totalExpenses: number;
        profit: number;
        collectionRate: number;
        totalDue: number;
        outstanding: number;
      };
      currency: string;
    },
    autoPrint: boolean = false
  ) {
    const { jsPDF, autoTable } = await loadPdfLibs();
    const doc = new jsPDF();
    const brandColor = [53, 37, 205]; // #3525cd
    const secondaryColor = [100, 116, 139]; // Slate 500
    
    // --- Page Header Background ---
    doc.setFillColor(brandColor[0], brandColor[1], brandColor[2]);
    doc.rect(0, 0, 210, 40, 'F');

    // --- Header Text ---
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.setFont('helvetica', 'bold');
    doc.text('RENTDESK PRO', 15, 25);
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('PROFESSIONAL PROPERTY MANAGEMENT SOLUTIONS', 15, 32);

    doc.setFontSize(12);
    doc.text(`STATEMENT PERIOD: ${month.toUpperCase()}`, 195, 25, { align: 'right' });

    // --- Summary Section ---
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('EXECUTIVE FINANCIAL SUMMARY', 15, 55);
    
    // Summary Grid Style
    autoTable(doc, {
      startY: 60,
      head: [['KPI Indicator', 'Calculated Amount', 'Health Index']],
      body: [
        ['Total Billed (Due)', `${data.currency}${(data.summary.totalDue || 0).toLocaleString()}`, 'Summary'],
        ['Total Collected Revenue', `${data.currency}${data.summary.totalRevenue.toLocaleString()}`, 'Excellent'],
        ['Outstanding Balance', `${data.currency}${(data.summary.outstanding || 0).toLocaleString()}`, (data.summary.outstanding || 0) > 0 ? 'Action Required' : 'Clear'],
        ['Total Operating Expenses', `${data.currency}${data.summary.totalExpenses.toLocaleString()}`, 'Managed'],
        ['Net Cash Flow (NOI)', `${data.currency}${data.summary.profit.toLocaleString()}`, data.summary.profit >= 0 ? 'Surplus' : 'Negative'],
        ['Portfolio Collection Rate', `${data.summary.collectionRate.toFixed(1)}%`, data.summary.collectionRate >= 95 ? 'Optimum' : 'Action Required'],
      ],
      styles: { fontSize: 10, cellPadding: 5 },
      headStyles: { fillColor: brandColor as [number, number, number], fontStyle: 'bold' },
      columnStyles: {
        1: { fontStyle: 'bold' },
        2: { fontStyle: 'italic', textColor: secondaryColor as [number, number, number] }
      },
      theme: 'grid'
    });

    // --- Rent Collection Table ---
    const rentStartY = (doc as any).lastAutoTable.finalY + 20;
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('REVENUE LEDGER (RENT COLLECTION)', 15, rentStartY);

    autoTable(doc, {
      startY: rentStartY + 5,
      head: [['TENANT', 'PROPERTY', 'TOTAL DUE', 'CASH PAID', 'CREDIT APPLIED', 'BALANCE', 'STATUS']],
      body: data.rents.map(r => {
        const cashPaid = r.amountPaid || 0;
        const credPaid = r.advancePaid || 0;
        const totalPaid = cashPaid + credPaid;
        const isCarriedForward = r.status?.toLowerCase() === 'carried_forward' || r.status?.toLowerCase() === 'carried forward';
        const bal = isCarriedForward ? 0 : (r.balance !== undefined ? r.balance : Math.max(0, r.amount - totalPaid));
        return [
          r.tenantName || 'N/A',
          r.propertyName || 'N/A',
          `${data.currency}${r.amount.toLocaleString()}`,
          `${data.currency}${cashPaid.toLocaleString()}`,
          credPaid > 0 ? `${data.currency}${credPaid.toLocaleString()}` : '-',
          `${data.currency}${bal.toLocaleString()}`,
          r.status.toUpperCase()
        ];
      }),
      theme: 'striped',
      headStyles: { fillColor: brandColor as [number, number, number] },
      styles: { fontSize: 8 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      margin: { left: 15, right: 15 }
    });

    // --- Expenses Table ---
    if (data.expenses.length > 0) {
      if ((doc as any).lastAutoTable.finalY > 230) doc.addPage();
      
      const expStartY = (doc as any).lastAutoTable.finalY + 15;
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('OPERATING EXPENSE LOG', 15, expStartY);

      autoTable(doc, {
        startY: expStartY + 5,
        head: [['CATEGORY', 'DESCRIPTION', 'DATE', 'AMOUNT']],
        body: data.expenses.map(e => [
          e.category.toUpperCase(),
          e.notes || '-',
          e.date,
          `${data.currency}${e.amount.toLocaleString()}`
        ]),
        theme: 'striped',
        headStyles: { fillColor: [190, 18, 60] }, // Rose-700 for expenses
        styles: { fontSize: 8 },
        alternateRowStyles: { fillColor: [255, 241, 242] }
      });
    }

    // --- Signature & Approval Block ---
    const finalY = (doc as any).lastAutoTable.finalY + 30;
    if (finalY > 260) doc.addPage();
    
    const blockY = Math.min(finalY, 260);
    doc.setFontSize(10);
    doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    doc.text('PREPARED BY', 15, blockY);
    doc.line(15, blockY + 5, 80, blockY + 5);
    doc.text('System Automated Report', 15, blockY + 10);

    doc.text('APPROVED BY (MANAGER)', 130, blockY);
    doc.line(130, blockY + 5, 195, blockY + 5);

    // Footer
    const totalPages = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text(
        `RentDesk Pro Management Platform - Private & Confidential - Page ${i} of ${totalPages}`, 
        doc.internal.pageSize.getWidth() / 2, 
        doc.internal.pageSize.getHeight() - 10, 
        { align: 'center' }
      );
    }

    if (autoPrint) {
      doc.autoPrint();
    }

    if (window.javaBridge) {
      const pdfBase64 = doc.output('datauristring');
      if (autoPrint) {
        window.javaBridge.openFile(`RentDeskPro_Statement_${safeFileLabel(month)}.pdf`, pdfBase64);
      } else {
        window.javaBridge.saveFile(`RentDeskPro_Statement_${safeFileLabel(month)}.pdf`, pdfBase64);
      }
    } else {
      doc.save(`RentDeskPro_Statement_${safeFileLabel(month)}.pdf`);
    }
  },

  async generateReceipt(
    data: {
      tenantName: string;
      propertyName: string;
      amount: number;
      baseRent?: number;
      previousDues?: number;
      amountPaid: number;
      advancePaid?: number;
      advanceCollected?: number;
      date: string;
      month: string;
      id: string;
      currency: string;
      status?: string;
      paymentMethod?: string;
      paymentReceiver?: string;
    }
  ) {
    const { jsPDF } = await loadPdfLibs();
    const doc = new jsPDF({
      orientation: 'p',
      unit: 'mm',
      format: 'a5' // A5 dimensions: 148 x 210 mm
    });

    const brandColor = [53, 37, 205]; // #3525cd
    const secondaryColor = [100, 116, 139]; // Slate 500
    const greenColor = [22, 163, 74]; // Emerald 600
    const purpleColor = [147, 51, 234]; // Purple 600

    // Border Frame
    doc.setDrawColor(220);
    doc.rect(5, 5, 138.5, 200);

    // Header Background Banner
    doc.setFillColor(brandColor[0], brandColor[1], brandColor[2]);
    doc.rect(5, 5, 138.5, 25, 'F');
    
    // Header Title
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(data.status === 'Carried Forward' ? 'STATEMENT ROLLOVER' : 'PAYMENT RECEIPT', 74.25, 17, { align: 'center' });
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text('RENTDESK PRO MANAGEMENT PLATFORM', 74.25, 23, { align: 'center' });

    // Receipt Meta Details
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text(`Receipt #: PAY-${data.id.slice(0, 8).toUpperCase()}`, 10, 38);
    doc.setFont('helvetica', 'normal');
    doc.text(`Date of Issue: ${data.date || new Date().toLocaleDateString()}`, 10, 43);

    // Main Content Box
    doc.setFillColor(248, 250, 252);
    doc.rect(10, 48, 128.5, 102, 'F');
    doc.setDrawColor(brandColor[0], brandColor[1], brandColor[2]);
    doc.setLineWidth(0.5);
    doc.line(10, 48, 138.5, 48);

    doc.setFontSize(8);
    doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    doc.text('RECEIVED FROM:', 15, 57);
    doc.setTextColor(0);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(data.tenantName, 15, 63);

    doc.setFontSize(8);
    doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    doc.setFont('helvetica', 'normal');
    doc.text('FOR PROPERTY:', 15, 72);
    doc.setTextColor(0);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text(data.propertyName, 15, 78);

    // Financial Breakdown Divider
    let currentY = 85;
    doc.setDrawColor(226, 232, 240);
    doc.line(15, currentY, 133.5, currentY);
    currentY += 6;

    const baseRent = data.baseRent || data.amount;
    const previousDues = data.previousDues || 0;
    const totalBilled = data.amount;
    const cashPaid = data.amountPaid || 0;
    const creditApplied = data.advancePaid || 0;
    const creditCollected = data.advanceCollected || 0;
    const totalEffectivePaid = cashPaid + creditApplied;
    const remainingBal = Math.max(0, totalBilled - totalEffectivePaid);

    // 1. Monthly Rent
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    doc.text('MONTHLY BASE RENT:', 15, currentY);
    doc.setTextColor(0);
    doc.text(`${data.currency}${baseRent.toLocaleString()}.00`, 133.5, currentY, { align: 'right' });
    currentY += 5;

    // 2. Previous Dues (if any)
    if (previousDues > 0) {
      doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
      doc.text('PREVIOUS DUES (+):', 15, currentY);
      doc.setTextColor(220, 38, 38);
      doc.text(`+${data.currency}${previousDues.toLocaleString()}.00`, 133.5, currentY, { align: 'right' });
      currentY += 5;
    }

    // Total Billed Divider
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0);
    doc.text('TOTAL BILLED AMOUNT:', 15, currentY);
    doc.text(`${data.currency}${totalBilled.toLocaleString()}.00`, 133.5, currentY, { align: 'right' });
    currentY += 6;

    doc.setDrawColor(226, 232, 240);
    doc.line(15, currentY - 2, 133.5, currentY - 2);

    // 3. Credits Section (Explicit Section Header if credit applied or collected)
    if (creditApplied > 0 || creditCollected > 0) {
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(purpleColor[0], purpleColor[1], purpleColor[2]);
      doc.text('ADVANCE CREDITS SUMMARY:', 15, currentY);
      currentY += 5;

      if (creditApplied > 0) {
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(purpleColor[0], purpleColor[1], purpleColor[2]);
        doc.text('  - Advance Credit Applied:', 15, currentY);
        doc.text(`-${data.currency}${creditApplied.toLocaleString()}.00`, 133.5, currentY, { align: 'right' });
        currentY += 5;
      }

      if (creditCollected > 0) {
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(greenColor[0], greenColor[1], greenColor[2]);
        doc.text('  + Advance Credit Collected:', 15, currentY);
        doc.text(`+${data.currency}${creditCollected.toLocaleString()}.00`, 133.5, currentY, { align: 'right' });
        currentY += 5;
      }
    }

    // 4. Cash Amount Received
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    doc.text('CASH AMOUNT RECEIVED:', 15, currentY);
    doc.setTextColor(greenColor[0], greenColor[1], greenColor[2]);
    doc.setFont('helvetica', 'bold');
    doc.text(`${data.currency}${cashPaid.toLocaleString()}.00`, 133.5, currentY, { align: 'right' });
    currentY += 6;

    doc.setDrawColor(226, 232, 240);
    doc.line(15, currentY - 2, 133.5, currentY - 2);

    // 5. Total Effective Payment & Remaining Balance
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0);
    doc.text('TOTAL SETTLED PAYMENT:', 15, currentY);
    doc.setTextColor(greenColor[0], greenColor[1], greenColor[2]);
    doc.text(`${data.currency}${totalEffectivePaid.toLocaleString()}.00`, 133.5, currentY, { align: 'right' });
    currentY += 5;

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    doc.text('REMAINING BALANCE:', 15, currentY);
    if (remainingBal > 0) {
      doc.setTextColor(220, 38, 38); // Red
      doc.text(`${data.currency}${remainingBal.toLocaleString()}.00`, 133.5, currentY, { align: 'right' });
    } else {
      doc.setTextColor(greenColor[0], greenColor[1], greenColor[2]); // Green
      doc.text(`${data.currency}0.00`, 133.5, currentY, { align: 'right' });
    }

    // Payment Period, Method & Receiver Footer inside box
    doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    const methodStr = data.paymentMethod ? `  |  Method: ${data.paymentMethod}` : '';
    const receiverStr = data.paymentReceiver ? `  |  Received By: ${data.paymentReceiver}` : '';
    doc.text(`Billing Month: ${data.month}${methodStr}${receiverStr}`, 74.25, 145, { align: 'center' });

    // Grand Amount Banner at bottom
    doc.setFillColor(brandColor[0], brandColor[1], brandColor[2]);
    doc.rect(10, 153, 128.5, 16, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(data.status === 'Carried Forward' ? 'BALANCE CARRIED FORWARD:' : 'TOTAL NET SETTLED:', 15, 163);
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    const grandDisplay = data.status === 'Carried Forward' ? remainingBal : totalEffectivePaid;
    doc.text(`${data.currency}${grandDisplay.toLocaleString()}.00`, 133.5, 163, { align: 'right' });

    // Watermark
    if (data.status === 'Carried Forward') {
      doc.setTextColor(147, 51, 234);
      doc.setFontSize(24);
      doc.setFont('helvetica', 'bold');
      doc.setGState(new (doc as any).GState({ opacity: 0.12 }));
      doc.text('CARRIED FORWARD', 74.25, 185, { align: 'center', angle: 10 });
      doc.setGState(new (doc as any).GState({ opacity: 1 }));
    } else {
      doc.setTextColor(16, 185, 129);
      doc.setFontSize(36);
      doc.setFont('helvetica', 'bold');
      doc.setGState(new (doc as any).GState({ opacity: 0.1 }));
      doc.text(remainingBal === 0 ? 'PAID IN FULL' : 'PARTIALLY PAID', 74.25, 185, { align: 'center', angle: 12 });
      doc.setGState(new (doc as any).GState({ opacity: 1 }));
    }

    // Footer lines
    doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.text('Thank you for your prompt payment!', 74.25, 192, { align: 'center' });
    doc.text('This is an official computer-generated receipt. RentDesk Pro Platform.', 74.25, 196, { align: 'center' });

    if (window.javaBridge) {
      const pdfBase64 = doc.output('datauristring');
      const filename = `Receipt_${data.tenantName.replace(/\s+/g, '_')}_${data.month.replace(/\s+/g, '_')}.pdf`;
      window.javaBridge.saveFile(filename, pdfBase64);
    } else {
      doc.save(`Receipt_${data.tenantName.replace(/\s+/g, '_')}_${data.month.replace(/\s+/g, '_')}.pdf`);
    }
  },

  async exportPropertiesPDF(
    properties: any[],
    filterLabel: string = 'All Properties',
    currency: string = '$'
  ) {
    const { jsPDF, autoTable } = await loadPdfLibs();
    const doc = new jsPDF();
    const brandColor = [53, 37, 205];

    doc.setFillColor(brandColor[0], brandColor[1], brandColor[2]);
    doc.rect(0, 0, 210, 36, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('RENTDESK PRO', 15, 22);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text('PROPERTY PORTFOLIO DIRECTORY', 15, 29);

    doc.setFontSize(10);
    doc.text(`FILTER: ${filterLabel.toUpperCase()}`, 195, 22, { align: 'right' });
    doc.text(`DATE: ${new Date().toLocaleDateString()}`, 195, 29, { align: 'right' });

    const totalProps = properties.length;
    const occupiedProps = properties.filter(p => p.status === 'Occupied').length;
    const vacantProps = totalProps - occupiedProps;
    const totalRentValue = properties.reduce((sum, p) => sum + (p.rent || 0), 0);

    autoTable(doc, {
      startY: 44,
      head: [['Total Properties', 'Occupied Units', 'Vacant Units', 'Total Portfolio Monthly Rent']],
      body: [[
        `${totalProps}`,
        `${occupiedProps}`,
        `${vacantProps}`,
        `${currency}${totalRentValue.toLocaleString()}.00`
      ]],
      styles: { fontSize: 10, cellPadding: 4, halign: 'center' },
      headStyles: { fillColor: brandColor as [number, number, number], fontStyle: 'bold' },
      theme: 'grid'
    });

    const startY = (doc as any).lastAutoTable.finalY + 10;
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text('PROPERTY LISTINGS', 15, startY);

    autoTable(doc, {
      startY: startY + 4,
      head: [['PROPERTY NAME', 'CITY', 'TYPE', 'RENT RATE', 'OWNERSHIP', 'STATUS']],
      body: properties.map(p => [
        p.name || 'N/A',
        p.city || '-',
        p.type || 'Apartment',
        `${currency}${(p.rent || 0).toLocaleString()}${
          p.rentFrequency === 'Quarterly' ? '/quarter' :
          p.rentFrequency === 'Semi-Annually' ? '/half-year' :
          p.rentFrequency === 'Annually' ? '/annum' : '/mo'
        }`,
        p.ownershipType === 'partnership' ? `Partnership (${p.partnershipPercent || 50}%)` : 'Solo',
        (p.status || 'Vacant').toUpperCase()
      ]),
      theme: 'striped',
      headStyles: { fillColor: brandColor as [number, number, number] },
      styles: { fontSize: 9 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      margin: { left: 15, right: 15 }
    });

    const totalPages = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text(
        `RentDesk Pro Management Platform - Property Directory - Page ${i} of ${totalPages}`,
        doc.internal.pageSize.getWidth() / 2,
        doc.internal.pageSize.getHeight() - 10,
        { align: 'center' }
      );
    }

    const filename = `RentDeskPro_Properties_${safeFileLabel(filterLabel)}.pdf`;
    if (window.javaBridge) {
      const pdfBase64 = doc.output('datauristring');
      window.javaBridge.saveFile(filename, pdfBase64);
    } else {
      doc.save(filename);
    }
  },

  async exportTenantsPDF(
    tenants: Tenant[],
    propertyMap: Map<string, string>,
    filterLabel: string = 'All Tenants',
    currency: string = '$'
  ) {
    const { jsPDF, autoTable } = await loadPdfLibs();
    const doc = new jsPDF();
    const brandColor = [53, 37, 205];
    const secondaryColor = [100, 116, 139];

    doc.setFillColor(brandColor[0], brandColor[1], brandColor[2]);
    doc.rect(0, 0, 210, 36, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('RENTDESK PRO', 15, 22);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text('TENANT DIRECTORY & LEASE REPORT', 15, 29);

    doc.setFontSize(10);
    doc.text(`FILTER: ${filterLabel.toUpperCase()}`, 195, 22, { align: 'right' });
    doc.text(`DATE: ${new Date().toLocaleDateString()}`, 195, 29, { align: 'right' });

    const activeList = tenants.filter(t => (t.status as string) === 'Active' || t.status === TenantStatus.ACTIVE);
    const formerList = tenants.filter(t => (t.status as string) === 'History' || t.status === TenantStatus.HISTORY);

    const totalTenants = tenants.length;
    const activeCount = activeList.length;
    const formerCount = formerList.length;
    const totalDeposits = tenants.reduce((sum, t) => sum + (t.securityDeposit || 0), 0);

    // KPI Summary Header Bar
    autoTable(doc, {
      startY: 44,
      head: [['Total Portfolio Tenants', 'Active Tenants', 'Former Tenants (History)', 'Total Deposits Tracked']],
      body: [[
        `${totalTenants}`,
        `${activeCount}`,
        `${formerCount}`,
        `${currency}${totalDeposits.toLocaleString()}.00`
      ]],
      styles: { fontSize: 10, cellPadding: 4, halign: 'center' },
      headStyles: { fillColor: brandColor as [number, number, number], fontStyle: 'bold' },
      theme: 'grid'
    });

    let currentY = (doc as any).lastAutoTable.finalY + 12;

    // --- Table 1: Active Tenants Directory ---
    if (activeList.length > 0) {
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0, 0, 0);
      doc.text(`ACTIVE TENANTS DIRECTORY (${activeCount})`, 15, currentY);

      autoTable(doc, {
        startY: currentY + 4,
        head: [['TENANT NAME', 'PHONE(S)', 'CNIC / ID', 'ASSIGNED PROPERTY', 'LEASE START', 'LEASE END', 'SECURITY DEPOSIT']],
        body: activeList.map(t => {
          const phoneList = Array.isArray(t.phones) ? t.phones.join(', ') : (t.phone || '-');
          const propName = propertyMap.get(t.propertyId) || 'N/A';
          const depositStr = t.securityDeposit ? `${currency}${t.securityDeposit.toLocaleString()}.00` : '-';
          return [
            t.name || 'N/A',
            phoneList || '-',
            t.cnic || '-',
            propName,
            t.startDate || '-',
            t.endDate || '-',
            depositStr
          ];
        }),
        theme: 'striped',
        headStyles: { fillColor: brandColor as [number, number, number] },
        styles: { fontSize: 8 },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        margin: { left: 15, right: 15 }
      });

      currentY = (doc as any).lastAutoTable.finalY + 15;
    }

    // --- Table 2: Former Tenants Directory (History) ---
    if (formerList.length > 0) {
      if (currentY > 230) {
        doc.addPage();
        currentY = 20;
      }

      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
      doc.text(`FORMER TENANTS DIRECTORY (HISTORY - ${formerCount})`, 15, currentY);

      autoTable(doc, {
        startY: currentY + 4,
        head: [['TENANT NAME', 'PHONE(S)', 'CNIC / ID', 'FORMER PROPERTY', 'LEASE START', 'LEASE END', 'DEPOSIT STATUS']],
        body: formerList.map(t => {
          const phoneList = Array.isArray(t.phones) ? t.phones.join(', ') : (t.phone || '-');
          const propName = propertyMap.get(t.propertyId) || 'N/A';
          const depositStatus = t.depositRefunded ? 'Refunded' : 'Held';
          const depositStr = t.securityDeposit ? `${currency}${t.securityDeposit.toLocaleString()} (${depositStatus})` : '-';
          return [
            t.name || 'N/A',
            phoneList || '-',
            t.cnic || '-',
            propName,
            t.startDate || '-',
            t.endDate || '-',
            depositStr
          ];
        }),
        theme: 'striped',
        headStyles: { fillColor: [100, 116, 139] as [number, number, number] }, // Slate header for former tenants
        styles: { fontSize: 8 },
        alternateRowStyles: { fillColor: [241, 245, 249] },
        margin: { left: 15, right: 15 }
      });
    }

    // Footer lines on all pages
    const totalPages = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text(
        `RentDesk Pro Management Platform - Tenant Directory - Page ${i} of ${totalPages}`,
        doc.internal.pageSize.getWidth() / 2,
        doc.internal.pageSize.getHeight() - 10,
        { align: 'center' }
      );
    }

    const filename = `RentDeskPro_Tenants_${safeFileLabel(filterLabel)}.pdf`;
    if (window.javaBridge) {
      const pdfBase64 = doc.output('datauristring');
      window.javaBridge.saveFile(filename, pdfBase64);
    } else {
      doc.save(filename);
    }
  }
};
