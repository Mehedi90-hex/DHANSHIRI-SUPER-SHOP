import { Camera, PackagePlus, QrCode, Search, ShoppingBag, TriangleAlert, Truck, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getLocalizedName, TranslationDictionary } from '../i18n/translations';
import type { LanguageCode, Product, Rack } from '../types/inventory';
import { formatCurrency, getProductStockStatus } from '../utils/themeColors';

interface BarcodeScannerModalProps {
  open: boolean;
  onClose: () => void;
  products: Product[];
  racks: Rack[];
  lang: LanguageCode;
  t: TranslationDictionary;
  onQuickSale: (product: Product) => void;
  onQuickStockIn: (product: Product) => void;
  onQuickDamage: (product: Product) => void;
  onCreateWithCode: (code: string) => void;
}

export function BarcodeScannerModal({
  open,
  onClose,
  products,
  racks,
  lang,
  t,
  onQuickSale,
  onQuickStockIn,
  onQuickDamage,
  onCreateWithCode,
}: BarcodeScannerModalProps) {
  const [codeInput, setCodeInput] = useState('');
  const [searchedCode, setSearchedCode] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraMessage, setCameraMessage] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      stopCamera();
      setSearchedCode('');
      setCodeInput('');
      setCameraMessage(null);
    }
  }, [open]);

  function stopCamera() {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }

  async function startCamera() {
    setCameraMessage(null);
    const hasBarcodeDetector = typeof (window as unknown as { BarcodeDetector?: unknown }).BarcodeDetector === 'function';
    if (!navigator.mediaDevices?.getUserMedia || !hasBarcodeDetector) {
      setCameraMessage(t.scanner.cameraUnavailable);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
          scanFrame();
        }
      }, 100);
    } catch {
      setCameraMessage(t.scanner.cameraUnavailable);
      stopCamera();
    }
  }

  async function scanFrame() {
    const DetectorCtor = (
      window as unknown as {
        BarcodeDetector?: new (opts: { formats: string[] }) => {
          detect: (video: HTMLVideoElement) => Promise<Array<{ rawValue: string }>>;
        };
      }
    ).BarcodeDetector;

    if (!DetectorCtor || !videoRef.current || !streamRef.current) return;

    try {
      const detector = new DetectorCtor({
        formats: ['ean_13', 'ean_8', 'code_128', 'code_39', 'qr_code', 'upc_a', 'upc_e'],
      });
      const results = await detector.detect(videoRef.current);
      if (results.length > 0 && results[0].rawValue) {
        const detected = results[0].rawValue.trim();
        setCodeInput(detected);
        setSearchedCode(detected);
        stopCamera();
        return;
      }
    } catch {
      // ignore frame error and continue loop
    }
    rafRef.current = requestAnimationFrame(scanFrame);
  }

  if (!open) return null;

  const trimmed = searchedCode.trim().toLowerCase();
  const matchedProduct = trimmed
    ? products.find(
        (p) => p.barcode.toLowerCase() === trimmed || p.sku.toLowerCase() === trimmed
      )
    : undefined;
  const matchedRack = matchedProduct
    ? racks.find((r) => r.id === matchedProduct.rackId)
    : undefined;

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchedCode(codeInput.trim());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <QrCode className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              {t.scanner.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            aria-label={t.actions.close}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 p-6">
          <form onSubmit={handleLookup} className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400 rtl:right-3.5 rtl:left-auto" />
              <input
                ref={inputRef}
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder={t.scanner.inputPlaceholder}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pr-4 pl-10 font-mono text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 rtl:pr-10 rtl:pl-4"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0"
            >
              {t.actions.lookup}
            </button>
            <button
              type="button"
              onClick={cameraActive ? stopCamera : startCamera}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              <Camera className="h-4 w-4" />
              <span>{cameraActive ? t.scanner.cameraStop : t.scanner.cameraStart}</span>
            </button>
          </form>

          {/* Quick sample codes for testing */}
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            {products.slice(0, 3).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setCodeInput(p.barcode);
                  setSearchedCode(p.barcode);
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs text-slate-700 hover:border-emerald-400 hover:bg-emerald-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-emerald-600"
              >
                {p.barcode}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                const fresh = '8941100999991';
                setCodeInput(fresh);
                setSearchedCode(fresh);
              }}
              className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 font-mono text-xs text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
            >
              8941100999991 (New)
            </button>
          </div>

          {cameraMessage && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              {cameraMessage}
            </p>
          )}

          {cameraActive && (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-black dark:border-slate-800">
              <video ref={videoRef} className="h-56 w-full object-cover" muted playsInline />
            </div>
          )}

          {/* Lookup Result */}
          {searchedCode && matchedProduct && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 dark:border-emerald-800/70 dark:bg-emerald-950/30">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    {t.scanner.productFound} · {matchedProduct.sku} · {matchedProduct.barcode}
                  </p>
                  <h3 className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                    {getLocalizedName(lang, matchedProduct)}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                    {matchedProduct.category} ·{' '}
                    {matchedRack ? getLocalizedName(lang, matchedRack) : '-'}
                  </p>
                </div>
                <span className="rounded-lg bg-white px-3 py-1.5 font-mono text-sm font-bold tabular-nums text-emerald-800 shadow-xs dark:bg-slate-900 dark:text-emerald-300">
                  {t.status[getProductStockStatus(matchedProduct)]}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-lg bg-white p-3 dark:bg-slate-900">
                  <p className="text-xs text-slate-500">{t.fields.buyPrice}</p>
                  <p className="mt-0.5 font-mono text-sm font-bold tabular-nums">
                    {formatCurrency(matchedProduct.buyPrice)}
                  </p>
                </div>
                <div className="rounded-lg bg-white p-3 dark:bg-slate-900">
                  <p className="text-xs text-slate-500">{t.fields.sellPrice}</p>
                  <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                    {formatCurrency(matchedProduct.sellPrice)}
                  </p>
                </div>
                <div className="rounded-lg bg-white p-3 dark:bg-slate-900">
                  <p className="text-xs text-slate-500">{t.fields.stock}</p>
                  <p className="mt-0.5 font-mono text-sm font-bold tabular-nums">
                    {matchedProduct.stockQuantity} {matchedProduct.unit}
                  </p>
                </div>
                <div className="rounded-lg bg-white p-3 dark:bg-slate-900">
                  <p className="text-xs text-slate-500">{t.fields.expiry}</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums">
                    {matchedProduct.expiryDate || '-'}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onQuickSale(matchedProduct);
                  }}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>{t.scanner.quickSale}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onQuickStockIn(matchedProduct);
                  }}
                  className="inline-flex items-center gap-2 rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800"
                >
                  <Truck className="h-3.5 w-3.5" />
                  <span>{t.scanner.quickStockIn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onQuickDamage(matchedProduct);
                  }}
                  className="inline-flex items-center gap-2 rounded-lg bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800"
                >
                  <TriangleAlert className="h-3.5 w-3.5" />
                  <span>{t.scanner.quickDamage}</span>
                </button>
              </div>
            </div>
          )}

          {searchedCode && !matchedProduct && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-5 dark:border-amber-800/70 dark:bg-amber-950/30">
              <p className="font-display text-base font-bold text-amber-950 dark:text-amber-100">
                {t.scanner.notFoundTitle}: <span className="font-mono">{searchedCode}</span>
              </p>
              <p className="mt-1 text-xs text-amber-800 dark:text-amber-300">
                {t.scanner.notFoundDesc}
              </p>
              <button
                type="button"
                onClick={() => {
                  const code = searchedCode;
                  onClose();
                  onCreateWithCode(code);
                }}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800"
              >
                <PackagePlus className="h-4 w-4" />
                <span>{t.scanner.createWithCode}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
