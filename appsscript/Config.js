const APP_CONFIG = Object.freeze({
  name: 'KANTIN BALMON',
  version: '1.0.0',
  sessionHours: 8,
  loginWindowMinutes: 15,
  loginMaxAttempts: 5,
  orderItemLimit: 50,
  maximumQuantity: 99,
  maximumTextLength: 1000,
  maximumDataUrlLength: 4500000,
  maximumBankAccounts: 10,
  adminPropertyPrefix: 'KANTIN_BALMON_',
})

const SHEET_NAMES = Object.freeze({
  categories: 'Kategori',
  submenus: 'Submenu',
  products: 'Produk',
  variants: 'Varian',
  orders: 'Pesanan',
  orderDetails: 'PesananDetail',
  statusHistory: 'RiwayatStatus',
  settings: 'Pengaturan',
})

const SHEET_SCHEMAS = Object.freeze({
  [SHEET_NAMES.categories]: ['id', 'name', 'slug', 'order', 'active', 'createdAt', 'updatedAt'],
  [SHEET_NAMES.submenus]: ['id', 'categoryId', 'name', 'slug', 'description', 'imageUrl', 'order', 'active', 'createdAt', 'updatedAt'],
  [SHEET_NAMES.products]: ['id', 'submenuId', 'name', 'slug', 'description', 'price', 'imageUrl', 'featured', 'active', 'trackStock', 'stock', 'hpp', 'order', 'createdAt', 'updatedAt', 'videoUrl', 'priceNote'],
  [SHEET_NAMES.variants]: ['id', 'productId', 'name', 'price', 'trackStock', 'stock', 'hpp', 'active', 'order', 'createdAt', 'updatedAt'],
  [SHEET_NAMES.orders]: ['id', 'requestKey', 'code', 'createdAt', 'customerName', 'phone', 'address', 'notes', 'paymentMethod', 'subtotal', 'shipping', 'total', 'status', 'stockDeducted', 'courier', 'trackingNumber', 'adminNotes', 'paidAt', 'orderedAt', 'shippedAt', 'completedAt', 'cancelledAt', 'updatedAt'],
  [SHEET_NAMES.orderDetails]: ['orderId', 'productId', 'variantId', 'productName', 'variantName', 'quantity', 'unitPrice', 'unitHpp', 'subtotal', 'hppTotal'],
  [SHEET_NAMES.statusHistory]: ['id', 'orderId', 'fromStatus', 'toStatus', 'note', 'actor', 'createdAt'],
  [SHEET_NAMES.settings]: ['key', 'value', 'updatedAt'],
})

const ORDER_STATUS = Object.freeze({
  pendingPayment: 'MENUNGGU_PEMBAYARAN',
  paid: 'TERBAYAR',
  ordered: 'DIPESAN',   // dipakai sebagai "Disiapkan"
  shipped: 'DIKIRIM',  // legacy; alur self-service langsung ke SELESAI
  completed: 'SELESAI',
  cancelled: 'DIBATALKAN',
})

const ALLOWED_STATUS_TRANSITIONS = Object.freeze({
  [ORDER_STATUS.pendingPayment]: [ORDER_STATUS.paid, ORDER_STATUS.cancelled],
  [ORDER_STATUS.paid]: [ORDER_STATUS.ordered, ORDER_STATUS.completed, ORDER_STATUS.cancelled],
  [ORDER_STATUS.ordered]: [ORDER_STATUS.completed, ORDER_STATUS.cancelled],
  [ORDER_STATUS.shipped]: [ORDER_STATUS.completed],
  [ORDER_STATUS.completed]: [],
  [ORDER_STATUS.cancelled]: [],
})

const DEFAULT_SETTINGS = Object.freeze({
  STORE_NAME: 'KANTIN BALMON',
  STORE_SLOGAN: 'Pertolongan Pertama Pada Kelaparan',
  STORE_TAGLINE: 'Ambil sendiri, bayar pakai QRIS',
  STORE_PHONE: '',
  PAYMENT_INSTRUCTIONS: 'Scan QRIS, bayar sesuai total, lalu tunjukkan bukti pembayaran ke petugas kantin.',
  QRIS_IMAGE_URL: '',
  BANK_NAME: '',
  BANK_ACCOUNT_NUMBER: '',
  BANK_ACCOUNT_HOLDER: '',
  BANK_ACCOUNTS_JSON: '[]',
  SHIPPING_NOTE: 'Self service: ambil sendiri pesananmu di Kantin Balmon.',
  PROMO_ACTIVE: 'false',
  PROMO_TITLE: '',
  PROMO_MESSAGE: '',
  PROMO_IMAGE_URL: '',
  PROMO_LINK: '',
})

const SEED_CATEGORIES = Object.freeze([
  ['kat-jajanan-frozen', 'Jajanan Frozen', 'jajanan-frozen', 1],
  ['kat-olahan-ikan', 'Olahan Ikan', 'olahan-ikan', 2],
  ['kat-lauk-pauk', 'Lauk Pauk', 'lauk-pauk', 3],
  ['kat-ikan-seafood', 'Ikan & Seafood', 'ikan-seafood', 4],
  ['kat-snack', 'Snack', 'snack', 5],
  ['kat-aneka-cemilan', 'Aneka Cemilan', 'aneka-cemilan', 6],
  ['kat-kebutuhan-rumah', 'Kebutuhan Rumah', 'kebutuhan-rumah', 7],
])
