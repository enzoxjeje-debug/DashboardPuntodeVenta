export const DEFAULT_TAX_RATE = 0.16;
export const DEFAULT_CREDIT_DAYS = 30;

export type CurrencyCode = "ARS" | "MXN" | "USD" | "EUR";

export type Settings = {
  businessName: string;
  businessTaxId: string;
  businessAddress: string;
  currency: CurrencyCode;
  taxRate: number;
  taxLabel: string;
  creditDays: number;
  lowStockThreshold: number;
};

export const defaultSettings: Settings = {
  businessName: "NEXO",
  businessTaxId: "NEX230118AB1",
  businessAddress: "Av. Reforma 210 · CDMX",
  currency: "MXN",
  taxRate: DEFAULT_TAX_RATE,
  taxLabel: "IVA",
  creditDays: DEFAULT_CREDIT_DAYS,
  lowStockThreshold: 20,
};

export type PaymentMethod = "Efectivo" | "Transferencia" | "Tarjeta" | "Crédito";
export type DepositMethod = "Efectivo" | "Transferencia" | "Tarjeta" | "Cheque";

export type Product = {
  id: string;
  sku: string;
  name: string;
  price: number;
  stock: number;
};

export type Customer = {
  id: string;
  name: string;
  taxId: string;
  email: string;
};

export type SaleItem = {
  productId: string;
  name: string;
  price: number;
  qty: number;
};

export type Sale = {
  id: string;
  number: string;
  customerId: string;
  customerName: string;
  date: string;
  items: SaleItem[];
  subtotal: number;
  tax: number;
  total: number;
  method: PaymentMethod;
  cancelled: boolean;
};

export type Invoice = {
  id: string;
  number: string;
  saleId: string;
  customerId: string;
  customerName: string;
  date: string;
  dueDate: string;
  subtotal: number;
  tax: number;
  total: number;
  cancelled: boolean;
  cancelReason?: string;
};

export type Deposit = {
  id: string;
  number: string;
  date: string;
  amount: number;
  method: DepositMethod;
  reference: string;
  invoiceId: string | null;
  note?: string;
};

export type SalesState = {
  products: Product[];
  customers: Customer[];
  sales: Sale[];
  invoices: Invoice[];
  deposits: Deposit[];
  settings: Settings;
};

export type NewSaleInput = {
  customerId: string;
  date: string;
  items: { productId: string; qty: number }[];
  method: PaymentMethod;
  reference?: string;
};

export type NewDepositInput = {
  invoiceId: string | null;
  amount: number;
  method: DepositMethod;
  reference: string;
  date: string;
  note?: string;
};

export type InvoiceStatus = "Pagada" | "Pendiente" | "Parcial" | "Vencida" | "Anulada";

export type InvoiceSummary = {
  paid: number;
  balance: number;
  status: InvoiceStatus;
};

export const sum = (values: number[]) => values.reduce((acc, value) => acc + value, 0);
export const round2 = (value: number) => Math.round(value * 100) / 100;

export function computeTotals(items: SaleItem[], taxRate = DEFAULT_TAX_RATE) {
  const subtotal = round2(sum(items.map((item) => item.price * item.qty)));
  const tax = round2(subtotal * taxRate);
  return { subtotal, tax, total: round2(subtotal + tax) };
}

export function invoiceSummary(invoice: Invoice, deposits: Deposit[], today: string): InvoiceSummary {
  const paid = round2(sum(deposits.filter((deposit) => deposit.invoiceId === invoice.id).map((deposit) => deposit.amount)));
  const balance = round2(Math.max(0, invoice.total - paid));
  let status: InvoiceStatus = "Pendiente";
  if (invoice.cancelled) status = "Anulada";
  else if (balance <= 0.005) status = "Pagada";
  else if (invoice.dueDate < today) status = "Vencida";
  else if (paid > 0) status = "Parcial";
  return { paid, balance, status };
}

export function nextNumber(prefix: string, numbers: string[]) {
  const max = numbers.reduce((acc, number) => {
    const parsed = Number.parseInt(number.split("-")[1] ?? "", 10);
    return Number.isFinite(parsed) ? Math.max(acc, parsed) : acc;
  }, 0);
  return `${prefix}-${String(max + 1).padStart(4, "0")}`;
}

/* ---------- dates & formatting ---------- */

export function toISO(date: Date) {
  const shifted = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return shifted.toISOString().slice(0, 10);
}

export const todayISO = () => toISO(new Date());

export function daysAgoISO(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return toISO(date);
}

