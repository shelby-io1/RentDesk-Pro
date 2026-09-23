import React from 'react';
import { Sidebar } from './components/Shell';
import { Dashboard } from './components/Dashboard';
import { Properties } from './components/Properties';
import { Tenants } from './components/Tenants';
import { RentManagement, Expenses } from './components/RentExpenses';
import { Reports } from './components/Reports';
import { Settings } from './components/Settings';
import { SplashScreen } from './components/SplashScreen';
import { AlertHost } from './components/ThemedAlert';
import { dataService } from './services/dataService';
import { downscaleImageFile } from './utils/imageUtils';
import { installSmoothWheelScroll } from './utils/smoothScroll';
import { Property, PropertyStatus, AppSettings, PropertyDocument, CropRentSchedule, CropUnit } from './types';
import { X, Camera, Trash2 as TrashIcon, Image as ImageIcon, Plus, FileText, Sprout, Coins, Droplets, CloudRain } from 'lucide-react';

export default function App() {
  const [isSplashComplete, setIsSplashComplete] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState('dashboard');
  const [isAddPropertyOpen, setIsAddPropertyOpen] = React.useState(false);
  const [editingProperty, setEditingProperty] = React.useState<Property | null>(null);
  const [editingTenantId, setEditingTenantId] = React.useState<string | null>(null);
  const [settings, setSettings] = React.useState<AppSettings>(dataService.getSettings());
  const [propertiesKey, setPropertiesKey] = React.useState(0);

  const sidebarCollapsed = settings.sidebarCollapsed || false;

  // Inertial wheel scrolling for the JavaFX WebView
  React.useEffect(() => installSmoothWheelScroll(), []);

  const handleSettingsChange = React.useCallback((newSettings: Partial<AppSettings>) => {
    const updated = { ...settings, ...newSettings };
    setSettings(updated);
    dataService.saveSettings(updated);
  }, [settings]);

  const toggleSidebar = React.useCallback(() => {
    handleSettingsChange({ sidebarCollapsed: !sidebarCollapsed });
  }, [handleSettingsChange, sidebarCollapsed]);

  const content = React.useMemo(() => {
    switch (activeTab) {
      case 'dashboard': return (
        <Dashboard 
          settings={settings}
          onAction={(action: string) => {
            switch(action) {
              case 'add-property': 
                setEditingProperty(null);
                setIsAddPropertyOpen(true);
                break;
              case 'add-tenant': 
                setActiveTab('tenants');
                break;
              case 'record-rent': 
                setActiveTab('rent');
                break;
              case 'view-properties':
                setActiveTab('properties');
                break;
              default:
                if (action.startsWith('renew-contract:')) {
                  const tenantId = action.split(':')[1];
                  setEditingTenantId(tenantId);
                  setActiveTab('tenants');
                } else {
                  setActiveTab(action);
                }
            }
          }} 
        />
      );
      case 'properties': return (
        <Properties 
          refreshKey={propertiesKey}
          onAdd={() => setIsAddPropertyOpen(true)} 
          onEdit={(p: Property) => {
            setEditingProperty(p);
            setIsAddPropertyOpen(true);
          }}
        />
      );
      case 'tenants': return <Tenants editingTenantId={editingTenantId} onEditingComplete={() => setEditingTenantId(null)} />;
      case 'rent': return <RentManagement />;
      case 'expenses': return <Expenses />;
      case 'reports': return <Reports />;
      case 'settings': return <Settings settings={settings} onSettingsChange={handleSettingsChange} />;
      default: return <Dashboard settings={settings} />;
    }
  }, [activeTab, settings, propertiesKey, editingTenantId]);

  if (!isSplashComplete) {
    return (
      <SplashScreen duration={5000} onFinish={() => setIsSplashComplete(true)} />
    );
  }

  return (
    <div className="min-h-screen bg-surface animate-app-in">
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        onAddProperty={() => {
          setEditingProperty(null);
          setIsAddPropertyOpen(true);
        }}
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleSidebar}
      />
      
      <main style={{ marginLeft: sidebarCollapsed ? 72 : 280, transition: 'margin-left 300ms cubic-bezier(0.4, 0, 0.2, 1)' }} className="h-screen overflow-y-auto p-6 pb-20 custom-scrollbar">
        <div className="max-w-[1440px] mx-auto">
          {content}
        </div>
      </main>

      {isAddPropertyOpen && (
        <AddPropertyModal
          property={editingProperty}
          onClose={() => {
            setIsAddPropertyOpen(false);
            setEditingProperty(null);
          }}
          onSave={() => {
            setIsAddPropertyOpen(false);
            setEditingProperty(null);
            setPropertiesKey(prev => prev + 1);
          }}
        />
      )}

      <AlertHost />
    </div>
  );
}

