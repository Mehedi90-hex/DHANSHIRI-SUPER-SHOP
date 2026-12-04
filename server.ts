import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type {
  CustomSaleRecord,
  DamageLogRecord,
  HistoryAction,
  HistoryRecord,
  HistorySection,
  Product,
  Rack,
  SaleRecord,
  StockInRecord,
  StoreSnapshot,
} from './src/types/inventory.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'dhanshiri-store.json');

const MANAGER_USER = process.env.MANAGER_USER || 'Naim';
const MANAGER_PASS = process.env.MANAGER_PASS || '2027';
const SESSION_SECRET = process.env.SESSION_SECRET || 'dhanshiri-local-dev-secret-2026';

function todayIso(offsetDays = 0, hour = 10, minute = 15): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function futureDateStr(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

function createSeedData(): StoreSnapshot {
  const racks: Rack[] = [
    {
      id: 'rack-1',
      code: 'R-01',
      name: 'Rack 1 · Rice & Grains',
      nameBn: 'র‍্যাক ১ · চাল ও শস্য',
      nameAr: 'الرف ١ · الأرز والحبوب',
      location: 'Aisle A — Ground Floor',
      capacity: 300,
      color: 'emerald',
      notes: 'Bulk bags and packaged staple grains',
      createdAt: todayIso(-30, 9, 0),
    },
    {
      id: 'rack-2',
      code: 'R-02',
      name: 'Rack 2 · Cooking Oil & Spices',
      nameBn: 'র‍্যাক ২ · ভোজ্যতেল ও মসলা',
      nameAr: 'الرف ٢ · زيوت الطهي والتوابل',
      location: 'Aisle B — Center Bay',
      capacity: 250,
      color: 'amber',
      notes: 'Soybean oil, mustard oil, turmeric, cumin, and masalas',
      createdAt: todayIso(-28, 9, 30),
    },
    {
      id: 'rack-3',
      code: 'R-03',
      name: 'Rack 3 · Dairy & Beverages',
      nameBn: 'র‍্যাক ৩ · দুগ্ধজাত ও পানীয়',
      nameAr: 'الرف ٣ · الألبان والمشروبات',
      location: 'Chiller Zone — East Wall',
      capacity: 200,
      color: 'blue',
      notes: 'UHT milk, ghee, tea leaves, juices, and mineral water',
      createdAt: todayIso(-25, 10, 0),
    },
    {
      id: 'rack-4',
      code: 'R-04',
      name: 'Rack 4 · Dates & Sunnah Pantry',
      nameBn: 'র‍্যাক ৪ · খেজুর ও সুন্নাহ খাবার',
      nameAr: 'الرف ٤ · التمور والأغذية المباركة',
      location: 'Front Display — Main Bay',
      capacity: 160,
      color: 'violet',
      notes: 'Medjool & Ajwa dates, pure honey, black seed oil, zamzam-style gift packs',
      createdAt: todayIso(-20, 11, 0),
    },
    {
      id: 'rack-5',
      code: 'R-05',
      name: 'Rack 5 · Personal & Home Care',
      nameBn: 'র‍্যাক ৫ · ব্যক্তিগত ও গৃহস্থালি সামগ্রী',
      nameAr: 'الرف ٥ · العناية الشخصية والمنزلية',
      location: 'Aisle D — West Wing',
      capacity: 220,
      color: 'teal',
      notes: 'Halal soaps, miswak, detergents, and hygiene supplies',
      createdAt: todayIso(-18, 12, 0),
    },
  ];

  const products: Product[] = [
    {
      id: 'prod-1',
      sku: 'DHN-1001',
      barcode: '8941100100012',
      name: 'Miniket Premium Rice (5 kg)',
      nameBn: 'মিনিকেট প্রিমিয়াম চাল (৫ কেজি)',
      nameAr: 'أرز مينيكيت فاخر (٥ كجم)',
      category: 'Grains & Staples',
      rackId: 'rack-1',
      buyPrice: 345,
      sellPrice: 390,
      stockQuantity: 48,
      lowStockThreshold: 12,
      unit: 'bag',
      batchNumber: 'B-2601',
      expiryDate: futureDateStr(240),
      supplier: 'Dhanshiri Agro Mills',
      updatedAt: todayIso(-1, 16, 0),
    },
    {
      id: 'prod-2',
      sku: 'DHN-1002',
      barcode: '8941100100029',
      name: 'Chinigura Aromatic Rice (1 kg)',
      nameBn: 'চিনিগুঁড়া সুগন্ধি চাল (১ কেজি)',
      nameAr: 'أرز تشينيغورا عطري (١ كجم)',
      category: 'Grains & Staples',
      rackId: 'rack-1',
      buyPrice: 125,
      sellPrice: 150,
      stockQuantity: 9,
      lowStockThreshold: 15,
      unit: 'pack',
      batchNumber: 'B-2604',
      expiryDate: futureDateStr(180),
      supplier: 'Dinajpur Harvest Ltd.',
      updatedAt: todayIso(0, 8, 45),
    },
    {
      id: 'prod-3',
      sku: 'DHN-2001',
      barcode: '8941100200019',
      name: 'Pure Mustard Oil (1 L)',
      nameBn: 'খাঁটি সরিষার তেল (১ লিটার)',
      nameAr: 'زيت خردل نقي (١ لتر)',
      category: 'Cooking Oils',
      rackId: 'rack-2',
      buyPrice: 240,
      sellPrice: 285,
      stockQuantity: 36,
      lowStockThreshold: 10,
      unit: 'bottle',
      batchNumber: 'OIL-881',
      expiryDate: futureDateStr(150),
      supplier: 'Bogra Ghani Co.',
      updatedAt: todayIso(-2, 14, 20),
    },
    {
      id: 'prod-4',
      sku: 'DHN-2002',
      barcode: '8941100200026',
      name: 'Whole Turmeric & Chili Combo (400 g)',
      nameBn: 'হলুদ ও মরিচ গুঁড়া কম্বো (৪০০ গ্রাম)',
      nameAr: 'تشكيلة كركم وفلفل نقي (٤٠٠ جم)',
      category: 'Spices',
      rackId: 'rack-2',
      buyPrice: 110,
      sellPrice: 140,
      stockQuantity: 54,
      lowStockThreshold: 12,
      unit: 'box',
      batchNumber: 'SPC-402',
      expiryDate: futureDateStr(95),
      supplier: 'Sylhet Spice House',
      updatedAt: todayIso(-3, 11, 10),
    },
    {
      id: 'prod-5',
      sku: 'DHN-3001',
      barcode: '8941100300016',
      name: 'Full Cream UHT Milk (1 L)',
      nameBn: 'ফুল ক্রিম ইউএইচটি দুধ (১ লিটার)',
      nameAr: 'حليب كامل الدسم طويل الأجل (١ لتر)',
      category: 'Dairy',
      rackId: 'rack-3',
      buyPrice: 82,
      sellPrice: 98,
      stockQuantity: 7,
      lowStockThreshold: 18,
      unit: 'carton',
      batchNumber: 'MLK-912',
      expiryDate: futureDateStr(11),
      supplier: 'Pabna Dairy Farms',
      updatedAt: todayIso(0, 9, 15),
    },
    {
      id: 'prod-6',
      sku: 'DHN-3002',
      barcode: '8941100300023',
      name: 'Sylhet Reserve Black Tea (400 g)',
      nameBn: 'সিলেট রিজার্ভ চা পাতা (৪০০ গ্রাম)',
      nameAr: 'شاي سيلهيت الأسود الفاخر (٤٠٠ جم)',
      category: 'Beverages',
      rackId: 'rack-3',
      buyPrice: 175,
      sellPrice: 215,
      stockQuantity: 42,
      lowStockThreshold: 10,
      unit: 'pack',
      batchNumber: 'TEA-330',
      expiryDate: futureDateStr(290),
      supplier: 'Srimangal Estates',
      updatedAt: todayIso(-1, 12, 30),
    },
    {
      id: 'prod-7',
      sku: 'DHN-4001',
      barcode: '8941100400013',
      name: 'Ajwa Al-Madinah Dates (500 g)',
      nameBn: 'মদিনার আজওয়া খেজুর (৫০০ গ্রাম)',
      nameAr: 'تمر عجوة المدينة الفاخر (٥٠٠ جم)',
      category: 'Dates & Sunnah',
      rackId: 'rack-4',
      buyPrice: 520,
      sellPrice: 650,
      stockQuantity: 28,
      lowStockThreshold: 8,
      unit: 'box',
      batchNumber: 'AJW-774',
      expiryDate: futureDateStr(210),
      supplier: 'Al-Barakah Imports',
      updatedAt: todayIso(0, 10, 5),
    },
    {
      id: 'prod-8',
      sku: 'DHN-4002',
      barcode: '8941100400020',
      name: 'Sundarbans Raw Wild Honey (500 g)',
      nameBn: 'সুন্দরবনের খাঁটি প্রাকৃতিক মধু (৫০০ গ্রাম)',
      nameAr: 'عسل سونداربانس البري الصافي (٥٠٠ جم)',
      category: 'Dates & Sunnah',
      rackId: 'rack-4',
      buyPrice: 410,
      sellPrice: 520,
      stockQuantity: 19,
      lowStockThreshold: 6,
      unit: 'jar',
      batchNumber: 'HNY-509',
      expiryDate: futureDateStr(365),
      supplier: 'Khulna Apiary Collective',
      updatedAt: todayIso(-2, 17, 40),
    },
    {
      id: 'prod-9',
      sku: 'DHN-5001',
      barcode: '8941100500010',
      name: 'Olive & Black Seed Halal Soap (3-Pack)',
      nameBn: 'অলিভ ও কালোজিরা হালাল সাবান (৩ পিস)',
      nameAr: 'صابون حلال بزيت الزيتون والحبة السوداء',
      category: 'Personal Care',
      rackId: 'rack-5',
      buyPrice: 135,
      sellPrice: 175,
      stockQuantity: 64,
      lowStockThreshold: 15,
      unit: 'pack',
      batchNumber: 'SOP-118',
      expiryDate: futureDateStr(420),
      supplier: 'Noor Personal Care',
      updatedAt: todayIso(-4, 15, 0),
    },
    {
      id: 'prod-10',
      sku: 'DHN-5002',
      barcode: '8941100500027',
      name: 'Natural Arak Miswak Pack (5 pcs)',
      nameBn: 'প্রাকৃতিক মিসওয়াক প্যাক (৫টি)',
      nameAr: 'عبوة مسواك الأراك الطبيعي (٥ قطع)',
      category: 'Personal Care',
      rackId: 'rack-5',
      buyPrice: 90,
      sellPrice: 130,
      stockQuantity: 0,
      lowStockThreshold: 10,
      unit: 'pack',
      batchNumber: 'MSW-205',
      expiryDate: futureDateStr(300),
      supplier: 'Al-Barakah Imports',
      updatedAt: todayIso(-1, 18, 20),
    },
  ];

  const sales: SaleRecord[] = [
    {
      id: 'sale-1',
      invoiceNo: 'INV-2026-0101',
      productId: 'prod-1',
      productName: 'Miniket Premium Rice (5 kg)',
      sku: 'DHN-1001',
      rackName: 'Rack 1 · Rice & Grains',
      quantity: 3,
      unitPrice: 390,
      buyPrice: 345,
      discount: 0,
      totalAmount: 1170,
      profit: 135,
      paymentMethod: 'cash',
      customerName: 'Walk-in Customer',
      soldAt: todayIso(0, 9, 25),
    },
    {
      id: 'sale-2',
      invoiceNo: 'INV-2026-0102',
      productId: 'prod-7',
      productName: 'Ajwa Al-Madinah Dates (500 g)',
      sku: 'DHN-4001',
      rackName: 'Rack 4 · Dates & Sunnah Pantry',
      quantity: 2,
      unitPrice: 650,
      buyPrice: 520,
      discount: 40,
      totalAmount: 1260,
      profit: 220,
      paymentMethod: 'mobile',
      customerName: 'Tariqul Islam',
      soldAt: todayIso(0, 11, 10),
    },
    {
      id: 'sale-3',
      invoiceNo: 'INV-2026-0103',
      productId: 'prod-3',
      productName: 'Pure Mustard Oil (1 L)',
      sku: 'DHN-2001',
      rackName: 'Rack 2 · Cooking Oil & Spices',
      quantity: 4,
      unitPrice: 285,
      buyPrice: 240,
      discount: 0,
      totalAmount: 1140,
      profit: 180,
      paymentMethod: 'card',
      customerName: 'Nusrat Jahan',
      soldAt: todayIso(0, 13, 40),
    },
    {
      id: 'sale-4',
      invoiceNo: 'INV-2026-0104',
      productId: 'prod-8',
      productName: 'Sundarbans Raw Wild Honey (500 g)',
      sku: 'DHN-4002',
      rackName: 'Rack 4 · Dates & Sunnah Pantry',
      quantity: 2,
      unitPrice: 520,
      buyPrice: 410,
      discount: 0,
      totalAmount: 1040,
      profit: 220,
      paymentMethod: 'cash',
      customerName: 'Walk-in Customer',
      soldAt: todayIso(-1, 16, 20),
    },
  ];

  const customSales: CustomSaleRecord[] = [
    {
      id: 'csale-1',
      referenceNo: 'CS-2026-041',
      title: 'Masjid Committee Iftar Bulk Parcel',
      saleType: 'wholesale',
      customerName: 'Baitul Aman Jame Masjid',
      itemsSummary: '15x Ajwa Dates (500g), 20x Chinigura Rice (1kg)',
      quantity: 35,
      grossAmount: 12750,
      discount: 750,
      netAmount: 12000,
      notes: 'Community wholesale discount applied',
      soldAt: todayIso(0, 12, 5),
    },
    {
      id: 'csale-2',
      referenceNo: 'CS-2026-040',
      title: 'Corporate Sunnah Gift Hamper Order',
      saleType: 'custom_order',
      customerName: 'Al-Falah Builders Ltd.',
      itemsSummary: '10x Raw Wild Honey + Olive Soap Gift Sets',
      quantity: 10,
      grossAmount: 6950,
      discount: 250,
      netAmount: 6700,
      notes: 'Packed with custom ribbon boxes',
      soldAt: todayIso(-1, 15, 10),
    },
  ];

  const stockIns: StockInRecord[] = [
    {
      id: 'sin-1',
      referenceNo: 'PO-2026-812',
      productId: 'prod-1',
      productName: 'Miniket Premium Rice (5 kg)',
      sku: 'DHN-1001',
      supplierName: 'Dhanshiri Agro Mills',
      quantityAdded: 30,
      unitCost: 345,
      totalCost: 10350,
      batchNumber: 'B-2601',
      expiryDate: futureDateStr(240),
      notes: 'Morning truck delivery verified',
      receivedAt: todayIso(0, 8, 15),
    },
    {
      id: 'sin-2',
      referenceNo: 'PO-2026-811',
      productId: 'prod-7',
      productName: 'Ajwa Al-Madinah Dates (500 g)',
      sku: 'DHN-4001',
      supplierName: 'Al-Barakah Imports',
      quantityAdded: 20,
      unitCost: 520,
      totalCost: 10400,
      batchNumber: 'AJW-774',
      expiryDate: futureDateStr(210),
      notes: 'Fresh cold-chain shipment',
      receivedAt: todayIso(-1, 11, 30),
    },
  ];

  const damageLogs: DamageLogRecord[] = [
    {
      id: 'dmg-1',
      productId: 'prod-5',
      productName: 'Full Cream UHT Milk (1 L)',
      sku: 'DHN-3001',
      rackName: 'Rack 3 · Dairy & Beverages',
      quantity: 3,
      reason: 'packaging',
      unitCost: 82,
      lossValue: 246,
      notes: 'Carton corner crushed during unloading',
      loggedAt: todayIso(0, 9, 50),
    },
    {
      id: 'dmg-2',
      productId: 'prod-3',
      productName: 'Pure Mustard Oil (1 L)',
      sku: 'DHN-2001',
      rackName: 'Rack 2 · Cooking Oil & Spices',
      quantity: 1,
      reason: 'broken',
      unitCost: 240,
      lossValue: 240,
      notes: 'Bottle seal cracked on shelf restock',
      loggedAt: todayIso(-2, 14, 0),
    },
  ];

  const historyLogs: HistoryRecord[] = [
    {
      id: 'hist-1',
      section: 'sales',
      action: 'create',
      entityId: 'sale-1',
      entityName: 'INV-2026-1042',
      details: 'Sold 3x Miniket Premium Rice (5 kg) · ৳1290',
      actor: MANAGER_USER,
      timestamp: todayIso(0, 9, 25),
    },
    {
      id: 'hist-2',
      section: 'customSales',
      action: 'create',
      entityId: 'csale-1',
      entityName: 'CS-2026-041',
      details: 'Masjid Iftar Bulk Grocery Pack · ৳12000',
      actor: MANAGER_USER,
      timestamp: todayIso(0, 12, 5),
    },
    {
      id: 'hist-3',
      section: 'stockIn',
      action: 'create',
      entityId: 'sin-1',
      entityName: 'PO-2026-812',
      details: 'Received +30 Miniket Premium Rice (5 kg) from Dhanshiri Agro Mills',
      actor: MANAGER_USER,
      timestamp: todayIso(0, 8, 15),
    },
    {
      id: 'hist-4',
      section: 'damages',
      action: 'create',
      entityId: 'dmg-1',
      entityName: 'Full Cream UHT Milk (1 L)',
      details: 'Logged 3 damaged units (packaging) · ৳246 loss',
      actor: MANAGER_USER,
      timestamp: todayIso(0, 9, 50),
    },
    {
      id: 'hist-5',
      section: 'products',
      action: 'create',
      entityId: 'prod-1',
      entityName: 'Miniket Premium Rice (5 kg)',
      details: 'Cataloged in Rack 1 · SKU DHN-1001',
      actor: MANAGER_USER,
      timestamp: todayIso(-1, 10, 0),
    },
    {
      id: 'hist-6',
      section: 'racks',
      action: 'create',
      entityId: 'rack-1',
      entityName: 'Rack 1 · Rice & Grains',
      details: 'Configured rack R-01 at Aisle A (Capacity 300)',
      actor: MANAGER_USER,
      timestamp: todayIso(-2, 9, 0),
    },
  ];

  return {
    racks,
    products,
    sales,
    customSales,
    stockIns,
    damageLogs,
    historyLogs,
  };
}

function appendHistory(
  store: StoreSnapshot,
  section: HistorySection,
  action: HistoryAction,
  entityName: string,
  details: string,
  actor: string,
  entityId?: string
): void {
  if (!Array.isArray(store.historyLogs)) {
    store.historyLogs = [];
  }
  store.historyLogs.unshift({
    id: genId('hist'),
    section,
    action,
    entityId,
    entityName,
    details,
    actor,
    timestamp: new Date().toISOString(),
  });
  if (store.historyLogs.length > 500) {
    store.historyLogs = store.historyLogs.slice(0, 500);
  }
}

function readStore(): StoreSnapshot {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    const seed = createSeedData();
    fs.writeFileSync(DATA_FILE, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as StoreSnapshot;
    return {
      racks: Array.isArray(parsed.racks) ? parsed.racks : [],
      products: Array.isArray(parsed.products) ? parsed.products : [],
      sales: Array.isArray(parsed.sales) ? parsed.sales : [],
      customSales: Array.isArray(parsed.customSales) ? parsed.customSales : [],
      stockIns: Array.isArray(parsed.stockIns) ? parsed.stockIns : [],
      damageLogs: Array.isArray(parsed.damageLogs) ? parsed.damageLogs : [],
      historyLogs: Array.isArray(parsed.historyLogs) ? parsed.historyLogs : [],
    };
  } catch {
    const seed = createSeedData();
    fs.writeFileSync(DATA_FILE, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
}

function writeStore(store: StoreSnapshot): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), 'utf8');
}

