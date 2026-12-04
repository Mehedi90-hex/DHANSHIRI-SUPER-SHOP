import type { LanguageCode } from '../types/inventory';

export const BISMILLAH = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ';

export interface TranslationDictionary {
  brandName: string;
  brandSubtitle: string;
  developedBy: string;
  nav: {
    overview: string;
    products: string;
    racks: string;
    sales: string;
    customSales: string;
    stockIn: string;
    damages: string;
    reports: string;
  };
  topbar: {
    searchPlaceholder: string;
    scanBarcode: string;
    managerLogin: string;
    managerLogout: string;
    managerActive: string;
    guestBrowse: string;
    darkMode: string;
    lightMode: string;
    noSearchResults: string;
    searchResults: string;
  };
  actions: {
    printSection: string;
    addProduct: string;
    addRack: string;
    recordSale: string;
    recordCustomSale: string;
    stockIn: string;
    logDamage: string;
    edit: string;
    delete: string;
    save: string;
    cancel: string;
    close: string;
    confirm: string;
    filterAllRacks: string;
    allCategories: string;
    viewAll: string;
    lookup: string;
  };
  metrics: {
    totalProducts: string;
    inventoryCost: string;
    retailValue: string;
    todaySales: string;
    todayProfit: string;
    customSalesToday: string;
    lowStockItems: string;
    damageLoss: string;
    totalUnits: string;
    activeRacks: string;
  };
  status: {
    inStock: string;
    lowStock: string;
    outOfStock: string;
    expiringSoon: string;
  };
  fields: {
    sku: string;
    barcode: string;
    name: string;
    nameBn: string;
    nameAr: string;
    category: string;
    rack: string;
    buyPrice: string;
    sellPrice: string;
    stock: string;
    threshold: string;
    unit: string;
    batch: string;
    expiry: string;
    supplier: string;
    quantity: string;
    discount: string;
    total: string;
    profit: string;
    paymentMethod: string;
    customer: string;
    date: string;
    code: string;
    location: string;
    capacity: string;
    colorTheme: string;
    notes: string;
    reason: string;
    lossValue: string;
    title: string;
    saleType: string;
    itemsSummary: string;
    grossAmount: string;
    netAmount: string;
    unitCost: string;
    reference: string;
    invoice: string;
    status: string;
    actions: string;
  };
  scanner: {
    title: string;
    inputPlaceholder: string;
    cameraStart: string;
    cameraStop: string;
    cameraUnavailable: string;
    productFound: string;
    notFoundTitle: string;
    notFoundDesc: string;
    createWithCode: string;
    quickSale: string;
    quickStockIn: string;
    quickDamage: string;
  };
  auth: {
    title: string;
    username: string;
    password: string;
    signIn: string;
    demoHint: string;
    protectedNotice: string;
    invalidError: string;
  };
  print: {
    reportTitle: string;
    generatedOn: string;
    currency: string;
    summaryTotal: string;
    printNow: string;
  };
  empty: {
    products: string;
    racks: string;
    sales: string;
    customSales: string;
    stockIns: string;
    damages: string;
  };
  reasons: {
    expired: string;
    broken: string;
    spoiled: string;
    packaging: string;
    other: string;
  };
  saleTypes: {
    wholesale: string;
    custom_order: string;
    adjustment: string;
  };
  payments: {
    cash: string;
    card: string;
    mobile: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, TranslationDictionary> = {
  en: {
    brandName: 'DHANSHIRI',
    brandSubtitle: 'Super Shop Inventory',
    developedBy: 'Developed by Pavel Hossain',
    nav: {
      overview: 'Overview',
      products: 'Products',
      racks: 'Custom Racks',
      sales: 'Daily Sales',
      customSales: 'Custom Sales',
      stockIn: 'Stock In',
      damages: 'Damage Logs',
      reports: 'Daily Report',
    },
    topbar: {
      searchPlaceholder: 'Search products, barcodes, racks, invoices...',
      scanBarcode: 'Scan Barcode',
      managerLogin: 'Manager Login',
      managerLogout: 'Logout',
      managerActive: 'Manager',
      guestBrowse: 'View Mode',
      darkMode: 'Dark',
      lightMode: 'Light',
      noSearchResults: 'No matching inventory records found.',
      searchResults: 'Search Results',
    },
    actions: {
      printSection: 'Print Section',
      addProduct: 'Add Product',
      addRack: 'Create Rack',
      recordSale: 'New Sale',
      recordCustomSale: 'New Custom Sale',
      stockIn: 'Receive Stock',
      logDamage: 'Log Damage',
      edit: 'Edit',
      delete: 'Delete',
      save: 'Save',
      cancel: 'Cancel',
      close: 'Close',
      confirm: 'Confirm',
      filterAllRacks: 'All Racks',
      allCategories: 'All Categories',
      viewAll: 'View All',
      lookup: 'Lookup',
    },
    metrics: {
      totalProducts: 'Total Products',
      inventoryCost: 'Stock Cost Value',
      retailValue: 'Retail Valuation',
      todaySales: "Today's Sales",
      todayProfit: "Today's Profit",
      customSalesToday: 'Custom / Wholesale',
      lowStockItems: 'Low & Out of Stock',
      damageLoss: 'Damage Loss',
      totalUnits: 'Total Units',
      activeRacks: 'Active Racks',
    },
    status: {
      inStock: 'In Stock',
      lowStock: 'Low Stock',
      outOfStock: 'Out of Stock',
      expiringSoon: 'Expiring Soon',
    },
    fields: {
      sku: 'SKU',
      barcode: 'Barcode',
      name: 'Product Name',
      nameBn: 'Bangla Name',
      nameAr: 'Arabic Name',
      category: 'Category',
      rack: 'Rack',
      buyPrice: 'Buy Price',
      sellPrice: 'Sell Price',
      stock: 'Stock',
      threshold: 'Low Threshold',
      unit: 'Unit',
      batch: 'Batch No.',
      expiry: 'Expiry Date',
      supplier: 'Supplier',
      quantity: 'Qty',
      discount: 'Discount',
      total: 'Total',
      profit: 'Profit',
      paymentMethod: 'Payment',
      customer: 'Customer',
      date: 'Date & Time',
      code: 'Rack Code',
      location: 'Location',
      capacity: 'Capacity',
      colorTheme: 'Card Color',
      notes: 'Notes',
      reason: 'Reason',
      lossValue: 'Loss Value',
      title: 'Order Title',
      saleType: 'Order Type',
      itemsSummary: 'Items Summary',
      grossAmount: 'Gross Amount',
      netAmount: 'Net Amount',
      unitCost: 'Unit Cost',
      reference: 'Reference',
      invoice: 'Invoice',
      status: 'Status',
      actions: 'Actions',
    },
    scanner: {
      title: 'Barcode & QR Scanner',
      inputPlaceholder: 'Scan with USB scanner or enter barcode / SKU...',
      cameraStart: 'Start Camera Scan',
      cameraStop: 'Stop Camera',
      cameraUnavailable: 'Camera barcode detector unavailable in this browser. Use USB scanner or manual entry.',
      productFound: 'Product Matched',
      notFoundTitle: 'Barcode Not Found',
      notFoundDesc: 'No existing item matches this code.',
      createWithCode: 'Add New Product with This Code',
      quickSale: 'Quick Sale',
      quickStockIn: 'Quick Stock-In',
      quickDamage: 'Log Damage',
    },
    auth: {
      title: 'Manager Login',
      username: 'Username',
      password: 'Password',
      signIn: 'Sign In',
      demoHint: 'Local manager credentials: admin / dhanshiri123',
      protectedNotice: 'Manager login required to modify inventory.',
      invalidError: 'Invalid username or password.',
    },
    print: {
      reportTitle: 'DHANSHIRI Super Shop — Official Section Report',
      generatedOn: 'Generated on',
      currency: '৳',
      summaryTotal: 'Total',
      printNow: 'Print Document',
    },
    empty: {
      products: 'No products match the current rack or search filter.',
      racks: 'No racks configured yet.',
      sales: 'No standard sales recorded yet.',
      customSales: 'No custom or wholesale sales recorded yet.',
      stockIns: 'No supplier stock-in entries recorded yet.',
      damages: 'No damaged or expired stock entries recorded.',
    },
    reasons: {
      expired: 'Expired',
      broken: 'Broken',
      spoiled: 'Spoiled',
      packaging: 'Damaged Packaging',
      other: 'Other',
    },
    saleTypes: {
      wholesale: 'Wholesale',
      custom_order: 'Custom Order',
      adjustment: 'Price Adjustment',
    },
    payments: {
      cash: 'Cash',
      card: 'Card',
      mobile: 'Mobile Banking',
    },
  },
  bn: {
    brandName: 'ধানসিঁড়ি',
    brandSubtitle: 'সুপার শপ ইনভেন্টরি',
    developedBy: 'উন্নয়নে: পাভেল হোসেন (Pavel Hossain)',
    nav: {
      overview: 'ড্যাশবোর্ড',
      products: 'পণ্য তালিকা',
      racks: 'কাস্টম র‍্যাক',
      sales: 'দৈনিক বিক্রয়',
      customSales: 'কাস্টম বিক্রয়',
      stockIn: 'স্টক ইন',
      damages: 'ক্ষতি ও মেয়াদোত্তীর্ণ',
      reports: 'দৈনিক রিপোর্ট',
    },
    topbar: {
      searchPlaceholder: 'পণ্য, বারকোড, র‍্যাক বা চালান খুঁজুন...',
      scanBarcode: 'বারকোড স্ক্যান',
      managerLogin: 'ম্যানেজার লগইন',
      managerLogout: 'লগআউট',
      managerActive: 'ম্যানেজার',
      guestBrowse: 'প্রদর্শন মোড',
      darkMode: 'ডার্ক',
      lightMode: 'লাইট',
      noSearchResults: 'কোনো মিল খুঁজে পাওয়া যায়নি।',
      searchResults: 'অনুসন্ধান ফলাফল',
    },
    actions: {
      printSection: 'সেকশন প্রিন্ট',
      addProduct: 'নতুন পণ্য যোগ',
      addRack: 'নতুন র‍্যাক তৈরি',
      recordSale: 'নতুন বিক্রয়',
      recordCustomSale: 'কাস্টম বিক্রয় যোগ',
      stockIn: 'স্টক গ্রহণ',
      logDamage: 'ক্ষতি এন্ট্রি',
      edit: 'সম্পাদনা',
      delete: 'মুছুন',
      save: 'সংরক্ষণ',
      cancel: 'বাতিল',
      close: 'বন্ধ',
      confirm: 'নিশ্চিত করুন',
      filterAllRacks: 'সকল র‍্যাক',
      allCategories: 'সকল ক্যাটাগরি',
      viewAll: 'সব দেখুন',
      lookup: 'খুঁজুন',
    },
    metrics: {
      totalProducts: 'মোট পণ্য',
      inventoryCost: 'ক্রয় মূল্য (স্টক)',
      retailValue: 'বিক্রয় মূল্য (স্টক)',
      todaySales: 'আজকের বিক্রয়',
      todayProfit: 'আজকের লাভ',
      customSalesToday: 'কাস্টম / পাইকারি',
      lowStockItems: 'কম ও শূন্য স্টক',
      damageLoss: 'ক্ষতির পরিমাণ',
      totalUnits: 'মোট ইউনিট',
      activeRacks: 'সক্রিয় র‍্যাক',
    },
    status: {
      inStock: 'পর্যাপ্ত',
      lowStock: 'কম স্টক',
      outOfStock: 'স্টক শেষ',
      expiringSoon: 'মেয়াদ আসন্ন',
    },
    fields: {
      sku: 'এসকেইউ',
      barcode: 'বারকোড',
      name: 'পণ্যের নাম',
      nameBn: 'বাংলা নাম',
      nameAr: 'আরবি নাম',
      category: 'ক্যাটাগরি',
      rack: 'র‍্যাক',
      buyPrice: 'ক্রয় মূল্য',
      sellPrice: 'বিক্রয় মূল্য',
      stock: 'মজুদ',
      threshold: 'সতর্কতা সীমা',
      unit: 'একক',
      batch: 'ব্যাচ নং',
      expiry: 'মেয়াদোত্তীর্ণ',
      supplier: 'সরবরাহকারী',
      quantity: 'পরিমাণ',
      discount: 'ছাড়',
      total: 'মোট',
      profit: 'লাভ',
      paymentMethod: 'পেমেন্ট',
      customer: 'ক্রেতা',
      date: 'তারিখ ও সময়',
      code: 'র‍্যাক কোড',
      location: 'অবস্থান',
      capacity: 'ধারণক্ষমতা',
      colorTheme: 'কার্ডের রঙ',
      notes: 'নোট',
      reason: 'কারণ',
      lossValue: 'ক্ষতির মূল্য',
      title: 'অর্ডার শিরোনাম',
      saleType: 'বিক্রয়ের ধরন',
      itemsSummary: 'পণ্যের বিবরণ',
      grossAmount: 'মোট মূল্য',
      netAmount: 'নিট মূল্য',
      unitCost: 'একক ক্রয়মূল্য',
      reference: 'রেফারেন্স',
      invoice: 'চালান নং',
      status: 'অবস্থা',
      actions: 'অ্যাকশন',
    },
    scanner: {
      title: 'বারকোড ও কিউআর স্ক্যানার',
      inputPlaceholder: 'ইউএসবি স্ক্যানার দিয়ে স্ক্যান করুন বা কোড লিখুন...',
      cameraStart: 'ক্যামেরা স্ক্যান চালু',
      cameraStop: 'ক্যামেরা বন্ধ',
      cameraUnavailable: 'এই ব্রাউজারে ক্যামেরা ডিটেক্টর সমর্থিত নয়। ইউএসবি স্ক্যানার বা কোড ব্যবহার করুন।',
      productFound: 'পণ্য পাওয়া গেছে',
      notFoundTitle: 'বারকোড পাওয়া যায়নি',
      notFoundDesc: 'এই কোডের কোনো পণ্য তালিকাভুক্ত নেই।',
      createWithCode: 'এই কোড দিয়ে নতুন পণ্য যোগ করুন',
      quickSale: 'দ্রুত বিক্রয়',
      quickStockIn: 'দ্রুত স্টক ইন',
      quickDamage: 'ক্ষতি নথিভুক্ত',
    },
    auth: {
      title: 'ম্যানেজার লগইন',
      username: 'ইউজারনেম',
      password: 'পাসওয়ার্ড',
      signIn: 'প্রবেশ করুন',
      demoHint: 'লোকাল লগইন: admin / dhanshiri123',
      protectedNotice: 'তথ্য পরিবর্তনের জন্য ম্যানেজার লগইন প্রয়োজন।',
      invalidError: 'ভুল ইউজারনেম বা পাসওয়ার্ড।',
    },
    print: {
      reportTitle: 'ধানসিঁড়ি সুপার শপ — অফিসিয়াল সেকশন রিপোর্ট',
      generatedOn: 'প্রিন্টের সময়',
      currency: '৳',
      summaryTotal: 'সর্বমোট',
      printNow: 'প্রিন্ট করুন',
    },
    empty: {
      products: 'বর্তমান র‍্যাক বা অনুসন্ধানে কোনো পণ্য পাওয়া যায়নি।',
      racks: 'এখনো কোনো র‍্যাক তৈরি করা হয়নি।',
      sales: 'এখনো কোনো সাধারণ বিক্রয় নথিভুক্ত হয়নি।',
      customSales: 'এখনো কোনো কাস্টম বা পাইকারি বিক্রয় নথিভুক্ত হয়নি।',
      stockIns: 'এখনো কোনো স্টক-ইন এন্ট্রি নেই।',
      damages: 'এখনো কোনো ক্ষতিগ্রস্ত বা মেয়াদোত্তীর্ণ পণ্য নেই।',
    },
    reasons: {
      expired: 'মেয়াদোত্তীর্ণ',
      broken: 'ভাঙা / নষ্ট',
      spoiled: 'পচে যাওয়া',
      packaging: 'প্যাকেজিং ক্ষতিগ্রস্ত',
      other: 'অন্যান্য',
    },
    saleTypes: {
      wholesale: 'পাইকারি',
      custom_order: 'কাস্টম অর্ডার',
      adjustment: 'মূল্য সমন্বয়',
    },
    payments: {
      cash: 'নগদ',
      card: 'কার্ড',
      mobile: 'মোবাইল ব্যাংকিং',
    },
  },
  ar: {
    brandName: 'دانشيري',
    brandSubtitle: 'إدارة مخزون السوبر ماركت',
    developedBy: 'تطوير: بافل حسين (Pavel Hossain)',
    nav: {
      overview: 'لوحة التحكم',
      products: 'المنتجات',
      racks: 'الأرفف المخصصة',
      sales: 'المبيعات اليومية',
      customSales: 'المبيعات الخاصة',
      stockIn: 'توريد المخزون',
      damages: 'سجل التوالف',
      reports: 'التقرير اليومي',
    },
    topbar: {
      searchPlaceholder: 'ابحث عن منتج أو باركود أو رف أو فاتورة...',
      scanBarcode: 'مسح الباركود',
      managerLogin: 'دخول المدير',
      managerLogout: 'تسجيل الخروج',
      managerActive: 'المدير',
      guestBrowse: 'وضع العرض',
      darkMode: 'داكن',
      lightMode: 'فاتح',
      noSearchResults: 'لم يتم العثور على نتائج مطابقة.',
      searchResults: 'نتائج البحث',
    },
    actions: {
      printSection: 'طباعة القسم',
      addProduct: 'إضافة منتج',
      addRack: 'إنشاء رف',
      recordSale: 'تسجيل بيع',
      recordCustomSale: 'بيع خاص جديد',
      stockIn: 'إضافة مخزون',
      logDamage: 'تسجيل تالف',
      edit: 'تعديل',
      delete: 'حذف',
      save: 'حفظ',
      cancel: 'إلغاء',
      close: 'إغلاق',
      confirm: 'تأكيد',
      filterAllRacks: 'جميع الأرفف',
      allCategories: 'جميع الفئات',
      viewAll: 'عرض الكل',
      lookup: 'بحث',
    },
    metrics: {
      totalProducts: 'إجمالي المنتجات',
      inventoryCost: 'تكلفة المخزون',
      retailValue: 'قيمة البيع بالتجزئة',
      todaySales: 'مبيعات اليوم',
      todayProfit: 'أرباح اليوم',
      customSalesToday: 'مبيعات الجملة والخاصة',
      lowStockItems: 'مخزون منخفض ومنتهي',
      damageLoss: 'خسائر التوالف',
      totalUnits: 'إجمالي الوحدات',
      activeRacks: 'الأرفف النشطة',
    },
    status: {
      inStock: 'متوفر',
      lowStock: 'مخزون منخفض',
      outOfStock: 'نفد المخزون',
      expiringSoon: 'قرب الانتهاء',
    },
    fields: {
      sku: 'رمز الصنف',
      barcode: 'الباركود',
      name: 'اسم المنتج',
      nameBn: 'الاسم بالبنغالية',
      nameAr: 'الاسم بالعربية',
      category: 'الفئة',
      rack: 'الرف',
      buyPrice: 'سعر الشراء',
      sellPrice: 'سعر البيع',
      stock: 'الكمية',
      threshold: 'حد التنبيه',
      unit: 'الوحدة',
      batch: 'رقم الدفعة',
      expiry: 'تاريخ الانتهاء',
      supplier: 'المورد',
      quantity: 'الكمية',
      discount: 'الخصم',
      total: 'الإجمالي',
      profit: 'الربح',
      paymentMethod: 'طريقة الدفع',
      customer: 'العميل',
      date: 'التاريخ والوقت',
      code: 'رمز الرف',
      location: 'الموقع',
      capacity: 'السعة',
      colorTheme: 'لون البطاقة',
      notes: 'ملاحظات',
      reason: 'السبب',
      lossValue: 'قيمة الخسارة',
      title: 'عنوان الطلب',
      saleType: 'نوع البيع',
      itemsSummary: 'ملخص الأصناف',
      grossAmount: 'المبلغ الإجمالي',
      netAmount: 'المبلغ الصافي',
      unitCost: 'تكلفة الوحدة',
      reference: 'المرجع',
      invoice: 'رقم الفاتورة',
      status: 'الحالة',
      actions: 'إجراءات',
    },
    scanner: {
      title: 'ماسح الباركود ورمز الاستجابة',
      inputPlaceholder: 'امسح عبر قارئ USB أو أدخل الباركود...',
      cameraStart: 'تشغيل الكاميرا',
      cameraStop: 'إيقاف الكاميرا',
      cameraUnavailable: 'كاشف الكاميرا غير مدعوم هنا. استخدم قارئ USB أو الإدخال اليدوي.',
      productFound: 'تم العثور على المنتج',
      notFoundTitle: 'الباركود غير مسجل',
      notFoundDesc: 'لا يوجد منتج مطابق لهذا الرمز.',
      createWithCode: 'إضافة منتج جديد بهذا الرمز',
      quickSale: 'بيع سريع',
      quickStockIn: 'توريد سريع',
      quickDamage: 'تسجيل تالف',
    },
    auth: {
      title: 'تسجيل دخول المدير',
      username: 'اسم المستخدم',
      password: 'كلمة المرور',
      signIn: 'دخول',
      demoHint: 'بيانات الدخول المحلية: admin / dhanshiri123',
      protectedNotice: 'يتطلب صلاحية المدير لإجراء التعديلات.',
      invalidError: 'اسم المستخدم أو كلمة المرور غير صحيحة.',
    },
    print: {
      reportTitle: 'متجر دانشيري — تقرير القسم الرسمي',
      generatedOn: 'تاريخ الطباعة',
      currency: '৳',
      summaryTotal: 'المجموع',
      printNow: 'طباعة المستند',
    },
    empty: {
      products: 'لا توجد منتجات مطابقة للرف أو البحث الحالي.',
      racks: 'لم يتم إنشاء أرفف بعد.',
      sales: 'لا توجد مبيعات يومية مسجلة بعد.',
      customSales: 'لا توجد مبيعات خاصة أو جملة مسجلة بعد.',
      stockIns: 'لا توجد عمليات توريد مخزون مسجلة بعد.',
      damages: 'لا توجد سجلات توالف أو منتهي الصلاحية.',
    },
    reasons: {
      expired: 'منتهي الصلاحية',
      broken: 'مكسور',
      spoiled: 'فاسد',
      packaging: 'تلف التغليف',
      other: 'أخرى',
    },
    saleTypes: {
      wholesale: 'بيع بالجملة',
      custom_order: 'طلب خاص',
      adjustment: 'تسوية سعر',
    },
    payments: {
      cash: 'نقدي',
      card: 'بطاقة',
      mobile: 'دفع إلكتروني',
    },
  },
};

export function getLocalizedName(
  lang: LanguageCode,
  item: { name: string; nameBn?: string; nameAr?: string }
): string {
  if (lang === 'bn' && item.nameBn) return item.nameBn;
  if (lang === 'ar' && item.nameAr) return item.nameAr;
  return item.name;
}
