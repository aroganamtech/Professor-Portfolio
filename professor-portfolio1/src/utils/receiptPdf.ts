export interface ReceiptPaymentData {
  id: string;
  receipt_number: string;
  user_name: string;
  user_email: string;
  user_role: string;
  pack_name: string;
  credits: number;
  amount: number; // paise
  gst_amount: number; // paise
  total: number; // paise
  method: string;
  status: string;
  razorpay_payment_id?: string | null;
  razorpay_order_id?: string | null;
  paid_at?: string | null;
  created_at: string;
}

export interface ReceiptSettingsData {
  platformName?: string;
  gstin?: string;
  supportEmail?: string;
  officeAddress?: string;
}

export function formatInrFromPaise(paise: number): string {
  return `₹${(Number(paise || 0) / 100).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

export function formatIstDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
}

export function openPaymentReceiptPdf(
  payment: ReceiptPaymentData,
  settings?: ReceiptSettingsData
): void {
  const isTaxInvoice = Boolean(settings?.gstin && settings.gstin.trim());
  const title = isTaxInvoice ? 'TAX INVOICE' : 'PAYMENT RECEIPT';
  const companyName = settings?.platformName || 'Professor Portfolio';
  const win = window.open('', '_blank', 'width=820,height=900');
  if (!win) {
    alert('Please allow popups to download or print your receipt.');
    return;
  }

  const esc = (s: any) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${esc(title)} - ${esc(payment.receipt_number)}</title>
  <style>
    @page { size: A4; margin: 18mm; }
    * { box-sizing: border-box; font-family: 'Segoe UI', Arial, sans-serif; }
    body { margin: 0; padding: 28px; color: #2B1F3D; background: #fff; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #52268A; padding-bottom: 16px; margin-bottom: 24px; }
    .brand { font-size: 22px; font-weight: 800; color: #52268A; }
    .sub { font-size: 12px; color: #5B5570; margin-top: 4px; }
    .doc-title { text-align: right; }
    .doc-title h1 { margin: 0; font-size: 20px; letter-spacing: 0.06em; color: #52268A; }
    .doc-title p { margin: 4px 0 0; font-size: 12px; color: #5B5570; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 24px; }
    .box { background: #F7F5FB; border: 1px solid #E4DAF2; border-radius: 10px; padding: 14px; }
    .box h3 { margin: 0 0 8px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #5B5570; }
    .box p { margin: 3px 0; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
    th { background: #F3EDFB; color: #52268A; text-align: left; font-size: 12px; padding: 10px 12px; border-bottom: 1px solid #E4DAF2; }
    td { padding: 12px; font-size: 13px; border-bottom: 1px solid #E4DAF2; }
    .right { text-align: right; }
    .totals { width: 320px; margin-left: auto; }
    .totals tr td { padding: 6px 10px; border: none; }
    .totals tr.grand td { border-top: 2px solid #52268A; font-weight: 800; font-size: 15px; color: #52268A; padding-top: 10px; }
    .footer { margin-top: 36px; padding-top: 14px; border-top: 1px solid #E4DAF2; font-size: 11px; color: #5B5570; display: flex; justify-content: space-between; }
    .badge { display: inline-block; padding: 3px 9px; border-radius: 999px; font-size: 11px; font-weight: 700; background: #E8F6F0; color: #12805C; }
    @media print { .no-print { display: none; } body { padding: 0; } }
  </style>
</head>
<body>
  <div class="no-print" style="margin-bottom:16px;text-align:right;">
    <button onclick="window.print()" style="background:#52268A;color:#fff;border:none;padding:10px 18px;border-radius:8px;font-weight:700;cursor:pointer;">Save as PDF / Print</button>
  </div>
  <div class="header">
    <div>
      <div class="brand">${esc(companyName)}</div>
      ${settings?.officeAddress ? `<div class="sub">${esc(settings.officeAddress)}</div>` : ''}
      ${settings?.supportEmail ? `<div class="sub">${esc(settings.supportEmail)}</div>` : ''}
      ${isTaxInvoice ? `<div class="sub"><strong>GSTIN:</strong> ${esc(settings?.gstin)}</div>` : ''}
    </div>
    <div class="doc-title">
      <h1>${esc(title)}</h1>
      <p><strong>Receipt #:</strong> ${esc(payment.receipt_number)}</p>
      <p><strong>Date (IST):</strong> ${esc(formatIstDateTime(payment.paid_at || payment.created_at))}</p>
    </div>
  </div>
  <div class="grid">
    <div class="box">
      <h3>Billed To</h3>
      <p><strong>${esc(payment.user_name)}</strong></p>
      <p>${esc(payment.user_email)}</p>
      <p>Role: ${esc(payment.user_role)}</p>
    </div>
    <div class="box">
      <h3>Payment Reference</h3>
      <p><strong>Status:</strong> <span class="badge">${esc(payment.status.toUpperCase())}</span></p>
      <p><strong>Method:</strong> ${esc(payment.method.toUpperCase())}</p>
      <p><strong>Razorpay Payment ID:</strong> ${esc(payment.razorpay_payment_id || '—')}</p>
      <p><strong>Order ID:</strong> ${esc(payment.razorpay_order_id || payment.id)}</p>
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Description</th>
        <th class="right">Credits</th>
        <th class="right">Taxable Value</th>
        <th class="right">${isTaxInvoice ? 'GST (18%)' : 'Tax (Incl.)'}</th>
        <th class="right">Total</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>${esc(payment.pack_name)} (${esc(payment.credits)} Academic Credits)</td>
        <td class="right">${esc(payment.credits)}</td>
        <td class="right">${esc(formatInrFromPaise(payment.amount))}</td>
        <td class="right">${esc(formatInrFromPaise(payment.gst_amount))}</td>
        <td class="right"><strong>${esc(formatInrFromPaise(payment.total))}</strong></td>
      </tr>
    </tbody>
  </table>
  <table class="totals">
    <tr><td>Subtotal</td><td class="right">${esc(formatInrFromPaise(payment.amount))}</td></tr>
    <tr><td>GST (18% Inclusive)</td><td class="right">${esc(formatInrFromPaise(payment.gst_amount))}</td></tr>
    <tr class="grand"><td>Total Paid</td><td class="right">${esc(formatInrFromPaise(payment.total))}</td></tr>
  </table>
  <div class="footer">
    <span>This is a computer-generated ${isTaxInvoice ? 'tax invoice' : 'payment receipt'}.</span>
    <span>${esc(companyName)}</span>
  </div>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
  setTimeout(() => {
    try {
      win.focus();
      win.print();
    } catch {
      // user can click Save as PDF button
    }
  }, 250);
}
