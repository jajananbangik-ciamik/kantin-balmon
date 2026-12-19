function getSpreadsheet_() {
  const spreadsheetId = PropertiesService.getScriptProperties().getProperty('KANTIN_BALMON_SPREADSHEET_ID')
  if (spreadsheetId) {
    return SpreadsheetApp.openById(spreadsheetId)
  }
  const activeSpreadsheet = SpreadsheetApp.getActiveSpreadsheet()
  if (!activeSpreadsheet) {
    throw new Error('Spreadsheet KANTIN BALMON belum terhubung.')
  }
  PropertiesService.getScriptProperties().setProperty('KANTIN_BALMON_SPREADSHEET_ID', activeSpreadsheet.getId())
  return activeSpreadsheet
}

function getSheet_(name) {
  const spreadsheet = getSpreadsheet_()
  const sheet = spreadsheet.getSheetByName(name)
  if (!sheet) {
    throw new Error('Sheet ' + name + ' tidak ditemukan.')
  }
  return sheet
}

function ensureSheet_(name) {
  const spreadsheet = getSpreadsheet_()
  let sheet = spreadsheet.getSheetByName(name)
  if (!sheet) {
    sheet = spreadsheet.insertSheet(name)
  }
  const headers = SHEET_SCHEMAS[name]
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers])
    sheet.setFrozenRows(1)
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold')
  } else {
    const currentColumnCount = sheet.getLastColumn()
    const currentHeaders = sheet.getRange(1, 1, 1, Math.min(currentColumnCount, headers.length)).getDisplayValues()[0]
    if (headers.slice(0, currentHeaders.length).some((header, index) => currentHeaders[index] !== header)) {
      throw new Error('Struktur sheet ' + name + ' tidak sesuai.')
    }
    if (currentColumnCount < headers.length) {
      const missingHeaders = headers.slice(currentColumnCount)
      const missingRange = sheet.getRange(1, currentColumnCount + 1, 1, missingHeaders.length)
      missingRange.setValues([missingHeaders])
      missingRange.setFontWeight('bold')
    }
  }
  return sheet
}

function initializeSheets_() {
  Object.keys(SHEET_SCHEMAS).forEach(ensureSheet_)
}

function readRows_(name) {
  const sheet = ensureSheet_(name)
  const headers = SHEET_SCHEMAS[name]
  const lastRow = sheet.getLastRow()
  if (lastRow < 2) {
    return []
  }
  const values = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues()
  return values.map((row) => {
    const item = {}
    headers.forEach((header, index) => {
      item[header] = row[index]
    })
    return item
  })
}

function appendRows_(name, rows) {
  if (!rows.length) {
    return
  }
  const sheet = ensureSheet_(name)
  const headers = SHEET_SCHEMAS[name]
  const startRow = Math.max(sheet.getLastRow() + 1, 2)
  sheet.getRange(startRow, 1, rows.length, headers.length).setValues(rows.map((row) => headers.map((header) => {
    const value = row[header]
    return value === undefined || value === null ? '' : value
  })))
}

function replaceRows_(name, rows) {
  const sheet = ensureSheet_(name)
  const headers = SHEET_SCHEMAS[name]
  if (rows.length) {
    sheet.getRange(2, 1, rows.length, headers.length).setValues(rows.map((row) => headers.map((header) => {
      const value = row[header]
      return value === undefined || value === null ? '' : value
    })))
  }
  if (sheet.getLastRow() > rows.length + 1) {
    sheet.getRange(rows.length + 2, 1, sheet.getLastRow() - rows.length - 1, headers.length).clearContent()
  }
}

function findRowById_(name, id) {
  return readRows_(name).find((row) => String(row.id) === String(id)) || null
}

function findRowByColumn_(name, column, value) {
  return readRows_(name).find((row) => String(row[column]) === String(value)) || null
}

