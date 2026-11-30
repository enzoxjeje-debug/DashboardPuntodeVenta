import { useCallback, useEffect, useState } from "react";
import {
  addDaysISO,
  computeTotals,
  createSeedState,
  defaultSettings,
  invoiceSummary,
  nextNumber,
  round2,
  sum,
  todayISO,
  type Deposit,
  type DepositMethod,
  type Invoice,
  type NewDepositInput,
  type NewSaleInput,
  type Product,
  type Sale,
  type SaleItem,
  type SalesState,
  type Settings,
} from "@/lib/sales";

const STORAGE_KEY = "nexo-ventas/v1";

export type SaleResult = { ok: true; sale: Sale; invoice: Invoice } | { ok: false; message: string };
export type DepositResult = { ok: true; deposit: Deposit } | { ok: false; message: string };
export type CancelResult = { ok: true } | { ok: false; message: string };

function loadState(): SalesState {
  if (typeof window === "undefined") return createSeedState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SalesState;
      if (Array.isArray(parsed.sales) && Array.isArray(parsed.invoices) && Array.isArray(parsed.deposits)) {
        return {
          ...parsed,
          settings: { ...defaultSettings, ...(parsed.settings ?? {}) },
        };
      }
    }
  } catch {
    /* fall back to seed data */
  }
  return createSeedState();
}

