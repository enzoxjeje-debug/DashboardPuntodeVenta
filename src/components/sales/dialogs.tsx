import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Check, Download, Landmark, Plus, Printer, Trash2, TriangleAlert, X } from "lucide-react";
import {
  addDaysISO,
  computeTotals,
  formatDateLong,
  invoiceSummary,
  money,
  saveTextFile,
  todayISO,
  type DepositMethod,
  type Invoice,
  type PaymentMethod,
  type SaleItem,
} from "@/lib/sales";
import type { SalesStore } from "@/hooks/use-sales-store";
import { Badge } from "@/components/sales/charts";

export function Dialog({
  title,
  children,
  close,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const label = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    dialog.querySelector<HTMLElement>("input, select")?.focus();
  }, []);

  return (
    <dialog
      className={wide ? "gd-dialog gd-dialog-wide" : "gd-dialog"}
      ref={ref}
      aria-labelledby={label}
      onClose={close}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      <section className="gd-dialog-inner">
        <header>
          <h2 id={label}>{title}</h2>
          <button type="button" className="gd-icon-button gd-no-print" aria-label="Cerrar" onClick={() => ref.current?.close()}>
            <X aria-hidden="true" />
          </button>
        </header>
        {children}
      </section>
    </dialog>
  );
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char] ?? char);
}

export function SaleDialog({
  store,
  close,
  notify,
}: {
  store: SalesStore;
  close: () => void;
  notify: (message: string) => void;
}) {
  const { products, customers, settings } = store.state;
  const [customerId, setCustomerId] = useState(customers[0]?.id ?? "");
  const [date, setDate] = useState(todayISO());
  const [method, setMethod] = useState<PaymentMethod>("Transferencia");
  const [reference, setReference] = useState("");
  const [lines, setLines] = useState<{ productId: string; qty: number }[]>(() =>
    products[0] ? [{ productId: products[0].id, qty: 1 }] : [],
  );
  const [error, setError] = useState<string | null>(null);

  const preview = useMemo(() => {
    const items: SaleItem[] = lines.flatMap((line) => {
      const product = products.find((item) => item.id === line.productId);
      return product
        ? [{ productId: product.id, name: product.name, price: product.price, qty: Math.max(1, line.qty) }]
        : [];
    });
    return computeTotals(items, settings.taxRate);
  }, [lines, products, settings.taxRate]);

  const updateLine = (index: number, patch: Partial<{ productId: string; qty: number }>) =>
    setLines((prev) => prev.map((line, position) => (position === index ? { ...line, ...patch } : line)));

  const addLine = () => {
    const next = products.find((product) => !lines.some((line) => line.productId === product.id)) ?? products[0];
    if (next) setLines((prev) => [...prev, { productId: next.id, qty: 1 }]);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const result = store.addSale({ customerId, date, items: lines, method, reference });
    if (!result.ok) {
      setError(result.message);
      return;
    }
    notify(`Venta ${result.sale.number} registrada · factura ${result.invoice.number} emitida.`);
    close();
  };

  return (
    <Dialog title="Nueva venta" close={close} wide>
      <form className="gd-form" onSubmit={submit}>
        <div className="gd-form-grid">
          <label className="gd-field">
            <span>Cliente</span>
            <select value={customerId} onChange={(event) => setCustomerId(event.target.value)}>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>{customer.name} · {customer.taxId}</option>
              ))}
            </select>
          </label>
          <label className="gd-field">
            <span>Fecha</span>
            <input type="date" value={date} onChange={(event) => setDate(event.target.value)} required />
          </label>
        </div>

        <label className="gd-field">
          <span>Método de pago</span>
          <select value={method} onChange={(event) => setMethod(event.target.value as PaymentMethod)}>
            {(["Efectivo", "Transferencia", "Tarjeta", "Crédito"] as PaymentMethod[]).map((option) => (
              <option key={option} value={option}>
                {option === "Crédito" ? `Crédito ${settings.creditDays} días` : option}
              </option>
            ))}
          </select>
        </label>
        {method === "Crédito" && (
          <p className="gd-hint">La factura se emite con vencimiento al {formatDateLong(addDaysISO(date, settings.creditDays))}.</p>
        )}

        <div className="gd-lines-head">
          <span>Productos</span>
          <button type="button" className="gd-secondary gd-mini" onClick={addLine}>
            <Plus aria-hidden="true" />Agregar
          </button>
        </div>
        <div className="gd-lines">
          {lines.map((line, index) => {
            const product = products.find((item) => item.id === line.productId);
            const qty = Math.max(1, line.qty);
            return (
              <div className="gd-line" key={index}>
                <select aria-label="Producto" value={line.productId} onChange={(event) => updateLine(index, { productId: event.target.value })}>
                  {products.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} · {money(item.price)} · {item.stock} disp.
                    </option>
                  ))}
                </select>
                <input
                  aria-label="Cantidad"
                  type="number"
                  min={1}
                  max={product?.stock ?? 1}
                  value={line.qty}
                  onChange={(event) => updateLine(index, { qty: Math.max(1, Number(event.target.value)) })}
                />
                <span className="gd-line-total">{money((product?.price ?? 0) * qty)}</span>
                <button
                  type="button"
                  className="gd-icon-button gd-small"
                  aria-label="Quitar producto"
                  disabled={lines.length === 1}
                  onClick={() => setLines((prev) => prev.filter((_, position) => position !== index))}
                >
                  <Trash2 aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="gd-total-box">
          <div className="gd-total-row"><span>Subtotal</span><strong>{money(preview.subtotal)}</strong></div>
          <div className="gd-total-row"><span>{settings.taxLabel} ({Math.round(settings.taxRate * 100)}%)</span><strong>{money(preview.tax)}</strong></div>
          <div className="gd-total-row grand"><span>Total</span><strong>{money(preview.total)}</strong></div>
        </div>

        <label className="gd-field">
          <span>Referencia (opcional)</span>
          <input value={reference} onChange={(event) => setReference(event.target.value)} placeholder="Ej. OC-4821" />
        </label>

        {error && <p className="gd-form-error" role="alert"><TriangleAlert aria-hidden="true" />{error}</p>}

        <div className="gd-dialog-actions">
          <button type="button" className="gd-secondary" onClick={close}>Cancelar</button>
          <button type="submit" className="gd-primary"><Check aria-hidden="true" />Registrar venta</button>
        </div>
      </form>
    </Dialog>
  );
}

