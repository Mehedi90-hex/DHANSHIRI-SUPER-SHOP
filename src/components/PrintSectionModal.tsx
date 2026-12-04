import { Printer, X } from 'lucide-react';
import { BISMILLAH, getLocalizedName, TranslationDictionary } from '../i18n/translations';
import type {
  CustomSaleRecord,
  DamageLogRecord,
  LanguageCode,
  Product,
  Rack,
  SaleRecord,
  StockInRecord,
  StoreSnapshot,
} from '../types/inventory';
import { formatCurrency, formatDateTime, getProductStockStatus, isTodayIso } from '../utils/themeColors';
import { IslamicEmblem } from './IslamicEmblem';

export type PrintableSection =
  | 'overview'
  | 'products'
  | 'racks'
  | 'sales'
  | 'customSales'
  | 'stockIn'
  | 'damages'
  | 'reports';

interface PrintSectionModalProps {
  section: PrintableSection | null;
  onClose: () => void;
  store: StoreSnapshot;
  selectedRackId: string;
  lang: LanguageCode;
  t: TranslationDictionary;
}

export function PrintSectionModal({
  section,
  onClose,
  store,
  selectedRackId,
  lang,
  t,
}: PrintSectionModalProps) {
  if (!section) return null;

  const rackMap = new Map<string, Rack>(store.racks.map((r) => [r.id, r]));
  const filteredProducts =
    selectedRackId === 'all'
      ? store.products
      : store.products.filter((p) => p.rackId === selectedRackId);

  const sectionTitleMap: Record<PrintableSection, string> = {
    overview: t.nav.overview,
    products:
      selectedRackId === 'all'
        ? t.nav.products
        : `${t.nav.products} — ${getLocalizedName(lang, rackMap.get(selectedRackId) || { name: '' })}`,
    racks: t.nav.racks,
    sales: t.nav.sales,
    customSales: t.nav.customSales,
    stockIn: t.nav.stockIn,
    damages: t.nav.damages,
    reports: t.nav.reports,
  };

  const todaySales = store.sales.filter((s) => isTodayIso(s.soldAt));
  const todayCustomSales = store.customSales.filter((s) => isTodayIso(s.soldAt));
  const todayDamages = store.damageLogs.filter((d) => isTodayIso(d.loggedAt));

  const totalCostValue = store.products.reduce(
    (sum, p) => sum + p.buyPrice * p.stockQuantity,
    0
  );
  const totalRetailValue = store.products.reduce(
    (sum, p) => sum + p.sellPrice * p.stockQuantity,
    0
  );
  const todaySalesRevenue = todaySales.reduce((s, r) => s + r.totalAmount, 0);
  const todayProfit = todaySales.reduce((s, r) => s + r.profit, 0);
  const todayCustomRevenue = todayCustomSales.reduce((s, r) => s + r.netAmount, 0);
  const todayDamageLoss = todayDamages.reduce((s, r) => s + r.lossValue, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-6 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Modal Control Header */}
        <div className="no-print flex items-center justify-between border-b border-slate-200 px-4 py-2.5 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Printer className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
            <span className="font-display text-xs font-semibold text-slate-900 dark:text-slate-100">
              {sectionTitleMap[section]}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>{t.print.printNow}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              aria-label={t.actions.close}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Sheet Body */}
        <div className="overflow-y-auto bg-white p-4 sm:p-5 text-slate-900">
          <div id="print-sheet" className="mx-auto max-w-4xl bg-white text-slate-900">
            {/* Mandatory Centered Bismillah at Very Top */}
            <div className="print-block mb-1.5 text-center">
              <div className="inline-block rounded border border-emerald-700/60 bg-emerald-50/40 px-4 py-0.5">
                <p
                  dir="rtl"
                  className="font-arabic text-xs sm:text-sm font-bold leading-tight tracking-normal text-emerald-900"
                >
                  {BISMILLAH}
                </p>
              </div>
            </div>

            {/* Print Brand Header */}
            <div className="print-block mb-2.5 flex flex-row items-center justify-between gap-2 border-y border-emerald-200 py-1.5">
              <div className="flex items-center gap-2">
                <IslamicEmblem className="h-6 w-6 text-emerald-800" />
                <div>
                  <h1 className="font-display text-sm font-bold leading-tight tracking-tight text-slate-900">
                    DHANSHIRI
                  </h1>
                  <p className="text-[10px] leading-tight text-slate-600">{t.print.reportTitle}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold leading-tight text-emerald-900">
                  {sectionTitleMap[section]}
                </p>
                <p className="text-[10px] leading-tight tabular-nums text-slate-500">
                  {t.print.generatedOn}: {formatDateTime(new Date().toISOString(), lang)}
                </p>
              </div>
            </div>

            {/* Section Content */}
            {(section === 'overview' || section === 'reports') && (
              <div className="space-y-2.5">
                <div className="print-block grid grid-cols-4 gap-1.5">
                  <PrintStat label={t.metrics.totalProducts} value={String(store.products.length)} />
                  <PrintStat label={t.metrics.activeRacks} value={String(store.racks.length)} />
                  <PrintStat label={t.metrics.inventoryCost} value={formatCurrency(totalCostValue)} />
                  <PrintStat label={t.metrics.retailValue} value={formatCurrency(totalRetailValue)} />
                  <PrintStat label={t.metrics.todaySales} value={formatCurrency(todaySalesRevenue)} />
                  <PrintStat label={t.metrics.todayProfit} value={formatCurrency(todayProfit)} />
                  <PrintStat
                    label={t.metrics.customSalesToday}
                    value={formatCurrency(todayCustomRevenue)}
                  />
                  <PrintStat label={t.metrics.damageLoss} value={formatCurrency(todayDamageLoss)} />
                </div>

                <div>
                  <h2 className="mb-1 text-[11px] font-bold text-slate-800">{t.nav.sales}</h2>
                  <SalesPrintTable sales={todaySales.slice(0, 10)} lang={lang} t={t} />
                </div>

                <div>
                  <h2 className="mb-1 text-[11px] font-bold text-slate-800">{t.nav.damages}</h2>
                  <DamagesPrintTable damages={store.damageLogs.slice(0, 6)} lang={lang} t={t} />
                </div>
              </div>
            )}

            {section === 'products' && (
              <ProductsPrintTable
                products={filteredProducts}
                rackMap={rackMap}
                lang={lang}
                t={t}
              />
            )}

            {section === 'racks' && (
              <RacksPrintTable racks={store.racks} products={store.products} lang={lang} t={t} />
            )}

            {section === 'sales' && <SalesPrintTable sales={store.sales} lang={lang} t={t} />}

            {section === 'customSales' && (
              <CustomSalesPrintTable customSales={store.customSales} lang={lang} t={t} />
            )}

            {section === 'stockIn' && (
              <StockInPrintTable stockIns={store.stockIns} lang={lang} t={t} />
            )}

            {section === 'damages' && (
              <DamagesPrintTable damages={store.damageLogs} lang={lang} t={t} />
            )}

            {/* Print Footer */}
            <div className="print-block mt-2.5 flex flex-row items-center justify-between gap-2 border-t border-slate-200 pt-1.5 text-[10px] text-slate-500">
              <span>DHANSHIRI — Super Shop Inventory Management System</span>
              <span className="font-medium text-slate-700">Developed by Pavel Hossain</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PrintStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded border border-slate-200 bg-slate-50 px-2 py-1">
      <p className="truncate text-[9px] leading-tight text-slate-500">{label}</p>
      <p className="mt-0.5 font-mono text-[11px] font-bold leading-tight tabular-nums text-slate-900">
        {value}
      </p>
    </div>
  );
}