export function useSalesStore() {
  const [state, setState] = useState<SalesState>(loadState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage may be unavailable */
    }
  }, [state]);

  const addSale = useCallback(
    (input: NewSaleInput): SaleResult => {
      const customer = state.customers.find((item) => item.id === input.customerId);
      if (!customer) return { ok: false, message: "Selecciona un cliente registrado." };

      const requested = new Map<string, number>();
      for (const line of input.items) {
        if (!line.productId) continue;
        const qty = Math.floor(line.qty);
        if (!Number.isFinite(qty) || qty <= 0) continue;
        requested.set(line.productId, (requested.get(line.productId) ?? 0) + qty);
      }
      if (requested.size === 0) return { ok: false, message: "Agrega al menos un producto con cantidad." };

      const items: SaleItem[] = [];
      for (const [productId, qty] of requested) {
        const product = state.products.find((item) => item.id === productId);
        if (!product) return { ok: false, message: "Uno de los productos ya no existe." };
        if (qty > product.stock) {
          return { ok: false, message: `Stock insuficiente de ${product.name} (disponible: ${product.stock}).` };
        }
        items.push({ productId, name: product.name, price: product.price, qty });
      }

      const totals = computeTotals(items, state.settings.taxRate);
      const date = input.date || todayISO();
      const saleNumber = nextNumber("V", state.sales.map((sale) => sale.number));
      const sale: Sale = {
        id: `sale-${saleNumber}`,
        number: saleNumber,
        customerId: customer.id,
        customerName: customer.name,
        date,
        items,
        ...totals,
        method: input.method,
        cancelled: false,
      };
      const invoiceNumber = nextNumber("F", state.invoices.map((invoice) => invoice.number));
      const invoice: Invoice = {
        id: `invoice-${invoiceNumber}`,
        number: invoiceNumber,
        saleId: sale.id,
        customerId: customer.id,
        customerName: customer.name,
        date,
        dueDate: input.method === "Crédito" ? addDaysISO(date, state.settings.creditDays) : date,
        subtotal: totals.subtotal,
        tax: totals.tax,
        total: totals.total,
        cancelled: false,
      };

      const deposits: Deposit[] = [];
      if (input.method !== "Crédito") {
        const depositNumber = nextNumber("D", state.deposits.map((deposit) => deposit.number));
        deposits.push({
          id: `deposit-${depositNumber}`,
          number: depositNumber,
          date,
          amount: totals.total,
          method: input.method as DepositMethod,
          reference: input.reference?.trim() || `Cobro ${saleNumber}`,
          invoiceId: invoice.id,
          note: "Pago de contado",
        });
      }

      setState((prev) => ({
        ...prev,
        products: prev.products.map((product) =>
          requested.has(product.id) ? { ...product, stock: product.stock - (requested.get(product.id) ?? 0) } : product,
        ),
        sales: [...prev.sales, sale],
        invoices: [...prev.invoices, invoice],
        deposits: [...prev.deposits, ...deposits],
      }));

      return { ok: true, sale, invoice };
    },
    [state],
  );

  const addDeposit = useCallback(
    (input: NewDepositInput): DepositResult => {
      const amount = round2(Number(input.amount));
      if (!Number.isFinite(amount) || amount <= 0) return { ok: false, message: "El monto debe ser mayor a cero." };
      const today = todayISO();
      let invoiceId: string | null = null;

      if (input.invoiceId) {
        const invoice = state.invoices.find((item) => item.id === input.invoiceId);
        if (!invoice) return { ok: false, message: "La factura seleccionada no existe." };
        if (invoice.cancelled) return { ok: false, message: "No se puede abonar a una factura anulada." };
        const summary = invoiceSummary(invoice, state.deposits, today);
        if (summary.balance <= 0) return { ok: false, message: "La factura ya está liquidada." };
        if (amount > summary.balance + 0.005) {
          return { ok: false, message: `El monto excede el saldo pendiente (${summary.balance.toFixed(2)}).` };
        }
        invoiceId = invoice.id;
      }

      const depositNumber = nextNumber("D", state.deposits.map((deposit) => deposit.number));
      const deposit: Deposit = {
        id: `deposit-${depositNumber}`,
        number: depositNumber,
        date: input.date || today,
        amount,
        method: input.method,
        reference: input.reference.trim() || (invoiceId ? "Abono a factura" : "Anticipo"),
        invoiceId,
        note: input.note?.trim() || undefined,
      };
      setState((prev) => ({ ...prev, deposits: [...prev.deposits, deposit] }));
      return { ok: true, deposit };
    },
    [state],
  );

  const cancelInvoice = useCallback(
    (invoiceId: string, reason: string): CancelResult => {
      const invoice = state.invoices.find((item) => item.id === invoiceId);
      if (!invoice) return { ok: false, message: "La factura no existe." };
      if (invoice.cancelled) return { ok: false, message: "La factura ya está anulada." };
      const sale = state.sales.find((item) => item.id === invoice.saleId);

      setState((prev) => {
        const restored = new Map<string, number>();
        for (const item of sale?.items ?? []) {
          restored.set(item.productId, (restored.get(item.productId) ?? 0) + item.qty);
        }
        return {
          ...prev,
          products: prev.products.map((product) =>
            restored.has(product.id) ? { ...product, stock: product.stock + (restored.get(product.id) ?? 0) } : product,
          ),
          invoices: prev.invoices.map((item) =>
            item.id === invoiceId
              ? { ...item, cancelled: true, cancelReason: reason.trim() || "Anulada por el usuario" }
              : item,
          ),
          sales: prev.sales.map((item) => (item.id === invoice.saleId ? { ...item, cancelled: true } : item)),
        };
      });

      return { ok: true };
    },
    [state],
  );

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  }, []);

  const addProduct = useCallback((input: Omit<Product, "id">) => {
    const product: Product = {
      ...input,
      id: `product-${Date.now().toString(36)}`,
      name: input.name.trim() || "Producto sin nombre",
      sku: input.sku.trim() || `NEX-${String(Date.now()).slice(-4)}`,
      price: round2(Math.max(0, input.price)),
      stock: Math.max(0, Math.floor(input.stock)),
    };
    setState((prev) => ({ ...prev, products: [...prev.products, product] }));
    return product;
  }, []);

  const updateProduct = useCallback((id: string, patch: Partial<Omit<Product, "id">>) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((product) => (product.id === id ? { ...product, ...patch } : product)),
    }));
  }, []);

  const removeProduct = useCallback((id: string) => {
    setState((prev) => ({ ...prev, products: prev.products.filter((product) => product.id !== id) }));
  }, []);

  const resetDemo = useCallback(() => {
    setState((prev) => ({ ...createSeedState(), settings: prev.settings }));
  }, []);

  return {
    state,
    totals: {
      invoiced: round2(sum(state.invoices.filter((invoice) => !invoice.cancelled).map((invoice) => invoice.total))),
      collected: round2(sum(state.deposits.map((deposit) => deposit.amount))),
    },
    addSale,
    addDeposit,
    cancelInvoice,
    updateSettings,
    addProduct,
    updateProduct,
    removeProduct,
    resetDemo,
  };
}

export type SalesStore = ReturnType<typeof useSalesStore>;