function upsertRow_(name, id, values) {
  const sheet = ensureSheet_(name)
  const headers = SHEET_SCHEMAS[name]
  const rows = readRows_(name)
  const existingIndex = rows.findIndex((row) => String(row.id) === String(id))
  const current = existingIndex >= 0 ? rows[existingIndex] : { id }
  const next = { ...current, ...values, id }
  if (existingIndex >= 0) {
    rows[existingIndex] = next
    sheet.getRange(existingIndex + 2, 1, 1, headers.length).setValues([headers.map((header) => next[header] ?? '')])
  } else {
    appendRows_(name, [next])
  }
  return next
}


function deleteRowById_(name, id) {
  const sheet = ensureSheet_(name)
  const data = sheet.getDataRange().getValues()
  for (let row = data.length - 1; row >= 1; row -= 1) {
    if (String(data[row][0]) === String(id)) {
      sheet.deleteRow(row + 1)
      return true
    }
  }
  return false
}
function deleteRowsByColumn_(name, column, value) {
  const sheet = ensureSheet_(name)
  const rows = readRows_(name).filter((row) => String(row[column]) !== String(value))
  replaceRows_(name, rows)
}

function truncateSheet_(name, lastRow) {
  const sheet = ensureSheet_(name)
  if (sheet.getLastRow() > lastRow) {
    sheet.getRange(lastRow + 1, 1, sheet.getLastRow() - lastRow, SHEET_SCHEMAS[name].length).clearContent()
  }
}

function getSettingsMap_() {
  const settings = {}
  readRows_(SHEET_NAMES.settings).forEach((row) => {
    settings[String(row.key)] = String(row.value ?? '')
  })
  return { ...DEFAULT_SETTINGS, ...settings }
}

function getSetting_(key) {
  return getSettingsMap_()[key] ?? ''
}

function setSetting_(key, value) {
  const rows = readRows_(SHEET_NAMES.settings)
  const existing = rows.find((row) => String(row.key) === String(key))
  const now = new Date().toISOString()
  if (existing) {
    existing.value = value == null ? '' : String(value)
    existing.updatedAt = now
  } else {
    rows.push({ key, value: value == null ? '' : String(value), updatedAt: now })
  }
  replaceRows_(SHEET_NAMES.settings, rows)
}

function ensureSettings_() {
  const now = nowIso_()
  const rows = readRows_(SHEET_NAMES.settings)
  const existing = new Set(rows.map((row) => String(row.key)))
  let changed = false
  Object.keys(DEFAULT_SETTINGS).forEach((key) => {
    if (!existing.has(key)) {
      rows.push({ key: key, value: DEFAULT_SETTINGS[key], updatedAt: now })
      changed = true
    }
  })
  if (changed) {
    replaceRows_(SHEET_NAMES.settings, rows)
  }
}

function publicSettings_() {
  const settings = getSettingsMap_()
  const bankAccounts = bankAccountsFromSettings_(settings)
  const primaryBank = bankAccounts[0]
  return {
    storeName: settings.STORE_NAME,
    slogan: settings.STORE_SLOGAN,
    tagline: settings.STORE_TAGLINE,
    storePhone: settings.STORE_PHONE,
    paymentInstructions: settings.PAYMENT_INSTRUCTIONS,
    qrisImageUrl: settings.QRIS_IMAGE_URL,
    bankAccounts,
    bankName: primaryBank ? primaryBank.bankName : settings.BANK_NAME,
    bankAccountNumber: primaryBank ? primaryBank.accountNumber : settings.BANK_ACCOUNT_NUMBER,
    bankAccountHolder: primaryBank ? primaryBank.accountHolder : settings.BANK_ACCOUNT_HOLDER,
    shippingNote: settings.SHIPPING_NOTE,
    promo: {
      active: asBoolean_(settings.PROMO_ACTIVE),
      title: settings.PROMO_TITLE,
      message: settings.PROMO_MESSAGE,
      imageUrl: settings.PROMO_IMAGE_URL,
      link: settings.PROMO_LINK,
    },
  }
}

