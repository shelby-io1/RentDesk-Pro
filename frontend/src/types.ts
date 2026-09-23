export enum PropertyStatus {
  VACANT = 'Vacant',
  OCCUPIED = 'Occupied',
}

export enum RentStatus {
  PAID = 'Paid',
  PENDING = 'Pending',
  LATE = 'Late',
  PARTIAL = 'Partial',
  CARRIED_FORWARD = 'Carried Forward',
}

export type RentFrequency = 'Monthly' | 'Quarterly' | 'Semi-Annually' | 'Annually';

export type CropUnit = 'Mann' | 'KG' | 'Bags (Bori)' | 'Tons';

export interface CropRentSchedule {
  id: string;
  seasonName: string; // e.g. "First Season", "Second Season", "Custom Season"
  cropName: string;   // e.g. "Wheat", "Corn", "Rice", "Cotton", etc.
  ratePerKanal: number; // e.g. 2
  unit: CropUnit;     // "Mann"
  calculatedTotal: number; // e.g. 8 (for 4 Kanals)
  dueMonth?: string;  // e.g. "May", "November"
}

export interface PropertyDocument {
  id: string;
  label: string;
  url: string;
}

export interface Property {
  id: string;
  name: string;
  location: string;
  city: string;
  type: string;
  rent: number;
  rentFrequency?: RentFrequency;
  status: PropertyStatus;
  vacantSince?: string;
  images?: string[];
  electricityBill?: string;
  gasBill?: string;
  internetBill?: string;
  waterBill?: string;
  tax?: string;
  documents?: PropertyDocument[];
  marlas?: number;
  kanals?: number;
  size?: string;
  annualRent?: number;
  notes?: string;
  ownershipType?: 'solo' | 'partnership';
  partnershipPercent?: number;
  partnerName?: string;
  propertyManager?: string;
  rentMode?: 'cash' | 'crop' | 'hybrid';
  irrigationType?: 'irrigated' | 'non_irrigated';
  cropRents?: CropRentSchedule[];
}

export enum TenantStatus {
  ACTIVE = 'Active',
  HISTORY = 'History',
}

export interface TenantDocument {
  id: string;
  label: string;
  url: string;
}

export interface Tenant {
  id: string;
  name: string;
  phones: string[];
  phone?: string; // Legacy support
  cnic: string;
  propertyId: string;
  startDate: string;
  endDate: string;
  status: TenantStatus;
  photoUrl?: string;
  documents?: TenantDocument[];
  securityDeposit?: number;
  depositRefunded?: boolean;
  rentDeadlineDay?: number;
  notes?: string;
  advanceBalance?: number;
}

export interface Rent {
  id: string;
  propertyId: string;
  tenantId: string;
  month: string;
  rentFrequency?: RentFrequency;
  billingPeriod?: string;
  amount: number;
  baseRent: number;
  previousDues: number;
  amountPaid: number;
  paid: 'Yes' | 'No' | 'Partial';
  paymentDate?: string;
  paymentMethod?: string;
  paymentReceiver?: string;
  dueDate: string;
  status: RentStatus;
  balance?: number;
  advancePaid?: number;
  advanceCollected?: number;
  notes?: string;
  isCropRent?: boolean;
  cropName?: string;
  cropQuantityDue?: number;
  cropQuantityPaid?: number;
  cropUnit?: CropUnit;
  marketRatePerUnit?: number;
  settlementMode?: 'physical_grain' | 'cash_equivalent' | '';
}

export interface Expense {
  id: string;
  propertyId: string;
  amount: number;
  category: string;
  date: string;
  notes?: string;
}

export interface AppSettings {
  currency: string;
  alertSevenDays?: boolean;
  alertThirtyDays?: boolean;
  alertSixtyDays?: boolean;
  alertNinetyDays?: boolean;
  dateFormat?: 'DD/MM/YYYY' | 'MM/DD/YYYY';
  dashboardRange?: 'This Month' | '6 Months' | 'This Year' | 'All Time';
  sidebarCollapsed?: boolean;
  appStartMonth?: string;
}

export const CURRENCIES = [
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'PKR', symbol: 'Rs', name: 'Pakistani Rupee' },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
];