export function DepositDialog({
  store,
  invoiceId,
  close,
  notify,
}: {
  store: SalesStore;
  invoiceId: string | null;
  close: () => void;
  notify: (message: string) => void;
}) {
  const today = todayISO();
  const openInvoices = useMemo(
    () =>
      store.state.invoices
        .filter((invoice) => !invoice.cancelled)
        .map((invoice) => ({ invoice, ...invoiceSummary(invoice, store.state.deposits, today) }))
        .filter((row) => row.balance > 0),
    [store.state.invoices, store.state.deposits, today],
  );

  const initial = openInvoices.find((row) => row.invoice.id === invoiceId) ?? openInvoices[0];
  const [selected, setSelected] = useState(initial?.invoice.id ?? "");
  const [amount, setAmount] = useState(initial ? String(initial.balance) : "");
  const [date, setDate] = useState(today);
  const [method, setMethod] = useState<DepositMethod>("Transferencia");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const selectInvoice = (value: string) => {
    setSelected(value);
    const row = openInvoices.find((item) => item.invoice.id === value);
    setAmount(row ? String(row.balance) : "");
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const result = store.addDeposit({
      invoiceId: selected || null,
      amount: Number(amount),
      method,
      reference,
      date,
      note,
    });
    if (!result.ok) {
      setError(result.message);
      return;
    }
    notify(`Depósito ${result.deposit.number} por ${money(result.deposit.amount)} registrado.`);
    close();
  };

  return (
    <Dialog title="Registrar depósito" close={close}>
      <form className="gd-form" onSubmit={submit}>
        <label className="gd-field">
          <span>Factura a aplicar</span>
          <select value={selected} onChange={(event) => selectInvoice(event.target.value)}>
            <option value="">Anticipo sin factura</option>
            {openInvoices.map((row) => (
              <option key={row.invoice.id} value={row.invoice.id}>
                {row.invoice.number} · {row.invoice.customerName} · saldo {money(row.balance)}
              </option>
            ))}
          </select>
        </label>
        <div className="gd-form-grid">
          <label className="gd-field">
            <span>Monto</span>
            <input
              type="number"
              min={0.01}
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="0.00"
              required
            />
          </label>
          <label className="gd-field">
            <span>Fecha</span>
            <input type="date" value={date} onChange={(event) => setDate(event.target.value)} required />
          </label>
        </div>
        <label className="gd-field">
          <span>Método</span>
          <select value={method} onChange={(event) => setMethod(event.target.value as DepositMethod)}>
            {(["Efectivo", "Transferencia", "Tarjeta", "Cheque"] as DepositMethod[]).map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </label>
        <label className="gd-field">
          <span>Referencia</span>
          <input value={reference} onChange={(event) => setReference(event.target.value)} placeholder="Folio de transferencia, autorización…" />
        </label>
        <label className="gd-field">
          <span>Nota (opcional)</span>
          <input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Detalle interno" />
        </label>

        {error && <p className="gd-form-error" role="alert"><TriangleAlert aria-hidden="true" />{error}</p>}

        <div className="gd-dialog-actions">
          <button type="button" className="gd-secondary" onClick={close}>Cancelar</button>
          <button type="submit" className="gd-primary"><Landmark aria-hidden="true" />Registrar depósito</button>
        </div>
      </form>
    </Dialog>
  );
}

export function InvoiceDialog({
  store,
  invoice,
  close,
  onDeposit,
  notify,
}: {
  store: SalesStore;
  invoice: Invoice;
  close: () => void;
  onDeposit: (invoiceId: string) => void;
  notify: (message: string) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [reason, setReason] = useState("");
  const { settings } = store.state;
  const today = todayISO();
  const summary = invoiceSummary(invoice, store.state.deposits, today);
  const sale = store.state.sales.find((item) => item.id === invoice.saleId);
  const customer = store.state.customers.find((item) => item.id === invoice.customerId);
  const deposits = store.state.deposits.filter((deposit) => deposit.invoiceId === invoice.id);

  const taxRate = invoice.subtotal > 0 ? invoice.tax / invoice.subtotal : settings.taxRate;

  const downloadInvoice = () => {
    const lines = (sale?.items ?? [])
      .map(
        (item) =>
          `<tr><td>${escapeHtml(item.name)}</td><td class="right">${item.qty}</td><td class="right">${money(item.price)}</td><td class="right">${money(item.price * item.qty)}</td></tr>`,
      )
      .join("");
    const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${invoice.number}</title><style>
body{font-family:system-ui,-apple-system,sans-serif;font-size:13px;color:#241b17;max-width:760px;margin:32px auto;padding:0 16px}
header{display:flex;justify-content:space-between;gap:16px;border-bottom:1px dashed #d8c6b4;padding-bottom:12px}
h1{font-size:18px;letter-spacing:.14em;margin:0 0 6px}
table{width:100%;border-collapse:collapse;margin:16px 0}
th,td{padding:6px;border-bottom:1px solid #e8dbcd;text-align:left}
th{font-size:10px;text-transform:uppercase;color:#6b5a4c}
.right{text-align:right}
.total{display:flex;justify-content:space-between;border-top:2px solid #241b17;padding-top:8px;font-size:16px;font-weight:700}
.foot{margin-top:12px;font-size:11px;color:#6b5a4c}
</style></head><body>
<header><div><h1>${escapeHtml(settings.businessName)}</h1><div>${escapeHtml(settings.businessTaxId)}</div><div>${escapeHtml(settings.businessAddress)}</div></div>
<div class="right"><strong>FACTURA ${invoice.number}</strong><div>Emitida: ${formatDateLong(invoice.date)}</div><div>Vence: ${formatDateLong(invoice.dueDate)}</div></div></header>
<p><strong>${escapeHtml(invoice.customerName)}</strong> · ${escapeHtml(customer?.taxId ?? "—")}<br>Venta ${sale?.number ?? "—"} · ${summary.status}</p>
<table><thead><tr><th>Descripción</th><th class="right">Cant.</th><th class="right">P. unitario</th><th class="right">Importe</th></tr></thead><tbody>${lines}</tbody></table>
<div class="right">Subtotal ${money(invoice.subtotal)} · ${escapeHtml(settings.taxLabel)} ${Math.round(taxRate * 100)}% ${money(invoice.tax)}</div>
<div class="total"><span>Total</span><span>${money(invoice.total)}</span></div>
<p class="foot">Pagado ${money(summary.paid)} · Saldo ${money(summary.balance)}</p>
${invoice.cancelled ? `<p class="foot"><strong>Factura anulada:</strong> ${escapeHtml(invoice.cancelReason ?? "")}</p>` : ""}
</body></html>`;
    saveTextFile(`${invoice.number}.html`, html, "text/html;charset=utf-8");
    notify(`Factura ${invoice.number} descargada.`);
  };

  const cancelInvoice = () => {
    const result = store.cancelInvoice(invoice.id, reason);
    if (!result.ok) {
      notify(result.message);
      return;
    }
    notify(`Factura ${invoice.number} anulada y stock restituido.`);
    close();
  };

  return (
    <Dialog title={`Factura ${invoice.number}`} close={close} wide>
      <div className="gd-invoice">
        <div className="gd-invoice-head">
          <div>
            <h3>{settings.businessName}</h3>
            <p>{settings.businessAddress}</p>
            <p>{settings.businessTaxId}</p>
          </div>
          <div className="gd-invoice-meta">
            <strong>FACTURA</strong>
            <span>{invoice.number}</span>
            <span>Emitida: {formatDateLong(invoice.date)}</span>
            <span>Vence: {formatDateLong(invoice.dueDate)}</span>
          </div>
        </div>

        <dl>
          <dt>Cliente</dt><dd>{invoice.customerName}</dd>
          <dt>RFC</dt><dd>{customer?.taxId ?? "—"}</dd>
          <dt>Correo</dt><dd>{customer?.email ?? "—"}</dd>
          <dt>Venta</dt><dd>{sale?.number ?? "—"} · {sale?.method ?? "—"}</dd>
          <dt>Estado</dt><dd>{summary.status}</dd>
        </dl>

        <table>
          <thead>
            <tr><th scope="col">Descripción</th><th scope="col">Cant.</th><th scope="col">P. unitario</th><th scope="col">Importe</th></tr>
          </thead>
          <tbody>
            {(sale?.items ?? []).map((item) => (
              <tr key={item.productId}>
                <td>{item.name}</td>
                <td>{item.qty}</td>
                <td>{money(item.price)}</td>
                <td>{money(item.price * item.qty)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="gd-invoice-totals">
          <span>Subtotal <b>{money(invoice.subtotal)}</b></span>
          <span>{settings.taxLabel} {Math.round(taxRate * 100)}% <b>{money(invoice.tax)}</b></span>
          <span>Total <b>{money(invoice.total)}</b></span>
          <span>Pagado <b>{money(summary.paid)}</b></span>
        </div>
        <div className="gd-invoice-total">
          <span>Saldo pendiente</span>
          <span>{money(summary.balance)}</span>
        </div>

        {deposits.length > 0 && (
          <div className="gd-invoice-foot">
            Pagos: {deposits.map((deposit) => `${deposit.number} · ${money(deposit.amount)} · ${deposit.date}`).join(" | ")}
          </div>
        )}
        {invoice.cancelled && (
          <p className="gd-invoice-cancelled">Factura anulada · {invoice.cancelReason}</p>
        )}
        <p className="gd-invoice-foot">
          Este documento es un comprobante interno. Gracias por su compra.
        </p>
      </div>

      <div className="gd-dialog-actions gd-no-print">
        {!invoice.cancelled && summary.balance > 0 && (
          <button type="button" className="gd-primary" onClick={() => onDeposit(invoice.id)}>
            <Landmark aria-hidden="true" />Registrar pago
          </button>
        )}
        <button type="button" className="gd-secondary" onClick={() => window.print()}>
          <Printer aria-hidden="true" />Imprimir
        </button>
        <button type="button" className="gd-secondary" onClick={downloadInvoice}>
          <Download aria-hidden="true" />Descargar
        </button>
        <Badge
          label={summary.status}
          tone={summary.status === "Pagada" ? "teal" : summary.status === "Vencida" ? "coral" : "ochre"}
        />
      </div>

      {!invoice.cancelled && (
        <div className="gd-no-print">
          {confirming ? (
            <div className="gd-confirm">
              <p>Al anular la factura se restituye el stock de la venta {sale?.number}.</p>
              <input
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Motivo de anulación"
                aria-label="Motivo de anulación"
              />
              <div className="gd-dialog-actions">
                <button type="button" className="gd-secondary" onClick={() => setConfirming(false)}>Volver</button>
                <button type="button" className="gd-secondary gd-danger" onClick={cancelInvoice}>Confirmar anulación</button>
              </div>
            </div>
          ) : (
            <button type="button" className="gd-link gd-danger-link" onClick={() => setConfirming(true)}>
              Anular factura
            </button>
          )}
        </div>
      )}
    </Dialog>
  );
}
