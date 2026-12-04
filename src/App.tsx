import {
  BarChart3,
  Boxes,
  CheckCircle2,
  ClipboardList,
  Database,
  Edit3,
  History,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  Lock,
  LogOut,
  Menu,
  Moon,
  PackagePlus,
  Plus,
  Printer,
  QrCode,
  Search,
  ShoppingBag,
  Sparkles,
  Sun,
  TableProperties,
  Trash2,
  TriangleAlert,
  Truck,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { BarcodeScannerModal } from './components/BarcodeScannerModal';
import { IslamicEmblem } from './components/IslamicEmblem';
import {
  BackupDataModal,
  ConfirmDeleteModal,
  CustomSaleFormModal,
  DamageFormModal,
  LoginModal,
  ProductFormModal,
  RackFormModal,
  SaleFormModal,
  StockInFormModal,
} from './components/ManagerModals';
import { PrintableSection, PrintSectionModal } from './components/PrintSectionModal';
import { getLocalizedName, TRANSLATIONS } from './i18n/translations';
import type {
  AuthState,
  CustomSaleRecord,
  DamageLogRecord,
  HistoryRecord,
  LanguageCode,
  Product,
  Rack,
  SaleRecord,
  StockInRecord,
  StoreSnapshot,
} from './types/inventory';
import {
  formatCurrency,
  formatDateTime,
  getProductStockStatus,
  isTodayIso,
  RACK_CARD_PALETTE,
} from './utils/themeColors';

type ActiveSection = PrintableSection;

const TOKEN_KEY = 'dhanshiri_manager_token';
const THEME_KEY = 'dhanshiri_theme';
const LANG_KEY = 'dhanshiri_lang';

const EMPTY_STORE: StoreSnapshot = {
  racks: [],
  products: [],
  sales: [],
  customSales: [],
  stockIns: [],
  damageLogs: [],
  historyLogs: [],
};

const EMPTY_SECTION_QUERIES: Record<ActiveSection, string> = {
  overview: '',
  products: '',
  racks: '',
  sales: '',
  customSales: '',
  stockIn: '',
  damages: '',
  reports: '',
};

export default function App() {
  const [store, setStore] = useState<StoreSnapshot>(EMPTY_STORE);
  const [auth, setAuth] = useState<AuthState>({
    isAuthenticated: false,
    username: null,
    role: 'guest',
  });
  const [loading, setLoading] = useState(true);

  const [lang, setLang] = useState<LanguageCode>(() => {
    const saved = localStorage.getItem(LANG_KEY);
    return saved === 'bn' || saved === 'ar' ? saved : 'en';
  });
  const [dark, setDark] = useState<boolean>(() => {
    return localStorage.getItem(THEME_KEY) === 'dark';
  });

  const [activeSection, setActiveSection] = useState<ActiveSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Filters & Section Search / History
  const [selectedRackId, setSelectedRackId] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [productViewMode, setProductViewMode] = useState<'cards' | 'table'>('cards');
  const [globalQuery, setGlobalQuery] = useState('');
  const [sectionQueries, setSectionQueries] = useState<Record<ActiveSection, string>>(
    EMPTY_SECTION_QUERIES
  );
  const [historyOpenSection, setHistoryOpenSection] = useState<ActiveSection | null>(null);
  const [searchFocused, setSearchFocused] = useState(false);

  // Modals
  const [printSection, setPrintSection] = useState<PrintableSection | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [backupModalOpen, setBackupModalOpen] = useState(false);

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [prefillBarcode, setPrefillBarcode] = useState<string | undefined>(undefined);

  const [rackModalOpen, setRackModalOpen] = useState(false);
  const [editingRack, setEditingRack] = useState<Rack | null>(null);

  const [saleModalOpen, setSaleModalOpen] = useState(false);
  const [editingSale, setEditingSale] = useState<SaleRecord | null>(null);
  const [preselectedProduct, setPreselectedProduct] = useState<Product | null>(null);

  const [customSaleModalOpen, setCustomSaleModalOpen] = useState(false);
  const [editingCustomSale, setEditingCustomSale] = useState<CustomSaleRecord | null>(null);

  const [stockInModalOpen, setStockInModalOpen] = useState(false);
  const [editingStockIn, setEditingStockIn] = useState<StockInRecord | null>(null);

  const [damageModalOpen, setDamageModalOpen] = useState(false);
  const [editingDamage, setEditingDamage] = useState<DamageLogRecord | null>(null);

  const [confirmDelete, setConfirmDelete] = useState<{
    label: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [pendingProtectedAction, setPendingProtectedAction] = useState<(() => void) | null>(null);

  const t = TRANSLATIONS[lang];

  // Sync dark mode and RTL/language attributes on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (dark) root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
  }, [dark]);

  useEffect(() => {
    const root = document.documentElement;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    root.lang = lang;
    localStorage.setItem(LANG_KEY, lang);
  }, [lang]);

  const authHeaders = useCallback((): HeadersInit => {
    const token = sessionStorage.getItem(TOKEN_KEY);
    return token
      ? { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }
      : { 'Content-Type': 'application/json' };
  }, []);

  const loadBootstrap = useCallback(async () => {
    try {
      const token = sessionStorage.getItem(TOKEN_KEY);
      const res = await fetch('/api/bootstrap', {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (res.ok) {
        const data = (await res.json()) as { store: StoreSnapshot; auth: AuthState };
        setStore(data.store);
        setAuth(data.auth);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  // Require manager auth helper
  const runProtected = (action: () => void) => {
    if (auth.isAuthenticated) {
      action();
    } else {
      setPendingProtectedAction(() => action);
      setLoginOpen(true);
    }
  };

  const handleLogin = async (username: string, password: string): Promise<string | null> => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = (await res.json()) as { token?: string; auth?: AuthState; error?: string };
    if (!res.ok || !data.token || !data.auth) {
      return data.error || t.auth.invalidError;
    }
    sessionStorage.setItem(TOKEN_KEY, data.token);
    setAuth(data.auth);
    if (pendingProtectedAction) {
      const fn = pendingProtectedAction;
      setPendingProtectedAction(null);
      setTimeout(fn, 60);
    }
    return null;
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    sessionStorage.removeItem(TOKEN_KEY);
    setAuth({ isAuthenticated: false, username: null, role: 'guest' });
  };

  // CRUD API handlers
  const handleSaveProduct = async (
    payload: Partial<Product>,
    existingId?: string
  ): Promise<string | null> => {
    const url = existingId ? `/api/products/${existingId}` : '/api/products';
    const method = existingId ? 'PATCH' : 'POST';
    const res = await fetch(url, {
      method,
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) return data.error || 'Failed to save product.';
    await loadBootstrap();
    return null;
  };

  const handleDeleteProduct = (product: Product) => {
    runProtected(() => {
      setConfirmDelete({
        label: `${product.sku} — ${getLocalizedName(lang, product)}`,
        onConfirm: async () => {
          const res = await fetch(`/api/products/${product.id}`, {
            method: 'DELETE',
            headers: authHeaders(),
          });
          const data = (await res.json()) as { error?: string };
          setConfirmDelete(null);
          if (!res.ok) setActionError(data.error || 'Failed to delete product.');
          else await loadBootstrap();
        },
      });
    });
  };

  const handleSaveRack = async (
    payload: Partial<Rack>,
    existingId?: string
  ): Promise<string | null> => {
    const url = existingId ? `/api/racks/${existingId}` : '/api/racks';
    const method = existingId ? 'PATCH' : 'POST';
    const res = await fetch(url, {
      method,
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) return data.error || 'Failed to save rack.';
    await loadBootstrap();
    return null;
  };

  const handleDeleteRack = (rack: Rack) => {
    runProtected(() => {
      setConfirmDelete({
        label: `${rack.code} — ${getLocalizedName(lang, rack)}`,
        onConfirm: async () => {
          const res = await fetch(`/api/racks/${rack.id}`, {
            method: 'DELETE',
            headers: authHeaders(),
          });
          const data = (await res.json()) as { error?: string };
          setConfirmDelete(null);
          if (!res.ok) {
            setActionError(data.error || 'Failed to delete rack.');
          } else {
            if (selectedRackId === rack.id) setSelectedRackId('all');
            await loadBootstrap();
          }
        },
      });
    });
  };

  const handleSaveSale = async (
    payload: {
      productId: string;
      quantity: number;
      unitPrice: number;
      discount: number;
      paymentMethod: 'cash' | 'card' | 'mobile';
      customerName: string;
    },
    existingId?: string
  ): Promise<string | null> => {
    const url = existingId ? `/api/sales/${existingId}` : '/api/sales';
    const method = existingId ? 'PATCH' : 'POST';
    const res = await fetch(url, {
      method,
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) return data.error || 'Failed to save sale.';
    await loadBootstrap();
    return null;
  };

  const handleDeleteSale = (sale: SaleRecord) => {
    runProtected(() => {
      setConfirmDelete({
        label: `${sale.invoiceNo} — ${sale.productName}`,
        onConfirm: async () => {
          const res = await fetch(`/api/sales/${sale.id}`, {
            method: 'DELETE',
            headers: authHeaders(),
          });
          const data = (await res.json()) as { error?: string };
          setConfirmDelete(null);
          if (!res.ok) setActionError(data.error || 'Failed to delete sale.');
          else await loadBootstrap();
        },
      });
    });
  };

  const handleSaveCustomSale = async (
    payload: Partial<CustomSaleRecord>,
    existingId?: string
  ): Promise<string | null> => {
    const url = existingId ? `/api/custom-sales/${existingId}` : '/api/custom-sales';
    const method = existingId ? 'PATCH' : 'POST';
    const res = await fetch(url, {
      method,
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) return data.error || 'Failed to save custom sale.';
    await loadBootstrap();
    return null;
  };

  const handleDeleteCustomSale = (cs: CustomSaleRecord) => {
    runProtected(() => {
      setConfirmDelete({
        label: `${cs.referenceNo} — ${cs.title}`,
        onConfirm: async () => {
          const res = await fetch(`/api/custom-sales/${cs.id}`, {
            method: 'DELETE',
            headers: authHeaders(),
          });
          const data = (await res.json()) as { error?: string };
          setConfirmDelete(null);
          if (!res.ok) setActionError(data.error || 'Failed to delete custom sale.');
          else await loadBootstrap();
        },
      });
    });
  };

  const handleSaveStockIn = async (
    payload: {
      productId: string;
      supplierName: string;
      quantityAdded: number;
      unitCost: number;
      batchNumber: string;
      expiryDate: string;
      notes: string;
    },
    existingId?: string
  ): Promise<string | null> => {
    const url = existingId ? `/api/stock-in/${existingId}` : '/api/stock-in';
    const method = existingId ? 'PATCH' : 'POST';
    const res = await fetch(url, {
      method,
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) return data.error || 'Failed to save stock-in record.';
    await loadBootstrap();
    return null;
  };

  const handleDeleteStockIn = (si: StockInRecord) => {
    runProtected(() => {
      setConfirmDelete({
        label: `${si.referenceNo} — ${si.productName}`,
        onConfirm: async () => {
          const res = await fetch(`/api/stock-in/${si.id}`, {
            method: 'DELETE',
            headers: authHeaders(),
          });
          const data = (await res.json()) as { error?: string };
          setConfirmDelete(null);
          if (!res.ok) setActionError(data.error || 'Failed to delete stock-in record.');
          else await loadBootstrap();
        },
      });
    });
  };

  const handleSaveDamage = async (
    payload: {
      productId: string;
      quantity: number;
      reason: DamageLogRecord['reason'];
      notes: string;
    },
    existingId?: string
  ): Promise<string | null> => {
    const url = existingId ? `/api/damages/${existingId}` : '/api/damages';
    const method = existingId ? 'PATCH' : 'POST';
    const res = await fetch(url, {
      method,
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) return data.error || 'Failed to save damage log.';
    await loadBootstrap();
    return null;
  };

  const handleDeleteDamage = (d: DamageLogRecord) => {
    runProtected(() => {
      setConfirmDelete({
        label: `${d.sku} — ${d.productName}`,
        onConfirm: async () => {
          const res = await fetch(`/api/damages/${d.id}`, {
            method: 'DELETE',
            headers: authHeaders(),
          });
          const data = (await res.json()) as { error?: string };
          setConfirmDelete(null);
          if (!res.ok) setActionError(data.error || 'Failed to delete damage log.');
          else await loadBootstrap();
        },
      });
    });
  };

  // Backup, Restore & Clear All Data handlers
  const handleDownloadBackup = async (): Promise<string | null> => {
    const res = await fetch('/api/backup', {
      headers: authHeaders(),
    });
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      return data.error || 'Failed to download backup.';
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `dhanshiri-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    await loadBootstrap();
    return null;
  };

  const handleRestoreBackup = async (
    payload: { store?: Partial<StoreSnapshot> } & Partial<StoreSnapshot>
  ): Promise<string | null> => {
    const res = await fetch('/api/backup/restore', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) return data.error || 'Failed to restore backup.';
    setSelectedRackId('all');
    setSelectedCategory('all');
    await loadBootstrap();
    return null;
  };

  const handleClearAllData = async (): Promise<string | null> => {
    const res = await fetch('/api/data/clear-all', {
      method: 'POST',
      headers: authHeaders(),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) return data.error || 'Failed to remove all data.';
    setSelectedRackId('all');
    setSelectedCategory('all');
    await loadBootstrap();
    return null;
  };

  // Derived data & KPIs
  const rackMap = useMemo(
    () => new Map<string, Rack>(store.racks.map((r) => [r.id, r])),
    [store.racks]
  );

  const categories = useMemo(() => {
    const set = new Set(store.products.map((p) => p.category));
    return Array.from(set).sort();
  }, [store.products]);

  const setSectionQuery = (section: ActiveSection, value: string) => {
    setSectionQueries((prev) => ({ ...prev, [section]: value }));
  };

  const effectiveQueryFor = useCallback(
    (section: ActiveSection) => {
      const local = sectionQueries[section].trim().toLowerCase();
      if (local) return local;
      return globalQuery.trim().toLowerCase();
    },
    [sectionQueries, globalQuery]
  );

  const filteredProducts = useMemo(() => {
    const q = effectiveQueryFor('products');
    return store.products.filter((p) => {
      if (selectedRackId !== 'all' && p.rackId !== selectedRackId) return false;
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.nameBn && p.nameBn.toLowerCase().includes(q)) ||
        (p.nameAr && p.nameAr.toLowerCase().includes(q)) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.supplier && p.supplier.toLowerCase().includes(q))
      );
    });
  }, [store.products, selectedRackId, selectedCategory, effectiveQueryFor]);

  const filteredRacks = useMemo(() => {
    const q = effectiveQueryFor('racks');
    if (!q) return store.racks;
    return store.racks.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        (r.nameBn && r.nameBn.toLowerCase().includes(q)) ||
        (r.nameAr && r.nameAr.toLowerCase().includes(q)) ||
        r.code.toLowerCase().includes(q) ||
        r.location.toLowerCase().includes(q) ||
        (r.notes && r.notes.toLowerCase().includes(q))
    );
  }, [store.racks, effectiveQueryFor]);

  const filteredSales = useMemo(() => {
    const q = effectiveQueryFor('sales');
    if (!q) return store.sales;
    return store.sales.filter(
      (s) =>
        s.invoiceNo.toLowerCase().includes(q) ||
        s.productName.toLowerCase().includes(q) ||
        s.sku.toLowerCase().includes(q) ||
        (s.customerName && s.customerName.toLowerCase().includes(q)) ||
        s.paymentMethod.toLowerCase().includes(q)
    );
  }, [store.sales, effectiveQueryFor]);

  const filteredCustomSales = useMemo(() => {
    const q = effectiveQueryFor('customSales');
    if (!q) return store.customSales;
    return store.customSales.filter(
      (cs) =>
        cs.referenceNo.toLowerCase().includes(q) ||
        cs.title.toLowerCase().includes(q) ||
        cs.customerName.toLowerCase().includes(q) ||
        cs.itemsSummary.toLowerCase().includes(q) ||
        cs.saleType.toLowerCase().includes(q) ||
        (cs.notes && cs.notes.toLowerCase().includes(q))
    );
  }, [store.customSales, effectiveQueryFor]);

  const filteredStockIns = useMemo(() => {
    const q = effectiveQueryFor('stockIn');
    if (!q) return store.stockIns;
    return store.stockIns.filter(
      (si) =>
        si.referenceNo.toLowerCase().includes(q) ||
        si.productName.toLowerCase().includes(q) ||
        si.sku.toLowerCase().includes(q) ||
        si.supplierName.toLowerCase().includes(q) ||
        (si.batchNumber && si.batchNumber.toLowerCase().includes(q)) ||
        (si.notes && si.notes.toLowerCase().includes(q))
    );
  }, [store.stockIns, effectiveQueryFor]);

  const filteredDamages = useMemo(() => {
    const q = effectiveQueryFor('damages');
    if (!q) return store.damageLogs;
    return store.damageLogs.filter(
      (d) =>
        d.productName.toLowerCase().includes(q) ||
        d.sku.toLowerCase().includes(q) ||
        d.rackName.toLowerCase().includes(q) ||
        d.reason.toLowerCase().includes(q) ||
        (d.notes && d.notes.toLowerCase().includes(q))
    );
  }, [store.damageLogs, effectiveQueryFor]);

  const filteredOverviewRacks = useMemo(() => {
    const q = effectiveQueryFor('overview');
    if (!q) return store.racks;
    return store.racks.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q) ||
        r.location.toLowerCase().includes(q)
    );
  }, [store.racks, effectiveQueryFor]);

  const filteredOverviewSales = useMemo(() => {
    const q = effectiveQueryFor('overview');
    const list = !q
      ? store.sales
      : store.sales.filter(
          (s) =>
            s.invoiceNo.toLowerCase().includes(q) ||
            s.productName.toLowerCase().includes(q) ||
            (s.customerName && s.customerName.toLowerCase().includes(q))
        );
    return list.slice(0, 5);
  }, [store.sales, effectiveQueryFor]);

  const filteredOverviewLowStock = useMemo(() => {
    const q = effectiveQueryFor('overview');
    return store.products
      .filter((p) => getProductStockStatus(p) !== 'inStock')
      .filter((p) => {
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.barcode.toLowerCase().includes(q)
        );
      })
      .slice(0, 5);
  }, [store.products, effectiveQueryFor]);

  const filteredReportRacks = useMemo(() => {
    const q = effectiveQueryFor('reports');
    if (!q) return store.racks;
    return store.racks.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        (r.nameBn && r.nameBn.toLowerCase().includes(q)) ||
        (r.nameAr && r.nameAr.toLowerCase().includes(q)) ||
        r.code.toLowerCase().includes(q) ||
        r.location.toLowerCase().includes(q)
    );
  }, [store.racks, effectiveQueryFor]);

  const getSectionHistory = useCallback(
    (section: ActiveSection): HistoryRecord[] => {
      const q = sectionQueries[section].trim().toLowerCase();
      const base =
        section === 'overview' || section === 'reports'
          ? store.historyLogs
          : store.historyLogs.filter((h) => h.section === section);
      if (!q) return base;
      return base.filter(
        (h) =>
          h.entityName.toLowerCase().includes(q) ||
          h.details.toLowerCase().includes(q) ||
          h.actor.toLowerCase().includes(q) ||
          h.action.toLowerCase().includes(q)
      );
    },
    [store.historyLogs, sectionQueries]
  );

  const metrics = useMemo(() => {
    const totalProducts = store.products.length;
    const totalUnits = store.products.reduce((s, p) => s + p.stockQuantity, 0);
    const inventoryCost = store.products.reduce(
      (s, p) => s + p.buyPrice * p.stockQuantity,
      0
    );
    const retailValue = store.products.reduce(
      (s, p) => s + p.sellPrice * p.stockQuantity,
      0
    );
    const lowStockItems = store.products.filter(
      (p) => p.stockQuantity <= p.lowStockThreshold
    ).length;

    const todaySalesList = store.sales.filter((s) => isTodayIso(s.soldAt));
    const todaySales = todaySalesList.reduce((s, r) => s + r.totalAmount, 0);
    const todayProfit = todaySalesList.reduce((s, r) => s + r.profit, 0);

    const todayCustomList = store.customSales.filter((c) => isTodayIso(c.soldAt));
    const customSalesToday = todayCustomList.reduce((s, c) => s + c.netAmount, 0);

    const totalDamageLoss = store.damageLogs.reduce((s, d) => s + d.lossValue, 0);

    return {
      totalProducts,
      totalUnits,
      inventoryCost,
      retailValue,
      lowStockItems,
      todaySales,
      todayProfit,
      customSalesToday,
      totalDamageLoss,
      activeRacks: store.racks.length,
    };
  }, [store]);

  // Global search results across all entities
  const globalSearchMatches = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{
      id: string;
      typeLabel: string;
      title: string;
      subtitle: string;
      section: ActiveSection;
      rackId?: string;
    }> = [];

    for (const p of store.products) {
      if (
        p.name.toLowerCase().includes(q) ||
        (p.nameBn && p.nameBn.toLowerCase().includes(q)) ||
        (p.nameAr && p.nameAr.toLowerCase().includes(q)) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q)
      ) {
        results.push({
          id: `p-${p.id}`,
          typeLabel: t.nav.products,
          title: getLocalizedName(lang, p),
          subtitle: `${p.sku} · ${p.barcode} · ${formatCurrency(p.sellPrice)}`,
          section: 'products',
          rackId: p.rackId,
        });
      }
    }

    for (const r of store.racks) {
      if (
        r.name.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q) ||
        r.location.toLowerCase().includes(q)
      ) {
        results.push({
          id: `r-${r.id}`,
          typeLabel: t.nav.racks,
          title: getLocalizedName(lang, r),
          subtitle: `${r.code} · ${r.location}`,
          section: 'products',
          rackId: r.id,
        });
      }
    }

    for (const s of store.sales) {
      if (
        s.invoiceNo.toLowerCase().includes(q) ||
        s.productName.toLowerCase().includes(q) ||
        (s.customerName && s.customerName.toLowerCase().includes(q))
      ) {
        results.push({
          id: `s-${s.id}`,
          typeLabel: t.nav.sales,
          title: `${s.invoiceNo} — ${s.productName}`,
          subtitle: `${formatCurrency(s.totalAmount)} · ${s.customerName || ''}`,
          section: 'sales',
        });
      }
    }

    for (const c of store.customSales) {
      if (
        c.referenceNo.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.customerName.toLowerCase().includes(q)
      ) {
        results.push({
          id: `c-${c.id}`,
          typeLabel: t.nav.customSales,
          title: `${c.referenceNo} — ${c.title}`,
          subtitle: `${c.customerName} · ${formatCurrency(c.netAmount)}`,
          section: 'customSales',
        });
      }
    }

    return results.slice(0, 8);
  }, [globalQuery, store, lang, t]);

  const navItems: Array<{
    id: ActiveSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'overview', label: t.nav.overview, icon: LayoutDashboard },
    { id: 'products', label: t.nav.products, icon: Boxes },
    { id: 'racks', label: t.nav.racks, icon: Layers },
    { id: 'sales', label: t.nav.sales, icon: ShoppingBag },
    { id: 'customSales', label: t.nav.customSales, icon: Sparkles },
    { id: 'stockIn', label: t.nav.stockIn, icon: Truck },
    { id: 'damages', label: t.nav.damages, icon: TriangleAlert },
    { id: 'reports', label: t.nav.reports, icon: BarChart3 },
  ];

  const openAddProduct = (barcode?: string) => {
    runProtected(() => {
      setEditingProduct(null);
      setPrefillBarcode(barcode);
      setProductModalOpen(true);
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="flex min-h-screen">
        {/* Sidebar Navigation (Desktop) */}
        <aside className="hidden w-56 shrink-0 flex-col border-e border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:flex">
          <div className="islamic-lattice flex items-center gap-2.5 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-700 text-white shadow-xs">
              <IslamicEmblem className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-base font-bold tracking-tight text-emerald-900 dark:text-emerald-300">
                {t.brandName}
              </p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {t.brandSubtitle}
              </p>
            </div>
          </div>

          <nav className="flex-1 space-y-0.5 p-2.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/80'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="border-t border-slate-200 px-4 py-3 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <p className="font-semibold text-slate-700 dark:text-slate-200">DHANSHIRI</p>
            <p className="mt-0.5">{t.developedBy}</p>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-slate-950/60"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative z-10 flex w-64 flex-col bg-white shadow-2xl dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700 text-white">
                    <IslamicEmblem className="h-4 w-4" />
                  </div>
                  <span className="font-display text-sm font-bold text-emerald-900 dark:text-emerald-300">
                    {t.brandName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <nav className="flex-1 space-y-0.5 p-2.5">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveSection(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors ${
                        active
                          ? 'bg-emerald-700 text-white'
                          : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </aside>
          </div>
        )}

        {/* Main Workspace */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Header */}
          <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95">
            <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-2 sm:px-5">
              {/* Left: Mobile menu + Global Search Bar */}
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 lg:hidden"
                  aria-label="Open menu"
                >
                  <Menu className="h-4 w-4" />
                </button>

                <div className="relative max-w-sm flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 rtl:right-3 rtl:left-auto" />
                  <input
                    type="search"
                    value={globalQuery}
                    onFocus={() => setSearchFocused(true)}
                    onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                    onChange={(e) => setGlobalQuery(e.target.value)}
                    placeholder={t.topbar.searchPlaceholder}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 rtl:pr-9 rtl:pl-3"
                  />

                  {/* Live Global Search Dropdown */}
                  {searchFocused && globalQuery.trim().length > 0 && (
                    <div className="absolute inset-x-0 top-full z-40 mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
                      <div className="border-b border-slate-100 px-3 py-1.5 text-[11px] font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
                        {t.topbar.searchResults}
                      </div>
                      {globalSearchMatches.length === 0 ? (
                        <p className="px-3 py-2.5 text-xs text-slate-500">
                          {t.topbar.noSearchResults}
                        </p>
                      ) : (
                        <ul className="max-h-64 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                          {globalSearchMatches.map((m) => (
                            <li key={m.id}>
                              <button
                                type="button"
                                onMouseDown={() => {
                                  if (m.rackId) setSelectedRackId(m.rackId);
                                  setActiveSection(m.section);
                                  setSearchFocused(false);
                                }}
                                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-start hover:bg-emerald-50/70 dark:hover:bg-slate-800"
                              >
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-medium text-slate-900 dark:text-slate-100">
                                    {m.title}
                                  </p>
                                  <p className="truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                                    {m.subtitle}
                                  </p>
                                </div>
                                <span className="shrink-0 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                                  {m.typeLabel}
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Right: Scanner + Backup + Language Switcher + Dark Mode + Manager Login */}
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setScannerOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100 dark:border-amber-700/70 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-900/50 whitespace-nowrap shrink-0"
                >
                  <QrCode className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{t.topbar.scanBarcode}</span>
                </button>

                <button
                  type="button"
                  onClick={() => runProtected(() => setBackupModalOpen(true))}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 px-2.5 py-1.5 text-xs font-semibold text-sky-900 transition-colors hover:bg-sky-100 dark:border-sky-700/70 dark:bg-sky-950/50 dark:text-sky-200 dark:hover:bg-sky-900/50 whitespace-nowrap shrink-0"
                >
                  <Database className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{t.actions.backupData}</span>
                </button>

                {/* Trilingual Switcher: EN / BN / AR */}
                <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                  {(['en', 'bn', 'ar'] as LanguageCode[]).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setLang(code)}
                      className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        lang === code
                          ? 'bg-white text-emerald-800 shadow-xs dark:bg-slate-900 dark:text-emerald-300'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                      }`}
                    >
                      {code === 'en' ? 'EN' : code === 'bn' ? 'বাংলা' : 'العربية'}
                    </button>
                  ))}
                </div>

                {/* Dark Mode Toggle */}
                <button
                  type="button"
                  onClick={() => setDark((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
                  aria-label="Toggle dark mode"
                >
                  {dark ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5" />}
                  <span className="hidden md:inline">
                    {dark ? t.topbar.lightMode : t.topbar.darkMode}
                  </span>
                </button>

                {/* Manager Auth Button */}
                {auth.isAuthenticated ? (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{t.topbar.managerActive}</span>
                    <LogOut className="h-3.5 w-3.5 opacity-80" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setLoginOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-emerald-700 dark:hover:bg-emerald-800 whitespace-nowrap shrink-0"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>{t.topbar.managerLogin}</span>
                  </button>
                )}
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 p-3 sm:p-4 lg:p-5">
            {actionError && (
              <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
                <span>{actionError}</span>
                <button
                  type="button"
                  onClick={() => setActionError(null)}
                  className="rounded p-0.5 hover:bg-rose-100 dark:hover:bg-rose-900"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {loading ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-20 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                  />
                ))}
              </div>
            ) : (
              <>
                {/* 1. OVERVIEW SECTION */}
                {activeSection === 'overview' && (
                  <div className="space-y-4">
                    <SectionHeader
                      title={t.nav.overview}
                      printLabel={t.actions.printSection}
                      onPrint={() => setPrintSection('overview')}
                      actions={
                        <>
                          <button
                            type="button"
                            onClick={() => openAddProduct()}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap shrink-0"
                          >
                            <PackagePlus className="h-3.5 w-3.5" />
                            <span>{t.actions.addProduct}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              runProtected(() => {
                                setEditingSale(null);
                                setPreselectedProduct(null);
                                setSaleModalOpen(true);
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 whitespace-nowrap shrink-0"
                          >
                            <ShoppingBag className="h-3.5 w-3.5" />
                            <span>{t.actions.recordSale}</span>
                          </button>
                        </>
                      }
                    />

                    <SectionToolbar
                      query={sectionQueries.overview}
                      onQueryChange={(val) => setSectionQuery('overview', val)}
                      historyOpen={historyOpenSection === 'overview'}
                      historyCount={getSectionHistory('overview').length}
                      onToggleHistory={() =>
                        setHistoryOpenSection((prev) => (prev === 'overview' ? null : 'overview'))
                      }
                      t={t}
                    />

                    {historyOpenSection === 'overview' && (
                      <SectionHistoryPanel
                        records={getSectionHistory('overview')}
                        lang={lang}
                        t={t}
                        onClose={() => setHistoryOpenSection(null)}
                      />
                    )}

                    {/* Colorful KPI Cards */}
                    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                      <MetricCard
                        color="emerald"
                        label={t.metrics.totalProducts}
                        value={String(metrics.totalProducts)}
                        sub={`${metrics.totalUnits} ${t.metrics.totalUnits}`}
                      />
                      <MetricCard
                        color="blue"
                        label={t.metrics.inventoryCost}
                        value={formatCurrency(metrics.inventoryCost)}
                        sub={`${metrics.activeRacks} ${t.metrics.activeRacks}`}
                      />
                      <MetricCard
                        color="violet"
                        label={t.metrics.retailValue}
                        value={formatCurrency(metrics.retailValue)}
                        sub={formatCurrency(metrics.retailValue - metrics.inventoryCost)}
                      />
                      <MetricCard
                        color="amber"
                        label={t.metrics.todaySales}
                        value={formatCurrency(metrics.todaySales)}
                        sub={`${t.metrics.todayProfit}: ${formatCurrency(metrics.todayProfit)}`}
                      />
                      <MetricCard
                        color="indigo"
                        label={t.metrics.customSalesToday}
                        value={formatCurrency(metrics.customSalesToday)}
                        sub={t.nav.customSales}
                      />
                      <MetricCard
                        color="teal"
                        label={t.metrics.todayProfit}
                        value={formatCurrency(metrics.todayProfit)}
                        sub={t.nav.sales}
                      />
                      <MetricCard
                        color="orange"
                        label={t.metrics.lowStockItems}
                        value={String(metrics.lowStockItems)}
                        sub={t.status.lowStock}
                      />
                      <MetricCard
                        color="rose"
                        label={t.metrics.damageLoss}
                        value={formatCurrency(metrics.totalDamageLoss)}
                        sub={t.nav.damages}
                      />
                    </div>

                    {/* Racks Quick Grid */}
                    <div>
                      <div className="mb-3 flex items-center justify-between gap-4">
                        <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                          {t.nav.racks}
                        </h2>
                        <button
                          type="button"
                          onClick={() => setActiveSection('racks')}
                          className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                        >
                          {t.actions.viewAll}
                        </button>
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                        {filteredOverviewRacks.map((rack) => {
                          const palette = RACK_CARD_PALETTE[rack.color] || RACK_CARD_PALETTE.emerald;
                          const rackProducts = store.products.filter((p) => p.rackId === rack.id);
                          const units = rackProducts.reduce((s, p) => s + p.stockQuantity, 0);
                          return (
                            <div
                              key={rack.id}
                              className={`rounded-xl border p-3 transition-transform hover:-translate-y-0.5 ${palette.bg} ${palette.border}`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <p className={`font-mono text-[11px] font-bold ${palette.accentText}`}>
                                  {rack.code}
                                </p>
                                <div className="flex items-center gap-0.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      runProtected(() => {
                                        setEditingRack(rack);
                                        setRackModalOpen(true);
                                      })
                                    }
                                    className="rounded p-0.5 text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800"
                                    aria-label={t.actions.edit}
                                  >
                                    <Edit3 className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteRack(rack)}
                                    className="rounded p-0.5 text-rose-600 hover:bg-white dark:text-rose-400 dark:hover:bg-slate-800"
                                    aria-label={t.actions.delete}
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedRackId(rack.id);
                                  setActiveSection('products');
                                }}
                                className="mt-0.5 w-full text-start"
                              >
                                <p className={`line-clamp-1 font-display text-[13px] font-bold ${palette.titleText}`}>
                                  {getLocalizedName(lang, rack)}
                                </p>
                                <p className="mt-1 font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-300">
                                  {rackProducts.length} {t.nav.products} · {units}/{rack.capacity}
                                </p>
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Recent Daily Sales & Low Stock Split */}
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                        <div className="mb-2.5 flex items-center justify-between">
                          <h2 className="font-display text-sm font-bold">{t.nav.sales}</h2>
                          <button
                            type="button"
                            onClick={() => setActiveSection('sales')}
                            className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                          >
                            {t.actions.viewAll}
                          </button>
                        </div>
                        <div className="divide-y divide-slate-100 dark:divide-slate-800">
                          {filteredOverviewSales.map((s) => (
                            <div key={s.id} className="flex items-center justify-between gap-2 py-2 text-xs">
                              <div className="min-w-0 flex-1">
                                <p className="truncate font-medium">{s.productName}</p>
                                <p className="font-mono text-[11px] text-slate-500">
                                  {s.invoiceNo} · {s.quantity}x
                                </p>
                              </div>
                              <div className="text-end shrink-0">
                                <p className="font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                                  {formatCurrency(s.totalAmount)}
                                </p>
                                <p className="font-mono text-[11px] tabular-nums text-slate-500">
                                  +{formatCurrency(s.profit)}
                                </p>
                              </div>
                              <div className="flex items-center gap-0.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    runProtected(() => {
                                      setEditingSale(s);
                                      setPreselectedProduct(null);
                                      setSaleModalOpen(true);
                                    })
                                  }
                                  className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                                  aria-label={t.actions.edit}
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSale(s)}
                                  className="rounded p-1 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                                  aria-label={t.actions.delete}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                        <div className="mb-2.5 flex items-center justify-between">
                          <h2 className="font-display text-sm font-bold">
                            {t.metrics.lowStockItems}
                          </h2>
                          <button
                            type="button"
                            onClick={() => setActiveSection('products')}
                            className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                          >
                            {t.actions.viewAll}
                          </button>
                        </div>
                        <div className="divide-y divide-slate-100 dark:divide-slate-800">
                          {filteredOverviewLowStock.map((p) => {
                            const status = getProductStockStatus(p);
                            return (
                              <div key={p.id} className="flex items-center justify-between gap-2 py-2 text-xs">
                                <div className="min-w-0 flex-1">
                                  <p className="truncate font-medium">
                                    {getLocalizedName(lang, p)}
                                  </p>
                                  <p className="font-mono text-[11px] text-slate-500">
                                    {p.sku} · {rackMap.get(p.rackId)?.code}
                                  </p>
                                </div>
                                <div className="text-end shrink-0">
                                  <p className="font-mono text-xs font-bold tabular-nums text-rose-700 dark:text-rose-400">
                                    {p.stockQuantity} {p.unit}
                                  </p>
                                  <p className="text-[11px] text-slate-500">{t.status[status]}</p>
                                </div>
                                <div className="flex items-center gap-0.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      runProtected(() => {
                                        setEditingProduct(p);
                                        setPrefillBarcode(undefined);
                                        setProductModalOpen(true);
                                      })
                                    }
                                    className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                                    aria-label={t.actions.edit}
                                  >
                                    <Edit3 className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteProduct(p)}
                                    className="rounded p-1 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                                    aria-label={t.actions.delete}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. PRODUCTS INVENTORY SECTION */}
                {activeSection === 'products' && (
                  <div className="space-y-4">
                    <SectionHeader
                      title={t.nav.products}
                      printLabel={t.actions.printSection}
                      onPrint={() => setPrintSection('products')}
                      actions={
                        <button
                          type="button"
                          onClick={() => openAddProduct()}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap shrink-0"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>{t.actions.addProduct}</span>
                        </button>
                      }
                    />

                    <SectionToolbar
                      query={sectionQueries.products}
                      onQueryChange={(val) => setSectionQuery('products', val)}
                      historyOpen={historyOpenSection === 'products'}
                      historyCount={getSectionHistory('products').length}
                      onToggleHistory={() =>
                        setHistoryOpenSection((prev) => (prev === 'products' ? null : 'products'))
                      }
                      t={t}
                    />

                    {historyOpenSection === 'products' && (
                      <SectionHistoryPanel
                        records={getSectionHistory('products')}
                        lang={lang}
                        t={t}
                        onClose={() => setHistoryOpenSection(null)}
                      />
                    )}

                    {/* Rack & Category Filter Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
                      <div className="flex flex-wrap items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedRackId('all')}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                            selectedRackId === 'all'
                              ? 'bg-emerald-700 text-white'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                          }`}
                        >
                          {t.actions.filterAllRacks} ({store.products.length})
                        </button>
                        {store.racks.map((r) => (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => setSelectedRackId(r.id)}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                              selectedRackId === r.id
                                ? 'bg-emerald-700 text-white'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                            }`}
                          >
                            {r.code}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          value={selectedCategory}
                          onChange={(e) => setSelectedCategory(e.target.value)}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                        >
                          <option value="all">{t.actions.allCategories}</option>
                          {categories.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>

                        <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                          <button
                            type="button"
                            onClick={() => setProductViewMode('cards')}
                            className={`rounded-md p-1 ${
                              productViewMode === 'cards'
                                ? 'bg-white text-emerald-700 shadow-xs dark:bg-slate-900 dark:text-emerald-300'
                                : 'text-slate-500'
                            }`}
                            aria-label="Card view"
                          >
                            <LayoutGrid className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setProductViewMode('table')}
                            className={`rounded-md p-1 ${
                              productViewMode === 'table'
                                ? 'bg-white text-emerald-700 shadow-xs dark:bg-slate-900 dark:text-emerald-300'
                                : 'text-slate-500'
                            }`}
                            aria-label="Table view"
                          >
                            <TableProperties className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {filteredProducts.length === 0 ? (
                      <EmptyState message={t.empty.products} />
                    ) : productViewMode === 'cards' ? (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {filteredProducts.map((p) => {
                          const rack = rackMap.get(p.rackId);
                          const palette =
                            RACK_CARD_PALETTE[rack?.color || 'emerald'] ||
                            RACK_CARD_PALETTE.emerald;
                          const status = getProductStockStatus(p);
                          return (
                            <div
                              key={p.id}
                              className={`flex flex-col justify-between rounded-xl border p-3.5 transition-colors ${palette.bg} ${palette.border}`}
                            >
                              <div>
                                <div className="flex items-start justify-between gap-2 text-[11px]">
                                  <span className={`font-mono font-bold ${palette.accentText}`}>
                                    {p.sku}
                                  </span>
                                  <span
                                    className={`font-semibold ${
                                      status === 'outOfStock' || status === 'lowStock'
                                        ? 'text-rose-700 dark:text-rose-400'
                                        : status === 'expiringSoon'
                                          ? 'text-amber-700 dark:text-amber-400'
                                          : 'text-emerald-700 dark:text-emerald-400'
                                    }`}
                                  >
                                    {t.status[status]}
                                  </span>
                                </div>

                                <h3 className={`mt-1 line-clamp-1 font-display text-sm font-bold ${palette.titleText}`}>
                                  {getLocalizedName(lang, p)}
                                </h3>
                                <p className="mt-0.5 truncate text-[11px] text-slate-600 dark:text-slate-400">
                                  {p.barcode} · {rack ? rack.code : '-'}
                                </p>

                                <div className="mt-2.5 grid grid-cols-3 gap-1.5 rounded-lg bg-white/80 p-2 dark:bg-slate-900/80">
                                  <div>
                                    <p className="text-[10px] text-slate-500">{t.fields.buyPrice}</p>
                                    <p className="font-mono text-xs font-bold tabular-nums">
                                      {formatCurrency(p.buyPrice)}
                                    </p>
                                  </div>
                                  <div>
                                    <p className="text-[10px] text-slate-500">{t.fields.sellPrice}</p>
                                    <p className="font-mono text-xs font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                                      {formatCurrency(p.sellPrice)}
                                    </p>
                                  </div>
                                  <div>
                                    <p className="text-[10px] text-slate-500">{t.fields.stock}</p>
                                    <p className="font-mono text-xs font-bold tabular-nums">
                                      {p.stockQuantity} {p.unit}
                                    </p>
                                  </div>
                                </div>
                              </div>

                              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 border-t border-slate-200/70 pt-2.5 dark:border-slate-700/60">
                                <div className="flex flex-wrap gap-1">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      runProtected(() => {
                                        setEditingSale(null);
                                        setPreselectedProduct(p);
                                        setSaleModalOpen(true);
                                      })
                                    }
                                    className="rounded-md bg-emerald-700 px-2 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800"
                                  >
                                    {t.actions.recordSale}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      runProtected(() => {
                                        setEditingStockIn(null);
                                        setPreselectedProduct(p);
                                        setStockInModalOpen(true);
                                      })
                                    }
                                    className="rounded-md bg-sky-700 px-2 py-1 text-[11px] font-semibold text-white hover:bg-sky-800"
                                  >
                                    {t.actions.stockIn}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      runProtected(() => {
                                        setEditingDamage(null);
                                        setPreselectedProduct(p);
                                        setDamageModalOpen(true);
                                      })
                                    }
                                    className="rounded-md bg-rose-700 px-2 py-1 text-[11px] font-semibold text-white hover:bg-rose-800"
                                  >
                                    {t.actions.logDamage}
                                  </button>
                                </div>

                                <div className="flex items-center gap-0.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      runProtected(() => {
                                        setEditingProduct(p);
                                        setPrefillBarcode(undefined);
                                        setProductModalOpen(true);
                                      })
                                    }
                                    className="rounded-md p-1 text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800"
                                    aria-label={t.actions.edit}
                                  >
                                    <Edit3 className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteProduct(p)}
                                    className="rounded-md p-1 text-rose-600 hover:bg-white dark:text-rose-400 dark:hover:bg-slate-800"
                                    aria-label={t.actions.delete}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                        <table className="w-full text-start text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                              <th className="px-3 py-2 text-start">{t.fields.sku}</th>
                              <th className="px-3 py-2 text-start">{t.fields.name}</th>
                              <th className="px-3 py-2 text-start">{t.fields.rack}</th>
                              <th className="px-3 py-2 text-end">{t.fields.buyPrice}</th>
                              <th className="px-3 py-2 text-end">{t.fields.sellPrice}</th>
                              <th className="px-3 py-2 text-end">{t.fields.stock}</th>
                              <th className="px-3 py-2 text-start">{t.fields.status}</th>
                              <th className="px-3 py-2 text-end">{t.fields.actions}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {filteredProducts.map((p) => {
                              const rack = rackMap.get(p.rackId);
                              const status = getProductStockStatus(p);
                              return (
                                <tr key={p.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                                  <td className="px-3 py-2 font-mono text-[11px]">{p.sku}</td>
                                  <td className="px-3 py-2 font-medium">
                                    <p>{getLocalizedName(lang, p)}</p>
                                    <p className="font-mono text-[11px] text-slate-500">{p.barcode}</p>
                                  </td>
                                  <td className="px-3 py-2 text-[11px]">
                                    {rack ? getLocalizedName(lang, rack) : '-'}
                                  </td>
                                  <td className="px-3 py-2 text-end font-mono tabular-nums">
                                    {formatCurrency(p.buyPrice)}
                                  </td>
                                  <td className="px-3 py-2 text-end font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                                    {formatCurrency(p.sellPrice)}
                                  </td>
                                  <td className="px-3 py-2 text-end font-mono tabular-nums">
                                    {p.stockQuantity} {p.unit}
                                  </td>
                                  <td className="px-3 py-2 text-[11px] font-semibold">
                                    {t.status[status]}
                                  </td>
                                  <td className="px-3 py-2 text-end">
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          runProtected(() => {
                                            setEditingProduct(p);
                                            setPrefillBarcode(undefined);
                                            setProductModalOpen(true);
                                          })
                                        }
                                        className="rounded-md p-1 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                                      >
                                        <Edit3 className="h-3.5 w-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteProduct(p)}
                                        className="rounded-md p-1 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* 3. CUSTOM RACKS SECTION */}
                {activeSection === 'racks' && (
                  <div className="space-y-4">
                    <SectionHeader
                      title={t.nav.racks}
                      printLabel={t.actions.printSection}
                      onPrint={() => setPrintSection('racks')}
                      actions={
                        <button
                          type="button"
                          onClick={() =>
                            runProtected(() => {
                              setEditingRack(null);
                              setRackModalOpen(true);
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap shrink-0"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>{t.actions.addRack}</span>
                        </button>
                      }
                    />

                    <SectionToolbar
                      query={sectionQueries.racks}
                      onQueryChange={(val) => setSectionQuery('racks', val)}
                      historyOpen={historyOpenSection === 'racks'}
                      historyCount={getSectionHistory('racks').length}
                      onToggleHistory={() =>
                        setHistoryOpenSection((prev) => (prev === 'racks' ? null : 'racks'))
                      }
                      t={t}
                    />

                    {historyOpenSection === 'racks' && (
                      <SectionHistoryPanel
                        records={getSectionHistory('racks')}
                        lang={lang}
                        t={t}
                        onClose={() => setHistoryOpenSection(null)}
                      />
                    )}

                    {filteredRacks.length === 0 ? (
                      <EmptyState message={t.empty.racks} />
                    ) : (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {filteredRacks.map((rack) => {
                          const palette =
                            RACK_CARD_PALETTE[rack.color] || RACK_CARD_PALETTE.emerald;
                          const rackProducts = store.products.filter((p) => p.rackId === rack.id);
                          const totalUnits = rackProducts.reduce(
                            (sum, p) => sum + p.stockQuantity,
                            0
                          );
                          const fillPct = Math.min(
                            100,
                            Math.round((totalUnits / Math.max(1, rack.capacity)) * 100)
                          );

                          return (
                            <div
                              key={rack.id}
                              className={`flex flex-col justify-between rounded-xl border p-3.5 ${palette.bg} ${palette.border}`}
                            >
                              <div>
                                <div className="flex items-center justify-between gap-2">
                                  <span className={`font-mono text-[11px] font-bold ${palette.accentText}`}>
                                    {rack.code} · {rack.location}
                                  </span>
                                  <div className="flex items-center gap-0.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        runProtected(() => {
                                          setEditingRack(rack);
                                          setRackModalOpen(true);
                                        })
                                      }
                                      className="rounded-md p-1 text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800"
                                      aria-label={t.actions.edit}
                                    >
                                      <Edit3 className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteRack(rack)}
                                      className="rounded-md p-1 text-rose-600 hover:bg-white dark:text-rose-400 dark:hover:bg-slate-800"
                                      aria-label={t.actions.delete}
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>

                                <h3 className={`mt-1.5 font-display text-sm font-bold ${palette.titleText}`}>
                                  {getLocalizedName(lang, rack)}
                                </h3>
                                {rack.notes && (
                                  <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-600 dark:text-slate-400">
                                    {rack.notes}
                                  </p>
                                )}

                                <div className="mt-3">
                                  <div className="mb-1 flex items-center justify-between text-[11px] font-medium">
                                    <span>
                                      {rackProducts.length} {t.nav.products}
                                    </span>
                                    <span className="font-mono tabular-nums">
                                      {totalUnits}/{rack.capacity} ({fillPct}%)
                                    </span>
                                  </div>
                                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/80 dark:bg-slate-900">
                                    <div
                                      className={`h-full rounded-full ${palette.swatch}`}
                                      style={{ width: `${fillPct}%` }}
                                    />
                                  </div>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedRackId(rack.id);
                                  setActiveSection('products');
                                }}
                                className={`mt-3 w-full rounded-lg py-1.5 text-[11px] font-semibold transition-colors ${palette.buttonBg}`}
                              >
                                {t.nav.products} ({rackProducts.length})
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* 4. DAILY SALES SECTION */}
                {activeSection === 'sales' && (
                  <div className="space-y-4">
                    <SectionHeader
                      title={t.nav.sales}
                      printLabel={t.actions.printSection}
                      onPrint={() => setPrintSection('sales')}
                      actions={
                        <button
                          type="button"
                          onClick={() =>
                            runProtected(() => {
                              setEditingSale(null);
                              setPreselectedProduct(null);
                              setSaleModalOpen(true);
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap shrink-0"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>{t.actions.recordSale}</span>
                        </button>
                      }
                    />

                    <SectionToolbar
                      query={sectionQueries.sales}
                      onQueryChange={(val) => setSectionQuery('sales', val)}
                      historyOpen={historyOpenSection === 'sales'}
                      historyCount={getSectionHistory('sales').length}
                      onToggleHistory={() =>
                        setHistoryOpenSection((prev) => (prev === 'sales' ? null : 'sales'))
                      }
                      t={t}
                    />

                    {historyOpenSection === 'sales' && (
                      <SectionHistoryPanel
                        records={getSectionHistory('sales')}
                        lang={lang}
                        t={t}
                        onClose={() => setHistoryOpenSection(null)}
                      />
                    )}

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <MetricCard
                        color="emerald"
                        label={t.metrics.todaySales}
                        value={formatCurrency(metrics.todaySales)}
                        sub={`${store.sales.filter((s) => isTodayIso(s.soldAt)).length} ${t.fields.invoice}`}
                      />
                      <MetricCard
                        color="teal"
                        label={t.metrics.todayProfit}
                        value={formatCurrency(metrics.todayProfit)}
                        sub={t.nav.sales}
                      />
                      <MetricCard
                        color="blue"
                        label={t.print.summaryTotal}
                        value={formatCurrency(store.sales.reduce((s, x) => s + x.totalAmount, 0))}
                        sub={`${store.sales.length} ${t.fields.invoice}`}
                      />
                    </div>

                    {filteredSales.length === 0 ? (
                      <EmptyState message={t.empty.sales} />
                    ) : (
                      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                        <table className="w-full text-start text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                              <th className="px-3 py-2 text-start">{t.fields.invoice}</th>
                              <th className="px-3 py-2 text-start">{t.fields.name}</th>
                              <th className="px-3 py-2 text-start">{t.fields.customer}</th>
                              <th className="px-3 py-2 text-end">{t.fields.quantity}</th>
                              <th className="px-3 py-2 text-end">{t.fields.total}</th>
                              <th className="px-3 py-2 text-end">{t.fields.profit}</th>
                              <th className="px-3 py-2 text-start">{t.fields.paymentMethod}</th>
                              <th className="px-3 py-2 text-start">{t.fields.date}</th>
                              <th className="px-3 py-2 text-end">{t.fields.actions}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {filteredSales.map((s) => (
                              <tr key={s.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                                <td className="px-3 py-2 font-mono text-[11px]">{s.invoiceNo}</td>
                                <td className="px-3 py-2 font-medium">{s.productName}</td>
                                <td className="px-3 py-2 text-[11px] text-slate-600 dark:text-slate-400">
                                  {s.customerName || '-'}
                                </td>
                                <td className="px-3 py-2 text-end font-mono tabular-nums">
                                  {s.quantity}
                                </td>
                                <td className="px-3 py-2 text-end font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                                  {formatCurrency(s.totalAmount)}
                                </td>
                                <td className="px-3 py-2 text-end font-mono tabular-nums">
                                  {formatCurrency(s.profit)}
                                </td>
                                <td className="px-3 py-2 text-[11px]">{t.payments[s.paymentMethod]}</td>
                                <td className="px-3 py-2 font-mono text-[11px] tabular-nums text-slate-500">
                                  {formatDateTime(s.soldAt, lang)}
                                </td>
                                <td className="px-3 py-2 text-end">
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        runProtected(() => {
                                          setEditingSale(s);
                                          setPreselectedProduct(null);
                                          setSaleModalOpen(true);
                                        })
                                      }
                                      className="rounded-md p-1 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                                      aria-label={t.actions.edit}
                                    >
                                      <Edit3 className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteSale(s)}
                                      className="rounded-md p-1 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                                      aria-label={t.actions.delete}
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* 5. CUSTOM / SPECIAL SALES SECTION */}
                {activeSection === 'customSales' && (
                  <div className="space-y-4">
                    <SectionHeader
                      title={t.nav.customSales}
                      printLabel={t.actions.printSection}
                      onPrint={() => setPrintSection('customSales')}
                      actions={
                        <button
                          type="button"
                          onClick={() =>
                            runProtected(() => {
                              setEditingCustomSale(null);
                              setCustomSaleModalOpen(true);
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-800 whitespace-nowrap shrink-0"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>{t.actions.recordCustomSale}</span>
                        </button>
                      }
                    />

                    <SectionToolbar
                      query={sectionQueries.customSales}
                      onQueryChange={(val) => setSectionQuery('customSales', val)}
                      historyOpen={historyOpenSection === 'customSales'}
                      historyCount={getSectionHistory('customSales').length}
                      onToggleHistory={() =>
                        setHistoryOpenSection((prev) =>
                          prev === 'customSales' ? null : 'customSales'
                        )
                      }
                      t={t}
                    />

                    {historyOpenSection === 'customSales' && (
                      <SectionHistoryPanel
                        records={getSectionHistory('customSales')}
                        lang={lang}
                        t={t}
                        onClose={() => setHistoryOpenSection(null)}
                      />
                    )}

                    {filteredCustomSales.length === 0 ? (
                      <EmptyState message={t.empty.customSales} />
                    ) : (
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                        {filteredCustomSales.map((cs) => (
                          <div
                            key={cs.id}
                            className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5 dark:border-indigo-800/70 dark:bg-indigo-950/35"
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="font-mono font-bold text-indigo-700 dark:text-indigo-300">
                                {cs.referenceNo} · {t.saleTypes[cs.saleType]}
                              </span>
                              <div className="flex items-center gap-1">
                                <span className="font-mono tabular-nums text-slate-500">
                                  {formatDateTime(cs.soldAt, lang)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    runProtected(() => {
                                      setEditingCustomSale(cs);
                                      setCustomSaleModalOpen(true);
                                    })
                                  }
                                  className="rounded p-1 text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800"
                                  aria-label={t.actions.edit}
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteCustomSale(cs)}
                                  className="rounded p-1 text-rose-600 hover:bg-white dark:text-rose-400 dark:hover:bg-slate-800"
                                  aria-label={t.actions.delete}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                            <h3 className="mt-1.5 font-display text-sm font-bold text-indigo-950 dark:text-indigo-100">
                              {cs.title}
                            </h3>
                            <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                              {cs.customerName} — {cs.itemsSummary}
                            </p>
                            <div className="mt-2.5 grid grid-cols-3 gap-1.5 rounded-lg bg-white/85 p-2 dark:bg-slate-900/80">
                              <div>
                                <p className="text-[10px] text-slate-500">{t.fields.grossAmount}</p>
                                <p className="font-mono text-xs font-bold tabular-nums">
                                  {formatCurrency(cs.grossAmount)}
                                </p>
                              </div>
                              <div>
                                <p className="text-[10px] text-slate-500">{t.fields.discount}</p>
                                <p className="font-mono text-xs font-bold tabular-nums text-amber-700 dark:text-amber-400">
                                  {formatCurrency(cs.discount)}
                                </p>
                              </div>
                              <div>
                                <p className="text-[10px] text-slate-500">{t.fields.netAmount}</p>
                                <p className="font-mono text-xs font-bold tabular-nums text-indigo-700 dark:text-indigo-300">
                                  {formatCurrency(cs.netAmount)}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 6. STOCK IN / PURCHASES SECTION */}
                {activeSection === 'stockIn' && (
                  <div className="space-y-4">
                    <SectionHeader
                      title={t.nav.stockIn}
                      printLabel={t.actions.printSection}
                      onPrint={() => setPrintSection('stockIn')}
                      actions={
                        <button
                          type="button"
                          onClick={() =>
                            runProtected(() => {
                              setEditingStockIn(null);
                              setPreselectedProduct(null);
                              setStockInModalOpen(true);
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 whitespace-nowrap shrink-0"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>{t.actions.stockIn}</span>
                        </button>
                      }
                    />

                    <SectionToolbar
                      query={sectionQueries.stockIn}
                      onQueryChange={(val) => setSectionQuery('stockIn', val)}
                      historyOpen={historyOpenSection === 'stockIn'}
                      historyCount={getSectionHistory('stockIn').length}
                      onToggleHistory={() =>
                        setHistoryOpenSection((prev) => (prev === 'stockIn' ? null : 'stockIn'))
                      }
                      t={t}
                    />

                    {historyOpenSection === 'stockIn' && (
                      <SectionHistoryPanel
                        records={getSectionHistory('stockIn')}
                        lang={lang}
                        t={t}
                        onClose={() => setHistoryOpenSection(null)}
                      />
                    )}

                    {filteredStockIns.length === 0 ? (
                      <EmptyState message={t.empty.stockIns} />
                    ) : (
                      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                        <table className="w-full text-start text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                              <th className="px-3 py-2 text-start">{t.fields.reference}</th>
                              <th className="px-3 py-2 text-start">{t.fields.name}</th>
                              <th className="px-3 py-2 text-start">{t.fields.supplier}</th>
                              <th className="px-3 py-2 text-end">{t.fields.quantity}</th>
                              <th className="px-3 py-2 text-end">{t.fields.unitCost}</th>
                              <th className="px-3 py-2 text-end">{t.fields.total}</th>
                              <th className="px-3 py-2 text-start">{t.fields.date}</th>
                              <th className="px-3 py-2 text-end">{t.fields.actions}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {filteredStockIns.map((si) => (
                              <tr key={si.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                                <td className="px-3 py-2 font-mono text-[11px]">{si.referenceNo}</td>
                                <td className="px-3 py-2 font-medium">{si.productName}</td>
                                <td className="px-3 py-2 text-[11px]">{si.supplierName}</td>
                                <td className="px-3 py-2 text-end font-mono font-bold tabular-nums text-sky-700 dark:text-sky-400">
                                  +{si.quantityAdded}
                                </td>
                                <td className="px-3 py-2 text-end font-mono tabular-nums">
                                  {formatCurrency(si.unitCost)}
                                </td>
                                <td className="px-3 py-2 text-end font-mono font-bold tabular-nums">
                                  {formatCurrency(si.totalCost)}
                                </td>
                                <td className="px-3 py-2 font-mono text-[11px] tabular-nums text-slate-500">
                                  {formatDateTime(si.receivedAt, lang)}
                                </td>
                                <td className="px-3 py-2 text-end">
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        runProtected(() => {
                                          setEditingStockIn(si);
                                          setPreselectedProduct(null);
                                          setStockInModalOpen(true);
                                        })
                                      }
                                      className="rounded-md p-1 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                                      aria-label={t.actions.edit}
                                    >
                                      <Edit3 className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteStockIn(si)}
                                      className="rounded-md p-1 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                                      aria-label={t.actions.delete}
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* 7. DAMAGE & EXPIRY LOGS SECTION */}
                {activeSection === 'damages' && (
                  <div className="space-y-4">
                    <SectionHeader
                      title={t.nav.damages}
                      printLabel={t.actions.printSection}
                      onPrint={() => setPrintSection('damages')}
                      actions={
                        <button
                          type="button"
                          onClick={() =>
                            runProtected(() => {
                              setEditingDamage(null);
                              setPreselectedProduct(null);
                              setDamageModalOpen(true);
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800 whitespace-nowrap shrink-0"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>{t.actions.logDamage}</span>
                        </button>
                      }
                    />

                    <SectionToolbar
                      query={sectionQueries.damages}
                      onQueryChange={(val) => setSectionQuery('damages', val)}
                      historyOpen={historyOpenSection === 'damages'}
                      historyCount={getSectionHistory('damages').length}
                      onToggleHistory={() =>
                        setHistoryOpenSection((prev) => (prev === 'damages' ? null : 'damages'))
                      }
                      t={t}
                    />

                    {historyOpenSection === 'damages' && (
                      <SectionHistoryPanel
                        records={getSectionHistory('damages')}
                        lang={lang}
                        t={t}
                        onClose={() => setHistoryOpenSection(null)}
                      />
                    )}

                    {filteredDamages.length === 0 ? (
                      <EmptyState message={t.empty.damages} />
                    ) : (
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                        {filteredDamages.map((d) => (
                          <div
                            key={d.id}
                            className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 dark:border-rose-800/70 dark:bg-rose-950/35"
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="font-mono font-bold text-rose-700 dark:text-rose-300">
                                {d.sku} · {t.reasons[d.reason]}
                              </span>
                              <div className="flex items-center gap-1">
                                <span className="font-mono tabular-nums text-slate-500">
                                  {formatDateTime(d.loggedAt, lang)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    runProtected(() => {
                                      setEditingDamage(d);
                                      setPreselectedProduct(null);
                                      setDamageModalOpen(true);
                                    })
                                  }
                                  className="rounded p-1 text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800"
                                  aria-label={t.actions.edit}
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteDamage(d)}
                                  className="rounded p-1 text-rose-600 hover:bg-white dark:text-rose-400 dark:hover:bg-slate-800"
                                  aria-label={t.actions.delete}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                            <h3 className="mt-1 font-display text-sm font-bold text-rose-950 dark:text-rose-100">
                              {d.productName}
                            </h3>
                            <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                              {d.rackName} {d.notes ? `· ${d.notes}` : ''}
                            </p>
                            <div className="mt-2.5 flex items-center justify-between rounded-lg bg-white/85 px-3 py-2 dark:bg-slate-900/80">
                              <span className="font-mono text-xs font-semibold tabular-nums">
                                {t.fields.quantity}: {d.quantity}
                              </span>
                              <span className="font-mono text-xs font-bold tabular-nums text-rose-700 dark:text-rose-400">
                                {t.fields.lossValue}: {formatCurrency(d.lossValue)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 8. COMPREHENSIVE DAILY REPORT SECTION */}
                {activeSection === 'reports' && (
                  <div className="space-y-4">
                    <SectionHeader
                      title={t.nav.reports}
                      printLabel={t.actions.printSection}
                      onPrint={() => setPrintSection('reports')}
                      actions={
                        <button
                          type="button"
                          onClick={() => runProtected(() => setBackupModalOpen(true))}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 whitespace-nowrap shrink-0"
                        >
                          <Database className="h-3.5 w-3.5" />
                          <span>{t.actions.backupData}</span>
                        </button>
                      }
                    />

                    <SectionToolbar
                      query={sectionQueries.reports}
                      onQueryChange={(val) => setSectionQuery('reports', val)}
                      historyOpen={historyOpenSection === 'reports'}
                      historyCount={getSectionHistory('reports').length}
                      onToggleHistory={() =>
                        setHistoryOpenSection((prev) => (prev === 'reports' ? null : 'reports'))
                      }
                      t={t}
                    />

                    {historyOpenSection === 'reports' && (
                      <SectionHistoryPanel
                        records={getSectionHistory('reports')}
                        lang={lang}
                        t={t}
                        onClose={() => setHistoryOpenSection(null)}
                      />
                    )}

                    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                      <MetricCard
                        color="emerald"
                        label={t.metrics.todaySales}
                        value={formatCurrency(metrics.todaySales)}
                        sub={t.nav.sales}
                      />
                      <MetricCard
                        color="indigo"
                        label={t.metrics.customSalesToday}
                        value={formatCurrency(metrics.customSalesToday)}
                        sub={t.nav.customSales}
                      />
                      <MetricCard
                        color="teal"
                        label={t.metrics.todayProfit}
                        value={formatCurrency(metrics.todayProfit)}
                        sub={t.nav.sales}
                      />
                      <MetricCard
                        color="rose"
                        label={t.metrics.damageLoss}
                        value={formatCurrency(metrics.totalDamageLoss)}
                        sub={t.nav.damages}
                      />
                    </div>

                    {/* Stock Valuation by Rack */}
                    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                      <div className="mb-3 flex items-center gap-2">
                        <ClipboardList className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                        <h2 className="font-display text-sm font-bold">{t.nav.racks}</h2>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-start text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                              <th className="px-3 py-2 text-start">{t.fields.code}</th>
                              <th className="px-3 py-2 text-start">{t.fields.rack}</th>
                              <th className="px-3 py-2 text-end">{t.nav.products}</th>
                              <th className="px-3 py-2 text-end">{t.metrics.totalUnits}</th>
                              <th className="px-3 py-2 text-end">{t.metrics.inventoryCost}</th>
                              <th className="px-3 py-2 text-end">{t.metrics.retailValue}</th>
                              <th className="px-3 py-2 text-end">{t.fields.actions}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {filteredReportRacks.map((r) => {
                              const prods = store.products.filter((p) => p.rackId === r.id);
                              const units = prods.reduce((s, p) => s + p.stockQuantity, 0);
                              const cost = prods.reduce(
                                (s, p) => s + p.buyPrice * p.stockQuantity,
                                0
                              );
                              const retail = prods.reduce(
                                (s, p) => s + p.sellPrice * p.stockQuantity,
                                0
                              );
                              return (
                                <tr key={r.id}>
                                  <td className="px-3 py-2 font-mono text-[11px]">{r.code}</td>
                                  <td className="px-3 py-2 font-medium">
                                    {getLocalizedName(lang, r)}
                                  </td>
                                  <td className="px-3 py-2 text-end font-mono tabular-nums">
                                    {prods.length}
                                  </td>
                                  <td className="px-3 py-2 text-end font-mono tabular-nums">
                                    {units}
                                  </td>
                                  <td className="px-3 py-2 text-end font-mono tabular-nums">
                                    {formatCurrency(cost)}
                                  </td>
                                  <td className="px-3 py-2 text-end font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                                    {formatCurrency(retail)}
                                  </td>
                                  <td className="px-3 py-2 text-end">
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          runProtected(() => {
                                            setEditingRack(r);
                                            setRackModalOpen(true);
                                          })
                                        }
                                        className="rounded-md p-1 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                                        aria-label={t.actions.edit}
                                      >
                                        <Edit3 className="h-3.5 w-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteRack(r)}
                                        className="rounded-md p-1 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                                        aria-label={t.actions.delete}
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </main>

          {/* Clean Footer with Required Attribution */}
          <footer className="border-t border-slate-200 bg-white px-5 py-3 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            <div className="flex flex-col items-center justify-between gap-1.5 sm:flex-row">
              <span>DHANSHIRI — {t.brandSubtitle}</span>
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {t.developedBy}
              </span>
            </div>
          </footer>
        </div>
      </div>

      {/* Modals */}
      <PrintSectionModal
        section={printSection}
        onClose={() => setPrintSection(null)}
        store={store}
        selectedRackId={selectedRackId}
        lang={lang}
        t={t}
      />

      <BarcodeScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        products={store.products}
        racks={store.racks}
        lang={lang}
        t={t}
        onQuickSale={(product) =>
          runProtected(() => {
            setEditingSale(null);
            setPreselectedProduct(product);
            setSaleModalOpen(true);
          })
        }
        onQuickStockIn={(product) =>
          runProtected(() => {
            setEditingStockIn(null);
            setPreselectedProduct(product);
            setStockInModalOpen(true);
          })
        }
        onQuickDamage={(product) =>
          runProtected(() => {
            setEditingDamage(null);
            setPreselectedProduct(product);
            setDamageModalOpen(true);
          })
        }
        onCreateWithCode={(code) => openAddProduct(code)}
      />

      <LoginModal
        open={loginOpen}
        onClose={() => {
          setLoginOpen(false);
          setPendingProtectedAction(null);
        }}
        onLogin={handleLogin}
        t={t}
      />

      <BackupDataModal
        open={backupModalOpen}
        onClose={() => setBackupModalOpen(false)}
        t={t}
        onDownloadBackup={handleDownloadBackup}
        onRestoreBackup={handleRestoreBackup}
        onClearAllData={handleClearAllData}
      />

      <ConfirmDeleteModal
        open={Boolean(confirmDelete)}
        itemLabel={confirmDelete?.label || ''}
        t={t}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => confirmDelete?.onConfirm()}
      />

      <ProductFormModal
        open={productModalOpen}
        onClose={() => setProductModalOpen(false)}
        initialProduct={editingProduct}
        prefillBarcode={prefillBarcode}
        racks={store.racks}
        lang={lang}
        t={t}
        onSubmit={handleSaveProduct}
      />

      <RackFormModal
        open={rackModalOpen}
        onClose={() => setRackModalOpen(false)}
        initialRack={editingRack}
        t={t}
        onSubmit={handleSaveRack}
      />

      <SaleFormModal
        open={saleModalOpen}
        onClose={() => {
          setSaleModalOpen(false);
          setEditingSale(null);
        }}
        products={store.products}
        preselectedProduct={preselectedProduct}
        initialSale={editingSale}
        lang={lang}
        t={t}
        onSubmit={handleSaveSale}
      />

      <CustomSaleFormModal
        open={customSaleModalOpen}
        onClose={() => {
          setCustomSaleModalOpen(false);
          setEditingCustomSale(null);
        }}
        initialCustomSale={editingCustomSale}
        t={t}
        onSubmit={handleSaveCustomSale}
      />

      <StockInFormModal
        open={stockInModalOpen}
        onClose={() => {
          setStockInModalOpen(false);
          setEditingStockIn(null);
        }}
        products={store.products}
        preselectedProduct={preselectedProduct}
        initialStockIn={editingStockIn}
        lang={lang}
        t={t}
        onSubmit={handleSaveStockIn}
      />

      <DamageFormModal
        open={damageModalOpen}
        onClose={() => {
          setDamageModalOpen(false);
          setEditingDamage(null);
        }}
        products={store.products}
        preselectedProduct={preselectedProduct}
        initialDamage={editingDamage}
        lang={lang}
        t={t}
        onSubmit={handleSaveDamage}
      />
    </div>
  );
}

function SectionToolbar({
  query,
  onQueryChange,
  historyOpen,
  historyCount,
  onToggleHistory,
  t,
}: {
  query: string;
  onQueryChange: (val: string) => void;
  historyOpen: boolean;
  historyCount: number;
  onToggleHistory: () => void;
  t: (typeof TRANSLATIONS)['en'];
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-900">
      <div className="relative min-w-[200px] flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 rtl:right-2.5 rtl:left-auto" />
        <input
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder={t.actions.searchSection}
          className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 rtl:pr-8 rtl:pl-3"
        />
      </div>
      <button
        type="button"
        onClick={onToggleHistory}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
          historyOpen
            ? 'border-emerald-700 bg-emerald-700 text-white'
            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
        }`}
      >
        <History className="h-3.5 w-3.5" />
        <span>{historyOpen ? t.actions.hideHistory : t.actions.history}</span>
        <span className="font-mono text-[11px] opacity-80">({historyCount})</span>
      </button>
    </div>
  );
}

function SectionHistoryPanel({
  records,
  lang,
  t,
  onClose,
}: {
  records: HistoryRecord[];
  lang: LanguageCode;
  t: (typeof TRANSLATIONS)['en'];
  onClose: () => void;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <History className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
          <h2 className="font-display text-xs font-bold text-slate-900 dark:text-slate-100">
            {t.history.title}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label={t.actions.close}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      {records.length === 0 ? (
        <p className="py-2 text-xs text-slate-500 dark:text-slate-400">{t.history.empty}</p>
      ) : (
        <div className="max-h-56 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
          {records.map((h) => (
            <div key={h.id} className="flex items-start justify-between gap-3 py-1.5 text-xs">
              <div className="min-w-0">
                <p className="font-medium text-slate-900 dark:text-slate-100">
                  <span className="font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                    [{t.history.actions[h.action]}]
                  </span>{' '}
                  {h.entityName}
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">{h.details}</p>
              </div>
              <div className="shrink-0 text-end">
                <p className="text-[10px] font-medium text-slate-600 dark:text-slate-300">
                  {t.history.actor}: {h.actor}
                </p>
                <p className="font-mono text-[10px] tabular-nums text-slate-500">
                  {formatDateTime(h.timestamp, lang)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SectionHeader({
  title,
  printLabel,
  onPrint,
  actions,
}: {
  title: string;
  printLabel: string;
  onPrint: () => void;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5">
      <h1 className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-xl">
        {title}
      </h1>
      <div className="flex flex-wrap items-center gap-1.5">
        {actions}
        <button
          type="button"
          onClick={onPrint}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
        >
          <Printer className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
          <span>{printLabel}</span>
        </button>
      </div>
    </div>
  );
}

function MetricCard({
  color,
  label,
  value,
  sub,
}: {
  color: keyof typeof RACK_CARD_PALETTE;
  label: string;
  value: string;
  sub: string;
}) {
  const palette = RACK_CARD_PALETTE[color];
  return (
    <div className={`rounded-xl border p-3.5 ${palette.bg} ${palette.border}`}>
      <p className={`text-[11px] font-semibold ${palette.accentText}`}>{label}</p>
      <p className={`mt-1 font-mono text-lg font-bold tabular-nums ${palette.titleText}`}>
        {value}
      </p>
      <p className="mt-0.5 truncate text-[11px] text-slate-600 dark:text-slate-400">{sub}</p>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
      {message}
    </div>
  );
}