export function addDaysISO(iso: string, days: number) {
  const date = new Date(`${iso}T00:00:00`);
  date.setDate(date.getDate() + days);
  return toISO(date);
}

export function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("es-MX", { day: "2-digit", month: "short" });
}

export function formatDateLong(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("es-MX", { day: "2-digit", month: "long", year: "numeric" });
}

const currencyLocales: Record<CurrencyCode, string> = {
  ARS: "es-AR",
  MXN: "es-MX",
  USD: "en-US",
  EUR: "es-ES",
};

function createCurrencyFormatter(code: CurrencyCode) {
  return new Intl.NumberFormat(currencyLocales[code], {
    style: "currency",
    currency: code,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function createCompactFormatter(code: CurrencyCode) {
  return new Intl.NumberFormat(currencyLocales[code], {
    style: "currency",
    currency: code,
    notation: "compact",
    maximumFractionDigits: 1,
  });
}

let activeCurrency: CurrencyCode = "MXN";
let currencyFormatter = createCurrencyFormatter(activeCurrency);
let compactFormatter = createCompactFormatter(activeCurrency);

/** Cambia la moneda usada por los formateadores compartidos. */
export function setCurrencyFormatting(code: CurrencyCode) {
  if (code === activeCurrency) return;
  activeCurrency = code;
  currencyFormatter = createCurrencyFormatter(code);
  compactFormatter = createCompactFormatter(code);
}

export const money = (value: number) => currencyFormatter.format(Number.isFinite(value) ? value : 0);
export const moneyCompact = (value: number) => compactFormatter.format(Number.isFinite(value) ? value : 0);

export const count = new Intl.NumberFormat("es-MX");

export function saveTextFile(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function saveCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows
    .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","))
    .join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/* ---------- seed data ---------- */

const seedProducts: Product[] = [
  { id: "p1", sku: "NEX-100", name: "Panel LED 60×60", price: 1450, stock: 42 },
  { id: "p2", sku: "NEX-110", name: "Sensor de movimiento", price: 380, stock: 120 },
  { id: "p3", sku: "NEX-120", name: "Control inteligente", price: 890, stock: 64 },
  { id: "p4", sku: "NEX-130", name: "Cámara IP 2K", price: 1690, stock: 28 },
  { id: "p5", sku: "NEX-140", name: "Cerradura digital", price: 2350, stock: 18 },
  { id: "p6", sku: "NEX-150", name: "Tira LED 5 m", price: 520, stock: 96 },
  { id: "p7", sku: "NEX-160", name: "Toma inteligente", price: 310, stock: 150 },
  { id: "p8", sku: "NEX-170", name: "Hub domótico", price: 1980, stock: 22 },
  { id: "p9", sku: "NEX-180", name: "Termostato WiFi", price: 1240, stock: 34 },
  { id: "p10", sku: "NEX-190", name: "Instalación y configuración", price: 950, stock: 500 },
];

const seedCustomers: Customer[] = [
  { id: "c1", name: "Distribuidora Aurora", taxId: "DAO240118H92", email: "compras@aurora.mx" },
  { id: "c2", name: "Hotel Miramar", taxId: "HMI150602K41", email: "admin@miramar.mx" },
  { id: "c3", name: "Constructora Vertiz", taxId: "CVE980924T17", email: "obra@vertiz.mx" },
  { id: "c4", name: "Café Lumen", taxId: "CLU210310Q58", email: "hola@cafelumen.mx" },
  { id: "c5", name: "Estudio Norte", taxId: "ENO200507R23", email: "pagos@estudionorte.mx" },
  { id: "c6", name: "Clínica San Rafael", taxId: "CSR120822M30", email: "finanzas@sanrafael.mx" },
  { id: "c7", name: "Mostrador", taxId: "XAXX010101000", email: "mostrador@nexo.mx" },
];

type SeedSale = {
  days: number;
  customer: string;
  items: [string, number][];
  method: PaymentMethod;
  paid: "full" | "partial" | "none";
  payDaysAgo?: number;
  creditDays?: number;
};

const seedSales: SeedSale[] = [
  { days: 1, customer: "c1", items: [["p1", 3], ["p2", 6]], method: "Transferencia", paid: "full", payDaysAgo: 1 },
  { days: 2, customer: "c7", items: [["p6", 2], ["p7", 4]], method: "Tarjeta", paid: "full", payDaysAgo: 2 },
  { days: 4, customer: "c2", items: [["p4", 4], ["p5", 2], ["p10", 1]], method: "Crédito", paid: "none", creditDays: 30 },
  { days: 9, customer: "c3", items: [["p8", 5], ["p3", 8]], method: "Transferencia", paid: "full", payDaysAgo: 9 },
  { days: 12, customer: "c4", items: [["p6", 10], ["p7", 12]], method: "Efectivo", paid: "full", payDaysAgo: 12 },
  { days: 18, customer: "c5", items: [["p1", 6], ["p9", 4]], method: "Crédito", paid: "partial", payDaysAgo: 10, creditDays: 30 },
  { days: 24, customer: "c6", items: [["p4", 3], ["p10", 2]], method: "Transferencia", paid: "full", payDaysAgo: 24 },
  { days: 28, customer: "c2", items: [["p2", 20], ["p7", 25]], method: "Tarjeta", paid: "full", payDaysAgo: 28 },
  { days: 33, customer: "c1", items: [["p5", 4], ["p8", 3]], method: "Crédito", paid: "none", creditDays: 30 },
  { days: 41, customer: "c3", items: [["p9", 6], ["p3", 4]], method: "Transferencia", paid: "full", payDaysAgo: 41 },
  { days: 55, customer: "c4", items: [["p1", 2], ["p6", 6]], method: "Efectivo", paid: "full", payDaysAgo: 55 },
  { days: 63, customer: "c5", items: [["p4", 5], ["p10", 2]], method: "Crédito", paid: "full", payDaysAgo: 40, creditDays: 30 },
  { days: 74, customer: "c6", items: [["p8", 2], ["p2", 15]], method: "Tarjeta", paid: "full", payDaysAgo: 74 },
  { days: 86, customer: "c7", items: [["p7", 6], ["p9", 3]], method: "Transferencia", paid: "full", payDaysAgo: 86 },
];

export function createSeedState(): SalesState {
  const products = seedProducts.map((product) => ({ ...product }));
  const customers = seedCustomers.map((customer) => ({ ...customer }));
  const seeds = [...seedSales].sort((a, b) => b.days - a.days);
  const sales: Sale[] = [];
  const invoices: Invoice[] = [];
  const deposits: Deposit[] = [];
  const taken = new Map<string, number>();

  for (const seed of seeds) {
    const date = daysAgoISO(seed.days);
    const customer = customers.find((item) => item.id === seed.customer);
    if (!customer) continue;
    const items: SaleItem[] = seed.items.map(([productId, qty]) => {
      const product = products.find((item) => item.id === productId);
      const price = product?.price ?? 0;
      const name = product?.name ?? productId;
      taken.set(productId, (taken.get(productId) ?? 0) + qty);
      return { productId, name, price, qty };
    });
    const totals = computeTotals(items);
    const saleNumber = nextNumber("V", sales.map((sale) => sale.number));
    const sale: Sale = {
      id: `sale-${saleNumber}`,
      number: saleNumber,
      customerId: customer.id,
      customerName: customer.name,
      date,
      items,
      ...totals,
      method: seed.method,
      cancelled: false,
    };
    const invoiceNumber = nextNumber("F", invoices.map((invoice) => invoice.number));
    const invoice: Invoice = {
      id: `invoice-${invoiceNumber}`,
      number: invoiceNumber,
      saleId: sale.id,
      customerId: customer.id,
      customerName: customer.name,
      date,
      dueDate: seed.method === "Crédito" ? addDaysISO(date, seed.creditDays ?? DEFAULT_CREDIT_DAYS) : date,
      subtotal: totals.subtotal,
      tax: totals.tax,
      total: totals.total,
      cancelled: false,
    };

    if (seed.paid !== "none") {
      const amount = seed.paid === "full" ? totals.total : round2(totals.total * 0.4);
      const depositNumber = nextNumber("D", deposits.map((deposit) => deposit.number));
      deposits.push({
        id: `deposit-${depositNumber}`,
        number: depositNumber,
        date: daysAgoISO(seed.payDaysAgo ?? seed.days),
        amount,
        method: seed.method === "Crédito" ? "Transferencia" : seed.method,
        reference: seed.method === "Crédito" ? `Abono ${invoiceNumber}` : `Cobro ${saleNumber}`,
        invoiceId: invoice.id,
        note: seed.paid === "partial" ? "Abono parcial" : undefined,
      });
    }

    sales.push(sale);
    invoices.push(invoice);
  }

  return {
    products: products.map((product) => ({
      ...product,
      stock: Math.max(0, product.stock - (taken.get(product.id) ?? 0)),
    })),
    customers,
    sales,
    invoices,
    deposits,
    settings: { ...defaultSettings },
  };
}