function AddPropertyModal({ property, onClose, onSave }: { property?: Property | null; onClose: () => void; onSave: () => void }) {
  const [images, setImages] = React.useState<string[]>(property?.images || []);
  const [documents, setDocuments] = React.useState<PropertyDocument[]>(property?.documents || []);
  const [formData, setFormData] = React.useState({
    name: property?.name || '',
    location: property?.location || '',
    city: property?.city || '',
    type: property?.type || 'Apartment',
    rent: property?.rent || 0,
    rentFrequency: property?.rentFrequency || 'Monthly',
    electricityBill: property?.electricityBill || '',
    gasBill: property?.gasBill || '',
    internetBill: property?.internetBill || '',
    waterBill: property?.waterBill || '',
    tax: property?.tax || '',
    marlas: property?.marlas,
    kanals: property?.kanals,
    size: property?.size || '',
    annualRent: property?.annualRent,
    notes: property?.notes || '',
    ownershipType: property?.ownershipType || 'solo',
    partnershipPercent: property?.partnershipPercent ?? 50,
    partnerName: property?.partnerName || '',
    propertyManager: property?.propertyManager || '',
    rentMode: property?.rentMode || (property?.type === 'Agricultural Land' ? 'crop' : 'cash'),
    irrigationType: property?.irrigationType || 'irrigated',
  });

  const getDefaultCropSchedules = (irrigation: 'irrigated' | 'non_irrigated', kanalsCount: number): CropRentSchedule[] => {
    const k = kanalsCount > 0 ? kanalsCount : (property?.kanals || 4);
    if (irrigation === 'non_irrigated') {
      return [
        {
          id: 'crop-1',
          seasonName: 'Annual Season',
          cropName: 'Wheat',
          ratePerKanal: 2,
          unit: 'Mann',
          calculatedTotal: 2 * k,
          dueMonth: 'May'
        }
      ];
    }
    return [
      {
        id: 'crop-1',
        seasonName: 'First Season',
        cropName: 'Wheat',
        ratePerKanal: 2,
        unit: 'Mann',
        calculatedTotal: 2 * k,
        dueMonth: 'May'
      },
      {
        id: 'crop-2',
        seasonName: 'Second Season',
        cropName: 'Corn',
        ratePerKanal: 1,
        unit: 'Mann',
        calculatedTotal: 1 * k,
        dueMonth: 'November'
      }
    ];
  };

  const [cropSchedules, setCropSchedules] = React.useState<CropRentSchedule[]>(() => {
    if (property?.cropRents && property.cropRents.length > 0) {
      return property.cropRents;
    }
    const initialIrrigation = property?.irrigationType || 'irrigated';
    return getDefaultCropSchedules(initialIrrigation, property?.kanals || 4);
  });

  const updateCropSchedule = (id: string, field: keyof CropRentSchedule, value: any) => {
    setCropSchedules((prev) => prev.map(s => {
      if (s.id !== id) return s;
      const updated = { ...s, [field]: value };
      const kanals = formData.kanals && formData.kanals > 0 ? formData.kanals : 1;
      if (field === 'ratePerKanal') {
        updated.calculatedTotal = Number(value) * kanals;
      }
      return updated;
    }));
  };

  const addCropSchedule = () => {
    const kanals = formData.kanals && formData.kanals > 0 ? formData.kanals : 1;
    const newSchedule: CropRentSchedule = {
      id: 'crop-' + Date.now(),
      seasonName: 'Custom Harvest Season',
      cropName: 'Rice',
      ratePerKanal: 1,
      unit: 'Mann',
      calculatedTotal: 1 * kanals,
      dueMonth: 'October'
    };
    setCropSchedules(prev => [...prev, newSchedule]);
  };

  const removeCropSchedule = (id: string) => {
    setCropSchedules(prev => prev.filter(s => s.id !== id));
  };

  const photoInputRef = React.useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (file) {
      try {
        // Downscale before storing so base64 payloads stay small
        const dataUrl = await downscaleImageFile(file);
        setImages((prev) => [...prev, dataUrl]);
      } catch {
        /* ignore unreadable files */
      }
    }
    if (input) input.value = '';
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const addDocument = () => {
    const newDoc: PropertyDocument = {
      id: 'doc-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9),
      label: '',
      url: ''
    };
    setDocuments((prev) => [...prev, newDoc]);
  };

  const removeDocument = (id: string) => {
    setDocuments((prev) => prev.filter(d => d.id !== id));
  };

  const updateDocument = (id: string, field: keyof PropertyDocument, value: string) => {
    setDocuments((prev) => prev.map(d => d.id === id ? { ...d, [field]: value } : d));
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
    if (e.target) e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const kanalsCount = formData.kanals && formData.kanals > 0 ? formData.kanals : 1;
    const computedCropSchedules = cropSchedules.map(s => ({
      ...s,
      calculatedTotal: Number(s.ratePerKanal || 0) * kanalsCount
    }));

    const payload = {
      ...formData,
      images,
      documents,
      cropRents: computedCropSchedules,
    };
    if (property) {
      dataService.updateProperty(property.id, payload as any);
    } else {
      dataService.addProperty(payload as any);
    }
    onSave();
  };

  return (
    <div className="fixed inset-0 bg-on-surface/50 z-[100] flex items-center justify-center p-4">
      <div className="bg-surface-container-lowest w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in fade-in duration-200">
        <div className="p-6 border-b border-outline-variant flex justify-between items-center bg-surface-container-low">
          <div>
            <h3 className="text-xl">{property ? 'Edit Property' : 'Add New Property'}</h3>
            <p className="text-xs text-on-surface-variant font-bold uppercase tracking-wider mt-1">
              {property ? `Editing ${property.name}` : 'Register a new unit to your portfolio'}
            </p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-surface-variant rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="custom-scrollbar overflow-auto max-h-[80vh]">
          <div className="p-8 space-y-8">
            {/* Property Images at the Top (Phone Book Style) */}
            <div className="flex flex-col items-center gap-6 pb-8 border-b border-outline-variant bg-surface-container-low/30 -mx-8 -mt-8 pt-8 px-8">
              <div className="relative group">
                <div className="w-32 h-32 rounded-2xl overflow-hidden border-2 border-primary shadow-xl bg-surface-container-high flex items-center justify-center relative">
                  {images && images.length > 0 ? (
                    <img src={images[0]} alt="Primary" className="w-full h-full object-cover" />
                  ) : (
                    <ImageIcon size={48} className="text-on-surface-variant/30" />
                  )}
                </div>
                <button 
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="absolute -bottom-2 -right-2 p-3 bg-primary text-on-primary rounded-xl shadow-lg hover:scale-110 transition active:scale-95"
                >
                  <Camera size={20} />
                </button>
                <input 
                  type="file" 
                  ref={photoInputRef} 
                  className="hidden" 
                  accept="image/*" 
                  onChange={handleFileUpload} 
                />
              </div>
              <div className="text-center">
                <h4 className="text-sm font-bold uppercase tracking-widest text-on-surface">Property Display Photos</h4>
                <p className="text-[10px] text-on-surface-variant font-bold uppercase mt-1">Upload primary image and additional views</p>
              </div>

              {images && images.length > 1 && (
                <div className="w-full grid grid-cols-5 gap-3 mt-2">
                  {images.slice(1).map((url, idx) => (
                    <div key={idx + 1} className="relative group aspect-square rounded-lg overflow-hidden border border-outline-variant bg-surface-container-low shadow-sm">
                      <img loading="lazy" decoding="async" src={url} alt={`Property ${idx + 1}`} className="w-full h-full object-cover" />
                      <button 
                        type="button"
                        onClick={() => removeImage(idx + 1)}
                        className="absolute inset-0 bg-error/80 text-on-error flex items-center justify-center opacity-0 group-hover:opacity-100 transition scale-90 group-hover:scale-100"
                      >
                        <TrashIcon size={14} />
                      </button>
                    </div>
                  ))}
                  {images.length < 10 && (
                    <button 
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="aspect-square rounded-lg border border-dashed border-outline-variant flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high transition-colors"
                    >
                      <Plus size={16} />
                    </button>
                  )}
                </div>
              )}
              {images && images.length === 1 && (
                <button 
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="mt-2 text-xs font-bold text-primary flex items-center gap-1.5 px-3 py-1.5 hover:bg-primary/5 rounded-lg transition-colors border border-primary/20"
                >
                  <Plus size={12} /> Add More Images
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-bold text-on-surface uppercase tracking-wider">Property Name</label>
                <input 
                  required
                  type="text" 
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full border border-outline-variant rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition text-sm" 
                  placeholder="e.g. Sunset Heights" 
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-on-surface uppercase tracking-wider">City</label>
                <input 
                  required
                  type="text" 
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  className="w-full border border-outline-variant rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition text-sm" 
                  placeholder="e.g. New York" 
                />
              </div>
            </div>

            <div className="space-y-4 border-l-4 border-primary pl-4 py-2 bg-surface-container-low/20 rounded-r-lg">
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-on-surface uppercase tracking-wider">Ownership</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, ownershipType: 'solo' })}
                      className={`px-4 py-2.5 rounded-lg text-sm font-bold border transition ${
                        formData.ownershipType === 'solo'
                          ? 'border-primary bg-primary text-on-primary shadow-sm'
                          : 'border-outline-variant bg-transparent text-on-surface-variant hover:bg-surface-container-high'
                      }`}
                    >
                      Solo Ownership
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, ownershipType: 'partnership' })}
                      className={`px-4 py-2.5 rounded-lg text-sm font-bold border transition ${
                        formData.ownershipType === 'partnership'
                          ? 'border-primary bg-primary text-on-primary shadow-sm'
                          : 'border-outline-variant bg-transparent text-on-surface-variant hover:bg-surface-container-high'
                      }`}
                    >
                      Partnership
                    </button>
                  </div>
                </div>

                {formData.ownershipType === 'partnership' && (
                  <div className="space-y-3">
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-on-surface uppercase tracking-wider">Partner Name</label>
                      <input 
                        type="text" 
                        value={formData.partnerName}
                        onChange={(e) => setFormData({ ...formData, partnerName: e.target.value })}
                        className="w-full border border-outline-variant rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition text-sm bg-surface-container-lowest" 
                        placeholder="e.g. Ahmed Khan" 
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-on-surface uppercase tracking-wider">Partnership Share %</label>
                      <div className="flex items-center gap-3">
                        <input 
                          required
                          type="number" 
                          min={1}
                          max={100}
                          value={formData.partnershipPercent}
                          onChange={(e) => setFormData({ ...formData, partnershipPercent: Math.min(100, Math.max(1, Number(e.target.value))) })}
                          className="w-full border border-outline-variant rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition text-sm bg-surface-container-lowest" 
                          placeholder="50" 
                        />
                        <span className="text-lg font-bold text-primary">%</span>
                      </div>
                      <p className="text-[10px] text-on-surface-variant font-bold uppercase tracking-wider mt-1">
                        Your ownership share of this property
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            {formData.type === 'Agricultural Land' && (
              <div className="p-4 rounded-xl border border-outline-variant bg-surface-container-low/40 space-y-3 w-full overflow-hidden">
                <label className="text-xs font-bold text-on-surface uppercase tracking-wider block">
                  Land Category & Irrigation Type
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                  <button
                    type="button"
                    onClick={() => {
                      setFormData({
                        ...formData,
                        irrigationType: 'irrigated',
                        rentFrequency: 'Semi-Annually'
                      });
                      setCropSchedules(getDefaultCropSchedules('irrigated', formData.kanals || 4));
                    }}
                    className={`p-3 rounded-xl border text-left transition flex items-center gap-3 w-full min-w-0 ${
                      formData.irrigationType === 'irrigated'
                        ? 'border-primary bg-primary text-on-primary shadow-sm'
                        : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-high'
                    }`}
                  >
                    <div className={`p-2 rounded-lg shrink-0 ${formData.irrigationType === 'irrigated' ? 'bg-white/20 text-white' : 'bg-primary/10 text-primary'}`}>
                      <Droplets size={18} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="block text-xs font-extrabold truncate">Irrigated Land</span>
                      <span className="block text-[10px] opacity-80 font-medium truncate">2 Seasons (Semi-Annually)</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setFormData({
                        ...formData,
                        irrigationType: 'non_irrigated',
                        rentFrequency: 'Annually'
                      });
                      setCropSchedules(getDefaultCropSchedules('non_irrigated', formData.kanals || 4));
                    }}
                    className={`p-3 rounded-xl border text-left transition flex items-center gap-3 w-full min-w-0 ${
                      formData.irrigationType === 'non_irrigated'
                        ? 'border-primary bg-primary text-on-primary shadow-sm'
                        : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-high'
                    }`}
                  >
                    <div className={`p-2 rounded-lg shrink-0 ${formData.irrigationType === 'non_irrigated' ? 'bg-white/20 text-white' : 'bg-primary/10 text-primary'}`}>
                      <CloudRain size={18} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="block text-xs font-extrabold truncate">Non-Irrigated Land</span>
                      <span className="block text-[10px] opacity-80 font-medium truncate">1 Season (Annually)</span>
                    </div>
                  </button>
                </div>
              </div>
            )}

            <div className={`grid ${formData.type === 'Agricultural Land' ? 'grid-cols-3' : 'grid-cols-2'} gap-4`}>
              <div className="space-y-2">
                <label className="text-sm font-bold text-on-surface uppercase tracking-wider">Type</label>
                <select 
                  className="w-full border border-outline-variant rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition text-sm bg-transparent"
                  value={formData.type}
                  onChange={(e) => {
                    const newType = e.target.value;
                    const isAgri = newType === 'Agricultural Land';
                    const isIrrigated = formData.irrigationType === 'irrigated';
                    setFormData({
                      ...formData,
                      type: newType,
                      rentMode: isAgri ? formData.rentMode || 'crop' : 'cash',
                      rentFrequency: isAgri ? (isIrrigated ? 'Semi-Annually' : 'Annually') : formData.rentFrequency
                    });
                  }}
                >
                  <option>Apartment</option>
                  <option>House</option>
                  <option>Shop</option>
                  <option>Office</option>
                  <option>Plot</option>
                  <option>Agricultural Land</option>
                  <option>Terrace</option>
                </select>
              </div>

              {formData.type === 'Agricultural Land' && (
                <div className="space-y-2">
                  <label className="text-sm font-bold text-on-surface uppercase tracking-wider">Rent Mode</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, rentMode: 'cash' })}
                      className={`px-3 py-2 rounded-lg text-xs font-bold border transition flex items-center justify-center gap-1.5 ${
                        formData.rentMode === 'cash'
                          ? 'border-primary bg-primary text-on-primary shadow-sm'
                          : 'border-outline-variant bg-transparent text-on-surface-variant hover:bg-surface-container-high'
                      }`}
                    >
                      <Coins size={14} /> Cash
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, rentMode: 'crop' })}
                      className={`px-3 py-2 rounded-lg text-xs font-bold border transition flex items-center justify-center gap-1.5 ${
                        formData.rentMode === 'crop'
                          ? 'border-primary bg-primary text-on-primary shadow-sm'
                          : 'border-outline-variant bg-transparent text-on-surface-variant hover:bg-surface-container-high'
                      }`}
                    >
                      <Sprout size={14} /> Crop
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <label className="text-sm font-bold text-on-surface uppercase tracking-wider">Rent Frequency</label>
                <select 
                  className="w-full border border-outline-variant rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition text-sm bg-transparent font-medium"
                  value={formData.rentFrequency}
                  onChange={(e) => setFormData({ ...formData, rentFrequency: e.target.value as any })}
                >
                  <option value="Monthly">Monthly</option>
                  <option value="Quarterly">Quarterly</option>
                  <option value="Semi-Annually">Semi-Annually</option>
                  <option value="Annually">Annually</option>
                </select>
              </div>
            </div>

            {formData.rentMode === 'cash' ? (
              <div className="space-y-2">
                <label className="text-sm font-bold text-on-surface uppercase tracking-wider">
                  {formData.rentFrequency === 'Quarterly' ? 'Quarterly Rent' :
                   formData.rentFrequency === 'Semi-Annually' ? 'Semi-Annual Rent' :
                   formData.rentFrequency === 'Annually' ? 'Annual Rent (Per Annum)' : 'Monthly Rent'}
                </label>
                <input 
                  required
                  type="number" 
                  value={formData.rent}
                  onChange={(e) => setFormData({ ...formData, rent: Number(e.target.value) })}
                  className="w-full border border-outline-variant rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition text-sm bg-surface-container-lowest text-on-surface" 
                  placeholder="0.00" 
                />
              </div>
            ) : null}

            {(formData.type === 'Plot' || formData.type === 'Agricultural Land') && (
              <div className="p-4 rounded-xl border border-outline-variant bg-surface-container-low/40 space-y-3 w-full overflow-hidden">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-on-surface uppercase tracking-wider">Land Area (Kanals)</label>
                    <input 
                      type="number" 
                      min={0.1}
                      step={0.1}
                      value={formData.kanals || ''}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setFormData({ ...formData, kanals: val });
                        // Recalculate crop schedule totals live
                        setCropSchedules(prev => prev.map(s => ({
                          ...s,
                          calculatedTotal: Number(s.ratePerKanal || 0) * (val > 0 ? val : 1)
                        })));
                      }}
                      className="w-full border border-outline-variant rounded-lg px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition bg-surface-container-lowest text-on-surface font-medium" 
                      placeholder="e.g. 4" 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-on-surface uppercase tracking-wider">Marlas (Optional)</label>
                    <input 
                      type="number" 
                      min={0}
                      max={19}
                      value={formData.marlas || ''}
                      onChange={(e) => setFormData({ ...formData, marlas: Number(e.target.value) })}
                      className="w-full border border-outline-variant rounded-lg px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition bg-surface-container-lowest text-on-surface font-medium" 
                      placeholder="e.g. 10" 
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 🌾 CROP RENT SCHEDULE BUILDER */}
            {formData.rentMode === 'crop' && (
              <div className="p-5 bg-surface-container-low/40 rounded-2xl border border-outline-variant space-y-4 w-full overflow-hidden">
                <div className="flex justify-between items-center pb-3 border-b border-outline-variant">
                  <div>
                    <h4 className="text-sm font-bold text-on-surface uppercase tracking-wider flex items-center gap-2">
                      <Sprout size={18} className="text-primary" /> Seasonal Crop Rent Schedules
                    </h4>
                    <p className="text-[10px] text-on-surface-variant font-medium uppercase tracking-wider mt-0.5">
                      Rent calculated per Kanal based on crop seasons
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addCropSchedule}
                    className="text-xs font-bold text-primary flex items-center gap-1 px-3 py-1.5 bg-primary/10 hover:bg-primary/20 rounded-lg transition border border-primary/20"
                  >
                    <Plus size={14} /> Add Crop Season
                  </button>
                </div>

                <div className="space-y-4">
                  {cropSchedules.map((schedule, idx) => {
                    const currentKanals = formData.kanals && formData.kanals > 0 ? formData.kanals : 1;
                    const calculatedYield = (schedule.ratePerKanal || 0) * currentKanals;

                    return (
                      <div key={schedule.id} className="p-4 bg-surface-container-lowest rounded-xl border border-emerald-600/20 shadow-sm space-y-3 relative">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-md">
                            Season {idx + 1}: {schedule.seasonName}
                          </span>
                          {cropSchedules.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeCropSchedule(schedule.id)}
                              className="text-error hover:bg-error/10 p-1.5 rounded-lg transition"
                              title="Remove Crop Season"
                            >
                              <TrashIcon size={16} />
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-4 gap-3">
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold uppercase text-on-surface-variant">Season Label</label>
                            <input 
                              type="text"
                              value={schedule.seasonName}
                              onChange={(e) => updateCropSchedule(schedule.id, 'seasonName', e.target.value)}
                              className="w-full border border-outline-variant rounded-lg px-2.5 py-1.5 text-xs font-medium outline-none focus:border-emerald-600"
                              placeholder="e.g. First Season"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[10px] font-bold uppercase text-on-surface-variant">Crop Type</label>
                            <select
                              value={schedule.cropName}
                              onChange={(e) => updateCropSchedule(schedule.id, 'cropName', e.target.value)}
                              className="w-full border border-outline-variant rounded-lg px-2 py-1.5 text-xs font-bold outline-none focus:border-emerald-600 bg-transparent"
                            >
                              <option value="Wheat">🌾 Wheat (Gandum)</option>
                              <option value="Corn">🌽 Corn (Makai)</option>
                              <option value="Rice">🍚 Rice (Paddy/Chawal)</option>
                              <option value="Cotton">☁️ Cotton (Kapas)</option>
                              <option value="Sugarcane">🎋 Sugarcane (Ganna)</option>
                              <option value="Custom">✨ Custom Crop</option>
                            </select>
                          </div>

                          <div className="space-y-1">
                            <label className="text-[10px] font-bold uppercase text-on-surface-variant">Rate per Kanal</label>
                            <input 
                              type="number"
                              min={0.1}
                              step={0.1}
                              value={schedule.ratePerKanal}
                              onChange={(e) => updateCropSchedule(schedule.id, 'ratePerKanal', Number(e.target.value))}
                              className="w-full border border-outline-variant rounded-lg px-2.5 py-1.5 text-xs font-bold outline-none focus:border-emerald-600"
                              placeholder="2"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[10px] font-bold uppercase text-on-surface-variant">Unit</label>
                            <select
                              value={schedule.unit}
                              onChange={(e) => updateCropSchedule(schedule.id, 'unit', e.target.value as CropUnit)}
                              className="w-full border border-outline-variant rounded-lg px-2 py-1.5 text-xs font-bold outline-none focus:border-emerald-600 bg-transparent"
                            >
                              <option value="Mann">Mann (~40kg)</option>
                              <option value="KG">KG</option>
                              <option value="Bags (Bori)">Bags (Bori)</option>
                              <option value="Tons">Tons</option>
                            </select>
                          </div>
                        </div>

                        <div className="p-2.5 bg-emerald-500/10 rounded-lg border border-emerald-500/20 flex justify-between items-center">
                          <span className="text-xs font-medium text-emerald-900 dark:text-emerald-200">
                            Calculated Total Yield ({currentKanals} Kanals × {schedule.ratePerKanal} {schedule.unit}/Kanal):
                          </span>
                          <span className="text-sm font-black font-mono text-emerald-700 dark:text-emerald-300">
                            {calculatedYield} {schedule.unit} {schedule.cropName}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-bold text-on-surface uppercase tracking-wider">Address / Location</label>
                <input 
                  required
                  type="text" 
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full border border-outline-variant rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition text-sm" 
                  placeholder="e.g. 123 Sky Way" 
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-on-surface uppercase tracking-wider">Property Manager <span className="text-xs text-on-surface-variant font-normal">(Optional)</span></label>
                <input 
                  type="text" 
                  value={formData.propertyManager}
                  onChange={(e) => setFormData({ ...formData, propertyManager: e.target.value })}
                  className="w-full border border-outline-variant rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition text-sm" 
                  placeholder="e.g. Manager Name / Agency" 
                />
              </div>
            </div>

            <div className="pt-4 border-t border-outline-variant">
              <h4 className="text-xs font-bold text-primary uppercase tracking-widest mb-4">Optional Bill Details</h4>
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-on-surface-variant">Electricity Ref #</label>
                  <input 
                    type="text" 
                    value={formData.electricityBill}
                    onChange={(e) => setFormData({ ...formData, electricityBill: e.target.value })}
                    className="w-full border border-outline-variant rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition" 
                    placeholder="Reference Number" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-on-surface-variant">Gas Ref #</label>
                  <input 
                    type="text" 
                    value={formData.gasBill}
                    onChange={(e) => setFormData({ ...formData, gasBill: e.target.value })}
                    className="w-full border border-outline-variant rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition" 
                    placeholder="Account Number" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-on-surface-variant">Internet Ref #</label>
                  <input 
                    type="text" 
                    value={formData.internetBill}
                    onChange={(e) => setFormData({ ...formData, internetBill: e.target.value })}
                    className="w-full border border-outline-variant rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition" 
                    placeholder="Subscriber ID" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-on-surface-variant">Water Connection #</label>
                  <input 
                    type="text" 
                    value={formData.waterBill}
                    onChange={(e) => setFormData({ ...formData, waterBill: e.target.value })}
                    className="w-full border border-outline-variant rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition" 
                    placeholder="Connection Number" 
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-outline-variant">
              <h4 className="text-xs font-bold text-primary uppercase tracking-widest mb-4">Tax Information</h4>
              <div className="space-y-2">
                <label className="text-sm font-medium text-on-surface-variant">Property Tax ID / Details</label>
                <input 
                  type="text" 
                  value={formData.tax}
                  onChange={(e) => setFormData({ ...formData, tax: e.target.value })}
                  className="w-full border border-outline-variant rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition" 
                  placeholder="Tax ID or descriptive details" 
                />
              </div>
            </div>

            <div className="pt-4 border-t border-outline-variant">
              <h4 className="text-xs font-bold text-primary uppercase tracking-widest mb-4">Property Notes (Optional)</h4>
              <div className="space-y-2">
                <textarea 
                  rows={3}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full border border-outline-variant rounded-lg px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition custom-scrollbar bg-surface-container-lowest" 
                  placeholder="Add any extra notes, key details, maintenance instructions, etc." 
                />
              </div>
            </div>

            {/* Property Documents Section */}
            <div className="space-y-4 pt-4 border-t border-outline-variant">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-bold uppercase text-on-surface-variant tracking-wider flex items-center gap-2">
                  <FileText size={16} /> Property Documents & Title Deeds
                </h3>
                <button 
                  type="button" 
                  onClick={addDocument}
                  className="text-xs font-bold text-primary flex items-center gap-1.5 px-3 py-1.5 hover:bg-primary/5 rounded-lg transition-colors border border-primary/20"
                >
                  <Plus size={14} /> Add Document
                </button>
              </div>

              {!documents || documents.length === 0 ? (
                <div className="text-center py-6 px-4 bg-surface-container-low/30 rounded-xl border border-dashed border-outline-variant text-[10px] text-on-surface-variant uppercase font-bold">
                  No documents attached. You can add Property Registry, Title Deeds, Agreements, etc.
                </div>
              ) : (
                 <div className="grid grid-cols-1 gap-5">
                  {documents.map((doc, idx) => (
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
                              htmlFor={`property-doc-input-${doc.id}`}
                              className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white cursor-pointer gap-1"
                            >
                              <Camera size={18} />
                              <span className="text-[9px] font-bold uppercase">Replace</span>
                            </label>
                          </>
                        ) : (
                          <label 
                            htmlFor={`property-doc-input-${doc.id}`}
                            className="w-full h-full flex flex-col items-center justify-center gap-1.5 cursor-pointer text-on-surface-variant/40 hover:text-primary hover:bg-primary/5 transition"
                          >
                            <Camera size={22} />
                            <span className="text-[9px] font-bold uppercase tracking-wider">Upload</span>
                          </label>
                        )}
                        <input 
                          type="file" 
                          id={`property-doc-input-${doc.id}`}
                          className="hidden" 
                          accept="*/*" 
                          onChange={(e) => handleDocFileUpload(doc.id, e)} 
                        />
                      </div>
                      <div className="flex-grow space-y-3">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase text-on-surface-variant tracking-wider">Document Name / Label</label>
                          <input 
                            placeholder="e.g. Property Registry, Title Deed" 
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
                        <TrashIcon size={18} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          
          <div className="p-6 bg-surface-container-low border-t border-outline-variant flex gap-3 justify-end sticky bottom-0">
            <button type="button" onClick={onClose} className="px-6 py-2.5 border border-outline-variant rounded-lg font-bold text-sm hover:bg-surface-variant transition">Cancel</button>
            <button type="submit" className="px-6 py-2.5 bg-primary text-on-primary rounded-lg font-bold text-sm hover:opacity-90 shadow-md transition active:scale-95">Save Property</button>
          </div>
        </form>
      </div>
    </div>
  );
}
