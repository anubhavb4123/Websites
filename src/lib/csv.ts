import type { MedicineItem, MedicineRecord } from '../types/pharmacy';

export interface ParsedCsvRow {
  rowNumber: number;
  record?: Omit<MedicineRecord, 'updatedAt'>;
  error?: string;
}

export interface CsvParseResult {
  rows: ParsedCsvRow[];
  validRecords: Omit<MedicineRecord, 'updatedAt'>[];
  errorCount: number;
  delimiter: ',' | '\t';
}

export const SAMPLE_CSV_CONTENT = `name,generic,brand,manufacturer,category,pack,mrp,quantity,expiry
Dolo 650 Tablet,Paracetamol 650mg,Dolo,Micro Labs Ltd,Fever & Pain Relief,Strip of 15 tablets,34.50,48,2028-03-31
Augmentin 625 Duo Tablet,Amoxycillin 500mg + Clavulanic Acid 125mg,Augmentin,GSK Pharmaceuticals,Antibiotics,Strip of 10 tablets,223.00,18,2027-11-30
Pan-D Capsule,Pantoprazole 40mg + Domperidone 30mg,Pan-D,Alkem Laboratories,Acidity & Digestion,Strip of 15 capsules,215.00,32,2028-01-31
Glycomet-GP 2 Tablet,Glimepiride 2mg + Metformin 500mg,Glycomet-GP,USV Pvt Ltd,Diabetes Care,Strip of 15 tablets,196.00,4,2027-08-31
Montair LC Tablet,Montelukast 10mg + Levocetirizine 5mg,Montair LC,Cipla Ltd,"Cold, Cough & Allergy",Strip of 15 tablets,330.00,0,2027-10-31`;

function detectDelimiter(text: string): ',' | '\t' {
  const firstLine = text.split(/\r?\n/, 1)[0] || '';
  const tabCount = (firstLine.match(/\t/g) || []).length;
  const commaCount = (firstLine.match(/,/g) || []).length;
  return tabCount > commaCount ? '\t' : ',';
}

