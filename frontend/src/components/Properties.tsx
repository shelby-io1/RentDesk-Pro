import React from 'react';
import { Plus, Edit2, Trash2, Image as ImageIcon, X, FileText, FileDown, Filter, SlidersHorizontal, RotateCcw, Check } from 'lucide-react';
import { SearchBar } from './SearchBar';
import { dataService } from '../services/dataService';
import { reportService } from '../services/reportService';
import { Property, PropertyStatus } from '../types';
import { StatusBadge } from './Dashboard';
import { DocPreviewModal } from './DocPreviewModal';
import { formatDate } from '../utils/dateUtils';

export function Properties({ searchQuery = '', refreshKey = 0, onAdd, onEdit }: { searchQuery?: string; refreshKey?: number; onAdd: () => void; onEdit: (p: Property) => void }) {
  const [properties, setProperties] = React.useState<Property[]>(dataService.getProperties());
  const [localSearch, setLocalSearch] = React.useState('');

  React.useEffect(() => {
    setProperties(dataService.getProperties());
  }, [refreshKey]);

  const [filterStatus, setFilterStatus] = React.useState('All');
  const [filterOwnership, setFilterOwnership] = React.useState('All');
  const [filterManager, setFilterManager] = React.useState('All');
  const [filterFrequency, setFilterFrequency] = React.useState('All');
  const [filterType, setFilterType] = React.useState('All');
  const [filterCity, setFilterCity] = React.useState('All');

  const [isFilterModalOpen, setIsFilterModalOpen] = React.useState(false);

  const [deleteConfirmId, setDeleteConfirmId] = React.useState<string | null>(null);
  const [viewingProperty, setViewingProperty] = React.useState<Property | null>(null);
  const [previewDoc, setPreviewDoc] = React.useState<{ label: string; url: string } | null>(null);
  const [isExporting, setIsExporting] = React.useState(false);

  const managerOptions = React.useMemo(() => {
    const managers = new Set<string>();
    properties.forEach(p => {
      if (p.propertyManager && p.propertyManager.trim()) {
        managers.add(p.propertyManager.trim());
      }
    });
    return Array.from(managers).sort();
  }, [properties]);

  const cityOptions = React.useMemo(() => {
    const cities = new Set<string>();
    properties.forEach(p => {
      if (p.city && p.city.trim()) {
        cities.add(p.city.trim());
      }
    });
    return Array.from(cities).sort();
  }, [properties]);

  const typeOptions = React.useMemo(() => {
    const types = new Set<string>();
    properties.forEach(p => {
      if (p.type && p.type.trim()) {
        types.add(p.type.trim());
      }
    });
    return Array.from(types).sort();
  }, [properties]);

  const activeFilterCount = [
    filterStatus !== 'All',
    filterOwnership !== 'All',
    filterManager !== 'All',
    filterFrequency !== 'All',
    filterType !== 'All',
    filterCity !== 'All'
  ].filter(Boolean).length;

  const handleResetFilters = () => {
    setFilterStatus('All');
    setFilterOwnership('All');
    setFilterManager('All');
    setFilterFrequency('All');
    setFilterType('All');
    setFilterCity('All');
  };

  const filteredProperties = properties.filter(p => {
    const effectiveSearch = (searchQuery || localSearch || '').toLowerCase();
    const matchesSearch = 
      (p.name?.toLowerCase() || '').includes(effectiveSearch) || 
      (p.location?.toLowerCase() || '').includes(effectiveSearch) || 
      (p.city?.toLowerCase() || '').includes(effectiveSearch) ||
      (p.propertyManager?.toLowerCase() || '').includes(effectiveSearch) ||
      (p.id?.toLowerCase() || '').includes(effectiveSearch);
    const matchesStatus = filterStatus === 'All' || p.status === filterStatus;
    const matchesOwnership = filterOwnership === 'All' || p.ownershipType === filterOwnership;
    const matchesManager = filterManager === 'All' || (p.propertyManager && p.propertyManager.trim() === filterManager);
    const matchesFrequency = filterFrequency === 'All' || (p.rentFrequency || 'Monthly') === filterFrequency;
    const matchesType = filterType === 'All' || p.type === filterType;
    const matchesCity = filterCity === 'All' || p.city === filterCity;

    return matchesSearch && matchesStatus && matchesOwnership && matchesManager && matchesFrequency && matchesType && matchesCity;
  });

  const currencySymbol = dataService.getCurrencySymbol();

  const handleDelete = (id: string) => {
    dataService.deleteProperty(id);
    setProperties(dataService.getProperties());
    setDeleteConfirmId(null);
  };

  const handleExportPDF = async () => {
    setIsExporting(true);
    try {
      const label = filterStatus === 'All' ? 'All Properties' : `${filterStatus} Properties`;
      await reportService.exportPropertiesPDF(filteredProperties, label, currencySymbol);
    } catch (err) {
      console.error("Export properties PDF error:", err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-end flex-wrap gap-4">
        <div>
          <h1 className="text-3xl">Properties Portfolio</h1>
          <p className="text-on-surface-variant">Manage and track your active units across all locations.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={handleExportPDF}
            disabled={filteredProperties.length === 0 || isExporting}
            className="px-4 py-2 rounded-lg border border-primary text-primary font-bold text-sm hover:bg-primary/5 transition-colors flex items-center gap-2 disabled:opacity-40 disabled:pointer-events-none"
            title="Save properties list as PDF report"
          >
            <FileDown size={18} />
            {isExporting ? 'Exporting...' : 'Save PDF'}
          </button>
          <button 
            onClick={onAdd}
            className="bg-primary text-on-primary px-6 py-2 rounded-lg font-bold text-sm shadow-sm hover:opacity-90 transition-opacity flex items-center gap-2"
          >
            <Plus size={18} />
            Add Property
          </button>
        </div>
      </div>

      <div className="bg-surface-container-lowest rounded-xl border border-outline-variant card-shadow overflow-hidden">
        {/* Filters */}
        <div className="p-6 border-b border-outline-variant flex flex-wrap gap-4 items-center justify-between">
          <div className="flex items-center gap-3 flex-wrap">
            <SearchBar
              className="w-80 max-w-full"
              placeholder="Search properties..."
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
            Showing <span className="text-on-surface font-extrabold">{filteredProperties.length}</span> results
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant">
                <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-widest">Property ID</th>
                <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-widest">Name</th>
                <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-widest">City</th>
                <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-widest">Address</th>
                <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-widest">Type</th>
                <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-widest">Rent</th>
                <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-widest">Ownership</th>
                <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-widest">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-on-surface-variant uppercase tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filteredProperties.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-10 text-center">
                    <ImageIcon size={32} className="mx-auto text-on-surface-variant/30 mb-2" />
                    <p className="text-sm text-on-surface-variant font-medium">No properties found.</p>
                    <p className="text-xs text-on-surface-variant/60 mt-1 italic">Add your first property to get started.</p>
                  </td>
                </tr>
              ) : filteredProperties.map((p) => (
                <tr 
                  key={p.id} 
                  onClick={() => setViewingProperty(p)}
                  className="hover:bg-surface-container transition-colors group cursor-pointer"
                >
                  <td className="px-6 py-5 text-sm text-on-surface-variant font-medium">
                    <div className="flex items-center gap-3">
                      <span className="shrink-0">#{p.id}</span>
                      {p.images && p.images.length > 0 ? (
                        <img loading="lazy" decoding="async" src={p.images[0]} alt={p.name} className="w-10 h-10 rounded-lg object-cover border border-outline-variant shadow-sm" />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-surface-container-high border border-outline-variant flex items-center justify-center text-on-surface-variant/30">
                          <ImageIcon size={18} />
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <span className="font-bold text-sm text-on-surface group-hover:text-primary transition-colors">{p.name}</span>
                  </td>
                  <td className="px-6 py-5 text-sm font-bold text-on-surface">{p.city}</td>
                  <td className="px-6 py-5 text-sm font-medium text-on-surface-variant line-clamp-1">{p.location}</td>
                  <td className="px-6 py-5">
                    <div className="flex flex-col gap-1 items-start">
                      <span className="px-2 py-1 rounded bg-secondary-container/30 text-on-surface-variant text-[10px] font-bold uppercase tracking-wider">
                        {p.type}
                      </span>
                      {p.type === 'Agricultural Land' && (
                        <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider border ${
                          p.irrigationType === 'non_irrigated'
                            ? 'bg-amber-500/10 text-amber-700 border-amber-500/20'
                            : 'bg-cyan-500/10 text-cyan-700 border-cyan-500/20'
                        }`}>
                          {p.irrigationType === 'non_irrigated' ? '🌧️ Non-Irrigated' : '💧 Irrigated'}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-5 font-bold text-sm text-on-surface">
                    {p.rentMode === 'crop' && p.cropRents && p.cropRents.length > 0 ? (
                      <div className="flex flex-col gap-1">
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-bold text-xs bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
                          🌾 {p.cropRents.map(c => `${c.calculatedTotal || (c.ratePerKanal * (p.kanals || 1))} ${c.unit} ${c.cropName}`).join(' + ')}
                        </span>
                        <span className="text-[10px] text-emerald-600/90 uppercase font-bold tracking-wider">Crop Rent</span>
                      </div>
                    ) : (
                      <>
                        {currencySymbol}{p.rent.toLocaleString()}{
                          p.rentFrequency === 'Quarterly' ? '/quarter' :
                          p.rentFrequency === 'Semi-Annually' ? '/half-year' :
                          p.rentFrequency === 'Annually' ? '/annum' : '/mo'
                        }
                      </>
                    )}
                  </td>
                  <td className="px-6 py-5">
                    {p.ownershipType === 'partnership' ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-1 rounded bg-primary/10 text-primary text-[10px] font-bold uppercase tracking-wider">
                          Partnership {p.partnershipPercent ?? 50}%
                        </span>
                        {p.partnerName && (
                          <span className="px-2 py-1 rounded bg-surface-variant/60 text-on-surface-variant text-[10px] font-medium">
                            {p.partnerName}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="px-2 py-1 rounded bg-surface-variant/60 text-on-surface-variant text-[10px] font-bold uppercase tracking-wider">
                        Solo
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-5">
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="px-6 py-5 text-right">
                    <div className="flex justify-end gap-1">
                      <button 
                        onClick={(e) => { e.stopPropagation(); onEdit(p); }}
                        className="p-2 hover:bg-primary-container/10 hover:text-primary rounded-lg transition text-on-surface-variant"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); setDeleteConfirmId(p.id); }}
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

      {deleteConfirmId && (
        <div className="fixed inset-0 bg-on-surface/40 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-2xl max-w-sm w-full animate-in zoom-in duration-200">
            <h3 className="text-xl font-bold mb-2">Delete Property?</h3>
            <p className="text-on-surface-variant text-sm mb-6">This will also unassign any tenants. This action cannot be undone.</p>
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
                Delete Property
              </button>
            </div>
          </div>
        </div>
      )}

      {viewingProperty && (
        <PropertyProfileModal 
          property={viewingProperty}
          onClose={() => setViewingProperty(null)}
          currencySymbol={currencySymbol}
          onPreviewDoc={(doc) => setPreviewDoc(doc)}
        />
      )}

      {previewDoc && (
        <DocPreviewModal 
          doc={previewDoc}
          onClose={() => setPreviewDoc(null)}
        />
      )}

      {isFilterModalOpen && (
        <PropertyFilterModal
          isOpen={isFilterModalOpen}
          onClose={() => setIsFilterModalOpen(false)}
          filters={{
            status: filterStatus,
            ownership: filterOwnership,
            manager: filterManager,
            frequency: filterFrequency,
            type: filterType,
            city: filterCity
          }}
          managerOptions={managerOptions}
          cityOptions={cityOptions}
          typeOptions={typeOptions}
          onReset={() => {
            handleResetFilters();
            setIsFilterModalOpen(false);
          }}
          onSave={(newFilters) => {
            setFilterStatus(newFilters.status);
            setFilterOwnership(newFilters.ownership);
            setFilterManager(newFilters.manager);
            setFilterFrequency(newFilters.frequency);
            setFilterType(newFilters.type);
            setFilterCity(newFilters.city);
            setIsFilterModalOpen(false);
          }}
        />
      )}
    </div>
  );
}

function PropertyFilterModal({
  isOpen,
  onClose,
  filters,
  managerOptions,
  cityOptions,
  typeOptions,
  onReset,
  onSave,
}: {
  isOpen: boolean;
  onClose: () => void;
  filters: {
    status: string;
    ownership: string;
    manager: string;
    frequency: string;
    type: string;
    city: string;
  };
  managerOptions: string[];
  cityOptions: string[];
  typeOptions: string[];
  onReset: () => void;
  onSave: (newFilters: {
    status: string;
    ownership: string;
    manager: string;
    frequency: string;
    type: string;
    city: string;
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
            <h3 className="text-lg font-bold text-on-surface">Filter Properties</h3>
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
          {/* Status */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Property Status</label>
            <select
              value={draft.status}
              onChange={(e) => setDraft({ ...draft, status: e.target.value })}
              className="w-full bg-surface-container-low border border-outline-variant rounded-xl p-2.5 text-xs font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="All">All Statuses</option>
              <option value={PropertyStatus.OCCUPIED}>Occupied</option>
              <option value={PropertyStatus.VACANT}>Vacant</option>
            </select>
          </div>

          {/* Ownership */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Ownership Type</label>
            <select
              value={draft.ownership}
              onChange={(e) => setDraft({ ...draft, ownership: e.target.value })}
              className="w-full bg-surface-container-low border border-outline-variant rounded-xl p-2.5 text-xs font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="All">All Ownership</option>
              <option value="solo">Solo</option>
              <option value="partnership">Partnership</option>
            </select>
          </div>

          {/* Rent Frequency */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Rent Frequency</label>
            <select
              value={draft.frequency}
              onChange={(e) => setDraft({ ...draft, frequency: e.target.value })}
              className="w-full bg-surface-container-low border border-outline-variant rounded-xl p-2.5 text-xs font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="All">All Frequencies</option>
              <option value="Monthly">Monthly</option>
              <option value="Quarterly">Quarterly</option>
              <option value="Semi-Annually">Semi-Annually</option>
              <option value="Annually">Annually</option>
            </select>
          </div>

          {/* Property Type */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Property Type</label>
            <select
              value={draft.type}
              onChange={(e) => setDraft({ ...draft, type: e.target.value })}
              className="w-full bg-surface-container-low border border-outline-variant rounded-xl p-2.5 text-xs font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="All">All Types</option>
              {typeOptions.map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          {/* City */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">City / Location</label>
            <select
              value={draft.city}
              onChange={(e) => setDraft({ ...draft, city: e.target.value })}
              className="w-full bg-surface-container-low border border-outline-variant rounded-xl p-2.5 text-xs font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="All">All Cities</option>
              {cityOptions.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Manager */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Property Manager</label>
            <select
              value={draft.manager}
              onChange={(e) => setDraft({ ...draft, manager: e.target.value })}
              className="w-full bg-surface-container-low border border-outline-variant rounded-xl p-2.5 text-xs font-bold text-on-surface outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="All">All Managers</option>
              {managerOptions.map(mgr => (
                <option key={mgr} value={mgr}>{mgr}</option>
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

function PropertyProfileModal({ property, onClose, currencySymbol, onPreviewDoc }: { property: Property; onClose: () => void; currencySymbol: string; onPreviewDoc: (doc: { label: string; url: string }) => void }) {
  const tenants = dataService.getTenants();
  const settings = dataService.getSettings();
  const linkedTenant = tenants.find(t => t.propertyId === property.id && t.status === 'Active');

  return (
    <div className="fixed inset-0 bg-on-surface/40 backdrop-blur-sm z-[150] flex items-center justify-center p-4">
      <div className="bg-surface-container-lowest w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in duration-200">
        {/* Header */}
        <div className="px-8 py-6 border-b border-outline-variant bg-surface-container-low flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold">Property Profile</h2>
            <p className="text-xs text-on-surface-variant font-bold uppercase tracking-wider mt-1">#{property.id}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-surface-dim rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="max-h-[70vh] overflow-y-auto p-8 space-y-6 custom-scrollbar">
          {/* Images Grid */}
          {property.images && property.images.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {property.images.map((img, idx) => (
                <div key={idx} className="aspect-video rounded-xl overflow-hidden border border-outline-variant shadow-sm bg-surface-container">
                  <img loading="lazy" decoding="async" src={img} alt={`View ${idx + 1}`} className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          )}

          {/* Primary Information */}
          <div className="grid grid-cols-2 gap-6 bg-surface-container-low/30 p-6 rounded-2xl border border-outline-variant">
            <div>
              <div className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Name</div>
              <div className="text-lg font-bold text-on-surface mt-1">{property.name}</div>
            </div>
            <div>
              <div className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Status</div>
              <div className="mt-1">
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                  property.status === 'Occupied' ? 'bg-primary/10 text-primary' : 'bg-outline-variant/30 text-on-surface-variant'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${property.status === 'Occupied' ? 'bg-primary' : 'bg-on-surface-variant'}`}></span>
                  {property.status}
                </span>
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Type</div>
              <div className="text-sm font-semibold text-on-surface mt-1">{property.type}</div>
            </div>
            <div>
              <div className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Rent</div>
              <div className="text-sm font-semibold text-on-surface mt-1">
                {currencySymbol}{property.rent.toLocaleString()}{
                  property.rentFrequency === 'Quarterly' ? '/quarter' :
                  property.rentFrequency === 'Semi-Annually' ? '/half-year' :
                  property.rentFrequency === 'Annually' ? '/annum' : '/month'
                }
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Ownership</div>
              <div className="mt-1">
                {property.ownershipType === 'partnership' ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-primary/10 text-primary">
                    Partnership {property.partnershipPercent ?? 50}%
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-surface-variant/60 text-on-surface-variant">
                    Solo Ownership
                  </span>
                )}
                {property.ownershipType === 'partnership' && property.partnerName && (
                  <div className="text-sm font-semibold text-on-surface mt-2">
                    Partner: <span className="text-primary">{property.partnerName}</span>
                  </div>
                )}
              </div>
            </div>
            <div className="col-span-2">
              <div className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Address / Location</div>
              <div className="text-sm font-semibold text-on-surface mt-1">{property.location}, {property.city}</div>
            </div>

            {/* Land Size fields */}
            {property.size && (
              <div className="col-span-2 border-t border-outline-variant/50 pt-4 mt-2">
                <div>
                  <div className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Size (Marla/Kanal)</div>
                  <div className="text-sm font-bold text-primary mt-1">{property.size}</div>
                </div>
              </div>
            )}

            {/* Notes field */}
            {property.notes && (
              <div className="col-span-2 border-t border-outline-variant/50 pt-4 mt-2">
                <div className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Property Notes</div>
                <div className="text-sm text-on-surface mt-1 whitespace-pre-wrap bg-surface-container/50 p-3 rounded-lg border border-outline-variant">{property.notes}</div>
              </div>
            )}
          </div>

          {/* Linked Tenant Card */}
          {property.status === 'Occupied' && linkedTenant && (
            <div className="bg-primary/5 p-6 rounded-2xl border border-primary/20 space-y-4">
              <div className="text-[10px] font-bold text-primary uppercase tracking-widest flex items-center gap-1.5">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                Current Tenant Information
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-[10px] font-bold text-on-surface-variant uppercase">Tenant Name</div>
                  <div className="text-sm font-bold text-on-surface mt-0.5">{linkedTenant.name}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-on-surface-variant uppercase">Phone(s)</div>
                  <div className="text-sm font-semibold text-on-surface mt-0.5">
                    {linkedTenant.phones && linkedTenant.phones.length > 0 ? linkedTenant.phones.join(', ') : 'N/A'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-on-surface-variant uppercase">CNIC / ID</div>
                  <div className="text-sm font-semibold text-on-surface mt-0.5">{linkedTenant.cnic || 'N/A'}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-on-surface-variant uppercase">Contract Term</div>
                  <div className="text-sm font-semibold text-on-surface mt-0.5">
                    {formatDate(linkedTenant.startDate, settings)} to {formatDate(linkedTenant.endDate, settings)}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Utility Credentials & Taxes */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-on-surface-variant uppercase tracking-widest">Utility connections & Taxes</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-surface-container rounded-xl border border-outline-variant">
                <div className="text-[10px] font-bold text-on-surface-variant uppercase">Electricity Ref #</div>
                <div className="text-xs font-semibold text-on-surface mt-1">{property.electricityBill || 'Not connected'}</div>
              </div>
              <div className="p-4 bg-surface-container rounded-xl border border-outline-variant">
                <div className="text-[10px] font-bold text-on-surface-variant uppercase">Gas Ref #</div>
                <div className="text-xs font-semibold text-on-surface mt-1">{property.gasBill || 'Not connected'}</div>
              </div>
              <div className="p-4 bg-surface-container rounded-xl border border-outline-variant">
                <div className="text-[10px] font-bold text-on-surface-variant uppercase">Internet Ref #</div>
                <div className="text-xs font-semibold text-on-surface mt-1">{property.internetBill || 'Not connected'}</div>
              </div>
              <div className="p-4 bg-surface-container rounded-xl border border-outline-variant">
                <div className="text-[10px] font-bold text-on-surface-variant uppercase">Water connection #</div>
                <div className="text-xs font-semibold text-on-surface mt-1">{property.waterBill || 'Not connected'}</div>
              </div>
              <div className="col-span-2 p-4 bg-surface-container rounded-xl border border-outline-variant">
                <div className="text-[10px] font-bold text-on-surface-variant uppercase">Tax Registration / Details</div>
                <div className="text-xs font-semibold text-on-surface mt-1">{property.tax || 'No tax records'}</div>
              </div>
            </div>
          </div>

          {/* Attached Documents */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-on-surface-variant uppercase tracking-widest">Attached Documents</h3>
            {!property.documents || property.documents.length === 0 ? (
              <div className="text-center py-6 px-4 bg-surface-container-low/30 rounded-xl border border-dashed border-outline-variant text-[10px] text-on-surface-variant uppercase font-bold">
                No title deeds or document files attached.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {property.documents.map((doc) => (
                  <div key={doc.id} className="flex items-center justify-between p-4 bg-surface-container rounded-xl border border-outline-variant group">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-surface-container-high border border-outline-variant flex-shrink-0 overflow-hidden flex items-center justify-center text-primary relative">
                        {doc.url ? (
                          doc.url.startsWith('data:image/') ? (
                            <img loading="lazy" decoding="async" src={doc.url} alt={doc.label} className="w-full h-full object-cover" />
                          ) : doc.url.includes('pdf') ? (
                            <div className="w-full h-full bg-rose-50 flex items-center justify-center text-rose-600">
                              <FileText size={18} />
                            </div>
                          ) : doc.url.includes('word') || doc.url.includes('msword') || doc.url.includes('officedocument') ? (
                            <div className="w-full h-full bg-blue-50 flex items-center justify-center text-blue-600">
                              <FileText size={18} />
                            </div>
                          ) : (
                            <div className="w-full h-full bg-surface-variant flex items-center justify-center text-on-surface-variant">
                              <FileText size={18} />
                            </div>
                          )
                        ) : (
                          <ImageIcon size={20} className="text-on-surface-variant/30" />
                        )}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-on-surface">{doc.label || 'Unnamed Document'}</div>
                        <div className="text-[10px] text-on-surface-variant font-bold uppercase mt-0.5">
                          {doc.url.startsWith('data:image/') || /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(doc.url)
                            ? 'Property Image'
                            : doc.url.includes('pdf') || doc.url.startsWith('data:application/pdf')
                            ? 'PDF Document'
                            : 'Title Deed Document'}
                        </div>
                      </div>
                    </div>
                    {doc.url && (() => {
                      const isImage = doc.url.startsWith('data:image/') || /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(doc.url);
                      const isPdf = doc.url.includes('pdf') || doc.url.startsWith('data:application/pdf');

                      const handleDirectDownload = () => {
                        let extension = '.pdf';
                        if (isImage) extension = '.png';
                        else if (doc.url.includes('doc')) extension = doc.url.includes('docx') ? '.docx' : '.doc';
                        else if (doc.url.includes('xls')) extension = '.xlsx';

                        const fileName = (doc.label || 'property_document').replace(/[^a-z0-9]/gi, '_').toLowerCase() + extension;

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
                          <div className="flex items-center gap-2">
                            <button 
                              type="button"
                              onClick={() => onPreviewDoc(doc)}
                              className="px-3.5 py-1.5 bg-primary text-on-primary hover:opacity-95 rounded-lg text-xs font-bold transition shadow-sm active:scale-95"
                            >
                              View
                            </button>
                            <button 
                              type="button"
                              onClick={handleDirectDownload}
                              className="px-3.5 py-1.5 bg-slate-800 text-white hover:bg-slate-700 rounded-lg text-xs font-bold transition shadow-sm active:scale-95"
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
                          className="px-4 py-2 bg-slate-800 text-white hover:bg-slate-700 rounded-lg text-xs font-bold transition shadow-sm active:scale-95"
                        >
                          Download
                        </button>
                      );
                    })()}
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
