import { AlertTriangle, Download, Lock, Trash2, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getLocalizedName, TranslationDictionary } from '../i18n/translations';
import type {
  CustomSaleRecord,
  DamageLogRecord,
  LanguageCode,
  Product,
  Rack,
  RackColor,
  SaleRecord,
  StockInRecord,
  StoreSnapshot,
} from '../types/inventory';
import { formatCurrency, RACK_CARD_PALETTE, RACK_COLORS } from '../utils/themeColors';

const inputCls =
  'w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100';
const labelCls = 'mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300';

function ModalFrame({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

/* 1. Manager Login Modal */
export function LoginModal({
  open,
  onClose,
  onLogin,
  t,
}: {
  open: boolean;
  onClose: () => void;
  onLogin: (username: string, password: string) => Promise<string | null>;
  t: TranslationDictionary;
}) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setError(null);
      setUsername('');
      setPassword('');
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const err = await onLogin(username, password);
    setLoading(false);
    if (err) setError(err);
    else onClose();
  };

  return (
    <ModalFrame title={t.auth.title} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-200">
          <Lock className="h-4 w-4 shrink-0" />
          <span>{t.auth.protectedNotice}</span>
        </div>

        {error && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
            {error}
          </p>
        )}

        <div>
          <label className={labelCls}>{t.auth.username}</label>
          <input
            type="text"
            required
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>{t.auth.password}</label>
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className={inputCls}
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {t.actions.cancel}
          </button>
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-emerald-700 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            {t.auth.signIn}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

/* 2. Product Add / Edit Modal */
export function ProductFormModal({
  open,
  onClose,
  initialProduct,
  prefillBarcode,
  racks,
  lang,
  t,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  initialProduct: Product | null;
  prefillBarcode?: string;
  racks: Rack[];
  lang: LanguageCode;
  t: TranslationDictionary;
  onSubmit: (payload: Partial<Product>, existingId?: string) => Promise<string | null>;
}) {
  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState('');
  const [name, setName] = useState('');
  const [nameBn, setNameBn] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [category, setCategory] = useState('Grains & Staples');
  const [rackId, setRackId] = useState(racks[0]?.id || '');
  const [buyPrice, setBuyPrice] = useState('100');
  const [sellPrice, setSellPrice] = useState('125');
  const [stockQuantity, setStockQuantity] = useState('20');
  const [lowStockThreshold, setLowStockThreshold] = useState('10');
  const [unit, setUnit] = useState('pcs');
  const [batchNumber, setBatchNumber] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [supplier, setSupplier] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initialProduct) {
      setSku(initialProduct.sku);
      setBarcode(initialProduct.barcode);
      setName(initialProduct.name);
      setNameBn(initialProduct.nameBn || '');
      setNameAr(initialProduct.nameAr || '');
      setCategory(initialProduct.category);
      setRackId(initialProduct.rackId);
      setBuyPrice(String(initialProduct.buyPrice));
      setSellPrice(String(initialProduct.sellPrice));
      setStockQuantity(String(initialProduct.stockQuantity));
      setLowStockThreshold(String(initialProduct.lowStockThreshold));
      setUnit(initialProduct.unit);
      setBatchNumber(initialProduct.batchNumber || '');
      setExpiryDate(initialProduct.expiryDate || '');
      setSupplier(initialProduct.supplier || '');
    } else {
      const rand = Math.floor(1000 + Math.random() * 9000);
      setSku(`DHN-${rand}`);
      setBarcode(prefillBarcode || `8941100${rand}1`);
      setName('');
      setNameBn('');
      setNameAr('');
      setCategory('Groceries');
      setRackId(racks[0]?.id || '');
      setBuyPrice('100');
      setSellPrice('125');
      setStockQuantity('20');
      setLowStockThreshold('10');
      setUnit('pcs');
      setBatchNumber('');
      setExpiryDate('');
      setSupplier('');
    }
  }, [open, initialProduct, prefillBarcode, racks]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const err = await onSubmit(
      {
        sku,
        barcode,
        name,
        nameBn,
        nameAr,
        category,
        rackId,
        buyPrice: Number(buyPrice),
        sellPrice: Number(sellPrice),
        stockQuantity: Number(stockQuantity),
        lowStockThreshold: Number(lowStockThreshold),
        unit,
        batchNumber,
        expiryDate,
        supplier,
      },
      initialProduct?.id
    );
    if (err) setError(err);
    else onClose();
  };

  return (
    <ModalFrame
      title={initialProduct ? `${t.actions.edit}: ${initialProduct.name}` : t.actions.addProduct}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
            {error}
          </p>
        )}

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label className={labelCls}>{t.fields.sku}</label>
            <input required value={sku} onChange={(e) => setSku(e.target.value)} className={`${inputCls} font-mono`} />
          </div>
          <div>
            <label className={labelCls}>{t.fields.barcode}</label>
            <input required value={barcode} onChange={(e) => setBarcode(e.target.value)} className={`${inputCls} font-mono`} />
          </div>
        </div>

        <div>
          <label className={labelCls}>{t.fields.name}</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label className={labelCls}>{t.fields.nameBn}</label>
            <input value={nameBn} onChange={(e) => setNameBn(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{t.fields.nameAr}</label>
            <input dir="rtl" value={nameAr} onChange={(e) => setNameAr(e.target.value)} className={inputCls} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label className={labelCls}>{t.fields.category}</label>
            <input required value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{t.fields.rack}</label>
            <select required value={rackId} onChange={(e) => setRackId(e.target.value)} className={inputCls}>
              {racks.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.code} — {getLocalizedName(lang, r)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
          <div>
            <label className={labelCls}>{t.fields.buyPrice}</label>
            <input type="number" step="0.01" min="0" required value={buyPrice} onChange={(e) => setBuyPrice(e.target.value)} className={`${inputCls} font-mono`} />
          </div>
          <div>
            <label className={labelCls}>{t.fields.sellPrice}</label>
            <input type="number" step="0.01" min="0" required value={sellPrice} onChange={(e) => setSellPrice(e.target.value)} className={`${inputCls} font-mono`} />
          </div>
          <div>
            <label className={labelCls}>{t.fields.stock}</label>
            <input type="number" min="0" required value={stockQuantity} onChange={(e) => setStockQuantity(e.target.value)} className={`${inputCls} font-mono`} />
          </div>
          <div>
            <label className={labelCls}>{t.fields.threshold}</label>
            <input type="number" min="1" required value={lowStockThreshold} onChange={(e) => setLowStockThreshold(e.target.value)} className={`${inputCls} font-mono`} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div>
            <label className={labelCls}>{t.fields.unit}</label>
            <input required value={unit} onChange={(e) => setUnit(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{t.fields.batch}</label>
            <input value={batchNumber} onChange={(e) => setBatchNumber(e.target.value)} className={`${inputCls} font-mono`} />
          </div>
          <div>
            <label className={labelCls}>{t.fields.expiry}</label>
            <input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} className={inputCls} />
          </div>
        </div>

        <div>
          <label className={labelCls}>{t.fields.supplier}</label>
          <input value={supplier} onChange={(e) => setSupplier(e.target.value)} className={inputCls} />
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300">
            {t.actions.cancel}
          </button>
          <button type="submit" className="rounded-xl bg-emerald-700 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-800">
            {t.actions.save}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

/* 3. Rack Create / Edit Modal */
export function RackFormModal({
  open,
  onClose,
  initialRack,
  t,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  initialRack: Rack | null;
  t: TranslationDictionary;
  onSubmit: (payload: Partial<Rack>, existingId?: string) => Promise<string | null>;
}) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [nameBn, setNameBn] = useState('');
  const [nameAr, setNameAr] = useState('');
  const [location, setLocation] = useState('');
  const [capacity, setCapacity] = useState('200');
  const [color, setColor] = useState<RackColor>('emerald');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initialRack) {
      setCode(initialRack.code);
      setName(initialRack.name);
      setNameBn(initialRack.nameBn || '');
      setNameAr(initialRack.nameAr || '');
      setLocation(initialRack.location);
      setCapacity(String(initialRack.capacity));
      setColor(initialRack.color);
      setNotes(initialRack.notes || '');
    } else {
      setCode(`R-0${Math.floor(6 + Math.random() * 9)}`);
      setName('');
      setNameBn('');
      setNameAr('');
      setLocation('Main Floor');
      setCapacity('200');
      setColor('emerald');
      setNotes('');
    }
  }, [open, initialRack]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = await onSubmit(
      { code, name, nameBn, nameAr, location, capacity: Number(capacity), color, notes },
      initialRack?.id
    );
    if (err) setError(err);
    else onClose();
  };

  return (
    <ModalFrame
      title={initialRack ? `${t.actions.edit}: ${initialRack.name}` : t.actions.addRack}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
            {error}
          </p>
        )}

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div>
            <label className={labelCls}>{t.fields.code}</label>
            <input required value={code} onChange={(e) => setCode(e.target.value)} className={`${inputCls} font-mono`} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>{t.fields.rack}</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Rack 6 · Frozen Halal" className={inputCls} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label className={labelCls}>{t.fields.nameBn}</label>
            <input value={nameBn} onChange={(e) => setNameBn(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{t.fields.nameAr}</label>
            <input dir="rtl" value={nameAr} onChange={(e) => setNameAr(e.target.value)} className={inputCls} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label className={labelCls}>{t.fields.location}</label>
            <input required value={location} onChange={(e) => setLocation(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{t.fields.capacity}</label>
            <input type="number" min="1" required value={capacity} onChange={(e) => setCapacity(e.target.value)} className={`${inputCls} font-mono`} />
          </div>
        </div>

        <div>
          <label className={labelCls}>{t.fields.colorTheme}</label>
          <div className="mt-1.5 flex flex-wrap gap-2.5">
            {RACK_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium capitalize transition-all ${
                  color === c
                    ? 'border-slate-900 ring-2 ring-emerald-500/30 dark:border-white'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                <span className={`h-3 w-3 rounded-full ${RACK_CARD_PALETTE[c].swatch}`} />
                <span>{c}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className={labelCls}>{t.fields.notes}</label>
          <input value={notes} onChange={(e) => setNotes(e.target.value)} className={inputCls} />
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300">
            {t.actions.cancel}
          </button>
          <button type="submit" className="rounded-xl bg-emerald-700 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-800">
            {t.actions.save}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

/* 4. Record / Edit Standard Sale Modal */
export function SaleFormModal({
  open,
  onClose,
  products,
  preselectedProduct,
  initialSale,
  lang,
  t,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  products: Product[];
  preselectedProduct: Product | null;
  initialSale?: SaleRecord | null;
  lang: LanguageCode;
  t: TranslationDictionary;
  onSubmit: (
    payload: {
      productId: string;
      quantity: number;
      unitPrice: number;
      discount: number;
      paymentMethod: 'cash' | 'card' | 'mobile';
      customerName: string;
    },
    existingId?: string
  ) => Promise<string | null>;
}) {
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unitPrice, setUnitPrice] = useState('0');
  const [discount, setDiscount] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'mobile'>('cash');
  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initialSale) {
      setProductId(initialSale.productId);
      setQuantity(String(initialSale.quantity));
      setUnitPrice(String(initialSale.unitPrice));
      setDiscount(String(initialSale.discount));
      setPaymentMethod(initialSale.paymentMethod);
      setCustomerName(initialSale.customerName || 'Walk-in Customer');
      return;
    }
    const target = preselectedProduct || products.find((p) => p.stockQuantity > 0) || products[0];
    if (target) {
      setProductId(target.id);
      setUnitPrice(String(target.sellPrice));
    }
    setQuantity('1');
    setDiscount('0');
    setPaymentMethod('cash');
    setCustomerName('Walk-in Customer');
  }, [open, preselectedProduct, initialSale, products]);

  if (!open) return null;

  const selected = products.find((p) => p.id === productId);
  const qty = Math.max(0, Number(quantity) || 0);
  const price = Math.max(0, Number(unitPrice) || 0);
  const disc = Math.max(0, Number(discount) || 0);
  const total = Math.max(0, qty * price - disc);
  const buyUnitCost = initialSale ? initialSale.buyPrice : selected?.buyPrice || 0;
  const estProfit = total - qty * buyUnitCost;

  const handleProductChange = (id: string) => {
    setProductId(id);
    const found = products.find((p) => p.id === id);
    if (found) setUnitPrice(String(found.sellPrice));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = await onSubmit(
      {
        productId,
        quantity: qty,
        unitPrice: price,
        discount: disc,
        paymentMethod,
        customerName,
      },
      initialSale?.id
    );
    if (err) setError(err);
    else onClose();
  };

  return (
    <ModalFrame
      title={initialSale ? `${t.actions.edit}: ${initialSale.invoiceNo}` : t.actions.recordSale}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
            {error}
          </p>
        )}

        <div>
          <label className={labelCls}>{t.fields.name}</label>
          {initialSale ? (
            <input
              disabled
              value={`${initialSale.sku} — ${initialSale.productName}`}
              className={`${inputCls} opacity-75`}
            />
          ) : (
            <select
              required
              value={productId}
              onChange={(e) => handleProductChange(e.target.value)}
              className={inputCls}
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.sku} — {getLocalizedName(lang, p)} ({p.stockQuantity} {p.unit})
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="grid grid-cols-3 gap-3.5">
          <div>
            <label className={labelCls}>{t.fields.quantity}</label>
            <input
              type="number"
              min="1"
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className={labelCls}>{t.fields.sellPrice}</label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={unitPrice}
              onChange={(e) => setUnitPrice(e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className={labelCls}>{t.fields.discount}</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label className={labelCls}>{t.fields.paymentMethod}</label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as 'cash' | 'card' | 'mobile')}
              className={inputCls}
            >
              <option value="cash">{t.payments.cash}</option>
              <option value="card">{t.payments.card}</option>
              <option value="mobile">{t.payments.mobile}</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>{t.fields.customer}</label>
            <input
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className={inputCls}
            />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 dark:border-emerald-800/70 dark:bg-emerald-950/30">
          <div>
            <p className="text-xs text-slate-600 dark:text-slate-400">{t.fields.total}</p>
            <p className="font-mono text-lg font-bold tabular-nums text-emerald-800 dark:text-emerald-300">
              {formatCurrency(total)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-600 dark:text-slate-400">{t.fields.profit}</p>
            <p className="font-mono text-base font-bold tabular-nums text-slate-900 dark:text-slate-100">
              {formatCurrency(estProfit)}
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
          >
            {t.actions.cancel}
          </button>
          <button
            type="submit"
            className="rounded-xl bg-emerald-700 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            {initialSale ? t.actions.save : t.actions.confirm}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

/* 5. Record / Edit Custom / Wholesale Sale Modal */
export function CustomSaleFormModal({
  open,
  onClose,
  initialCustomSale,
  t,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  initialCustomSale?: CustomSaleRecord | null;
  t: TranslationDictionary;
  onSubmit: (payload: Partial<CustomSaleRecord>, existingId?: string) => Promise<string | null>;
}) {
  const [title, setTitle] = useState('');
  const [saleType, setSaleType] = useState<'wholesale' | 'custom_order' | 'adjustment'>('wholesale');
  const [customerName, setCustomerName] = useState('');
  const [itemsSummary, setItemsSummary] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [grossAmount, setGrossAmount] = useState('0');
  const [discount, setDiscount] = useState('0');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initialCustomSale) {
      setTitle(initialCustomSale.title);
      setSaleType(initialCustomSale.saleType);
      setCustomerName(initialCustomSale.customerName);
      setItemsSummary(initialCustomSale.itemsSummary);
      setQuantity(String(initialCustomSale.quantity));
      setGrossAmount(String(initialCustomSale.grossAmount));
      setDiscount(String(initialCustomSale.discount));
      setNotes(initialCustomSale.notes || '');
    } else {
      setTitle('');
      setSaleType('wholesale');
      setCustomerName('');
      setItemsSummary('');
      setQuantity('1');
      setGrossAmount('0');
      setDiscount('0');
      setNotes('');
    }
  }, [open, initialCustomSale]);

  if (!open) return null;

  const net = Math.max(0, (Number(grossAmount) || 0) - (Number(discount) || 0));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = await onSubmit(
      {
        title,
        saleType,
        customerName,
        itemsSummary,
        quantity: Number(quantity),
        grossAmount: Number(grossAmount),
        discount: Number(discount),
        notes,
      },
      initialCustomSale?.id
    );
    if (err) setError(err);
    else onClose();
  };

  return (
    <ModalFrame
      title={
        initialCustomSale
          ? `${t.actions.edit}: ${initialCustomSale.referenceNo}`
          : t.actions.recordCustomSale
      }
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
            {error}
          </p>
        )}

        <div>
          <label className={labelCls}>{t.fields.title}</label>
          <input required value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} />
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label className={labelCls}>{t.fields.saleType}</label>
            <select
              value={saleType}
              onChange={(e) =>
                setSaleType(e.target.value as 'wholesale' | 'custom_order' | 'adjustment')
              }
              className={inputCls}
            >
              <option value="wholesale">{t.saleTypes.wholesale}</option>
              <option value="custom_order">{t.saleTypes.custom_order}</option>
              <option value="adjustment">{t.saleTypes.adjustment}</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>{t.fields.customer}</label>
            <input
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className={inputCls}
            />
          </div>
        </div>

        <div>
          <label className={labelCls}>{t.fields.itemsSummary}</label>
          <input
            required
            value={itemsSummary}
            onChange={(e) => setItemsSummary(e.target.value)}
            className={inputCls}
          />
        </div>

        <div className="grid grid-cols-3 gap-3.5">
          <div>
            <label className={labelCls}>{t.fields.quantity}</label>
            <input
              type="number"
              min="1"
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className={labelCls}>{t.fields.grossAmount}</label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={grossAmount}
              onChange={(e) => setGrossAmount(e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className={labelCls}>{t.fields.discount}</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
        </div>

        <div>
          <label className={labelCls}>{t.fields.notes}</label>
          <input value={notes} onChange={(e) => setNotes(e.target.value)} className={inputCls} />
        </div>

        <div className="flex items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 dark:border-indigo-800/70 dark:bg-indigo-950/30">
          <span className="text-xs font-semibold text-indigo-900 dark:text-indigo-200">
            {t.fields.netAmount}
          </span>
          <span className="font-mono text-lg font-bold tabular-nums text-indigo-800 dark:text-indigo-300">
            {formatCurrency(net)}
          </span>
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
          >
            {t.actions.cancel}
          </button>
          <button
            type="submit"
            className="rounded-xl bg-indigo-700 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-800"
          >
            {t.actions.save}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

/* 6. Supplier Stock-In Add / Edit Modal */
export function StockInFormModal({
  open,
  onClose,
  products,
  preselectedProduct,
  initialStockIn,
  lang,
  t,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  products: Product[];
  preselectedProduct: Product | null;
  initialStockIn?: StockInRecord | null;
  lang: LanguageCode;
  t: TranslationDictionary;
  onSubmit: (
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
  ) => Promise<string | null>;
}) {
  const [productId, setProductId] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [quantityAdded, setQuantityAdded] = useState('10');
  const [unitCost, setUnitCost] = useState('0');
  const [batchNumber, setBatchNumber] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initialStockIn) {
      setProductId(initialStockIn.productId);
      setSupplierName(initialStockIn.supplierName);
      setQuantityAdded(String(initialStockIn.quantityAdded));
      setUnitCost(String(initialStockIn.unitCost));
      setBatchNumber(initialStockIn.batchNumber || '');
      setExpiryDate(initialStockIn.expiryDate || '');
      setNotes(initialStockIn.notes || '');
      return;
    }
    const target = preselectedProduct || products[0];
    if (target) {
      setProductId(target.id);
      setSupplierName(target.supplier || '');
      setUnitCost(String(target.buyPrice));
      setBatchNumber(target.batchNumber || '');
      setExpiryDate(target.expiryDate || '');
    }
    setQuantityAdded('10');
    setNotes('');
  }, [open, preselectedProduct, initialStockIn, products]);

  if (!open) return null;

  const handleProductChange = (id: string) => {
    setProductId(id);
    const found = products.find((p) => p.id === id);
    if (found) {
      setSupplierName(found.supplier || '');
      setUnitCost(String(found.buyPrice));
      setBatchNumber(found.batchNumber || '');
      setExpiryDate(found.expiryDate || '');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = await onSubmit(
      {
        productId,
        supplierName,
        quantityAdded: Number(quantityAdded),
        unitCost: Number(unitCost),
        batchNumber,
        expiryDate,
        notes,
      },
      initialStockIn?.id
    );
    if (err) setError(err);
    else onClose();
  };

  return (
    <ModalFrame
      title={
        initialStockIn ? `${t.actions.edit}: ${initialStockIn.referenceNo}` : t.actions.stockIn
      }
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
            {error}
          </p>
        )}

        <div>
          <label className={labelCls}>{t.fields.name}</label>
          {initialStockIn ? (
            <input
              disabled
              value={`${initialStockIn.sku} — ${initialStockIn.productName}`}
              className={`${inputCls} opacity-75`}
            />
          ) : (
            <select
              required
              value={productId}
              onChange={(e) => handleProductChange(e.target.value)}
              className={inputCls}
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.sku} — {getLocalizedName(lang, p)} ({p.stockQuantity} {p.unit})
                </option>
              ))}
            </select>
          )}
        </div>

        <div>
          <label className={labelCls}>{t.fields.supplier}</label>
          <input
            required
            value={supplierName}
            onChange={(e) => setSupplierName(e.target.value)}
            className={inputCls}
          />
        </div>

        <div className="grid grid-cols-2 gap-3.5">
          <div>
            <label className={labelCls}>{t.fields.quantity}</label>
            <input
              type="number"
              min="1"
              required
              value={quantityAdded}
              onChange={(e) => setQuantityAdded(e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className={labelCls}>{t.fields.unitCost}</label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={unitCost}
              onChange={(e) => setUnitCost(e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3.5">
          <div>
            <label className={labelCls}>{t.fields.batch}</label>
            <input
              value={batchNumber}
              onChange={(e) => setBatchNumber(e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className={labelCls}>{t.fields.expiry}</label>
            <input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className={inputCls}
            />
          </div>
        </div>

        <div>
          <label className={labelCls}>{t.fields.notes}</label>
          <input value={notes} onChange={(e) => setNotes(e.target.value)} className={inputCls} />
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
          >
            {t.actions.cancel}
          </button>
          <button
            type="submit"
            className="rounded-xl bg-sky-700 px-5 py-2 text-xs font-semibold text-white hover:bg-sky-800"
          >
            {t.actions.save}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

/* 7. Log / Edit Damage & Expiry Modal */
export function DamageFormModal({
  open,
  onClose,
  products,
  preselectedProduct,
  initialDamage,
  lang,
  t,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  products: Product[];
  preselectedProduct: Product | null;
  initialDamage?: DamageLogRecord | null;
  lang: LanguageCode;
  t: TranslationDictionary;
  onSubmit: (
    payload: {
      productId: string;
      quantity: number;
      reason: DamageLogRecord['reason'];
      notes: string;
    },
    existingId?: string
  ) => Promise<string | null>;
}) {
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [reason, setReason] = useState<DamageLogRecord['reason']>('broken');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initialDamage) {
      setProductId(initialDamage.productId);
      setQuantity(String(initialDamage.quantity));
      setReason(initialDamage.reason);
      setNotes(initialDamage.notes || '');
      return;
    }
    const target = preselectedProduct || products.find((p) => p.stockQuantity > 0) || products[0];
    if (target) setProductId(target.id);
    setQuantity('1');
    setReason('broken');
    setNotes('');
  }, [open, preselectedProduct, initialDamage, products]);

  if (!open) return null;

  const selected = products.find((p) => p.id === productId);
  const unitCost = initialDamage ? initialDamage.unitCost : selected?.buyPrice || 0;
  const estLoss = (Number(quantity) || 0) * unitCost;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = await onSubmit(
      {
        productId,
        quantity: Number(quantity),
        reason,
        notes,
      },
      initialDamage?.id
    );
    if (err) setError(err);
    else onClose();
  };

  return (
    <ModalFrame
      title={initialDamage ? `${t.actions.edit}: ${initialDamage.productName}` : t.actions.logDamage}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
            {error}
          </p>
        )}

        <div>
          <label className={labelCls}>{t.fields.name}</label>
          {initialDamage ? (
            <input
              disabled
              value={`${initialDamage.sku} — ${initialDamage.productName}`}
              className={`${inputCls} opacity-75`}
            />
          ) : (
            <select
              required
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className={inputCls}
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.sku} — {getLocalizedName(lang, p)} ({p.stockQuantity} {p.unit})
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3.5">
          <div>
            <label className={labelCls}>{t.fields.quantity}</label>
            <input
              type="number"
              min="1"
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className={labelCls}>{t.fields.reason}</label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as DamageLogRecord['reason'])}
              className={inputCls}
            >
              <option value="expired">{t.reasons.expired}</option>
              <option value="broken">{t.reasons.broken}</option>
              <option value="spoiled">{t.reasons.spoiled}</option>
              <option value="packaging">{t.reasons.packaging}</option>
              <option value="other">{t.reasons.other}</option>
            </select>
          </div>
        </div>

        <div>
          <label className={labelCls}>{t.fields.notes}</label>
          <input value={notes} onChange={(e) => setNotes(e.target.value)} className={inputCls} />
        </div>

        <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 dark:border-rose-800/70 dark:bg-rose-950/30">
          <span className="text-xs font-semibold text-rose-900 dark:text-rose-200">
            {t.fields.lossValue}
          </span>
          <span className="font-mono text-lg font-bold tabular-nums text-rose-800 dark:text-rose-300">
            {formatCurrency(estLoss)}
          </span>
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
          >
            {t.actions.cancel}
          </button>
          <button
            type="submit"
            className="rounded-xl bg-rose-700 px-5 py-2 text-xs font-semibold text-white hover:bg-rose-800"
          >
            {t.actions.save}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

/* 8. Site Backup, Restore & Remove All Data Modal */
export function BackupDataModal({
  open,
  onClose,
  t,
  onDownloadBackup,
  onRestoreBackup,
  onClearAllData,
}: {
  open: boolean;
  onClose: () => void;
  t: TranslationDictionary;
  onDownloadBackup: () => Promise<string | null>;
  onRestoreBackup: (payload: { store?: Partial<StoreSnapshot> } & Partial<StoreSnapshot>) => Promise<string | null>;
  onClearAllData: () => Promise<string | null>;
}) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (open) {
      setConfirmClear(false);
      setFeedback(null);
    }
  }, [open]);

  if (!open) return null;

  const handleDownload = async () => {
    setBusy(true);
    setFeedback(null);
    const err = await onDownloadBackup();
    setBusy(false);
    if (err) setFeedback({ type: 'err', text: err });
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setFeedback(null);
    try {
      const raw = await file.text();
      const parsed = JSON.parse(raw) as { store?: Partial<StoreSnapshot> } & Partial<StoreSnapshot>;
      const err = await onRestoreBackup(parsed);
      if (err) setFeedback({ type: 'err', text: err });
      else setFeedback({ type: 'ok', text: t.backup.restoreSuccess });
    } catch {
      setFeedback({ type: 'err', text: t.backup.invalidFile });
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleClearAll = async () => {
    setBusy(true);
    setFeedback(null);
    const err = await onClearAllData();
    setBusy(false);
    setConfirmClear(false);
    if (err) setFeedback({ type: 'err', text: err });
    else setFeedback({ type: 'ok', text: t.backup.clearSuccess });
  };

  return (
    <ModalFrame title={t.backup.modalTitle} onClose={onClose}>
      <div className="space-y-4">
        {feedback && (
          <p
            className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
              feedback.type === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200'
            }`}
          >
            {feedback.text}
          </p>
        )}

        {/* Export Backup */}
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-800/70 dark:bg-emerald-950/30">
          <h3 className="font-display text-sm font-bold text-emerald-950 dark:text-emerald-200">
            {t.backup.exportTitle}
          </h3>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{t.backup.exportDesc}</p>
          <button
            type="button"
            disabled={busy}
            onClick={handleDownload}
            className="mt-3 inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{t.backup.downloadBtn}</span>
          </button>
        </div>

        {/* Restore Backup */}
        <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 dark:border-sky-800/70 dark:bg-sky-950/30">
          <h3 className="font-display text-sm font-bold text-sky-950 dark:text-sky-200">
            {t.backup.restoreTitle}
          </h3>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{t.backup.restoreDesc}</p>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFilePick}
            className="hidden"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
            className="mt-3 inline-flex items-center gap-2 rounded-lg bg-sky-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-60"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>{t.backup.selectFileBtn}</span>
          </button>
        </div>

        {/* Remove All Data */}
        <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 dark:border-rose-800/70 dark:bg-rose-950/30">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
            <div className="flex-1">
              <h3 className="font-display text-sm font-bold text-rose-950 dark:text-rose-200">
                {t.backup.clearTitle}
              </h3>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{t.backup.clearDesc}</p>

              {!confirmClear ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmClear(true)}
                  className="mt-3 inline-flex items-center gap-2 rounded-lg bg-rose-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-60"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{t.backup.clearBtn}</span>
                </button>
              ) : (
                <div className="mt-3 space-y-2.5 rounded-lg border border-rose-300 bg-white p-3 dark:border-rose-700 dark:bg-slate-900">
                  <p className="text-xs font-medium text-rose-700 dark:text-rose-300">
                    {t.backup.clearWarning}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleClearAll}
                      className="rounded-lg bg-rose-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-60"
                    >
                      {t.backup.clearConfirmBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="rounded-lg border border-slate-300 px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
                    >
                      {t.actions.cancel}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </ModalFrame>
  );
}

/* 9. Reusable Delete Confirmation Modal */
export function ConfirmDeleteModal({
  open,
  itemLabel,
  t,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  itemLabel: string;
  t: TranslationDictionary;
  onCancel: () => void;
  onConfirm: () => Promise<void> | void;
}) {
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const handleConfirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalFrame title={t.confirm.deleteTitle} onClose={onCancel}>
      <div className="space-y-4">
        <p className="text-sm text-slate-700 dark:text-slate-200">{t.confirm.deleteDesc}</p>
        <p className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200">
          {itemLabel}
        </p>
        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
          >
            {t.actions.cancel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleConfirm}
            className="rounded-xl bg-rose-700 px-5 py-2 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-60"
          >
            {t.actions.delete}
          </button>
        </div>
      </div>
    </ModalFrame>
  );
}