function bankAccountsFromSettings_(settings) {
  const legacyAccount = legacyBankAccount_(settings)
  const raw = String(settings.BANK_ACCOUNTS_JSON || '').trim()
  if (!raw) {
    return legacyAccount ? [legacyAccount] : []
  }
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return legacyAccount ? [legacyAccount] : []
    }
    const normalized = parsed.map(normalizeStoredBankAccount_).filter(Boolean)
    return normalized.length ? normalized : legacyAccount ? [legacyAccount] : []
  } catch (error) {
    return legacyAccount ? [legacyAccount] : []
  }
}

function normalizeStoredBankAccount_(account, index) {
  if (!account || typeof account !== 'object' || Array.isArray(account)) {
    return null
  }
  const bankName = cleanText_(account.bankName, 100)
  const accountNumber = cleanText_(account.accountNumber, 100)
  const accountHolder = cleanText_(account.accountHolder, 150)
  if (!bankName || !accountNumber || !accountHolder) {
    return null
  }
  return {
    id: cleanText_(account.id, 100) || 'bank-' + (index + 1),
    bankName,
    accountNumber,
    accountHolder,
  }
}

function legacyBankAccount_(settings) {
  const bankName = cleanText_(settings.BANK_NAME, 100)
  const accountNumber = cleanText_(settings.BANK_ACCOUNT_NUMBER, 100)
  const accountHolder = cleanText_(settings.BANK_ACCOUNT_HOLDER, 150)
  if (!bankName || !accountNumber || !accountHolder) {
    return null
  }
  return {
    id: 'legacy-bank-1',
    bankName,
    accountNumber,
    accountHolder,
  }
}

function asNumber_(value, fallback) {
  const number = Number(value)
  return Number.isFinite(number) ? number : fallback
}

function asBoolean_(value) {
  return value === true || String(value).toLowerCase() === 'true' || String(value) === '1'
}

function slugify_(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

function newId_(prefix) {
  return prefix + '-' + Utilities.getUuid().replace(/-/g, '').slice(0, 12)
}

function nowIso_() {
  return new Date().toISOString()
}

function cleanText_(value, maxLength) {
  return String(value ?? '').trim().slice(0, maxLength || APP_CONFIG.maximumTextLength)
}

function requireText_(value, label, maxLength) {
  const result = cleanText_(value, maxLength || 160)
  if (!result) {
    throw new Error(label + ' wajib diisi.')
  }
  return result
}

function jsonResponse_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON)
}

