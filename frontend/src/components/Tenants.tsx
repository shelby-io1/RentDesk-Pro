import React from 'react';
import { Plus, Mail, Phone, Home, Trash2, Edit2, X, LogOut, History, Users, Camera, FileText, Image as ImageIcon, Trash, FileDown, Filter, SlidersHorizontal, RotateCcw, Check } from 'lucide-react';
import { SearchBar } from './SearchBar';
import { dataService } from '../services/dataService';
import { reportService } from '../services/reportService';
import { Tenant, Property, PropertyStatus, TenantStatus, TenantDocument, AppSettings } from '../types';
import { formatDate } from '../utils/dateUtils';
import { downscaleImageFile } from '../utils/imageUtils';
import { DocPreviewModal } from './DocPreviewModal';

export function Tenants({ searchQuery = '', editingTenantId, onEditingComplete }: { searchQuery?: string; editingTenantId?: string | null; onEditingComplete?: () => void }) {
  const [tenants, setTenants] = React.useState<Tenant[]>(dataService.getTenants());
  const [properties, setProperties] = React.useState<Property[]>(dataService.getProperties());
  const settings = dataService.getSettings();
  const currencySymbol = dataService.getCurrencySymbol();
  const [activeTab, setActiveTab] = React.useState<TenantStatus>(TenantStatus.ACTIVE);
  const [localSearch, setLocalSearch] = React.useState('');
  const [isAddModalOpen, setIsAddModalOpen] = React.useState(false);
  const [editingTenant, setEditingTenant] = React.useState<Tenant | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = React.useState<string | null>(null);
  const [moveConfirmId, setMoveConfirmId] = React.useState<string | null>(null);
  const [viewingTenant, setViewingTenant] = React.useState<Tenant | null>(null);
  const [previewDoc, setPreviewDoc] = React.useState<{ label: string; url: string } | null>(null);
  const [isExporting, setIsExporting] = React.useState(false);

  const [filterSecurityDeposit, setFilterSecurityDeposit] = React.useState('All');
  const [filterContract, setFilterContract] = React.useState('All');
  const [filterProperty, setFilterProperty] = React.useState('All');
  const [filterDepositStatus, setFilterDepositStatus] = React.useState('All');
  const [isFilterModalOpen, setIsFilterModalOpen] = React.useState(false);

  React.useEffect(() => {
    if (editingTenantId) {
      const tenant = tenants.find(t => t.id === editingTenantId);
      if (tenant) {
        setEditingTenant(tenant);
        setIsAddModalOpen(true);
      }
      onEditingComplete?.();
    }
  }, [editingTenantId]);

  const propertyMap = React.useMemo(() => new Map(properties.map(p => [p.id, p.name])), [properties]);

  const activeFilterCount = [
    filterSecurityDeposit !== 'All',
    filterContract !== 'All',
    filterProperty !== 'All',
    filterDepositStatus !== 'All'
  ].filter(Boolean).length;

  const handleResetFilters = () => {
    setFilterSecurityDeposit('All');
    setFilterContract('All');
    setFilterProperty('All');
    setFilterDepositStatus('All');
  };

  const filteredTenants = tenants.filter(t => {
    const effectiveSearch = (searchQuery || localSearch || '').toLowerCase();
    const matchesStatus = t.status === activeTab;
    const matchesSearch = 
      (t.name?.toLowerCase() || '').includes(effectiveSearch) || 
      (t.cnic?.toLowerCase() || '').includes(effectiveSearch) ||
      (t.id?.toLowerCase() || '').includes(effectiveSearch);

    const hasDeposit = t.securityDeposit && t.securityDeposit > 0;
    const matchesSecurityDeposit = 
      filterSecurityDeposit === 'All' ? true :
      filterSecurityDeposit === 'Yes' ? hasDeposit :
      filterSecurityDeposit === 'No' ? !hasDeposit : true;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const end = t.endDate ? new Date(t.endDate) : null;
    const isExpired = end && !isNaN(end.getTime()) ? end < today : false;
    
    const in30Days = new Date();
    in30Days.setDate(today.getDate() + 30);
    const isExpiringSoon = end && !isNaN(end.getTime()) ? (end >= today && end <= in30Days) : false;

    const matchesContract = 
      filterContract === 'All' ? true :
      filterContract === 'Expired' ? isExpired :
      filterContract === 'ExpiringSoon' ? isExpiringSoon :
      filterContract === 'Active' ? (!isExpired) : true;

    const matchesProperty = filterProperty === 'All' || t.propertyId === filterProperty;

    const matchesDepositStatus = 
      filterDepositStatus === 'All' ? true :
      filterDepositStatus === 'Refunded' ? t.depositRefunded :
      filterDepositStatus === 'Held' ? (!t.depositRefunded) : true;
    
    return matchesStatus && matchesSearch && matchesSecurityDeposit && matchesContract && matchesProperty && matchesDepositStatus;
  });

  const getPropertyName = (id: string) => properties.find(p => p.id === id)?.name || 'N/A';

  const handleDelete = (id: string) => {
    dataService.deleteTenant(id);
    setTenants(dataService.getTenants());
    setProperties(dataService.getProperties());
    setDeleteConfirmId(null);
  };

  const handleSaveTenant = (data: Omit<Tenant, 'id'>) => {
    if (editingTenant) {
      dataService.updateTenant(editingTenant.id, data);
    } else {
      dataService.addTenant(data);
    }
    setTenants(dataService.getTenants());
    setProperties(dataService.getProperties());
    setIsAddModalOpen(false);
    setEditingTenant(null);
  };

  const handleMoveToHistory = (id: string) => {
    dataService.moveTenantToHistory(id);
    setTenants(dataService.getTenants());
    setProperties(dataService.getProperties());
    setMoveConfirmId(null);
  };

  const openEditModal = (t: Tenant) => {
    setEditingTenant(t);
    setIsAddModalOpen(true);
  };

  const handleExportPDF = async () => {
    setIsExporting(true);
    try {
      const label = 'Portfolio Tenants Report';
      await reportService.exportTenantsPDF(tenants, propertyMap, label, currencySymbol);
    } catch (err) {
      console.error("Export tenants PDF error:", err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-end flex-wrap gap-4">
        <div>
          <h1 className="text-3xl">Tenants Management</h1>
          <p className="text-on-surface-variant">
            {activeTab === TenantStatus.ACTIVE 
              ? 'View and manage all active contract holders across your portfolio.' 
              : 'Review your former tenants and past rental history.'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleExportPDF}
            disabled={filteredTenants.length === 0 || isExporting}
            className="px-4 py-2.5 rounded-lg border border-primary text-primary font-bold text-sm hover:bg-primary/5 transition-colors flex items-center gap-2 disabled:opacity-40 disabled:pointer-events-none"
            title="Save tenants list as PDF report"
          >
            <FileDown size={18} />
            {isExporting ? 'Exporting...' : 'Save PDF'}
          </button>
          {activeTab === TenantStatus.ACTIVE && (
            <button
              onClick={() => {
                setEditingTenant(null);
                setIsAddModalOpen(true);
              }}
              className="bg-primary text-on-primary px-6 py-2.5 rounded-lg font-bold text-sm shadow-sm hover:opacity-90 transition-opacity flex items-center gap-2"
            >
              <Plus size={18} />
              Add Tenant
            </button>
          )}
        </div>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl card-shadow overflow-hidden">
        <div className="px-6 py-4 border-b border-outline-variant flex justify-between items-center bg-surface-container-low/30 flex-wrap gap-4">
          <div className="flex gap-3 flex-wrap items-center">
            <SearchBar
              className="w-80 max-w-full"
              placeholder={`Search ${activeTab.toLowerCase()} tenants...`}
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

            <div className="flex gap-2 p-1 bg-surface-container-low border border-outline-variant rounded-lg shrink-0">
              <button
                onClick={() => setActiveTab(TenantStatus.ACTIVE)}
                className={`px-4 py-1.5 rounded-md text-sm font-bold flex items-center gap-2 transition ${activeTab === TenantStatus.ACTIVE ? 'bg-primary text-on-primary shadow-sm' : 'text-on-surface-variant hover:bg-surface-container-high'}`}
              >
                <Users size={16} />
                Active Tenants
              </button>
              <button
                onClick={() => setActiveTab(TenantStatus.HISTORY)}
                className={`px-4 py-1.5 rounded-md text-sm font-bold flex items-center gap-2 transition ${activeTab === TenantStatus.HISTORY ? 'bg-primary text-on-primary shadow-sm' : 'text-on-surface-variant hover:bg-surface-container-high'}`}
              >
                <History size={16} />
                Former Tenants
              </button>
            </div>
          </div>
          <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">
            {filteredTenants.length} {activeTab} Tenants
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-surface-container-low/50">
                <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-widest">Photo</th>
                <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-widest">Tenant ID</th>
                <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-widest">Full Name</th>
                <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-widest">Contact Info</th>
                <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-widest">{activeTab === TenantStatus.ACTIVE ? 'Property Assigned' : 'Last Property'}</th>
                <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-widest">{activeTab === TenantStatus.ACTIVE ? 'Contract Term' : 'Contract Ended'}</th>
                <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filteredTenants.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-on-surface-variant italic">No {activeTab.toLowerCase()} tenants found.</td>
                </tr>
              ) : filteredTenants.map((t) => (
                <tr key={t.id} onClick={() => setViewingTenant(t)} className="hover:bg-surface-container-low transition-colors group cursor-pointer">
                  <td className="px-6 py-5">
                    {t.photoUrl ? (
                      <img loading="lazy" decoding="async" src={t.photoUrl} alt={t.name} className="w-10 h-10 rounded-full object-cover border border-outline-variant shadow-sm" />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-surface-container-high flex items-center justify-center text-on-surface-variant border border-outline-variant">
                        <Users size={18} />
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-5 font-medium text-xs text-on-surface-variant uppercase">#{t.id}</td>
                  <td className="px-6 py-5">
                    <div className="font-bold text-sm text-on-surface group-hover:text-primary transition-colors">{t.name}</div>
                    {t.status === TenantStatus.HISTORY && (
                      <span className="inline-block px-2 py-0.5 bg-surface-container-high text-[10px] font-bold text-on-surface-variant rounded uppercase tracking-tighter mt-1">Former</span>
                    )}
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex flex-col gap-1">
                      {t.phones?.map((phone, idx) => (
                        <div key={idx} className="flex items-center gap-1.5 text-xs font-medium text-on-surface">
                          <Phone size={12} className="text-on-surface-variant" /> {phone}
                        </div>
                      ))}
                      <div className="text-[10px] font-bold text-on-surface-variant uppercase mt-1">{t.cnic}</div>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex items-center gap-2">
                      <Home size={14} className="text-primary" />
                      <span className="text-sm font-bold">{getPropertyName(t.propertyId)}</span>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <div className="text-xs font-medium text-on-surface-variant flex items-center gap-2">
                      {activeTab === TenantStatus.ACTIVE ? (
                        <>
                          <span>{formatDate(t.startDate, settings)} - {formatDate(t.endDate, settings)}</span>
                          {t.status === TenantStatus.ACTIVE && new Date(t.endDate) < new Date(new Date().setHours(0,0,0,0)) && (
                            <span className="px-1.5 py-0.5 bg-error text-on-error text-[8px] font-bold uppercase rounded">Expired</span>
                          )}
                        </>
                      ) : formatDate(t.endDate, settings)}
                    </div>
                    {Boolean((t.advanceBalance || 0) > 0) && (
                      <div className="mt-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md inline-block">
                        ✨ Advance Credit: {currencySymbol}{(t.advanceBalance || 0).toLocaleString()}
                      </div>
                    )}
                    {t.status === TenantStatus.HISTORY && t.securityDeposit && !t.depositRefunded && (
                      <div className="mt-2 text-[10px] font-bold text-rose-600 uppercase flex items-center gap-1.5">
                        <Plus size={10} className="rotate-45" /> Refund Deposit: {currencySymbol}{t.securityDeposit.toLocaleString()}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-5 text-right">
                    <div className="flex justify-end gap-1 transition-opacity">
                      {t.status === TenantStatus.HISTORY && t.securityDeposit && !t.depositRefunded && (
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            dataService.updateTenant(t.id, { depositRefunded: true });
                            setTenants(dataService.getTenants());
                          }}
                          title="Mark Deposit as Refunded"
                          className="p-2 hover:bg-emerald/10 hover:text-emerald-600 rounded-lg transition text-on-surface-variant"
                        >
                          <History size={16} className="text-emerald-500" />
                        </button>
                      )}
                      {t.status === TenantStatus.ACTIVE && (
                        <>
                          <button 
                            onClick={(e) => { e.stopPropagation(); setMoveConfirmId(t.id); }}
                            title="End Tenancy / Move to Former Tenants"
                            className="p-2 hover:bg-tertiary/10 hover:text-tertiary rounded-lg transition text-on-surface-variant"
                          >
                            <LogOut size={16} />
                          </button>
                          <button 
                            onClick={(e) => { e.stopPropagation(); openEditModal(t); }}
                            className="p-2 hover:bg-primary/10 hover:text-primary rounded-lg transition text-on-surface-variant"
                          >
                            <Edit2 size={16} />
                          </button>
                        </>
                      )}
                      <button 
                        onClick={(e) => { e.stopPropagation(); setDeleteConfirmId(t.id); }}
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

      {moveConfirmId && (
        <div className="fixed inset-0 bg-on-surface/40 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-2xl max-w-sm w-full animate-in zoom-in duration-200">
            <div className="w-12 h-12 bg-tertiary/10 text-tertiary rounded-full flex items-center justify-center mb-4">
              <LogOut size={24} />
            </div>
            <h3 className="text-xl font-bold mb-2">End Tenancy?</h3>
            <p className="text-on-surface-variant text-sm mb-6">This will mark the tenant as Former and make the property available for new tenants. Current data will be saved in Former Tenants history.</p>
            <div className="flex gap-3 justify-end">
              <button 
                onClick={() => setMoveConfirmId(null)} 
                className="px-4 py-2 font-bold text-sm text-on-surface hover:bg-surface-container-high rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={() => handleMoveToHistory(moveConfirmId)} 
                className="px-4 py-2 bg-tertiary text-on-tertiary rounded-lg font-bold text-sm hover:opacity-90 shadow-md transition active:scale-95"
              >
                Mark as Former
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteConfirmId && (
        <div className="fixed inset-0 bg-on-surface/40 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-2xl max-w-sm w-full animate-in zoom-in duration-200">
            <h3 className="text-xl font-bold mb-2">Delete Tenant?</h3>
            <p className="text-on-surface-variant text-sm mb-6">This will remove the tenant and mark their property as vacant. This action cannot be undone.</p>
            <div className="flex gap-3 justify-end">
              <button 
                onClick={() => setDeleteConfirmId(null)} 
                className="px-4 py-2 font-bold text-sm text-on-surface hover:bg-surface-container-high rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={() => handleDelete(deleteConfirmId)} 
                className="px-4 py-2 bg-error text-on-error rounded-lg font-bold text-sm hover:opacity-90 shadow-md transition active:scale-95"
              >
                Delete Tenant
              </button>
            </div>
          </div>
        </div>
      )}

      {isAddModalOpen && (
        <AddTenantModal 
          tenant={editingTenant}
          onClose={() => {
            setIsAddModalOpen(false);
            setEditingTenant(null);
          }} 
          onSave={handleSaveTenant}
          properties={properties}
          currencySymbol={currencySymbol}
        />
      )}

      {viewingTenant && (
        <TenantDetailsModal 
          tenant={viewingTenant} 
          onClose={() => setViewingTenant(null)} 
          propertyName={getPropertyName(viewingTenant.propertyId)}
          settings={settings}
          onPreviewDoc={(doc) => setPreviewDoc(doc)}
          currencySymbol={currencySymbol}
        />
      )}

      {previewDoc && (
        <DocPreviewModal 
          doc={previewDoc}
          onClose={() => setPreviewDoc(null)}
        />
      )}

      {isFilterModalOpen && (
        <TenantFilterModal
          isOpen={isFilterModalOpen}
          onClose={() => setIsFilterModalOpen(false)}
          filters={{
            securityDeposit: filterSecurityDeposit,
            contract: filterContract,
            property: filterProperty,
            depositStatus: filterDepositStatus
          }}
          properties={properties}
          onReset={() => {
            handleResetFilters();
            setIsFilterModalOpen(false);
          }}
          onSave={(newFilters) => {
            setFilterSecurityDeposit(newFilters.securityDeposit);
            setFilterContract(newFilters.contract);
            setFilterProperty(newFilters.property);
            setFilterDepositStatus(newFilters.depositStatus);
            setIsFilterModalOpen(false);
          }}
        />
      )}
    </div>
  );
}

function TenantFilterModal({
  isOpen,
  onClose,
  filters,
  properties,
  onReset,
  onSave,
}: {
  isOpen: boolean;
  onClose: () => void;
  filters: {
    securityDeposit: string;
    contract: string;
    property: string;
    depositStatus: string;
  };
  properties: Property[];
  onReset: () => void;
  onSave: (newFilters: {
    securityDeposit: string;
    contract: string;
    property: string;
    depositStatus: string;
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
            <h3 className="text-lg font-bold text-on-surface">Filter Tenants</h3>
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
          {/* Security Deposit Filter */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Security Deposit</label>
            <select
              value={draft.securityDeposit}
              onChange={(e) => setDraft({ ...draft, securityDeposit: e.target.value })}
              className="w-full bg-surface-container-low border border-outline-variant rounded-xl p-2.5 text-xs font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="All">All Tenants</option>
              <option value="Yes">Has Security Deposit</option>
              <option value="No">No Security Deposit</option>
            </select>
          </div>

          {/* Contract Expiry Status */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Contract Expiry Status</label>
            <select
              value={draft.contract}
              onChange={(e) => setDraft({ ...draft, contract: e.target.value })}
              className="w-full bg-surface-container-low border border-outline-variant rounded-xl p-2.5 text-xs font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="All">All Contract Statuses</option>
              <option value="Active">Active Contract</option>
              <option value="Expired">Contract Expired</option>
              <option value="ExpiringSoon">Expiring Soon (Within 30 Days)</option>
            </select>
          </div>

          {/* Assigned Property */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Assigned Property</label>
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

          {/* Deposit Refund Status */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Deposit Refund Status</label>
            <select
              value={draft.depositStatus}
              onChange={(e) => setDraft({ ...draft, depositStatus: e.target.value })}
              className="w-full bg-surface-container-low border border-outline-variant rounded-xl p-2.5 text-xs font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="All">All Statuses</option>
              <option value="Held">Deposit Held</option>
              <option value="Refunded">Deposit Refunded</option>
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

function TenantDetailsModal({ tenant, onClose, propertyName, settings, onPreviewDoc, currencySymbol }: { tenant: Tenant, onClose: () => void, propertyName: string, settings: AppSettings, onPreviewDoc: (doc: { label: string; url: string }) => void, currencySymbol: string }) {
  return (
    <div className="fixed inset-0 bg-on-surface/40 backdrop-blur-sm z-[150] flex items-center justify-center p-4">
      <div className="bg-surface-container-lowest w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in duration-200">
        <div className="relative h-48 bg-primary/10 overflow-hidden">
          {tenant.photoUrl && (
            <img loading="lazy" decoding="async" src={tenant.photoUrl} alt={tenant.name} className="w-full h-full object-cover blur-xl opacity-30 scale-110" />
          )}
          <div className="absolute inset-0 flex flex-col items-center justify-center pt-8">
            <div className="w-24 h-24 rounded-full border-4 border-white shadow-xl overflow-hidden bg-surface-container">
              {tenant.photoUrl ? (
                <img loading="lazy" decoding="async" src={tenant.photoUrl} alt={tenant.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-on-surface-variant">
                  <Users size={40} />
                </div>
              )}
            </div>
            <h2 className="text-2xl font-bold mt-3 text-on-surface">{tenant.name}</h2>
            <div className="flex items-center gap-2 mt-1 text-on-surface-variant font-medium text-sm">
              <Home size={14} /> {propertyName}
            </div>
          </div>
          <button onClick={onClose} className="absolute top-4 right-4 p-2 bg-white/20 hover:bg-white/40 text-on-surface rounded-full backdrop-blur-md transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-8 space-y-8 max-h-[60vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-8 pb-8 border-b border-outline-variant">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Contact Numbers</span>
              <div className="flex flex-col gap-2">
                {tenant.phones?.map((phone, idx) => (
                  <div key={idx} className="flex items-center gap-2 font-bold text-primary">
                    <Phone size={16} /> {phone}
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">CNIC / Identity</span>
              <div className="font-bold text-on-surface">{tenant.cnic}</div>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Contract Period</span>
              <div className="text-sm font-medium text-on-surface">{formatDate(tenant.startDate, settings)} to {formatDate(tenant.endDate, settings)}</div>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Security Deposit</span>
              <div className="font-bold text-on-surface">
                {tenant.securityDeposit ? (
                  <div className="flex items-center gap-2">
                    <span>{currencySymbol}{tenant.securityDeposit.toLocaleString()}</span>
                    {tenant.depositRefunded ? (
                      <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-700 text-[9px] rounded font-bold uppercase">Refunded</span>
                    ) : (
                      <span className="px-1.5 py-0.5 bg-rose-100 text-rose-700 text-[9px] rounded font-bold uppercase">Held by Owner</span>
                    )}
                  </div>
                ) : 'N/A'}
              </div>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Rent Deadline</span>
              <div className="font-bold text-on-surface">Day {tenant.rentDeadlineDay || 5} of every month</div>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Tenant Status</span>
              <div>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${tenant.status === TenantStatus.ACTIVE ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                  {tenant.status}
                </span>
              </div>
            </div>
            {tenant.notes && (
              <div className="col-span-2 space-y-1 border-t border-outline-variant/40 pt-3">
                <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Notes</span>
                <div className="text-sm text-on-surface bg-surface-container-low p-3 rounded-lg border border-outline-variant whitespace-pre-wrap">{tenant.notes}</div>
              </div>
            )}
          </div>

          <div className="space-y-6">
            <h3 className="text-sm font-bold uppercase text-on-surface-variant tracking-widest">Documents ({tenant.documents?.length || 0})</h3>
            {!tenant.documents || tenant.documents.length === 0 ? (
              <p className="text-xs text-on-surface-variant italic">No documents attached for this tenant.</p>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {tenant.documents.map((doc) => (
                  <div key={doc.id} className="bg-surface-container rounded-xl overflow-hidden border border-outline-variant">
                    <div className="p-3 bg-surface-container-high border-b border-outline-variant flex justify-between items-center">
                      <span className="text-xs font-bold uppercase">{doc.label || 'Untitled Document'}</span>
                      <FileText size={14} className="text-on-surface-variant" />
                    </div>
                    {doc.url ? (
                      <div className="p-4 flex items-center justify-between bg-surface-container/30">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-lg bg-surface-container-high border border-outline-variant flex items-center justify-center text-primary overflow-hidden flex-shrink-0">
                            {doc.url.startsWith('data:image/') ? (
                              <img loading="lazy" decoding="async" src={doc.url} alt={doc.label} className="w-full h-full object-cover" />
                            ) : doc.url.includes('pdf') ? (
                              <div className="w-full h-full bg-rose-50 flex flex-col items-center justify-center text-rose-600">
                                <FileText size={20} />
                                <span className="text-[6px] font-bold mt-0.5">PDF</span>
                              </div>
                            ) : doc.url.includes('word') || doc.url.includes('msword') || doc.url.includes('officedocument') ? (
                              <div className="w-full h-full bg-blue-50 flex flex-col items-center justify-center text-blue-600">
                                <FileText size={20} />
                                <span className="text-[6px] font-bold mt-0.5">WORD</span>
                              </div>
                            ) : (
                              <div className="w-full h-full bg-surface-variant flex flex-col items-center justify-center text-on-surface-variant">
                                <FileText size={20} />
                                <span className="text-[6px] font-bold mt-0.5">FILE</span>
                              </div>
                            )}
                          </div>
                          <div>
                            <div className="text-xs font-bold text-on-surface">{doc.label || 'Attached Document'}</div>
                            <div className="text-[8px] text-on-surface-variant font-bold uppercase mt-0.5">
                              {doc.url.startsWith('data:image/') || /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(doc.url)
                                ? 'Image File'
                                : doc.url.includes('pdf') || doc.url.startsWith('data:application/pdf')
                                ? 'PDF Document'
                                : doc.url.includes('word') || doc.url.includes('officedocument')
                                ? 'Word Document'
                                : 'Attachment'}
                            </div>
                          </div>
                        </div>
                        {(() => {
                          const isImage = doc.url.startsWith('data:image/') || /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(doc.url);
                          const isPdf = doc.url.includes('pdf') || doc.url.startsWith('data:application/pdf');

                          const handleDirectDownload = () => {
                            let extension = '.png';
                            if (isPdf) extension = '.pdf';
                            else if (doc.url.includes('doc')) extension = doc.url.includes('docx') ? '.docx' : '.doc';
                            else if (doc.url.includes('xls')) extension = '.xlsx';

                            const fileName = (doc.label || 'tenant_document').replace(/[^a-z0-9]/gi, '_').toLowerCase() + extension;

                            if (window.javaBridge && window.javaBridge.saveFile) {
                              window.javaBridge.saveFile(fileName, doc.url);
                            } else {
                              const a = document.createElement('a');
                              a.href = doc.url;
                              a.download = fileName;
                              document.body.appendChild(a);
                              a.click();
                              document.body.removeChild(a);
                            }
                          };

                          if (isImage || isPdf) {
                            return (
                              <div className="flex items-center gap-1.5">
                                <button 
                                  type="button"
                                  onClick={() => onPreviewDoc(doc)}
                                  className="px-3 py-1.5 bg-primary text-on-primary hover:opacity-95 rounded-lg text-[10px] font-bold transition shadow-sm active:scale-95"
                                >
                                  View
                                </button>
                                <button 
                                  type="button"
                                  onClick={handleDirectDownload}
                                  className="px-3 py-1.5 bg-slate-800 text-white hover:bg-slate-700 rounded-lg text-[10px] font-bold transition shadow-sm active:scale-95"
                                >
                                  Download
                                </button>
                              </div>
                            );
                          }

                          return (
                            <button 
                              type="button"
                              onClick={handleDirectDownload}
                              className="px-4 py-1.5 bg-slate-800 text-white hover:bg-slate-700 rounded-lg text-[10px] font-bold transition shadow-sm active:scale-95"
                            >
                              Download
                            </button>
                          );
                        })()}
                      </div>
                    ) : (
                      <div className="p-4 text-center text-[10px] text-on-surface-variant uppercase font-bold">
                        No image or document uploaded for this placeholder
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function AddTenantModal({ tenant, onClose, onSave, properties, currencySymbol }: { tenant?: Tenant | null, onClose: () => void, onSave: (data: any) => void, properties: Property[], currencySymbol: string }) {
  const [formData, setFormData] = React.useState({
    name: tenant?.name || '',
    phones: tenant?.phones || [''],
    cnic: tenant?.cnic || '',
    propertyId: tenant?.propertyId || '',
    startDate: tenant?.startDate || '',
    endDate: tenant?.endDate || '',
    photoUrl: tenant?.photoUrl || '',
    documents: tenant?.documents || [] as TenantDocument[],
    securityDeposit: tenant?.securityDeposit || undefined,
    depositRefunded: tenant?.depositRefunded || false,
    rentDeadlineDay: tenant?.rentDeadlineDay || 5,
    notes: tenant?.notes || '',
  });

  const [dateError, setDateError] = React.useState('');

  const photoInputRef = React.useRef<HTMLInputElement>(null);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Downscale before storing so base64 payloads stay small
      const dataUrl = await downscaleImageFile(file, 640);
      setFormData({ ...formData, photoUrl: dataUrl });
    }
  };

  const addDocument = () => {
    const newDoc: TenantDocument = {
      id: `DOC-${Date.now()}`,
      label: '',
      url: '',
    };
    setFormData({ ...formData, documents: [...formData.documents, newDoc] });
  };

  const updateDocument = (id: string, field: 'label' | 'url', value: string) => {
    const updatedDocs = formData.documents.map(doc => 
      doc.id === id ? { ...doc, [field]: value } : doc
    );
    setFormData({ ...formData, documents: updatedDocs });
  };

  const removeDocument = (id: string) => {
    setFormData({ ...formData, documents: formData.documents.filter(doc => doc.id !== id) });
  };

  const handleDocFileUpload = async (id: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      let dataUrl: string;
      if (file.type.startsWith('image/')) {
        dataUrl = await downscaleImageFile(file, 800);
      } else {
        dataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });
      }
      updateDocument(id, 'url', dataUrl);
    }
  };

  // For editing, include the current property if it's already assigned
  const availableProperties = properties.filter(p => 
    p.status === PropertyStatus.VACANT || p.id === tenant?.propertyId
  );

  return (
    <div className="fixed inset-0 bg-on-surface/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div className="bg-surface-container-lowest w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in duration-200">
        <div className="px-8 py-6 border-b border-outline-variant bg-surface-container-low flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold">{tenant ? 'Edit Tenant' : 'Add New Tenant'}</h2>
            <p className="text-xs text-on-surface-variant font-bold uppercase tracking-wider mt-1">{tenant ? `Modifying ${tenant.name}` : 'Register and assign a property'}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-surface-dim rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto">
          <form onSubmit={(e) => {
            e.preventDefault();
            if (formData.startDate && formData.endDate && new Date(formData.endDate) <= new Date(formData.startDate)) {
              setDateError('Contract end date must be after start date');
              return;
            }
            setDateError('');
            onSave(formData);
          }} className="p-8 space-y-8">
            {/* Profile Photo Section */}
            <div className="flex flex-col items-center gap-4 py-4 bg-surface-container-low/30 rounded-2xl border border-dashed border-outline-variant">
              <div className="relative group">
                <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-primary shadow-lg bg-surface-container-high flex items-center justify-center">
                  {formData.photoUrl ? (
                    <img src={formData.photoUrl} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <Users size={40} className="text-on-surface-variant" />
                  )}
                </div>
                <button 
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="absolute bottom-0 right-0 p-2 bg-primary text-on-primary rounded-full shadow-lg hover:scale-110 transition-transform"
                >
                  <Camera size={16} />
                </button>
                <input 
                  type="file" 
                  ref={photoInputRef} 
                  className="hidden" 
                  accept="image/*" 
                  onChange={handlePhotoUpload} 
                />
              </div>
              <div className="text-center">
                <span className="text-xs font-bold text-on-surface-variant uppercase">Tenant Profile Photo</span>
                <p className="text-[10px] text-on-surface-variant mt-0.5">Click camera icon to upload (Optional)</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-1">
                <label className="text-xs font-bold text-on-surface-variant uppercase">Full Name</label>
                <input required className="w-full border p-2 rounded-lg text-sm" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-on-surface-variant uppercase">CNIC / ID</label>
                <input className="w-full border p-2 rounded-lg text-sm" value={formData.cnic} onChange={e => setFormData({...formData, cnic: e.target.value})} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-on-surface-variant uppercase">Phone Numbers</label>
                  <button 
                    type="button" 
                    onClick={() => setFormData({...formData, phones: [...formData.phones, '']})}
                    className="text-[10px] font-bold text-primary flex items-center gap-1 hover:underline"
                  >
                    <Plus size={12} /> Add
                  </button>
                </div>
                <div className="space-y-2">
                  {formData.phones.map((phone, idx) => (
                    <div key={idx} className="flex gap-2">
                      <input 
                        className="flex-1 border p-2 rounded-lg text-sm" 
                        value={phone} 
                        onChange={e => {
                          const newPhones = [...formData.phones];
                          newPhones[idx] = e.target.value;
                          setFormData({...formData, phones: newPhones});
                        }} 
                        placeholder={`Phone #${idx + 1}`}
                      />
                      {formData.phones.length > 1 && (
                        <button 
                          type="button" 
                          onClick={() => setFormData({...formData, phones: formData.phones.filter((_, i) => i !== idx)})}
                          className="p-2 text-error hover:bg-error/5 rounded-lg"
                        >
                          <Trash size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
              <div className="space-y-1 flex flex-col justify-end">
                <label className="text-xs font-bold text-on-surface-variant uppercase">Assign Property</label>
                <select required className="w-full border p-2 rounded-lg text-sm" value={formData.propertyId} onChange={e => setFormData({...formData, propertyId: e.target.value})}>
                  <option value="">Select Property</option>
                  {availableProperties.map(p => <option key={p.id} value={p.id}>{p.name} ({currencySymbol}{p.rent})</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-1">
                <label className="text-xs font-bold text-on-surface-variant uppercase">Contract Start Date</label>
                <input type="date" className="w-full border p-2 rounded-lg text-sm" value={formData.startDate} onChange={e => { setFormData({...formData, startDate: e.target.value}); setDateError(''); }} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-on-surface-variant uppercase">Contract End Date</label>
                <input type="date" className={`w-full border p-2 rounded-lg text-sm ${dateError ? 'border-error' : ''}`} value={formData.endDate} onChange={e => { setFormData({...formData, endDate: e.target.value}); setDateError(''); }} />
              </div>
            </div>
            {dateError && <p className="text-xs font-bold text-error mt-1">{dateError}</p>}

            <div className="grid grid-cols-2 gap-6 pb-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-on-surface-variant uppercase flex items-center gap-2">
                  Security Deposit <span className="text-[10px] lowercase font-normal italic">(optional)</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-sm font-bold">{currencySymbol}</span>
                  <input 
                    type="number" 
                    className="w-full border p-2 pl-7 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary/20" 
                    value={formData.securityDeposit || ''} 
                    onChange={e => setFormData({...formData, securityDeposit: e.target.value ? Number(e.target.value) : undefined})} 
                    placeholder="0.00"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-on-surface-variant uppercase flex items-center gap-2">
                  Monthly Rent Deadline <span className="text-[10px] lowercase font-normal italic">(Default is 5th)</span>
                </label>
                <div className="relative">
                  <input 
                    type="number" 
                    min="1"
                    max="31"
                    className="w-full border p-2 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary/20" 
                    value={formData.rentDeadlineDay} 
                    onChange={e => setFormData({...formData, rentDeadlineDay: e.target.value ? Number(e.target.value) : 5})} 
                    placeholder="5"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-on-surface-variant uppercase">Day</span>
                </div>
              </div>
            </div>

            <div className="pb-4">
              {formData.securityDeposit !== undefined && (
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 cursor-pointer group">
                    <input 
                      type="checkbox" 
                      className="w-4 h-4 rounded border-outline-variant text-primary focus:ring-primary/20" 
                      checked={formData.depositRefunded}
                      onChange={e => setFormData({...formData, depositRefunded: e.target.checked})}
                    />
                    <span className="text-xs font-bold text-on-surface-variant uppercase group-hover:text-on-surface transition-colors">Deposit Refunded?</span>
                  </label>
                </div>
              )}
            </div>

            <div className="space-y-1 border-t border-outline-variant pt-4">
              <label className="text-xs font-bold text-on-surface-variant uppercase flex items-center gap-2">
                Notes <span className="text-[10px] lowercase font-normal italic">(optional)</span>
              </label>
              <textarea 
                rows={3}
                className="w-full border p-2 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary/20 custom-scrollbar bg-surface-container-lowest"
                value={formData.notes}
                onChange={e => setFormData({...formData, notes: e.target.value})}
                placeholder="Add any extra tenant notes, references, special instructions, etc."
              />
            </div>

            {/* Documents Section */}
            <div className="space-y-4 pt-4 border-t border-outline-variant">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-bold uppercase text-on-surface-variant tracking-wider flex items-center gap-2">
                  <FileText size={16} /> Documents & IDs
                </h3>
                <button 
                  type="button" 
                  onClick={addDocument}
                  className="text-xs font-bold text-primary flex items-center gap-1.5 px-3 py-1.5 hover:bg-primary/5 rounded-lg transition-colors border border-primary/20"
                >
                  <Plus size={14} /> Add Document
                </button>
              </div>

              {formData.documents.length === 0 ? (
                <div className="text-center py-6 px-4 bg-surface-container-low/30 rounded-xl border border-dashed border-outline-variant text-[10px] text-on-surface-variant uppercase font-bold">
                  No documents attached. You can add ID Cards, Agreements, etc.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5">
                  {formData.documents.map((doc, idx) => (
                    <div key={doc.id} className="flex items-center gap-5 p-5 bg-surface-container-low rounded-2xl border-l-4 border-primary border-y border-r border-outline-variant shadow-sm hover:shadow-md transition duration-200 animate-in slide-in-from-bottom-3">
                      <div className="w-20 h-20 rounded-xl bg-surface-container-high border border-outline-variant hover:border-primary transition-colors flex-shrink-0 overflow-hidden flex items-center justify-center relative group">
                        {doc.url ? (
                          <>
                            {doc.url.startsWith('data:image/') ? (
                              <img loading="lazy" decoding="async" src={doc.url} alt={`Doc ${idx}`} className="w-full h-full object-cover" />
                            ) : doc.url.includes('pdf') ? (
                              <div className="w-full h-full bg-rose-50 flex flex-col items-center justify-center text-rose-600">
                                <FileText size={28} />
                                <span className="text-[9px] font-bold mt-1 uppercase">PDF</span>
                              </div>
                            ) : doc.url.includes('word') || doc.url.includes('msword') || doc.url.includes('officedocument') ? (
                              <div className="w-full h-full bg-blue-50 flex flex-col items-center justify-center text-blue-600">
                                <FileText size={28} />
                                <span className="text-[9px] font-bold mt-1 uppercase">WORD</span>
                              </div>
                            ) : (
                              <div className="w-full h-full bg-surface-variant flex flex-col items-center justify-center text-on-surface-variant">
                                <FileText size={28} />
                                <span className="text-[9px] font-bold mt-1 uppercase">FILE</span>
                              </div>
                            )}
                            <label 
                              htmlFor={`doc-input-${doc.id}`}
                              className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white cursor-pointer gap-1"
                            >
                              <Camera size={18} />
                              <span className="text-[9px] font-bold uppercase">Replace</span>
                            </label>
                          </>
                        ) : (
                          <label 
                            htmlFor={`doc-input-${doc.id}`}
                            className="w-full h-full flex flex-col items-center justify-center gap-1.5 cursor-pointer text-on-surface-variant/40 hover:text-primary hover:bg-primary/5 transition"
                          >
                            <Camera size={22} />
                            <span className="text-[9px] font-bold uppercase tracking-wider">Upload</span>
                          </label>
                        )}
                        <input 
                          type="file" 
                          id={`doc-input-${doc.id}`}
                          className="hidden" 
                          accept="*/*" 
                          onChange={(e) => handleDocFileUpload(doc.id, e)} 
                        />
                      </div>
                      <div className="flex-grow space-y-3">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase text-on-surface-variant tracking-wider">Document Name / Label</label>
                          <input 
                            placeholder="e.g. Tenant ID Card Front, Contract Agreement" 
                            className="w-full bg-surface-container-lowest border border-outline-variant focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-lg px-3 py-2 text-sm font-medium outline-none transition"
                            value={doc.label}
                            onChange={(e) => updateDocument(doc.id, 'label', e.target.value)}
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                            doc.url ? 'bg-emerald-500/10 text-emerald-700' : 'bg-amber-500/10 text-amber-700'
                          }`}>
                            <span className={`w-1 h-1 rounded-full ${doc.url ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
                            {doc.url ? 'File Loaded' : 'No File Attached'}
                          </span>
                        </div>
                      </div>
                      <button 
                        type="button"
                        onClick={() => removeDocument(doc.id)}
                        className="p-3 text-on-surface-variant hover:text-error hover:bg-error/10 rounded-xl transition self-center border border-outline-variant hover:border-error/20"
                        title="Remove Document"
                      >
                        <Trash size={18} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-6 border-t border-outline-variant">
              <button type="button" onClick={onClose} className="px-6 py-2 border border-outline-variant rounded-lg font-bold text-on-surface hover:bg-surface-container-high transition-colors">Cancel</button>
              <button type="submit" className="px-6 py-2 bg-primary text-on-primary rounded-lg font-bold hover:opacity-90 transition-opacity shadow-md">{tenant ? 'Update Tenant' : 'Register Tenant'}</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