function parseDelimitedText(text: string, delimiter: ',' | '\t'): string[][] {
  const clean = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r') {
      if (clean[i + 1] === '\n') i++;
      row.push(field.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  row.push(field.trim());
  if (row.some((c) => c !== '')) rows.push(row);
  return rows;
}

const HEADER_ALIASES: Record<string, keyof Omit<MedicineRecord, 'updatedAt' | 'statusOverride'>> = {
  name: 'name',
  medicinename: 'name',
  medicine: 'name',
  product: 'name',
  item: 'name',
  generic: 'genericName',
  genericname: 'genericName',
  composition: 'genericName',
  salt: 'genericName',
  brand: 'brand',
  manufacturer: 'manufacturer',
  company: 'manufacturer',
  mfg: 'manufacturer',
  category: 'category',
  group: 'category',
  type: 'category',
  pack: 'packSize',
  packsize: 'packSize',
  packaging: 'packSize',
  unit: 'packSize',
  mrp: 'mrp',
  price: 'mrp',
  rate: 'mrp',
  quantity: 'quantity',
  qty: 'quantity',
  stock: 'quantity',
  stockqty: 'quantity',
  expiry: 'expiryDate',
  expirydate: 'expiryDate',
  exp: 'expiryDate',
  batch: 'batchNumber',
  batchnumber: 'batchNumber',
  batchno: 'batchNumber',
  rx: 'prescriptionRequired',
  prescription: 'prescriptionRequired',
  prescriptionrequired: 'prescriptionRequired',
  notes: 'notes',
  remarks: 'notes',
};

function normalizeHeader(header: string): string {
  return header.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function parseBooleanValue(val: string): boolean {
  const lower = val.trim().toLowerCase();
  return lower === 'yes' || lower === 'true' || lower === '1' || lower === 'rx';
}

function normalizeExpiryValue(val: string): string {
  const v = val.trim();
  if (!v) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
  if (/^\d{4}-\d{2}$/.test(v)) return v;
  // Support DD/MM/YYYY or DD-MM-YYYY
  const dmy = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(v);
  if (dmy) {
    const [, d, m, y] = dmy;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  // Support MM/YYYY or MM-YYYY
  const my = /^(\d{1,2})[/-](\d{4})$/.exec(v);
  if (my) {
    const [, m, y] = my;
    return `${y}-${m.padStart(2, '0')}`;
  }
  return v;
}

export function parseInventoryInput(rawText: string): CsvParseResult {
  const delimiter = detectDelimiter(rawText);
  const matrix = parseDelimitedText(rawText, delimiter);
  if (matrix.length === 0) {
    return { rows: [], validRecords: [], errorCount: 0, delimiter };
  }

  const firstRowNormalized = matrix[0].map(normalizeHeader);
  const mappedHeaders = firstRowNormalized.map((h) => HEADER_ALIASES[h] || null);
  const hasHeader = mappedHeaders.includes('name');

  const defaultOrder: (keyof Omit<MedicineRecord, 'updatedAt' | 'statusOverride'>)[] = [
    'name',
    'genericName',
    'brand',
    'manufacturer',
    'category',
    'packSize',
    'mrp',
    'quantity',
    'expiryDate',
    'batchNumber',
    'prescriptionRequired',
    'notes',
  ];

  const colMap = hasHeader ? mappedHeaders : defaultOrder;
  const dataRows = hasHeader ? matrix.slice(1) : matrix;

  const rows: ParsedCsvRow[] = [];
  const validRecords: Omit<MedicineRecord, 'updatedAt'>[] = [];
  let errorCount = 0;

  dataRows.forEach((cells, index) => {
    const rowNumber = hasHeader ? index + 2 : index + 1;
    const rawObj: Record<string, string> = {};
    colMap.forEach((field, colIdx) => {
      if (field && colIdx < cells.length) {
        rawObj[field] = cells[colIdx];
      }
    });

    const name = (rawObj.name || '').trim();
    if (!name) {
      errorCount++;
      rows.push({ rowNumber, error: 'Medicine name is required.' });
      return;
    }

    const mrpStr = (rawObj.mrp || '').replace(/[₹,\s]/g, '');
    const mrp = mrpStr === '' ? 0 : Number(mrpStr);
    if (!Number.isFinite(mrp) || mrp < 0) {
      errorCount++;
      rows.push({ rowNumber, error: `Invalid MRP value "${rawObj.mrp}".` });
      return;
    }

    const qtyStr = (rawObj.quantity || '').replace(/[,\s]/g, '');
    const quantity = qtyStr === '' ? 0 : Math.round(Number(qtyStr));
    if (!Number.isFinite(quantity) || quantity < 0) {
      errorCount++;
      rows.push({ rowNumber, error: `Invalid quantity "${rawObj.quantity}".` });
      return;
    }

    const record: Omit<MedicineRecord, 'updatedAt'> = {
      name,
      genericName: (rawObj.genericName || '').trim(),
      brand: (rawObj.brand || '').trim(),
      manufacturer: (rawObj.manufacturer || '').trim(),
      category: (rawObj.category || '').trim() || 'Other',
      packSize: (rawObj.packSize || '').trim(),
      mrp,
      quantity,
      statusOverride: '',
      batchNumber: (rawObj.batchNumber || '').trim(),
      expiryDate: normalizeExpiryValue(rawObj.expiryDate || ''),
      prescriptionRequired: parseBooleanValue(rawObj.prescriptionRequired || ''),
      notes: (rawObj.notes || '').trim(),
    };

    validRecords.push(record);
    rows.push({ rowNumber, record });
  });

  return { rows, validRecords, errorCount, delimiter };
}

function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function inventoryToCsv(items: MedicineItem[]): string {
  const header = [
    'name',
    'generic',
    'brand',
    'manufacturer',
    'category',
    'pack',
    'mrp',
    'quantity',
    'expiry',
    'batch',
    'prescriptionRequired',
    'notes',
  ];
  const lines = [header.join(',')];
  for (const item of items) {
    lines.push(
      [
        item.name,
        item.genericName,
        item.brand,
        item.manufacturer,
        item.category,
        item.packSize,
        item.mrp,
        item.quantity,
        item.expiryDate,
        item.batchNumber,
        item.prescriptionRequired ? 'yes' : 'no',
        item.notes,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  return `\uFEFF${lines.join('\r\n')}`;
}

export function triggerCsvDownload(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
