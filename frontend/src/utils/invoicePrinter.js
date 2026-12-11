function escapeHtml(str = '') {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderSingleInvoiceHtml(order) {
  const customEntries = Object.entries(order.shippingAddress?.customFields || {});
  const customHtml =
    customEntries.length > 0
      ? `<div style="margin-top:8px;font-size:12px;color:#334155;">
          ${customEntries
            .map(([k, v]) => `<div><strong>${escapeHtml(k)}:</strong> ${escapeHtml(v)}</div>`)
            .join('')}
        </div>`
      : '';

  const itemsRows = (order.items || [])
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 8px;border-bottom:1px solid #e5e7eb;">
          <strong>${escapeHtml(item.titleSnapshot)}</strong>
          ${
            item.variantLabel
              ? `<div style="font-size:11px;color:#64748b;margin-top:2px;">${escapeHtml(item.variantLabel)}</div>`
              : ''
          }
          <div style="font-size:11px;color:#94a3b8;">SKU: ${escapeHtml(item.skuSnapshot || '-')}</div>
        </td>
        <td style="padding:10px 8px;border-bottom:1px solid #e5e7eb;text-align:center;">${item.quantity}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #e5e7eb;text-align:right;">৳${item.unitPrice}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #e5e7eb;text-align:right;font-weight:600;">৳${item.lineTotal}</td>
      </tr>`
    )
    .join('');

  return `
    <section class="invoice-page">
      <div class="row" style="border-bottom:2px solid #0f172a;padding-bottom:16px;">
        <div>
          <h1 style="margin:0;font-size:22px;letter-spacing:0.04em;">INVOICE</h1>
          <p style="margin:4px 0 0;font-size:13px;color:#475569;">Order #: <strong>${escapeHtml(order.orderNumber)}</strong></p>
          <p style="margin:2px 0 0;font-size:12px;color:#64748b;">Date: ${escapeHtml(new Date(order.createdAt).toLocaleString())}</p>
        </div>
        <div style="text-align:right;">
          <strong style="font-size:16px;">Maison Rose</strong>
          <div style="font-size:12px;color:#475569;margin-top:4px;">Payment: ${escapeHtml(order.paymentMethod)} (${escapeHtml(order.paymentStatus)})</div>
          <div style="font-size:12px;color:#475569;">Status: ${escapeHtml(order.orderStatus)}</div>
        </div>
      </div>

      <div class="row" style="margin-top:18px;font-size:13px;">
        <div style="max-width:62%;">
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#64748b;">Bill &amp; Ship To</div>
          <div style="margin-top:4px;font-weight:700;font-size:14px;">${escapeHtml(order.shippingAddress?.fullName || '')}</div>
          <div>Phone: ${escapeHtml(order.shippingAddress?.phone || '')}</div>
          ${order.shippingAddress?.email ? `<div>Email: ${escapeHtml(order.shippingAddress.email)}</div>` : ''}
          <div>${escapeHtml(order.shippingAddress?.street || '')}</div>
          <div>${escapeHtml(order.shippingAddress?.city || '')}${
            order.shippingAddress?.postalCode ? ` - ${escapeHtml(order.shippingAddress.postalCode)}` : ''
          }</div>
          ${customHtml}
          ${
            order.notes
              ? `<div style="margin-top:8px;padding:6px 10px;background:#fef3c7;border-radius:6px;font-size:12px;color:#78350f;">Note: ${escapeHtml(order.notes)}</div>`
              : ''
          }
        </div>
        ${
          order.tracking?.courierName || order.tracking?.trackingNumber
            ? `<div style="text-align:right;">
                <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#64748b;">Courier Tracking</div>
                <div style="margin-top:4px;font-weight:600;">${escapeHtml(order.tracking.courierName || '')}</div>
                <div style="font-family:monospace;">${escapeHtml(order.tracking.trackingNumber || '')}</div>
              </div>`
            : ''
        }
      </div>

      <table>
        <thead>
          <tr>
            <th>Item</th>
            <th style="text-align:center;">Qty</th>
            <th style="text-align:right;">Unit Price</th>
            <th style="text-align:right;">Total</th>
          </tr>
        </thead>
        <tbody>${itemsRows}</tbody>
      </table>

      <div style="margin-top:20px;margin-left:auto;max-width:260px;font-size:13px;">
        <div class="row" style="padding:4px 0;"><span>Subtotal</span><span>৳${order.subtotal}</span></div>
        <div class="row" style="padding:4px 0;"><span>Shipping Fee</span><span>৳${order.shippingFee}</span></div>
        ${
          order.discountAmount > 0
            ? `<div class="row" style="padding:4px 0;color:#be123c;"><span>Discount</span><span>-৳${order.discountAmount}</span></div>`
            : ''
        }
        <div class="row" style="padding:8px 0;margin-top:6px;border-top:2px solid #0f172a;font-size:15px;font-weight:700;">
          <span>Grand Total</span><span>৳${order.totalAmount}</span>
        </div>
      </div>
    </section>
  `;
}

/**
 * Open a print-ready window for one or multiple orders with full Bengali font support.
 */
export function printOrderInvoices(orders = []) {
  if (!Array.isArray(orders) || orders.length === 0) {
    return false;
  }

  const win = window.open('', '_blank', 'width=860,height=920');
  if (!win) {
    return false;
  }

  const title =
    orders.length === 1
      ? `Invoice ${orders[0].orderNumber}`
      : `Bulk Invoices (${orders.length})`;

  const pagesHtml = orders.map(renderSingleInvoiceHtml).join('');

  win.document.write(`
    <!doctype html>
    <html lang="bn">
    <head>
      <meta charset="UTF-8" />
      <title>${escapeHtml(title)}</title>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
      <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;500;600;700&display=swap" rel="stylesheet" />
      <style>
        * { box-sizing: border-box; }
        body {
          font-family: 'Noto Sans Bengali', 'SolaimanLipi', 'Kalpurush', system-ui, -apple-system, sans-serif;
          color: #0f172a;
          padding: 24px;
          max-width: 780px;
          margin: 0 auto;
          background: #fff;
          line-height: 1.5;
        }
        .row { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; }
        table { width: 100%; border-collapse: collapse; margin-top: 22px; font-size: 13px; }
        th { text-align: left; padding: 10px 8px; background: #f8fafc; border-bottom: 2px solid #cbd5e1; font-size: 11px; text-transform: uppercase; }
        .invoice-page { padding-bottom: 28px; margin-bottom: 32px; border-bottom: 2px dashed #cbd5e1; }
        .invoice-page:last-child { border-bottom: none; margin-bottom: 0; }
        .toolbar {
          position: sticky;
          top: 0;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 12px 16px;
          margin-bottom: 24px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
        }
        @media print {
          .no-print { display: none !important; }
          body { padding: 0; max-width: 100%; }
          .invoice-page {
            border-bottom: none;
            margin-bottom: 0;
            padding: 14px;
            page-break-after: always;
            break-after: page;
          }
          .invoice-page:last-child {
            page-break-after: auto;
            break-after: auto;
          }
        }
      </style>
    </head>
    <body>
      <div class="toolbar no-print">
        <div style="font-size:13px;font-weight:600;">${escapeHtml(title)}</div>
        <button onclick="window.print()" style="padding:10px 20px;background:#0f172a;color:#fff;border:none;border-radius:8px;font-weight:600;cursor:pointer;font-family:inherit;">
          Print / Save PDF
        </button>
      </div>
      ${pagesHtml}
      <script>
        if (document.fonts && document.fonts.ready) {
          document.fonts.ready.then(function () {
            setTimeout(function () { window.focus(); }, 150);
          });
        }
      </script>
    </body>
    </html>
  `);
  win.document.close();
  return true;
}