function signToken(username: string): string {
  const payload = Buffer.from(
    JSON.stringify({ u: username, r: 'manager', iat: Date.now() })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string | undefined): { username: string } | null {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expected = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      u?: string;
    };
    return parsed.u ? { username: parsed.u } : null;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const map: Record<string, string> = {};
  if (!cookieHeader) return map;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > -1) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      map[k] = v;
    }
  }
  return map;
}

function extractManager(req: Request): { username: string } | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const user = verifyToken(authHeader.slice(7).trim());
    if (user) return user;
  }
  const cookies = parseCookies(req.headers.cookie);
  return verifyToken(cookies['dhanshiri_session']);
}

function requireManager(req: Request, res: Response, next: NextFunction): void {
  const manager = extractManager(req);
  if (!manager) {
    res.status(401).json({ error: 'Manager authentication required for this action.' });
    return;
  }
  res.locals.managerUser = manager.username;
  next();
}

function genId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(4).toString('hex')}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Bootstrap endpoint: open entry for browsing all store data
  app.get('/api/bootstrap', (req, res) => {
    const store = readStore();
    const manager = extractManager(req);
    res.json({
      store,
      auth: {
        isAuthenticated: Boolean(manager),
        username: manager?.username ?? null,
        role: manager ? 'manager' : 'guest',
      },
    });
  });

  // Manager Login
  app.post('/api/auth/login', (req, res) => {
    const { username, password } = req.body as { username?: string; password?: string };
    if (
      typeof username === 'string' &&
      username.trim().toLowerCase() === MANAGER_USER.toLowerCase() &&
      password === MANAGER_PASS
    ) {
      const token = signToken(MANAGER_USER);
      res.setHeader(
        'Set-Cookie',
        `dhanshiri_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400`
      );
      res.json({
        token,
        auth: {
          isAuthenticated: true,
          username: MANAGER_USER,
          role: 'manager',
        },
      });
      return;
    }
    res.status(401).json({ error: 'Invalid manager username or password.' });
  });

  // Manager Logout
  app.post('/api/auth/logout', (_req, res) => {
    res.setHeader(
      'Set-Cookie',
      'dhanshiri_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0'
    );
    res.json({
      auth: { isAuthenticated: false, username: null, role: 'guest' },
    });
  });

  // Barcode / SKU Quick Lookup (open entry)
  app.get('/api/lookup/:code', (req, res) => {
    const code = decodeURIComponent(req.params.code || '').trim().toLowerCase();
    const store = readStore();
    const product = store.products.find(
      (p) => p.barcode.toLowerCase() === code || p.sku.toLowerCase() === code
    );
    if (!product) {
      res.status(404).json({ found: false, code: req.params.code });
      return;
    }
    const rack = store.racks.find((r) => r.id === product.rackId) || null;
    res.json({ found: true, product, rack });
  });

  // Racks CRUD (protected)
  app.post('/api/racks', requireManager, (req, res) => {
    const store = readStore();
    const actor = String(res.locals.managerUser || MANAGER_USER);
    const body = req.body as Partial<Rack>;
    if (!body.name?.trim() || !body.code?.trim()) {
      res.status(400).json({ error: 'Rack code and name are required.' });
      return;
    }
    const newRack: Rack = {
      id: genId('rack'),
      code: body.code.trim(),
      name: body.name.trim(),
      nameBn: body.nameBn?.trim() || undefined,
      nameAr: body.nameAr?.trim() || undefined,
      location: body.location?.trim() || 'Main Floor',
      capacity: Math.max(1, Number(body.capacity) || 100),
      color: body.color || 'emerald',
      notes: body.notes?.trim() || undefined,
      createdAt: new Date().toISOString(),
    };
    store.racks.push(newRack);
    appendHistory(
      store,
      'racks',
      'create',
      newRack.name,
      `Created rack ${newRack.code} at ${newRack.location} (capacity ${newRack.capacity})`,
      actor,
      newRack.id
    );
    writeStore(store);
    res.status(201).json(newRack);
  });

  app.patch('/api/racks/:id', requireManager, (req, res) => {
    const store = readStore();
    const actor = String(res.locals.managerUser || MANAGER_USER);
    const idx = store.racks.findIndex((r) => r.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Rack not found.' });
      return;
    }
    const body = req.body as Partial<Rack>;
    const existing = store.racks[idx];
    const updated: Rack = {
      ...existing,
      code: body.code?.trim() ?? existing.code,
      name: body.name?.trim() ?? existing.name,
      nameBn: body.nameBn !== undefined ? body.nameBn.trim() : existing.nameBn,
      nameAr: body.nameAr !== undefined ? body.nameAr.trim() : existing.nameAr,
      location: body.location?.trim() ?? existing.location,
      capacity: body.capacity !== undefined ? Math.max(1, Number(body.capacity)) : existing.capacity,
      color: body.color ?? existing.color,
      notes: body.notes !== undefined ? body.notes.trim() : existing.notes,
    };
    store.racks[idx] = updated;
    appendHistory(
      store,
      'racks',
      'edit',
      updated.name,
      `Updated rack ${updated.code} · ${updated.location}`,
      actor,
      updated.id
    );
    writeStore(store);
    res.json(updated);
  });

  app.delete('/api/racks/:id', requireManager, (req, res) => {
    const store = readStore();
    const actor = String(res.locals.managerUser || MANAGER_USER);
    const target = store.racks.find((r) => r.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Rack not found.' });
      return;
    }
    const hasProducts = store.products.some((p) => p.rackId === req.params.id);
    if (hasProducts) {
      res.status(400).json({
        error: 'Cannot delete a rack that still holds products. Reassign products first.',
      });
      return;
    }
    store.racks = store.racks.filter((r) => r.id !== req.params.id);
    appendHistory(
      store,
      'racks',
      'delete',
      target.name,
      `Deleted rack ${target.code}`,
      actor,
      target.id
    );
    writeStore(store);
    res.json({ deleted: true });
  });

  // Products CRUD (protected)
  app.post('/api/products', requireManager, (req, res) => {
    const store = readStore();
    const actor = String(res.locals.managerUser || MANAGER_USER);
    const body = req.body as Partial<Product>;
    if (!body.name?.trim() || !body.sku?.trim() || !body.barcode?.trim() || !body.rackId) {
      res.status(400).json({ error: 'SKU, Barcode, Name, and Rack are required.' });
      return;
    }
    const duplicate = store.products.find(
      (p) =>
        p.sku.toLowerCase() === body.sku!.trim().toLowerCase() ||
        p.barcode.toLowerCase() === body.barcode!.trim().toLowerCase()
    );
    if (duplicate) {
      res.status(409).json({ error: 'A product with this SKU or Barcode already exists.' });
      return;
    }
    const newProduct: Product = {
      id: genId('prod'),
      sku: body.sku.trim(),
      barcode: body.barcode.trim(),
      name: body.name.trim(),
      nameBn: body.nameBn?.trim() || undefined,
      nameAr: body.nameAr?.trim() || undefined,
      category: body.category?.trim() || 'General',
      rackId: body.rackId,
      buyPrice: Math.max(0, Number(body.buyPrice) || 0),
      sellPrice: Math.max(0, Number(body.sellPrice) || 0),
      stockQuantity: Math.max(0, Math.floor(Number(body.stockQuantity) || 0)),
      lowStockThreshold: Math.max(1, Math.floor(Number(body.lowStockThreshold) || 10)),
      unit: body.unit?.trim() || 'pcs',
      batchNumber: body.batchNumber?.trim() || undefined,
      expiryDate: body.expiryDate?.trim() || undefined,
      supplier: body.supplier?.trim() || undefined,
      updatedAt: new Date().toISOString(),
    };
    store.products.unshift(newProduct);
    appendHistory(
      store,
      'products',
      'create',
      newProduct.name,
      `Added SKU ${newProduct.sku} · Stock ${newProduct.stockQuantity} ${newProduct.unit}`,
      actor,
      newProduct.id
    );
    writeStore(store);
    res.status(201).json(newProduct);
  });

  app.patch('/api/products/:id', requireManager, (req, res) => {
    const store = readStore();
    const actor = String(res.locals.managerUser || MANAGER_USER);
    const idx = store.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const existing = store.products[idx];
    const body = req.body as Partial<Product>;
    const updated: Product = {
      ...existing,
      sku: body.sku?.trim() ?? existing.sku,
      barcode: body.barcode?.trim() ?? existing.barcode,
      name: body.name?.trim() ?? existing.name,
      nameBn: body.nameBn !== undefined ? body.nameBn.trim() : existing.nameBn,
      nameAr: body.nameAr !== undefined ? body.nameAr.trim() : existing.nameAr,
      category: body.category?.trim() ?? existing.category,
      rackId: body.rackId ?? existing.rackId,
      buyPrice: body.buyPrice !== undefined ? Math.max(0, Number(body.buyPrice)) : existing.buyPrice,
      sellPrice:
        body.sellPrice !== undefined ? Math.max(0, Number(body.sellPrice)) : existing.sellPrice,
      stockQuantity:
        body.stockQuantity !== undefined
          ? Math.max(0, Math.floor(Number(body.stockQuantity)))
          : existing.stockQuantity,
      lowStockThreshold:
        body.lowStockThreshold !== undefined
          ? Math.max(1, Math.floor(Number(body.lowStockThreshold)))
          : existing.lowStockThreshold,
      unit: body.unit?.trim() ?? existing.unit,
      batchNumber:
        body.batchNumber !== undefined ? body.batchNumber.trim() : existing.batchNumber,
      expiryDate: body.expiryDate !== undefined ? body.expiryDate.trim() : existing.expiryDate,
      supplier: body.supplier !== undefined ? body.supplier.trim() : existing.supplier,
      updatedAt: new Date().toISOString(),
    };
    store.products[idx] = updated;
    appendHistory(
      store,
      'products',
      'edit',
      updated.name,
      `Updated SKU ${updated.sku} · Stock ${updated.stockQuantity} ${updated.unit} · Sell ৳${updated.sellPrice}`,
      actor,
      updated.id
    );
    writeStore(store);
    res.json(updated);
  });

  app.delete('/api/products/:id', requireManager, (req, res) => {
    const store = readStore();
    const actor = String(res.locals.managerUser || MANAGER_USER);
    const target = store.products.find((p) => p.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    store.products = store.products.filter((p) => p.id !== req.params.id);
    appendHistory(
      store,
      'products',
      'delete',
      target.name,
      `Deleted SKU ${target.sku}`,
      actor,
      target.id
    );
    writeStore(store);
    res.json({ deleted: true });
  });

  // Supplier / Stock-In CRUD (protected)
  app.post('/api/stock-in', requireManager, (req, res) => {
    const store = readStore();
    const actor = String(res.locals.managerUser || MANAGER_USER);
    const {
      productId,
      supplierName,
      quantityAdded,
      unitCost,
      batchNumber,
      expiryDate,
      notes,
    } = req.body as {
      productId?: string;
      supplierName?: string;
      quantityAdded?: number;
      unitCost?: number;
      batchNumber?: string;
      expiryDate?: string;
      notes?: string;
    };

    const pIdx = store.products.findIndex((p) => p.id === productId);
    if (pIdx === -1) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const qty = Math.floor(Number(quantityAdded) || 0);
    if (qty <= 0) {
      res.status(400).json({ error: 'Quantity added must be greater than zero.' });
      return;
    }
    const product = store.products[pIdx];
    const cost = unitCost !== undefined && Number(unitCost) > 0 ? Number(unitCost) : product.buyPrice;

    product.stockQuantity += qty;
    product.buyPrice = cost;
    if (batchNumber?.trim()) product.batchNumber = batchNumber.trim();
    if (expiryDate?.trim()) product.expiryDate = expiryDate.trim();
    if (supplierName?.trim()) product.supplier = supplierName.trim();
    product.updatedAt = new Date().toISOString();

    const record: StockInRecord = {
      id: genId('sin'),
      referenceNo: `PO-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      supplierName: supplierName?.trim() || product.supplier || 'Direct Supplier',
      quantityAdded: qty,
      unitCost: cost,
      totalCost: Number((qty * cost).toFixed(2)),
      batchNumber: batchNumber?.trim() || product.batchNumber,
      expiryDate: expiryDate?.trim() || product.expiryDate,
      notes: notes?.trim() || undefined,
      receivedAt: new Date().toISOString(),
    };

    store.stockIns.unshift(record);
    appendHistory(
      store,
      'stockIn',
      'create',
      record.referenceNo,
      `Received +${record.quantityAdded} ${product.name} from ${record.supplierName} (৳${record.totalCost})`,
      actor,
      record.id
    );
    writeStore(store);
    res.status(201).json({ record, product });
  });

  app.patch('/api/stock-in/:id', requireManager, (req, res) => {
    const store = readStore();
    const actor = String(res.locals.managerUser || MANAGER_USER);
    const idx = store.stockIns.findIndex((r) => r.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Stock-in record not found.' });
      return;
    }
    const existing = store.stockIns[idx];
    const body = req.body as {
      supplierName?: string;
      quantityAdded?: number;
      unitCost?: number;
      batchNumber?: string;
      expiryDate?: string;
      notes?: string;
    };

    const nextQty =
      body.quantityAdded !== undefined ? Math.floor(Number(body.quantityAdded)) : existing.quantityAdded;
    if (nextQty <= 0) {
      res.status(400).json({ error: 'Quantity added must be greater than zero.' });
      return;
    }
    const nextCost =
      body.unitCost !== undefined ? Math.max(0, Number(body.unitCost)) : existing.unitCost;

    const pIdx = store.products.findIndex((p) => p.id === existing.productId);
    if (pIdx !== -1) {
      const delta = nextQty - existing.quantityAdded;
      store.products[pIdx].stockQuantity = Math.max(0, store.products[pIdx].stockQuantity + delta);
      store.products[pIdx].buyPrice = nextCost;
      if (body.batchNumber !== undefined) {
        store.products[pIdx].batchNumber = body.batchNumber.trim() || undefined;
      }
      if (body.expiryDate !== undefined) {
        store.products[pIdx].expiryDate = body.expiryDate.trim() || undefined;
      }
      store.products[pIdx].updatedAt = new Date().toISOString();
    }

    const updated: StockInRecord = {
      ...existing,
      supplierName: body.supplierName?.trim() || existing.supplierName,
      quantityAdded: nextQty,
      unitCost: nextCost,
      totalCost: Number((nextQty * nextCost).toFixed(2)),
      batchNumber:
        body.batchNumber !== undefined ? body.batchNumber.trim() || undefined : existing.batchNumber,
      expiryDate:
        body.expiryDate !== undefined ? body.expiryDate.trim() || undefined : existing.expiryDate,
      notes: body.notes !== undefined ? body.notes.trim() || undefined : existing.notes,
    };
    store.stockIns[idx] = updated;
    appendHistory(
      store,
      'stockIn',
      'edit',
      updated.referenceNo,
      `Updated ${updated.productName} (+${updated.quantityAdded} @ ৳${updated.unitCost})`,
      actor,
      updated.id
    );
    writeStore(store);
    res.json(updated);
  });

  app.delete('/api/stock-in/:id', requireManager, (req, res) => {
    const store = readStore();
    const actor = String(res.locals.managerUser || MANAGER_USER);
    const target = store.stockIns.find((r) => r.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Stock-in record not found.' });
      return;
    }
    const pIdx = store.products.findIndex((p) => p.id === target.productId);
    if (pIdx !== -1) {
      store.products[pIdx].stockQuantity = Math.max(
        0,
        store.products[pIdx].stockQuantity - target.quantityAdded
      );
      store.products[pIdx].updatedAt = new Date().toISOString();
    }
    store.stockIns = store.stockIns.filter((r) => r.id !== req.params.id);
    appendHistory(
      store,
      'stockIn',
      'delete',
      target.referenceNo,
      `Removed stock-in for ${target.productName} (-${target.quantityAdded})`,
      actor,
      target.id
    );
    writeStore(store);
    res.json({ deleted: true });
  });

  // Standard Daily Sales CRUD (protected)
  app.post('/api/sales', requireManager, (req, res) => {
    const store = readStore();
    const actor = String(res.locals.managerUser || MANAGER_USER);
    const {
      productId,
      quantity,
      unitPrice,
      discount,
      paymentMethod,
      customerName,
    } = req.body as {
      productId?: string;
      quantity?: number;
      unitPrice?: number;
      discount?: number;
      paymentMethod?: 'cash' | 'card' | 'mobile';
      customerName?: string;
    };

    const pIdx = store.products.findIndex((p) => p.id === productId);
    if (pIdx === -1) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const product = store.products[pIdx];
    const qty = Math.floor(Number(quantity) || 0);
    if (qty <= 0) {
      res.status(400).json({ error: 'Sale quantity must be positive.' });
      return;
    }
    if (product.stockQuantity < qty) {
      res.status(400).json({
        error: `Insufficient stock. Only ${product.stockQuantity} ${product.unit} available.`,
      });
      return;
    }

    const price = unitPrice !== undefined ? Math.max(0, Number(unitPrice)) : product.sellPrice;
    const disc = Math.max(0, Number(discount) || 0);
    const totalAmount = Math.max(0, Number((qty * price - disc).toFixed(2)));
    const profit = Number((totalAmount - qty * product.buyPrice).toFixed(2));
    const rack = store.racks.find((r) => r.id === product.rackId);

    product.stockQuantity -= qty;
    product.updatedAt = new Date().toISOString();

    const sale: SaleRecord = {
      id: genId('sale'),
      invoiceNo: `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      rackName: rack?.name || 'Unassigned',
      quantity: qty,
      unitPrice: price,
      buyPrice: product.buyPrice,
      discount: disc,
      totalAmount,
      profit,
      paymentMethod: paymentMethod || 'cash',
      customerName: customerName?.trim() || 'Walk-in Customer',
      soldAt: new Date().toISOString(),
    };

    store.sales.unshift(sale);
    appendHistory(
      store,
      'sales',
      'create',
      sale.invoiceNo,
      `Sold ${sale.quantity}x ${sale.productName} · ৳${sale.totalAmount}`,
      actor,
      sale.id
    );
    writeStore(store);
    res.status(201).json({ sale, product });
  });

  app.patch('/api/sales/:id', requireManager, (req, res) => {
    const store = readStore();
    const actor = String(res.locals.managerUser || MANAGER_USER);
    const idx = store.sales.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Sale record not found.' });
      return;
    }
    const existing = store.sales[idx];
    const body = req.body as {
      quantity?: number;
      unitPrice?: number;
      discount?: number;
      paymentMethod?: 'cash' | 'card' | 'mobile';
      customerName?: string;
    };

    const nextQty =
      body.quantity !== undefined ? Math.floor(Number(body.quantity)) : existing.quantity;
    if (nextQty <= 0) {
      res.status(400).json({ error: 'Sale quantity must be positive.' });
      return;
    }

    const pIdx = store.products.findIndex((p) => p.id === existing.productId);
    if (pIdx !== -1) {
      const extraNeeded = nextQty - existing.quantity;
      if (extraNeeded > 0 && store.products[pIdx].stockQuantity < extraNeeded) {
        res.status(400).json({
          error: `Insufficient stock. Only ${store.products[pIdx].stockQuantity} additional ${store.products[pIdx].unit} available.`,
        });
        return;
      }
      store.products[pIdx].stockQuantity = Math.max(
        0,
        store.products[pIdx].stockQuantity - extraNeeded
      );
      store.products[pIdx].updatedAt = new Date().toISOString();
    }

    const nextPrice =
      body.unitPrice !== undefined ? Math.max(0, Number(body.unitPrice)) : existing.unitPrice;
    const nextDiscount =
      body.discount !== undefined ? Math.max(0, Number(body.discount)) : existing.discount;
    const totalAmount = Math.max(0, Number((nextQty * nextPrice - nextDiscount).toFixed(2)));
    const profit = Number((totalAmount - nextQty * existing.buyPrice).toFixed(2));

    const updated: SaleRecord = {
      ...existing,
      quantity: nextQty,
      unitPrice: nextPrice,
      discount: nextDiscount,
      totalAmount,
      profit,
      paymentMethod: body.paymentMethod ?? existing.paymentMethod,
      customerName: body.customerName?.trim() || existing.customerName,
    };
    store.sales[idx] = updated;
    appendHistory(
      store,
      'sales',
      'edit',
      updated.invoiceNo,
      `Updated ${updated.productName} (${updated.quantity}x · ৳${updated.totalAmount})`,
      actor,
      updated.id
    );
    writeStore(store);
    res.json(updated);
  });

  app.delete('/api/sales/:id', requireManager, (req, res) => {
    const store = readStore();
    const actor = String(res.locals.managerUser || MANAGER_USER);
    const target = store.sales.find((s) => s.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Sale record not found.' });
      return;
    }
    const pIdx = store.products.findIndex((p) => p.id === target.productId);
    if (pIdx !== -1) {
      store.products[pIdx].stockQuantity += target.quantity;
      store.products[pIdx].updatedAt = new Date().toISOString();
    }
    store.sales = store.sales.filter((s) => s.id !== req.params.id);
    appendHistory(
      store,
      'sales',
      'delete',
      target.invoiceNo,
      `Deleted sale of ${target.quantity}x ${target.productName} (restored stock)`,
      actor,
      target.id
    );
    writeStore(store);
    res.json({ deleted: true });
  });

  // Custom / Special Sales CRUD (protected)
  app.post('/api/custom-sales', requireManager, (req, res) => {
    const store = readStore();
    const actor = String(res.locals.managerUser || MANAGER_USER);
    const {
      title,
      saleType,
      customerName,
      itemsSummary,
      quantity,
      grossAmount,
      discount,
      notes,
    } = req.body as Partial<CustomSaleRecord>;

    if (!title?.trim() || !customerName?.trim()) {
      res.status(400).json({ error: 'Order title and customer name are required.' });
      return;
    }
    const gross = Math.max(0, Number(grossAmount) || 0);
    const disc = Math.max(0, Number(discount) || 0);
    const net = Math.max(0, Number((gross - disc).toFixed(2)));

    const record: CustomSaleRecord = {
      id: genId('csale'),
      referenceNo: `CS-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      title: title.trim(),
      saleType: saleType || 'wholesale',
      customerName: customerName.trim(),
      itemsSummary: itemsSummary?.trim() || title.trim(),
      quantity: Math.max(1, Math.floor(Number(quantity) || 1)),
      grossAmount: gross,
      discount: disc,
      netAmount: net,
      notes: notes?.trim() || undefined,
      soldAt: new Date().toISOString(),
    };

    store.customSales.unshift(record);
    appendHistory(
      store,
      'customSales',
      'create',
      record.referenceNo,
      `${record.title} for ${record.customerName} · ৳${record.netAmount}`,
      actor,
      record.id
    );
    writeStore(store);
    res.status(201).json(record);
  });

  app.patch('/api/custom-sales/:id', requireManager, (req, res) => {
    const store = readStore();
    const actor = String(res.locals.managerUser || MANAGER_USER);
    const idx = store.customSales.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Custom sale record not found.' });
      return;
    }
    const existing = store.customSales[idx];
    const body = req.body as Partial<CustomSaleRecord>;
    const gross = body.grossAmount !== undefined ? Math.max(0, Number(body.grossAmount)) : existing.grossAmount;
    const disc = body.discount !== undefined ? Math.max(0, Number(body.discount)) : existing.discount;
    const net = Math.max(0, Number((gross - disc).toFixed(2)));

    const updated: CustomSaleRecord = {
      ...existing,
      title: body.title?.trim() || existing.title,
      saleType: body.saleType ?? existing.saleType,
      customerName: body.customerName?.trim() || existing.customerName,
      itemsSummary: body.itemsSummary?.trim() || existing.itemsSummary,
      quantity:
        body.quantity !== undefined ? Math.max(1, Math.floor(Number(body.quantity))) : existing.quantity,
      grossAmount: gross,
      discount: disc,
      netAmount: net,
      notes: body.notes !== undefined ? body.notes.trim() || undefined : existing.notes,
    };
    store.customSales[idx] = updated;
    appendHistory(
      store,
      'customSales',
      'edit',
      updated.referenceNo,
      `Updated ${updated.title} · ৳${updated.netAmount}`,
      actor,
      updated.id
    );
    writeStore(store);
    res.json(updated);
  });

  app.delete('/api/custom-sales/:id', requireManager, (req, res) => {
    const store = readStore();
    const actor = String(res.locals.managerUser || MANAGER_USER);
    const target = store.customSales.find((c) => c.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Custom sale record not found.' });
      return;
    }
    store.customSales = store.customSales.filter((c) => c.id !== req.params.id);
    appendHistory(
      store,
      'customSales',
      'delete',
      target.referenceNo,
      `Deleted ${target.title} (${target.customerName})`,
      actor,
      target.id
    );
    writeStore(store);
    res.json({ deleted: true });
  });

  // Damage Logs CRUD (protected)
  app.post('/api/damages', requireManager, (req, res) => {
    const store = readStore();
    const actor = String(res.locals.managerUser || MANAGER_USER);
    const { productId, quantity, reason, notes } = req.body as {
      productId?: string;
      quantity?: number;
      reason?: DamageLogRecord['reason'];
      notes?: string;
    };

    const pIdx = store.products.findIndex((p) => p.id === productId);
    if (pIdx === -1) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const product = store.products[pIdx];
    const qty = Math.floor(Number(quantity) || 0);
    if (qty <= 0) {
      res.status(400).json({ error: 'Damaged quantity must be positive.' });
      return;
    }
    if (product.stockQuantity < qty) {
      res.status(400).json({
        error: `Cannot log ${qty} damaged; only ${product.stockQuantity} in stock.`,
      });
      return;
    }

    const rack = store.racks.find((r) => r.id === product.rackId);
    product.stockQuantity -= qty;
    product.updatedAt = new Date().toISOString();

    const record: DamageLogRecord = {
      id: genId('dmg'),
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      rackName: rack?.name || 'Unassigned',
      quantity: qty,
      reason: reason || 'broken',
      unitCost: product.buyPrice,
      lossValue: Number((qty * product.buyPrice).toFixed(2)),
      notes: notes?.trim() || undefined,
      loggedAt: new Date().toISOString(),
    };

    store.damageLogs.unshift(record);
    appendHistory(
      store,
      'damages',
      'create',
      record.productName,
      `Logged ${record.quantity} units (${record.reason}) · ৳${record.lossValue} loss`,
      actor,
      record.id
    );
    writeStore(store);
    res.status(201).json({ record, product });
  });

  app.patch('/api/damages/:id', requireManager, (req, res) => {
    const store = readStore();
    const actor = String(res.locals.managerUser || MANAGER_USER);
    const idx = store.damageLogs.findIndex((d) => d.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Damage record not found.' });
      return;
    }
    const existing = store.damageLogs[idx];
    const body = req.body as {
      quantity?: number;
      reason?: DamageLogRecord['reason'];
      notes?: string;
    };

    const nextQty =
      body.quantity !== undefined ? Math.floor(Number(body.quantity)) : existing.quantity;
    if (nextQty <= 0) {
      res.status(400).json({ error: 'Damaged quantity must be positive.' });
      return;
    }

    const pIdx = store.products.findIndex((p) => p.id === existing.productId);
    if (pIdx !== -1) {
      const extraDamaged = nextQty - existing.quantity;
      if (extraDamaged > 0 && store.products[pIdx].stockQuantity < extraDamaged) {
        res.status(400).json({
          error: `Only ${store.products[pIdx].stockQuantity} additional units in stock.`,
        });
        return;
      }
      store.products[pIdx].stockQuantity = Math.max(
        0,
        store.products[pIdx].stockQuantity - extraDamaged
      );
      store.products[pIdx].updatedAt = new Date().toISOString();
    }

    const updated: DamageLogRecord = {
      ...existing,
      quantity: nextQty,
      reason: body.reason ?? existing.reason,
      lossValue: Number((nextQty * existing.unitCost).toFixed(2)),
      notes: body.notes !== undefined ? body.notes.trim() || undefined : existing.notes,
    };
    store.damageLogs[idx] = updated;
    appendHistory(
      store,
      'damages',
      'edit',
      updated.productName,
      `Updated damage to ${updated.quantity} units (${updated.reason}) · ৳${updated.lossValue}`,
      actor,
      updated.id
    );
    writeStore(store);
    res.json(updated);
  });

  app.delete('/api/damages/:id', requireManager, (req, res) => {
    const store = readStore();
    const actor = String(res.locals.managerUser || MANAGER_USER);
    const target = store.damageLogs.find((d) => d.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Damage record not found.' });
      return;
    }
    const pIdx = store.products.findIndex((p) => p.id === target.productId);
    if (pIdx !== -1) {
      store.products[pIdx].stockQuantity += target.quantity;
      store.products[pIdx].updatedAt = new Date().toISOString();
    }
    store.damageLogs = store.damageLogs.filter((d) => d.id !== req.params.id);
    appendHistory(
      store,
      'damages',
      'delete',
      target.productName,
      `Deleted damage log (${target.quantity} units restored to stock)`,
      actor,
      target.id
    );
    writeStore(store);
    res.json({ deleted: true });
  });

  // Site Backup, Restore, and Remove All Data (protected)
  app.get('/api/backup', requireManager, (_req, res) => {
    const store = readStore();
    const actor = String(res.locals.managerUser || MANAGER_USER);
    appendHistory(
      store,
      'system',
      'backup',
      'Full Site Backup',
      `Exported ${store.products.length} products, ${store.racks.length} racks, ${store.sales.length} sales`,
      actor
    );
    writeStore(store);
    const filename = `dhanshiri-backup-${new Date().toISOString().slice(0, 10)}.json`;
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.json({
      app: 'DHANSHIRI',
      version: 1,
      exportedAt: new Date().toISOString(),
      store,
    });
  });

  app.post('/api/backup/restore', requireManager, (req, res) => {
    const actor = String(res.locals.managerUser || MANAGER_USER);
    const body = req.body as { store?: Partial<StoreSnapshot> } & Partial<StoreSnapshot>;
    const incoming = body.store && typeof body.store === 'object' ? body.store : body;

    if (
      !incoming ||
      !Array.isArray(incoming.racks) ||
      !Array.isArray(incoming.products) ||
      !Array.isArray(incoming.sales) ||
      !Array.isArray(incoming.customSales) ||
      !Array.isArray(incoming.stockIns) ||
      !Array.isArray(incoming.damageLogs)
    ) {
      res.status(400).json({ error: 'Invalid DHANSHIRI backup file format.' });
      return;
    }

    const restored: StoreSnapshot = {
      racks: incoming.racks,
      products: incoming.products,
      sales: incoming.sales,
      customSales: incoming.customSales,
      stockIns: incoming.stockIns,
      damageLogs: incoming.damageLogs,
      historyLogs: Array.isArray(incoming.historyLogs) ? incoming.historyLogs : [],
    };
    appendHistory(
      restored,
      'system',
      'restore',
      'Site Backup Restored',
      `Restored ${restored.products.length} products, ${restored.racks.length} racks, ${restored.sales.length} sales`,
      actor
    );
    writeStore(restored);
    res.json({ restored: true, store: restored });
  });

  app.post('/api/data/clear-all', requireManager, (_req, res) => {
    const emptyStore: StoreSnapshot = {
      racks: [],
      products: [],
      sales: [],
      customSales: [],
      stockIns: [],
      damageLogs: [],
      historyLogs: [],
    };
    writeStore(emptyStore);
    res.json({ cleared: true, store: emptyStore });
  });

  // Mount Vite in dev or static files in prod
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DHANSHIRI server running at http://localhost:${PORT}`);
  });
}

startServer();