function ProductsPrintTable({
  products,
  rackMap,
  lang,
  t,
}: {
  products: Product[];
  rackMap: Map<string, Rack>;
  lang: LanguageCode;
  t: TranslationDictionary;
}) {
  return (
    <table className="w-full border-collapse text-left text-[10px] leading-snug">
      <thead>
        <tr className="border-b border-slate-300 bg-slate-100 text-slate-700">
          <th className="px-1.5 py-1 font-semibold">{t.fields.sku}</th>
          <th className="px-1.5 py-1 font-semibold">{t.fields.name}</th>
          <th className="px-1.5 py-1 font-semibold">{t.fields.rack}</th>
          <th className="px-1.5 py-1 text-right font-semibold">{t.fields.buyPrice}</th>
          <th className="px-1.5 py-1 text-right font-semibold">{t.fields.sellPrice}</th>
          <th className="px-1.5 py-1 text-right font-semibold">{t.fields.stock}</th>
          <th className="px-1.5 py-1 font-semibold">{t.fields.status}</th>
        </tr>
      </thead>
      <tbody>
        {products.map((p) => {
          const rack = rackMap.get(p.rackId);
          const status = getProductStockStatus(p);
          return (
            <tr key={p.id} className="border-b border-slate-200">
              <td className="px-1.5 py-0.5 font-mono whitespace-nowrap">{p.sku}</td>
              <td className="px-1.5 py-0.5 font-medium">{getLocalizedName(lang, p)}</td>
              <td className="px-1.5 py-0.5 whitespace-nowrap">
                {rack ? getLocalizedName(lang, rack) : '-'}
              </td>
              <td className="px-1.5 py-0.5 text-right font-mono tabular-nums whitespace-nowrap">
                {formatCurrency(p.buyPrice)}
              </td>
              <td className="px-1.5 py-0.5 text-right font-mono tabular-nums whitespace-nowrap">
                {formatCurrency(p.sellPrice)}
              </td>
              <td className="px-1.5 py-0.5 text-right font-mono tabular-nums whitespace-nowrap">
                {p.stockQuantity} {p.unit}
              </td>
              <td className="px-1.5 py-0.5 whitespace-nowrap">{t.status[status]}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function RacksPrintTable({
  racks,
  products,
  lang,
  t,
}: {
  racks: Rack[];
  products: Product[];
  lang: LanguageCode;
  t: TranslationDictionary;
}) {
  return (
    <table className="w-full border-collapse text-left text-[10px] leading-snug">
      <thead>
        <tr className="border-b border-slate-300 bg-slate-100 text-slate-700">
          <th className="px-1.5 py-1 font-semibold">{t.fields.code}</th>
          <th className="px-1.5 py-1 font-semibold">{t.fields.rack}</th>
          <th className="px-1.5 py-1 font-semibold">{t.fields.location}</th>
          <th className="px-1.5 py-1 text-right font-semibold">{t.nav.products}</th>
          <th className="px-1.5 py-1 text-right font-semibold">{t.metrics.totalUnits}</th>
        </tr>
      </thead>
      <tbody>
        {racks.map((r) => {
          const rackProds = products.filter((p) => p.rackId === r.id);
          const units = rackProds.reduce((s, p) => s + p.stockQuantity, 0);
          return (
            <tr key={r.id} className="border-b border-slate-200">
              <td className="px-1.5 py-0.5 font-mono whitespace-nowrap">{r.code}</td>
              <td className="px-1.5 py-0.5 font-medium">{getLocalizedName(lang, r)}</td>
              <td className="px-1.5 py-0.5">{r.location}</td>
              <td className="px-1.5 py-0.5 text-right font-mono tabular-nums whitespace-nowrap">
                {rackProds.length}
              </td>
              <td className="px-1.5 py-0.5 text-right font-mono tabular-nums whitespace-nowrap">
                {units} / {r.capacity}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function SalesPrintTable({
  sales,
  lang,
  t,
}: {
  sales: SaleRecord[];
  lang: LanguageCode;
  t: TranslationDictionary;
}) {
  const totalRev = sales.reduce((s, item) => s + item.totalAmount, 0);
  const totalProfit = sales.reduce((s, item) => s + item.profit, 0);
  return (
    <table className="w-full border-collapse text-left text-[10px] leading-snug">
      <thead>
        <tr className="border-b border-slate-300 bg-slate-100 text-slate-700">
          <th className="px-1.5 py-1 font-semibold">{t.fields.invoice}</th>
          <th className="px-1.5 py-1 font-semibold">{t.fields.name}</th>
          <th className="px-1.5 py-1 text-right font-semibold">{t.fields.quantity}</th>
          <th className="px-1.5 py-1 text-right font-semibold">{t.fields.total}</th>
          <th className="px-1.5 py-1 text-right font-semibold">{t.fields.profit}</th>
          <th className="px-1.5 py-1 font-semibold">{t.fields.date}</th>
        </tr>
      </thead>
      <tbody>
        {sales.map((s) => (
          <tr key={s.id} className="border-b border-slate-200">
            <td className="px-1.5 py-0.5 font-mono whitespace-nowrap">{s.invoiceNo}</td>
            <td className="px-1.5 py-0.5 font-medium">{s.productName}</td>
            <td className="px-1.5 py-0.5 text-right font-mono tabular-nums whitespace-nowrap">
              {s.quantity}
            </td>
            <td className="px-1.5 py-0.5 text-right font-mono tabular-nums whitespace-nowrap">
              {formatCurrency(s.totalAmount)}
            </td>
            <td className="px-1.5 py-0.5 text-right font-mono tabular-nums whitespace-nowrap">
              {formatCurrency(s.profit)}
            </td>
            <td className="px-1.5 py-0.5 tabular-nums whitespace-nowrap">
              {formatDateTime(s.soldAt, lang)}
            </td>
          </tr>
        ))}
        <tr className="bg-slate-50 font-bold">
          <td colSpan={3} className="px-1.5 py-1 text-right">
            {t.print.summaryTotal}
          </td>
          <td className="px-1.5 py-1 text-right font-mono tabular-nums whitespace-nowrap">
            {formatCurrency(totalRev)}
          </td>
          <td className="px-1.5 py-1 text-right font-mono tabular-nums whitespace-nowrap">
            {formatCurrency(totalProfit)}
          </td>
          <td className="px-1.5 py-1" />
        </tr>
      </tbody>
    </table>
  );
}

function CustomSalesPrintTable({
  customSales,
  lang,
  t,
}: {
  customSales: CustomSaleRecord[];
  lang: LanguageCode;
  t: TranslationDictionary;
}) {
  const totalNet = customSales.reduce((s, c) => s + c.netAmount, 0);
  return (
    <table className="w-full border-collapse text-left text-[10px] leading-snug">
      <thead>
        <tr className="border-b border-slate-300 bg-slate-100 text-slate-700">
          <th className="px-1.5 py-1 font-semibold">{t.fields.reference}</th>
          <th className="px-1.5 py-1 font-semibold">{t.fields.title}</th>
          <th className="px-1.5 py-1 font-semibold">{t.fields.customer}</th>
          <th className="px-1.5 py-1 text-right font-semibold">{t.fields.netAmount}</th>
          <th className="px-1.5 py-1 font-semibold">{t.fields.date}</th>
        </tr>
      </thead>
      <tbody>
        {customSales.map((c) => (
          <tr key={c.id} className="border-b border-slate-200">
            <td className="px-1.5 py-0.5 font-mono whitespace-nowrap">{c.referenceNo}</td>
            <td className="px-1.5 py-0.5 font-medium">{c.title}</td>
            <td className="px-1.5 py-0.5">{c.customerName}</td>
            <td className="px-1.5 py-0.5 text-right font-mono tabular-nums whitespace-nowrap">
              {formatCurrency(c.netAmount)}
            </td>
            <td className="px-1.5 py-0.5 tabular-nums whitespace-nowrap">
              {formatDateTime(c.soldAt, lang)}
            </td>
          </tr>
        ))}
        <tr className="bg-slate-50 font-bold">
          <td colSpan={3} className="px-1.5 py-1 text-right">
            {t.print.summaryTotal}
          </td>
          <td className="px-1.5 py-1 text-right font-mono tabular-nums whitespace-nowrap">
            {formatCurrency(totalNet)}
          </td>
          <td className="px-1.5 py-1" />
        </tr>
      </tbody>
    </table>
  );
}

function StockInPrintTable({
  stockIns,
  lang,
  t,
}: {
  stockIns: StockInRecord[];
  lang: LanguageCode;
  t: TranslationDictionary;
}) {
  const totalCost = stockIns.reduce((s, r) => s + r.totalCost, 0);
  return (
    <table className="w-full border-collapse text-left text-[10px] leading-snug">
      <thead>
        <tr className="border-b border-slate-300 bg-slate-100 text-slate-700">
          <th className="px-1.5 py-1 font-semibold">{t.fields.reference}</th>
          <th className="px-1.5 py-1 font-semibold">{t.fields.name}</th>
          <th className="px-1.5 py-1 font-semibold">{t.fields.supplier}</th>
          <th className="px-1.5 py-1 text-right font-semibold">{t.fields.quantity}</th>
          <th className="px-1.5 py-1 text-right font-semibold">{t.fields.total}</th>
          <th className="px-1.5 py-1 font-semibold">{t.fields.date}</th>
        </tr>
      </thead>
      <tbody>
        {stockIns.map((r) => (
          <tr key={r.id} className="border-b border-slate-200">
            <td className="px-1.5 py-0.5 font-mono whitespace-nowrap">{r.referenceNo}</td>
            <td className="px-1.5 py-0.5 font-medium">{r.productName}</td>
            <td className="px-1.5 py-0.5">{r.supplierName}</td>
            <td className="px-1.5 py-0.5 text-right font-mono tabular-nums whitespace-nowrap">
              +{r.quantityAdded}
            </td>
            <td className="px-1.5 py-0.5 text-right font-mono tabular-nums whitespace-nowrap">
              {formatCurrency(r.totalCost)}
            </td>
            <td className="px-1.5 py-0.5 tabular-nums whitespace-nowrap">
              {formatDateTime(r.receivedAt, lang)}
            </td>
          </tr>
        ))}
        <tr className="bg-slate-50 font-bold">
          <td colSpan={4} className="px-1.5 py-1 text-right">
            {t.print.summaryTotal}
          </td>
          <td className="px-1.5 py-1 text-right font-mono tabular-nums whitespace-nowrap">
            {formatCurrency(totalCost)}
          </td>
          <td className="px-1.5 py-1" />
        </tr>
      </tbody>
    </table>
  );
}

function DamagesPrintTable({
  damages,
  lang,
  t,
}: {
  damages: DamageLogRecord[];
  lang: LanguageCode;
  t: TranslationDictionary;
}) {
  const totalLoss = damages.reduce((s, d) => s + d.lossValue, 0);
  return (
    <table className="w-full border-collapse text-left text-[10px] leading-snug">
      <thead>
        <tr className="border-b border-slate-300 bg-slate-100 text-slate-700">
          <th className="px-1.5 py-1 font-semibold">{t.fields.sku}</th>
          <th className="px-1.5 py-1 font-semibold">{t.fields.name}</th>
          <th className="px-1.5 py-1 font-semibold">{t.fields.reason}</th>
          <th className="px-1.5 py-1 text-right font-semibold">{t.fields.quantity}</th>
          <th className="px-1.5 py-1 text-right font-semibold">{t.fields.lossValue}</th>
          <th className="px-1.5 py-1 font-semibold">{t.fields.date}</th>
        </tr>
      </thead>
      <tbody>
        {damages.map((d) => (
          <tr key={d.id} className="border-b border-slate-200">
            <td className="px-1.5 py-0.5 font-mono whitespace-nowrap">{d.sku}</td>
            <td className="px-1.5 py-0.5 font-medium">{d.productName}</td>
            <td className="px-1.5 py-0.5 whitespace-nowrap">{t.reasons[d.reason]}</td>
            <td className="px-1.5 py-0.5 text-right font-mono tabular-nums whitespace-nowrap">
              {d.quantity}
            </td>
            <td className="px-1.5 py-0.5 text-right font-mono tabular-nums whitespace-nowrap">
              {formatCurrency(d.lossValue)}
            </td>
            <td className="px-1.5 py-0.5 tabular-nums whitespace-nowrap">
              {formatDateTime(d.loggedAt, lang)}
            </td>
          </tr>
        ))}
        <tr className="bg-slate-50 font-bold">
          <td colSpan={4} className="px-1.5 py-1 text-right">
            {t.print.summaryTotal}
          </td>
          <td className="px-1.5 py-1 text-right font-mono tabular-nums whitespace-nowrap">
            {formatCurrency(totalLoss)}
          </td>
          <td className="px-1.5 py-1" />
        </tr>
      </tbody>
    </table>
  );
}