function seedKantinBalmon_() {
  var ss = getSpreadsheet_();
  Object.keys(SHEET_SCHEMAS).forEach(ensureSheet_);
  var catSheet = ss.getSheetByName(SHEET_NAMES.categories);
  var subSheet = ss.getSheetByName(SHEET_NAMES.submenus);
  var prodSheet = ss.getSheetByName(SHEET_NAMES.products);
  var hasCats = catSheet.getLastRow() > 1;
  var hasSubs = subSheet.getLastRow() > 1;
  var hasProds = prodSheet.getLastRow() > 1;
  if (hasCats || hasSubs || hasProds) {
    return { ok: true, seeded: false, message: 'Data sudah ada, seed dilewati agar tidak menimpa.' };
  }
  var now = nowIso_();
  var categories = [
    ['kat-frozen', 'Jajanan Frozen', 'jajanan-frozen', 1, true],
    ['kat-olahan-ikan', 'Olahan Ikan', 'olahan-ikan', 2, true],
    ['kat-lauk-pauk', 'Lauk Pauk', 'lauk-pauk', 3, true],
    ['kat-ikan-seafood', 'Ikan & Seafood', 'ikan-seafood', 4, true],
    ['kat-snack', 'Snack', 'snack', 5, true],
    ['kat-aneka-cemilan', 'Aneka Cemilan', 'aneka-cemilan', 6, true],
    ['kat-kebutuhan-rumah', 'Kebutuhan Rumah', 'kebutuhan-rumah', 7, true]
  ];
  var submenus = categories.map(function(c, i){
    return ['sub-' + c[0].replace('kat-',''), c[0], c[1], c[2], '', '', i+1, true];
  });
  var subByCat = {};
  submenus.forEach(function(s){ subByCat[s[1]] = s[0]; });
  var P = [
    ['sosis-solo','kat-frozen','Sosis Solo','sosis-solo','',25000,'images/sosis-solo.jpeg',true,true,false,0,0,1,'Isi 10'],
    ['dimsum-orange','kat-frozen','Dimsum Orange','dimsum-orange','',25000,'images/dimsum-orange.jpeg',true,true,false,0,0,2,'Isi 10'],
    ['dimsum-mozarella','kat-frozen','Dimsum Goreng Mozarella','dimsum-mozarella','',27000,'images/dimsum-mozarella.jpeg',true,true,false,0,0,3,'Isi 5'],
    ['wonton','kat-frozen','Wonton','wonton','',16000,'images/wonton.jpeg',true,true,false,0,0,4,'1 porsi + kuah sop & chili oil'],
    ['pizza','kat-frozen','Pizza','pizza','',26000,'images/pizza.jpeg',true,true,false,0,0,5,''],
    ['pancake-buah','kat-frozen','Pancake Buah','pancake-buah','',16000,'images/pancake-buah.jpeg',true,true,false,0,0,6,'Ukuran kecil'],
    ['es-serut-durian','kat-frozen','Es Serut Durian','es-serut-durian','',18000,'images/es-serut-durian.jpeg',true,true,false,0,0,7,''],
    ['durian-monthong','kat-frozen','Durian Monthong','durian-monthong','',66000,'images/durian-monthong.jpeg',true,true,false,0,0,8,''],
    ['pempek-grade-a','kat-olahan-ikan','Pempek Ikan Grade A','pempek-grade-a','',2500,'images/pempek-grade-a.jpg',false,true,false,0,0,1,'per satuan'],
    ['pempek-grade-b','kat-olahan-ikan','Pempek Ikan Grade B','pempek-grade-b','',2000,'images/pempek-grade-b.jpeg',false,true,false,0,0,2,'per satuan'],
    ['siomay-tenggiri','kat-olahan-ikan','Siomay Tenggiri','siomay-tenggiri','',4000,'images/siomay-tenggiri.png',false,true,false,0,0,3,'per satuan'],
    ['siomay-grade-b','kat-olahan-ikan','Siomay Grade B','siomay-grade-b','',2000,'images/siomay-grade-b.png',false,true,false,0,0,4,'per satuan'],
    ['otak-otak','kat-olahan-ikan','Otak-otak','otak-otak','',2000,'images/otak-otak.jpg',false,true,false,0,0,5,'per satuan'],
    ['kerupuk','kat-olahan-ikan','Kerupuk','kerupuk','',16000,'images/kerupuk.jpeg',false,true,false,0,0,6,'Kemasan besar'],
    ['rendang','kat-lauk-pauk','Rendang','rendang','',47000,'images/rendang.jpg',true,true,false,0,0,1,''],
    ['sop-daging','kat-lauk-pauk','Sop Daging','sop-daging','',47000,'',false,true,false,0,0,2,''],
    ['ayam-ungkep','kat-lauk-pauk','Ayam Ungkep','ayam-ungkep','',31000,'images/ayam-ungkep.png',false,true,false,0,0,3,''],
    ['ayam-bakar','kat-lauk-pauk','Ayam Bakar','ayam-bakar','',36000,'images/ayam-bakar.png',true,true,false,0,0,4,''],
    ['lele-bakar','kat-ikan-seafood','Lele Bakar','lele-bakar','',0,'',false,true,false,0,0,1,''],
    ['cumi-asin','kat-ikan-seafood','Cumi Asin','cumi-asin','',35000,'',false,true,false,0,0,2,'250 gr'],
    ['ikan-marinasi','kat-ikan-seafood','Ikan Marinasi','ikan-marinasi','',0,'images/ikan-marinasi.jpg',true,true,false,0,0,3,''],
    ['beng-beng','kat-snack','Beng-beng','beng-beng','',3000,'images/beng-beng.jpg',false,true,false,0,0,1,''],
    ['saltcheese','kat-snack','Saltcheese','saltcheese','',1500,'images/saltcheese.jpg',false,true,false,0,0,2,''],
    ['better','kat-snack','Better','better','',2500,'images/better.png',false,true,false,0,0,3,''],
    ['sari-gandum','kat-snack','Sari Gandum','sari-gandum','',2500,'images/sari-gandum.jpg',false,true,false,0,0,4,''],
    ['brownies-crispy','kat-snack','Brownies Crispy','brownies-crispy','',2000,'images/brownies-crispy.jpg',false,true,false,0,0,5,''],
    ['marie-regal','kat-snack','Marie Regal','marie-regal','',1500,'images/marie-regal.jpg',false,true,false,0,0,6,''],
    ['kripik-sanjay','kat-aneka-cemilan','Kripik Sanjay Ante','kripik-sanjay','',13000,'images/kripik-sanjay.png',false,true,false,0,0,1,''],
    ['stik-bawang','kat-aneka-cemilan','Stik Bawang','stik-bawang','',15000,'images/stik-bawang.jpeg',false,true,false,0,0,2,''],
    ['rengginang','kat-aneka-cemilan','Rengginang','rengginang','',15000,'images/rengginang.jpeg',false,true,false,0,0,3,''],
    ['bagelen','kat-aneka-cemilan','Bagelen','bagelen','',15000,'images/bagelen.jpeg',false,true,false,0,0,4,''],
    ['kripik-usus','kat-aneka-cemilan','Kripik Usus','kripik-usus','',16000,'images/kripik-usus.jpeg',false,true,false,0,0,5,''],
    ['tahu-walik','kat-aneka-cemilan','Tahu Walik','tahu-walik','',16000,'images/tahu-walik.jpeg',false,true,false,0,0,6,''],
    ['kripik-nangka','kat-aneka-cemilan','Kripik Nangka','kripik-nangka','',16000,'images/kripik-nangka.jpeg',false,true,false,0,0,7,''],
    ['muli','kat-aneka-cemilan','Muli','muli','',26000,'images/muli.jpeg',false,true,false,0,0,8,''],
    ['grubi','kat-aneka-cemilan','Grubi','grubi','',16000,'images/grubi.jpeg',false,true,false,0,0,9,''],
    ['cemilan-26','kat-aneka-cemilan','Cemilan Spesial','cemilan-26','',26000,'images/cemilan-26.jpg',false,true,false,0,0,10,''],
    ['cemilan-30','kat-aneka-cemilan','Cemilan Spesial Plus','cemilan-30','',30000,'',false,true,false,0,0,11,''],
    ['sprei-kaos','kat-kebutuhan-rumah','Sprei Berbahan Kaos Premium','sprei-kaos','Menjual berbagai perlengkapan kamar tidur, produk utamanya adalah sprei berbahan kaos.',0,'images/sprei-kaos.jpeg',false,true,false,0,0,1,'']
  ];
  var catRows = categories.map(function(c){ return [c[0], c[1], c[2], c[3], c[4], now, now]; });
  var subRows = submenus.map(function(s){ return [s[0], s[1], s[2], s[3], s[4], s[5], s[6], s[7], now, now]; });
  var prodRows = P.map(function(p){
    return [p[0], subByCat[p[1]], p[2], p[3], p[4], p[5], p[6], p[7], p[8], p[9], p[10], p[11], p[12], now, now, '', p[13]];
  });
  if (catRows.length) catSheet.getRange(2,1,catRows.length, catRows[0].length).setValues(catRows);
  if (subRows.length) subSheet.getRange(2,1,subRows.length, subRows[0].length).setValues(subRows);
  if (prodRows.length) prodSheet.getRange(2,1,prodRows.length, prodRows[0].length).setValues(prodRows);
  return { ok: true, seeded: true, categories: catRows.length, submenus: subRows.length, products: prodRows.length };
}
