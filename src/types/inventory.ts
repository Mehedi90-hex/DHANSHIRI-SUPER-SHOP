export type LanguageCode = 'en' | 'bn' | 'ar';

export type RackColor =
  | 'emerald'
  | 'blue'
  | 'amber'
  | 'rose'
  | 'violet'
  | 'teal'
  | 'indigo'
  | 'orange';

export interface Rack {
  id: string;
  code: string;
  name: string;
  nameBn?: string;
  nameAr?: string;
  location: string;
  capacity: number;
  color: RackColor;
  notes?: string;
  createdAt: string;
}

export interface Product {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  nameBn?: string;
  nameAr?: string;
  category: string;
  rackId: string;
  buyPrice: number;
  sellPrice: number;
  stockQuantity: number;
  lowStockThreshold: number;
  unit: string;
  batchNumber?: string;
  expiryDate?: string;
  supplier?: string;
  updatedAt: string;
}

export interface SaleRecord {
  id: string;
  invoiceNo: string;
  productId: string;
  productName: string;
  sku: string;
  rackName: string;
  quantity: number;
  unitPrice: number;
  buyPrice: number;
  discount: number;
  totalAmount: number;
  profit: number;
  paymentMethod: 'cash' | 'card' | 'mobile';
  customerName?: string;
  soldAt: string;
}

export interface CustomSaleRecord {
  id: string;
  referenceNo: string;
  title: string;
  saleType: 'wholesale' | 'custom_order' | 'adjustment';
  customerName: string;
  itemsSummary: string;
  quantity: number;
  grossAmount: number;
  discount: number;
  netAmount: number;
  notes?: string;
  soldAt: string;
}

export interface StockInRecord {
  id: string;
  referenceNo: string;
  productId: string;
  productName: string;
  sku: string;
  supplierName: string;
  quantityAdded: number;
  unitCost: number;
  totalCost: number;
  batchNumber?: string;
  expiryDate?: string;
  notes?: string;
  receivedAt: string;
}

export interface DamageLogRecord {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  rackName: string;
  quantity: number;
  reason: 'expired' | 'broken' | 'spoiled' | 'packaging' | 'other';
  unitCost: number;
  lossValue: number;
  notes?: string;
  loggedAt: string;
}

export type HistoryAction = 'create' | 'edit' | 'delete' | 'backup' | 'restore' | 'clear';

export type HistorySection =
  | 'overview'
  | 'products'
  | 'racks'
  | 'sales'
  | 'customSales'
  | 'stockIn'
  | 'damages'
  | 'reports'
  | 'system';

export interface HistoryRecord {
  id: string;
  section: HistorySection;
  action: HistoryAction;
  entityId?: string;
  entityName: string;
  details: string;
  actor: string;
  timestamp: string;
}

export interface StoreSnapshot {
  racks: Rack[];
  products: Product[];
  sales: SaleRecord[];
  customSales: CustomSaleRecord[];
  stockIns: StockInRecord[];
  damageLogs: DamageLogRecord[];
  historyLogs: HistoryRecord[];
}

export interface AuthState {
  isAuthenticated: boolean;
  username: string | null;
  role: 'manager' | 'guest';
}
