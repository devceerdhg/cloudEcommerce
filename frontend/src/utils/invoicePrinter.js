import { useAdminMockStore } from '../store/adminMockStore';
import { resolveInvoiceConfig } from './invoiceDefaults';

export function escapeHtml(str = '') {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const FONT_STACKS = {
  'noto-bengali':
    "'Noto Sans Bengali', 'SolaimanLipi', 'Kalpurush', system-ui, -apple-system, sans-serif",
  'hind-siliguri':
    "'Hind Siliguri', 'Noto Sans Bengali', system-ui, -apple-system, sans-serif",
  'tiro-bangla':
    "'Tiro Bangla', 'Noto Sans Bengali', Georgia, serif",
  jakarta:
    "'Plus Jakarta Sans', 'Noto Sans Bengali', system-ui, -apple-system, sans-serif",
};

const FONT_SIZE_MAP = {
  compact: { body: '11px', table: '11px', heading: '18px' },
  normal: { body: '13px', table: '12.5px', heading: '22px' },
  large: { body: '14.5px', table: '13.5px', heading: '25px' },
};

const PAGE_MARGIN_MAP = {
  compact: '6mm',
  normal: '12mm',
  spacious: '18mm',
};

const SLIP_FONT_SCALE = {
  compact: { base: 0.88, title: '13px', recipient: '13.5px', phone: '13.5px', cod: '16px' },
  normal: { base: 1, title: '14px', recipient: '15px', phone: '15px', cod: '18px' },
  large: { base: 1.12, title: '15.5px', recipient: '16.5px', phone: '16.5px', cod: '20px' },
};

const CODE39_PATTERNS = {
  0: 'nnnwwnwnn',
  1: 'wnnwnnnnw',
  2: 'nnwwnnnnw',
  3: 'wnwwnnnnn',
  4: 'nnnwwnnnw',
  5: 'wnnwwnnnn',
  6: 'nnwwwnnnn',
  7: 'nnnwnnwnw',
  8: 'wnnwnnwnn',
  9: 'nnwwnnwnn',
  A: 'wnnnnwnnw',
  B: 'nnwnnwnnw',
  C: 'wnwnnwnnn',
  D: 'nnnnwwnnw',
  E: 'wnnnwwnnn',
  F: 'nnwnwwnnn',
  G: 'nnnnnwwnw',
  H: 'wnnnnwwnn',
  I: 'nnwnnwwnn',
  J: 'nnnnwwwnn',
  K: 'wnnnnnnww',
  L: 'nnwnnnnww',
  M: 'wnwnnnnwn',
  N: 'nnnnwnnww',
  O: 'wnnnwnnwn',
  P: 'nnwnwnnwn',
  Q: 'nnnnnnwww',
  R: 'wnnnnnwwn',
  S: 'nnwnnnwwn',
  T: 'nnnnwnwwn',
  U: 'wwnnnnnnw',
  V: 'nwwnnnnnw',
  W: 'wwwnnnnnn',
  X: 'nwnnwnnnw',
  Y: 'wwnnwnnnn',
  Z: 'nwwnwnnnn',
  '-': 'nwnnnnwnw',
  '.': 'wwnnnnwnn',
  ' ': 'nwwnnnwnn',
  $: 'nwnwnwnnn',
  '/': 'nwnwnnnwn',
  '+': 'nwnnnwnwn',
  '%': 'nnnwnwnwn',
  '*': 'nwnnwnwnn',
};

export function renderBarcodeSvg(value = '', { height = 34, color = '#0F172A' } = {}) {
  const sanitized = String(value || '')
    .toUpperCase()
    .replace(/[^0-9A-Z\-.\s$/+%]/g, '')
    .trim();
  if (!sanitized) return '';

  const full = `*${sanitized}*`;
  const narrow = 1.4;
  const wide = 3.2;
  const gap = 1.4;
  let x = 0;
  const rects = [];

  for (let i = 0; i < full.length; i += 1) {
    const pattern = CODE39_PATTERNS[full[i]] || CODE39_PATTERNS['-'];
    for (let j = 0; j < pattern.length; j += 1) {
      const w = pattern[j] === 'w' ? wide : narrow;
      if (j % 2 === 0) {
        rects.push(
          `<rect x="${x.toFixed(1)}" y="0" width="${w.toFixed(1)}" height="${height}" fill="${color}" />`
        );
      }
      x += w;
    }
    x += gap;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.ceil(x)} ${height}" width="100%" height="${height}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Barcode ${escapeHtml(sanitized)}">${rects.join('')}</svg>`;
}

function getResolvedConfig(configOverride) {
  try {
    const state = useAdminMockStore.getState() || {};
    return resolveInvoiceConfig(
      configOverride || state.invoiceConfig,
      state.generalSettings,
      state.siteThemeConfig
    );
  } catch {
    return resolveInvoiceConfig(configOverride || null, null, null);
  }
}

function formatMoney(amount, symbol = '৳') {
  const num = Number(amount || 0);
  return `${symbol}${Number.isFinite(num) ? num : 0}`;
}

function wrapPrintDocument({
  title,
  pageCss,
  extraStyles = '',
  bodyHtml,
  fontFamily = 'noto-bengali',
  previewMode = false,
}) {
  const stack = FONT_STACKS[fontFamily] || FONT_STACKS['noto-bengali'];
  const toolbar = previewMode
    ? ''
    : `<div class="toolbar no-print">
        <div style="font-size:13px;font-weight:600;">${escapeHtml(title)}</div>
        <button onclick="window.print()" style="padding:9px 20px;background:#0f172a;color:#fff;border:none;border-radius:8px;font-weight:600;cursor:pointer;font-family:inherit;">
          Print / Save PDF
        </button>
      </div>`;

  const focusScript = previewMode
    ? ''
    : `<script>
        if (document.fonts && document.fonts.ready) {
          document.fonts.ready.then(function () {
            setTimeout(function () { window.focus(); }, 150);
          });
        }
      </script>`;

  return `<!doctype html>
<html lang="bn">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Noto+Sans+Bengali:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Tiro+Bangla&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: ${stack};
      margin: 0 auto;
      background: ${previewMode ? '#f1f5f9' : '#fff'};
      line-height: 1.5;
      color: #0f172a;
    }
    .row { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
    .toolbar {
      position: sticky;
      top: 0;
      z-index: 20;
      background: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
      padding: 12px 20px;
      margin-bottom: 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
    }
    @page { ${pageCss} }
    @media print {
      .no-print { display: none !important; }
      body { background: #fff !important; padding: 0 !important; margin: 0 !important; max-width: 100% !important; }
    }
    ${extraStyles}
  </style>
</head>
<body>
  ${toolbar}
  ${bodyHtml}
  ${focusScript}
</body>
</html>`;
}

function renderSingleInvoiceHtml(order, cfg) {
  const {
    content: c,
    visibility: v,
    templateId,
    accentColor,
    secondaryColor,
    textColor,
    tableStriped,
    roundedCorners,
    headerLayout = 'split',
    footerAlign = 'left',
  } = cfg;
  const cur = cfg.currencySymbol || '৳';
  const isThermal = templateId === 'thermal-compact' || cfg.paperSize === 'THERMAL_80';
  const isModern = templateId === 'modern-band';
  const isMinimal = templateId === 'minimal-boutique';
  const isCorporate = templateId === 'corporate-ledger';
  const radius = roundedCorners ? '10px' : '2px';

  const contactParts = [
    v.showPhone !== false && c.phone ? c.phone : '',
    v.showEmail !== false && c.email ? c.email : '',
    v.showWebsite !== false && c.website ? c.website : '',
  ].filter(Boolean);

  const customEntries = Object.entries(order.shippingAddress?.customFields || {});
  const customHtml =
    v.showCustomFields && customEntries.length > 0
      ? `<div style="margin-top:6px;font-size:0.9em;color:#475569;">
          ${customEntries
            .map(([k, val]) => `<div><strong>${escapeHtml(k)}:</strong> ${escapeHtml(val)}</div>`)
            .join('')}
        </div>`
      : '';

  const brandBlock = (align = 'left') => `
    <div style="display:flex;align-items:center;gap:12px;justify-content:${align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start'};flex-direction:${align === 'center' ? 'column' : 'row'};text-align:${align};">
      ${
        v.showLogo && c.logoUrl
          ? `<img src="${escapeHtml(c.logoUrl)}" alt="${escapeHtml(c.companyName)}" style="height:${Number(c.logoHeight || 44)}px;width:auto;max-width:160px;object-fit:contain;" />`
          : ''
      }
      <div>
        ${c.companyName ? `<div style="font-size:${isThermal ? '15px' : '17px'};font-weight:700;color:${isModern ? '#fff' : accentColor};">${escapeHtml(c.companyName)}</div>` : ''}
        ${v.showTagline && c.tagline ? `<div style="font-size:11px;opacity:0.85;">${escapeHtml(c.tagline)}</div>` : ''}
      </div>
    </div>
    ${
      v.showCompanyAddress || contactParts.length > 0 || (v.showTaxId && c.taxId)
        ? `<div style="font-size:11px;margin-top:5px;opacity:0.88;text-align:${align};">
            ${v.showCompanyAddress && c.address ? `<div>${escapeHtml(c.address)}</div>` : ''}
            ${contactParts.length > 0 ? `<div>${contactParts.map(escapeHtml).join(' · ')}</div>` : ''}
            ${v.showTaxId && c.taxId ? `<div><strong>${escapeHtml(c.taxId)}</strong></div>` : ''}
          </div>`
        : ''
    }
  `;

  const badgeHtml = c.headerBadgeText
    ? `<span style="display:inline-block;margin-left:6px;padding:2px 8px;border-radius:99px;font-size:10px;font-weight:700;vertical-align:middle;letter-spacing:0.04em;${
        isModern
          ? 'background:rgba(255,255,255,0.22);color:#fff;'
          : `background:${secondaryColor};color:${accentColor};border:1px solid ${accentColor};`
      }">${escapeHtml(c.headerBadgeText)}</span>`
    : '';

  const metaBlock = (align = 'right') => `
    <div style="text-align:${align};">
      ${
        isModern
          ? `<div style="font-size:22px;font-weight:700;letter-spacing:0.05em;">${escapeHtml(c.documentTitle)}${badgeHtml}</div>`
          : `<h1 style="margin:0;color:${accentColor};letter-spacing:${isMinimal ? '0.12em' : '0.04em'};">${escapeHtml(c.documentTitle)}${badgeHtml}</h1>`
      }
      <div style="margin-top:4px;font-size:12px;">${escapeHtml(c.orderNumberLabel || 'Order #')}: <strong>${escapeHtml(order.orderNumber)}</strong></div>
      <div style="font-size:11px;${isModern ? 'opacity:0.88;' : 'color:#64748b;'}">${escapeHtml(c.dateLabel || 'Date')}: ${escapeHtml(new Date(order.createdAt).toLocaleString())}</div>
      ${
        v.showPaymentInfo
          ? isModern
            ? `<div style="margin-top:4px;display:inline-block;background:rgba(255,255,255,0.18);padding:2px 8px;border-radius:99px;font-size:10px;font-weight:600;">${escapeHtml(c.paymentLabel || 'Payment')}: ${escapeHtml(order.paymentMethod)} · ${escapeHtml(order.paymentStatus)}</div>`
            : `<div style="font-size:11px;color:#475569;margin-top:3px;">${escapeHtml(c.paymentLabel || 'Payment')}: ${escapeHtml(order.paymentMethod)} (${escapeHtml(order.paymentStatus)})</div>`
          : ''
      }
      ${
        v.showOrderStatus
          ? `<div style="font-size:11px;${isModern ? 'opacity:0.88;margin-top:2px;' : 'color:#475569;'}">${escapeHtml(c.statusLabel || 'Status')}: ${escapeHtml(order.orderStatus)}</div>`
          : ''
      }
    </div>
  `;

  const showUnitPriceCol = !isThermal && v.showUnitPrice !== false;
  const showIdxCol = Boolean(v.showItemIndex) && !isThermal;

  const itemsRows = (order.items || [])
    .map((item, idx) => {
      const stripeBg = tableStriped && idx % 2 === 1 ? `background:${secondaryColor};` : '';
      const cellBorder = isCorporate
        ? 'border:1px solid #cbd5e1;'
        : 'border-bottom:1px solid #e2e8f0;';
      const imgTag =
        v.showProductImage && !isThermal && item.imageSnapshot
          ? `<img src="${escapeHtml(item.imageSnapshot)}" alt="" style="width:36px;height:36px;border-radius:6px;object-fit:cover;border:1px solid #e2e8f0;flex-shrink:0;" />`
          : '';
      return `
        <tr style="${stripeBg}">
          ${showIdxCol ? `<td style="padding:9px 6px;${cellBorder}text-align:center;color:#64748b;">${idx + 1}</td>` : ''}
          <td style="padding:${isThermal ? '6px 4px' : '9px 8px'};${cellBorder}">
            <div style="display:flex;align-items:center;gap:8px;">
              ${imgTag}
              <div>
                <div style="font-weight:600;color:${textColor};">${escapeHtml(item.titleSnapshot)}</div>
                ${v.showVariant && item.variantLabel ? `<div style="font-size:0.85em;color:#64748b;">${escapeHtml(item.variantLabel)}</div>` : ''}
                ${v.showSku && item.skuSnapshot ? `<div style="font-size:0.8em;color:#94a3b8;">SKU: ${escapeHtml(item.skuSnapshot)}</div>` : ''}
              </div>
            </div>
          </td>
          <td style="padding:${isThermal ? '6px 4px' : '9px 8px'};${cellBorder}text-align:center;">${item.quantity}</td>
          ${showUnitPriceCol ? `<td style="padding:9px 8px;${cellBorder}text-align:right;">${formatMoney(item.unitPrice, cur)}</td>` : ''}
          <td style="padding:${isThermal ? '6px 4px' : '9px 8px'};${cellBorder}text-align:right;font-weight:600;">${formatMoney(item.lineTotal, cur)}</td>
        </tr>`;
    })
    .join('');

  const barcodeHtml = v.showBarcode
    ? `<div style="margin-top:8px;max-width:${isThermal ? '160px' : '180px'};margin-left:auto;">
         ${renderBarcodeSvg(order.orderNumber, { height: isThermal ? 26 : 30, color: isModern ? '#fff' : textColor })}
       </div>`
    : '';

  let headerHtml = '';
  if (isThermal) {
    headerHtml = `<div style="text-align:center;border-bottom:1px dashed #94a3b8;padding-bottom:10px;">
         ${v.showLogo && c.logoUrl ? `<img src="${escapeHtml(c.logoUrl)}" alt="" style="height:${Math.min(40, Number(c.logoHeight || 36))}px;margin:0 auto 4px;object-fit:contain;" />` : ''}
         ${c.companyName ? `<div style="font-size:15px;font-weight:700;">${escapeHtml(c.companyName)}</div>` : ''}
         ${v.showTagline && c.tagline ? `<div style="font-size:10px;color:#475569;">${escapeHtml(c.tagline)}</div>` : ''}
         ${v.showCompanyAddress && c.address ? `<div style="font-size:10px;color:#475569;">${escapeHtml(c.address)}</div>` : ''}
         ${contactParts.length > 0 ? `<div style="font-size:10px;color:#475569;">${contactParts.map(escapeHtml).join(' · ')}</div>` : ''}
         ${v.showTaxId && c.taxId ? `<div style="font-size:10px;color:#475569;">${escapeHtml(c.taxId)}</div>` : ''}
         <div style="margin-top:8px;font-size:13px;font-weight:700;letter-spacing:0.06em;">${escapeHtml(c.documentTitle)}${badgeHtml}</div>
         <div style="font-size:11px;">${escapeHtml(c.orderNumberLabel || 'Order #')}: ${escapeHtml(order.orderNumber)} · ${escapeHtml(new Date(order.createdAt).toLocaleDateString())}</div>
       </div>`;
  } else if (headerLayout === 'centered') {
    headerHtml = `<div style="${
      isModern
        ? `background:${accentColor};color:#fff;padding:18px 20px;border-radius:${radius};`
        : `border-bottom:${isMinimal ? '1px' : '2px'} solid ${accentColor};padding-bottom:14px;`
    }text-align:center;">
         ${brandBlock('center')}
         <div style="margin-top:12px;padding-top:10px;border-top:1px dashed ${isModern ? 'rgba(255,255,255,0.35)' : '#cbd5e1'};">
           ${metaBlock('center')}
         </div>
       </div>`;
  } else if (headerLayout === 'reversed') {
    headerHtml = `<div class="row" style="${
      isModern
        ? `background:${accentColor};color:#fff;padding:18px 20px;border-radius:${radius};align-items:center;`
        : `border-bottom:${isMinimal ? '1px' : '2px'} solid ${accentColor};padding-bottom:14px;`
    }">
         <div style="max-width:45%;">${metaBlock('left')}</div>
         <div style="max-width:55%;">${brandBlock('right')}</div>
       </div>`;
  } else {
    headerHtml = `<div class="row" style="${
      isModern
        ? `background:${accentColor};color:#fff;padding:18px 20px;border-radius:${radius};align-items:center;`
        : `border-bottom:${isMinimal ? '1px' : '2px'} solid ${accentColor};padding-bottom:14px;`
    }">
         <div style="max-width:60%;">${brandBlock('left')}</div>
         <div>${metaBlock('right')}</div>
       </div>`;
  }

  const trackingHtml =
    v.showCourierTracking && (order.tracking?.courierName || order.tracking?.trackingNumber)
      ? `<div style="text-align:${isThermal ? 'left' : 'right'};${isThermal ? 'margin-top:8px;border-top:1px dashed #cbd5e1;padding-top:6px;' : ''}">
           <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:${accentColor};letter-spacing:0.06em;">${escapeHtml(c.courierLabel)}</div>
           <div style="margin-top:3px;font-weight:600;">${escapeHtml(order.tracking.courierName || '')}</div>
           <div style="font-family:monospace;font-size:12px;">${escapeHtml(order.tracking.trackingNumber || '')}</div>
           ${!isModern ? barcodeHtml : ''}
         </div>`
      : !isModern && v.showBarcode
        ? `<div style="text-align:right;">${barcodeHtml}</div>`
        : '';

  const addressBoxStyle =
    isCorporate || isModern
      ? `background:${secondaryColor};padding:10px 12px;border-radius:${radius};border:1px solid #e2e8f0;`
      : '';

  const thStyle = isCorporate
    ? `background:${accentColor};color:#fff;border:1px solid ${accentColor};`
    : isMinimal
      ? `background:transparent;color:${accentColor};border-bottom:1.5px solid ${accentColor};`
      : isModern
        ? `background:${secondaryColor};color:${accentColor};border-bottom:2px solid ${accentColor};`
        : `background:${secondaryColor};color:${textColor};border-bottom:2px solid ${accentColor};`;

  const totalsBoxStyle = isModern
    ? `background:${secondaryColor};padding:12px 14px;border-radius:${radius};margin-top:16px;margin-left:auto;max-width:270px;`
    : `margin-top:16px;margin-left:auto;max-width:${isThermal ? '100%' : '260px'};`;

  const totalAmountNum = Number(order.totalAmount || 0);
  const paidAmount = order.paymentStatus === 'PAID' ? totalAmountNum : 0;
  const dueAmount = Math.max(0, totalAmountNum - paidAmount);

  const watermarkHtml =
    v.showWatermark && c.watermarkText
      ? `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;overflow:hidden;z-index:0;">
           <span style="transform:rotate(-28deg);font-size:${isThermal ? '34px' : '64px'};font-weight:800;letter-spacing:0.12em;color:${accentColor};opacity:0.06;text-transform:uppercase;white-space:nowrap;">${escapeHtml(c.watermarkText)}</span>
         </div>`
      : '';

  return `
    <section class="invoice-page ${isThermal ? 'is-thermal' : ''}">
      ${watermarkHtml}
      <div style="position:relative;z-index:1;">
        ${headerHtml}

        <div class="${isThermal ? '' : 'row'}" style="margin-top:14px;">
          <div style="flex:1;${addressBoxStyle}">
            <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:${accentColor};letter-spacing:0.06em;">${escapeHtml(c.billToLabel)}</div>
            <div style="margin-top:3px;font-weight:700;font-size:1.05em;">${escapeHtml(order.shippingAddress?.fullName || '')}</div>
            <div>Phone: <strong>${escapeHtml(order.shippingAddress?.phone || '')}</strong></div>
            ${order.shippingAddress?.additionalPhone ? `<div>Alt Phone: <strong>${escapeHtml(order.shippingAddress.additionalPhone)}</strong></div>` : ''}
            ${order.shippingAddress?.email ? `<div>Email: ${escapeHtml(order.shippingAddress.email)}</div>` : ''}
            <div>${escapeHtml(order.shippingAddress?.street || '')}</div>
            <div>${escapeHtml(order.shippingAddress?.city || '')}${
              order.shippingAddress?.postalCode ? ` - ${escapeHtml(order.shippingAddress.postalCode)}` : ''
            }</div>
            ${customHtml}
            ${
              v.showCustomerNote && order.notes
                ? `<div style="margin-top:6px;padding:5px 8px;background:#fef3c7;border-radius:6px;font-size:0.9em;color:#78350f;">Note: ${escapeHtml(order.notes)}</div>`
                : ''
            }
          </div>
          ${trackingHtml}
        </div>

        <table style="width:100%;border-collapse:collapse;margin-top:16px;">
          <thead>
            <tr>
              ${showIdxCol ? `<th style="width:36px;text-align:center;padding:8px 6px;font-size:10.5px;text-transform:uppercase;${thStyle}">#</th>` : ''}
              <th style="text-align:left;padding:8px;font-size:10.5px;text-transform:uppercase;${thStyle}">${escapeHtml(c.itemColumnLabel)}</th>
              <th style="text-align:center;padding:8px;font-size:10.5px;text-transform:uppercase;${thStyle}">${escapeHtml(c.qtyColumnLabel)}</th>
              ${showUnitPriceCol ? `<th style="text-align:right;padding:8px;font-size:10.5px;text-transform:uppercase;${thStyle}">${escapeHtml(c.priceColumnLabel)}</th>` : ''}
              <th style="text-align:right;padding:8px;font-size:10.5px;text-transform:uppercase;${thStyle}">${escapeHtml(c.totalColumnLabel)}</th>
            </tr>
          </thead>
          <tbody>${itemsRows}</tbody>
        </table>

        <div style="${totalsBoxStyle}">
          <div class="row" style="padding:3px 0;"><span>${escapeHtml(c.subtotalLabel)}</span><span>${formatMoney(order.subtotal, cur)}</span></div>
          <div class="row" style="padding:3px 0;"><span>${escapeHtml(c.shippingLabel)}</span><span>${formatMoney(order.shippingFee, cur)}</span></div>
          ${
            order.discountAmount > 0
              ? `<div class="row" style="padding:3px 0;color:#be123c;"><span>${escapeHtml(c.discountLabel)}</span><span>-${formatMoney(order.discountAmount, cur)}</span></div>`
              : ''
          }
          <div class="row" style="padding:8px 0 2px;margin-top:6px;border-top:2px solid ${accentColor};font-size:1.12em;font-weight:700;color:${accentColor};">
            <span>${escapeHtml(c.grandTotalLabel)}</span><span>${formatMoney(totalAmountNum, cur)}</span>
          </div>
          ${
            v.showPaymentSummary !== false
              ? `<div class="row" style="padding:3px 0 0;font-size:0.9em;color:#047857;">
                   <span>${escapeHtml(c.paidLabel || 'Paid')}</span><span>${formatMoney(paidAmount, cur)}</span>
                 </div>
                 <div class="row" style="padding:2px 0 0;font-size:0.92em;font-weight:700;color:${dueAmount > 0 ? '#be123c' : '#047857'};">
                   <span>${escapeHtml(c.dueLabel || 'Amount Due')}</span><span>${formatMoney(dueAmount, cur)}</span>
                 </div>`
              : ''
          }
        </div>

        ${
          v.showSignature && !isThermal
            ? `<div style="margin-top:28px;display:flex;justify-content:flex-end;">
                 <div style="width:180px;text-align:center;border-top:1px solid #94a3b8;padding-top:4px;font-size:11px;color:#475569;">${escapeHtml(c.signatureLabel)}</div>
               </div>`
            : ''
        }

        ${
          v.showReturnPolicy || v.showThankYou || c.extraFooterText
            ? `<div style="margin-top:20px;padding-top:10px;border-top:1px dashed #cbd5e1;text-align:${isThermal ? 'center' : footerAlign};font-size:11px;color:#64748b;">
                 ${v.showThankYou && c.thankYouNote ? `<div style="font-weight:700;color:${accentColor};font-size:12px;">${escapeHtml(c.thankYouNote)}</div>` : ''}
                 ${v.showReturnPolicy && c.returnPolicyNote ? `<div style="margin-top:2px;">${escapeHtml(c.returnPolicyNote)}</div>` : ''}
                 ${c.extraFooterText ? `<div style="margin-top:2px;">${escapeHtml(c.extraFooterText)}</div>` : ''}
               </div>`
            : ''
        }
      </div>
    </section>
  `;
}

export function buildInvoicesDocumentHtml(orders = [], configOverride, { previewMode = false } = {}) {
  const cfg = getResolvedConfig(configOverride);
  const sz = FONT_SIZE_MAP[cfg.fontSize] || FONT_SIZE_MAP.normal;
  const marginMm = PAGE_MARGIN_MAP[cfg.pageMargin] || PAGE_MARGIN_MAP.normal;
  const isThermal = cfg.templateId === 'thermal-compact' || cfg.paperSize === 'THERMAL_80';
  const maxWidth = isThermal ? '340px' : cfg.paperSize === 'A5' ? '580px' : '800px';
  const pageCss = isThermal
    ? 'size: 80mm auto; margin: 4mm;'
    : cfg.paperSize === 'A5'
      ? `size: A5 portrait; margin: ${marginMm};`
      : `size: A4 portrait; margin: ${marginMm};`;

  const title =
    orders.length === 1 ? `Invoice ${orders[0].orderNumber}` : `Bulk Invoices (${orders.length})`;
  const bodyHtml = `<div class="doc-wrap">${orders.map((o) => renderSingleInvoiceHtml(o, cfg)).join('')}</div>`;

  const extraStyles = `
    body { color: ${cfg.textColor}; font-size: ${sz.body}; }
    h1 { font-size: ${sz.heading}; }
    table { font-size: ${sz.table}; }
    .doc-wrap { max-width: ${maxWidth}; margin: ${previewMode ? '16px auto' : '0 auto'}; padding: ${previewMode ? '0 12px 24px' : '12px 20px'}; }
    .invoice-page {
      position: relative;
      background: #fff;
      padding: ${isThermal ? '14px' : '24px'};
      margin-bottom: 24px;
      border: 1px solid #e2e8f0;
      border-radius: ${cfg.roundedCorners ? '12px' : '0'};
      overflow: hidden;
    }
    .invoice-page.is-thermal { max-width: 320px; margin-left: auto; margin-right: auto; }
    @media print {
      .doc-wrap { max-width: 100%; padding: 0; margin: 0; }
      .invoice-page { border: none; border-radius: 0; padding: 0; margin: 0; page-break-after: always; break-after: page; }
      .invoice-page:last-child { page-break-after: auto; break-after: auto; }
    }
  `;

  return wrapPrintDocument({
    title,
    pageCss,
    extraStyles,
    bodyHtml,
    fontFamily: cfg.fontFamily,
    previewMode,
  });
}

export function buildPicklistDocumentHtml(orders = [], configOverride, { previewMode = false } = {}) {
  const cfg = getResolvedConfig(configOverride);
  const pl = cfg.picklist;
  const { content: c, accentColor, secondaryColor } = cfg;
  const cur = cfg.currencySymbol || '৳';

  const itemGroups = new Map();
  let totalUnits = 0;

  orders.forEach((order) => {
    (order.items || []).forEach((item) => {
      const qty = Number(item.quantity || 0);
      totalUnits += qty;
      const key = `${item.product || item.titleSnapshot}::${item.variantLabel || ''}::${item.skuSnapshot || ''}`;
      const prev = itemGroups.get(key);
      if (prev) {
        prev.totalQty += qty;
        prev.orderNumbers.add(order.orderNumber);
      } else {
        itemGroups.set(key, {
          title: item.titleSnapshot,
          variantLabel: item.variantLabel || '',
          sku: item.skuSnapshot || '',
          image: item.imageSnapshot || '',
          totalQty: qty,
          orderNumbers: new Set([order.orderNumber]),
        });
      }
    });
  });

  const aggregatedRows = Array.from(itemGroups.values())
    .map(
      (g, i) => `
      <tr style="${i % 2 === 1 ? `background:${secondaryColor};` : ''}">
        <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:center;">
          <span style="display:inline-block;width:15px;height:15px;border:1.5px solid #475569;border-radius:3px;"></span>
        </td>
        <td style="padding:8px;border-bottom:1px solid #e2e8f0;">
          <div style="display:flex;align-items:center;gap:8px;">
            ${pl.showProductImage && g.image ? `<img src="${escapeHtml(g.image)}" alt="" style="width:32px;height:32px;border-radius:5px;object-fit:cover;border:1px solid #e2e8f0;" />` : ''}
            <div>
              <div style="font-weight:600;">${escapeHtml(g.title)}</div>
              ${g.variantLabel ? `<div style="font-size:11px;color:#64748b;">${escapeHtml(g.variantLabel)}</div>` : ''}
            </div>
          </div>
        </td>
        ${pl.showSku ? `<td style="padding:8px;border-bottom:1px solid #e2e8f0;font-family:monospace;font-size:11px;">${escapeHtml(g.sku || '-')}</td>` : ''}
        <td style="padding:8px;border-bottom:1px solid #e2e8f0;font-size:11px;color:#475569;">${Array.from(g.orderNumbers).map(escapeHtml).join(', ')}</td>
        <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:center;font-size:15px;font-weight:700;color:${accentColor};">${g.totalQty}</td>
      </tr>`
    )
    .join('');

  const orderCheckCards = orders
    .map(
      (order) => `
      <div style="border:1px solid #cbd5e1;border-radius:8px;padding:12px;margin-bottom:12px;page-break-inside:avoid;">
        <div class="row" style="border-bottom:1px solid #e2e8f0;padding-bottom:6px;margin-bottom:8px;">
          <div>
            <strong style="font-family:monospace;font-size:13px;">${escapeHtml(order.orderNumber)}</strong>
            <span style="margin-left:8px;font-size:12px;font-weight:600;">${escapeHtml(order.shippingAddress?.fullName || '')}</span>
            ${pl.showCustomerPhone !== false && order.shippingAddress?.phone ? `<span style="margin-left:6px;font-size:11px;color:#334155;">${escapeHtml(order.shippingAddress.phone)}</span>` : ''}
            <span style="margin-left:6px;font-size:11px;color:#64748b;">(${escapeHtml(order.shippingAddress?.city || '')})</span>
          </div>
          ${pl.showOrderTotal !== false ? `<div style="font-size:11px;font-weight:700;color:${accentColor};">${escapeHtml(order.paymentMethod)} · ${formatMoney(order.totalAmount, cur)}</div>` : ''}
        </div>
        ${(order.items || [])
          .map(
            (item) => `
          <div style="display:flex;align-items:center;justify-content:space-between;padding:4px 0;font-size:12px;border-bottom:1px dashed #e2e8f0;">
            <div style="display:flex;align-items:center;gap:8px;">
              <span style="display:inline-block;width:13px;height:13px;border:1.5px solid #475569;border-radius:3px;flex-shrink:0;"></span>
              <span><strong>${escapeHtml(item.titleSnapshot)}</strong>${item.variantLabel ? ` <span style="color:#64748b;">(${escapeHtml(item.variantLabel)})</span>` : ''}${pl.showSku && item.skuSnapshot ? ` · <code style="font-size:10px;color:#64748b;">${escapeHtml(item.skuSnapshot)}</code>` : ''}</span>
            </div>
            <strong style="font-size:13px;">× ${item.quantity}</strong>
          </div>`
          )
          .join('')}
        ${pl.showOrderNotes !== false && order.notes ? `<div style="margin-top:6px;font-size:11px;color:#92400e;background:#fef3c7;padding:4px 8px;border-radius:4px;">Note: ${escapeHtml(order.notes)}</div>` : ''}
      </div>`
    )
    .join('');

  const bodyHtml = `
    <div class="picklist-sheet">
      <div class="row" style="border-bottom:2px solid ${accentColor};padding-bottom:12px;align-items:center;">
        <div style="display:flex;align-items:center;gap:12px;">
          ${pl.showLogo && c.logoUrl ? `<img src="${escapeHtml(c.logoUrl)}" alt="" style="height:${Math.min(44, Number(c.logoHeight || 38))}px;width:auto;max-width:120px;object-fit:contain;" />` : ''}
          <div>
            ${c.companyName ? `<div style="font-size:11px;font-weight:700;text-transform:uppercase;color:${accentColor};">${escapeHtml(c.companyName)}</div>` : ''}
            <h1 style="margin:2px 0 0;font-size:19px;">${escapeHtml(pl.title)}</h1>
          </div>
        </div>
        <div style="text-align:right;font-size:12px;color:#475569;">
          <div>Printed: ${escapeHtml(new Date().toLocaleString())}</div>
          <div><strong>${orders.length}</strong> Order(s) · <strong>${itemGroups.size}</strong> Unique Item(s) · <strong>${totalUnits}</strong> Total Unit(s)</div>
        </div>
      </div>

      ${
        pl.showAggregatedSummary
          ? `<h2 style="margin:18px 0 6px;font-size:13px;text-transform:uppercase;letter-spacing:0.06em;color:${accentColor};">${escapeHtml(pl.summaryHeading || '1. Aggregated Pick List (Warehouse Picking)')}</h2>
             <table style="width:100%;border-collapse:collapse;font-size:12px;">
               <thead>
                 <tr style="background:${secondaryColor};border-bottom:2px solid ${accentColor};">
                   <th style="width:42px;padding:8px;text-align:center;">Pick</th>
                   <th style="padding:8px;text-align:left;">Product &amp; Variant</th>
                   ${pl.showSku ? '<th style="padding:8px;text-align:left;">SKU</th>' : ''}
                   <th style="padding:8px;text-align:left;">Orders</th>
                   <th style="padding:8px;text-align:center;">Total Qty</th>
                 </tr>
               </thead>
               <tbody>${aggregatedRows}</tbody>
             </table>`
          : ''
      }

      ${
        pl.showPerOrderChecklist
          ? `<h2 style="margin:22px 0 8px;font-size:13px;text-transform:uppercase;letter-spacing:0.06em;color:${accentColor};">${escapeHtml(pl.checklistHeading || '2. Per-Order Packing Checklist')}</h2>
             ${orderCheckCards}`
          : ''
      }

      ${
        pl.showSignoffBox
          ? `<div style="margin-top:24px;display:grid;grid-template-columns:repeat(3,1fr);gap:16px;font-size:11px;color:#475569;">
               <div style="border-top:1px solid #94a3b8;padding-top:6px;">Picked By (Name &amp; Time)</div>
               <div style="border-top:1px solid #94a3b8;padding-top:6px;">Packed By (Name &amp; Time)</div>
               <div style="border-top:1px solid #94a3b8;padding-top:6px;">QC Verified By</div>
             </div>`
          : ''
      }
    </div>
  `;

  return wrapPrintDocument({
    title: `Picklist (${orders.length} Orders)`,
    pageCss: `size: A4 portrait; margin: ${PAGE_MARGIN_MAP[cfg.pageMargin] || '12mm'};`,
    extraStyles: `
      .picklist-sheet { max-width: 820px; margin: ${previewMode ? '16px auto' : '0 auto'}; background: #fff; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; }
      @media print { .picklist-sheet { border: none; padding: 0; max-width: 100%; margin: 0; } }
    `,
    bodyHtml,
    fontFamily: cfg.fontFamily,
    previewMode,
  });
}

export function buildCourierSlipsDocumentHtml(orders = [], configOverride, { previewMode = false } = {}) {
  const cfg = getResolvedConfig(configOverride);
  const cs = cfg.courierSlip;
  const { content: c, secondaryColor } = cfg;
  const cur = cfg.currencySymbol || '৳';
  const slipAccent = String(cs.accentColor || '').trim() || cfg.accentColor;
  const layout = cs.layout || 'LABEL_4X6';
  const sc = SLIP_FONT_SCALE[cs.fontScale] || SLIP_FONT_SCALE.normal;
  const boxBorder =
    cs.borderStyle === 'dashed'
      ? '1.5px dashed #0f172a'
      : cs.borderStyle === 'bold'
        ? '2.5px solid #0f172a'
        : '1.5px solid #0f172a';
  const dividerBorder =
    cs.borderStyle === 'dashed'
      ? `2px dashed ${slipAccent}`
      : cs.borderStyle === 'bold'
        ? `3px solid ${slipAccent}`
        : `2px solid ${slipAccent}`;

  const senderName = cs.useCustomSender ? cs.senderName || c.companyName : c.companyName;
  const senderPhone = cs.useCustomSender ? cs.senderPhone || c.phone : c.phone;
  const senderAddress = cs.useCustomSender ? cs.senderAddress || c.address : c.address;

  const renderSlip = (order) => {
    const isCodDue = order.paymentMethod === 'COD' && order.paymentStatus !== 'PAID';
    const totalItems = (order.items || []).reduce((acc, i) => acc + Number(i.quantity || 0), 0);
    const barcodeValue = order.tracking?.trackingNumber || order.orderNumber;
    const customEntries = Object.entries(order.shippingAddress?.customFields || {});

    const itemSummaryHtml = (order.items || [])
      .map((i) => {
        const parts = [escapeHtml(i.titleSnapshot)];
        if (cs.showItemVariant !== false && i.variantLabel) {
          parts.push(`(${escapeHtml(i.variantLabel)})`);
        }
        if (cs.showItemSku && i.skuSnapshot) {
          parts.push(`[${escapeHtml(i.skuSnapshot)}]`);
        }
        let line = `${parts.join(' ')} ×${i.quantity}`;
        if (cs.showItemPrices) {
          line += ` (${formatMoney(i.lineTotal ?? Number(i.unitPrice || 0) * Number(i.quantity || 0), cur)})`;
        }
        return line;
      })
      .join(', ');

    return `
      <div class="courier-slip" style="font-size:${(sc.base * 100).toFixed(0)}%;">
        ${
          cs.title
            ? `<div style="background:${slipAccent};color:#fff;text-align:center;padding:4px 8px;border-radius:5px;font-size:11px;font-weight:700;letter-spacing:0.06em;margin-bottom:8px;">${escapeHtml(cs.title)}</div>`
            : ''
        }
        <div class="row" style="border-bottom:${dividerBorder};padding-bottom:8px;align-items:center;">
          <div style="display:flex;align-items:center;gap:8px;">
            ${
              cs.showLogo !== false && c.logoUrl
                ? `<img src="${escapeHtml(c.logoUrl)}" alt="" style="height:${Number(cs.logoHeight || 30)}px;width:auto;max-width:90px;object-fit:contain;" />`
                : ''
            }
            <div>
              <div style="font-size:9.5px;font-weight:700;text-transform:uppercase;color:#64748b;">${escapeHtml(cs.senderHeading)}</div>
              ${senderName ? `<div style="font-size:${sc.title};font-weight:700;color:${slipAccent};">${escapeHtml(senderName)}</div>` : ''}
              ${senderPhone ? `<div style="font-size:10.5px;color:#475569;">${escapeHtml(senderPhone)}</div>` : ''}
              ${cs.showSenderAddress !== false && senderAddress ? `<div style="font-size:10px;color:#64748b;">${escapeHtml(senderAddress)}</div>` : ''}
            </div>
          </div>
          <div style="text-align:right;">
            ${
              cs.showCourierBadge !== false && order.tracking?.courierName
                ? `<div style="display:inline-block;background:${slipAccent};color:#fff;padding:3px 9px;border-radius:6px;font-size:11px;font-weight:700;">${escapeHtml(order.tracking.courierName)}</div>`
                : ''
            }
            ${cs.showOrderNumber !== false ? `<div style="font-family:monospace;font-size:12px;font-weight:700;margin-top:3px;">${escapeHtml(order.orderNumber)}</div>` : ''}
            ${cs.showOrderDate ? `<div style="font-size:10px;color:#64748b;">${escapeHtml(new Date(order.createdAt).toLocaleDateString())}</div>` : ''}
          </div>
        </div>

        ${
          cs.showBarcode
            ? `<div style="margin:8px 0;padding:4px 8px;border:1px solid #e2e8f0;border-radius:6px;text-align:center;">
                 ${renderBarcodeSvg(barcodeValue, { height: Number(cs.barcodeHeight || 34), color: '#0F172A' })}
                 <div style="font-family:monospace;font-size:10.5px;font-weight:600;margin-top:2px;">${escapeHtml(barcodeValue)}</div>
               </div>`
            : ''
        }

        <div style="border:${boxBorder};border-radius:8px;padding:10px;margin-top:6px;">
          <div style="font-size:9.5px;font-weight:700;text-transform:uppercase;color:${slipAccent};letter-spacing:0.06em;">${escapeHtml(cs.recipientHeading)}</div>
          <div style="font-size:${sc.recipient};font-weight:700;margin-top:2px;">${escapeHtml(order.shippingAddress?.fullName || '')}</div>
          <div style="font-size:${sc.phone};font-weight:700;color:${slipAccent};margin:2px 0;">Tel: ${escapeHtml(order.shippingAddress?.phone || '')}</div>
          ${order.shippingAddress?.additionalPhone ? `<div style="font-size:12px;font-weight:700;color:#334155;">Alt Tel: ${escapeHtml(order.shippingAddress.additionalPhone)}</div>` : ''}
          <div style="font-size:12px;">${escapeHtml(order.shippingAddress?.street || '')}</div>
          <div style="font-size:12px;font-weight:600;">${escapeHtml(order.shippingAddress?.city || '')}${order.shippingAddress?.postalCode ? ` - ${escapeHtml(order.shippingAddress.postalCode)}` : ''}</div>
          ${
            customEntries.length > 0
              ? `<div style="margin-top:4px;font-size:10.5px;color:#475569;">${customEntries.map(([k, val]) => `${escapeHtml(k)}: ${escapeHtml(val)}`).join(' · ')}</div>`
              : ''
          }
        </div>

        ${
          cs.showCodBox !== false
            ? `<div style="margin-top:8px;padding:8px 10px;border-radius:8px;background:${isCodDue ? '#FEF2F2' : secondaryColor};border:1.5px solid ${isCodDue ? '#BE123C' : slipAccent};display:flex;justify-content:space-between;align-items:center;gap:8px;">
                 <div>
                   <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:${isCodDue ? '#BE123C' : slipAccent};">${isCodDue ? escapeHtml(cs.codHeading) : 'PAYMENT STATUS'}</div>
                   <div style="font-size:11px;color:#475569;">Items: <strong>${totalItems} pcs</strong></div>
                 </div>
                 <div style="font-size:${isCodDue ? sc.cod : '11.5px'};font-weight:700;color:${isCodDue ? '#BE123C' : '#047857'};text-align:right;">
                   ${isCodDue ? formatMoney(order.totalAmount, cur) : escapeHtml(cs.prepaidBadgeText)}
                 </div>
               </div>`
            : ''
        }

        ${
          cs.showItemList
            ? `<div style="margin-top:8px;font-size:10.5px;color:#334155;border-top:1px dashed #cbd5e1;padding-top:6px;">
                 <strong>${escapeHtml(cs.contentsHeading || 'Contents')}:</strong> ${itemSummaryHtml}
               </div>`
            : ''
        }

        ${
          cs.showCustomerNote && order.notes
            ? `<div style="margin-top:6px;padding:4px 8px;background:#fef3c7;border-radius:4px;font-size:10.5px;color:#78350f;"><strong>Note:</strong> ${escapeHtml(order.notes)}</div>`
            : ''
        }

        ${
          cs.showFragileBadge
            ? `<div style="margin-top:6px;text-align:center;border:1.5px solid #BE123C;color:#BE123C;background:#FFF1F2;border-radius:5px;padding:3px 6px;font-size:10px;font-weight:800;letter-spacing:0.08em;">FRAGILE · HANDLE WITH CARE</div>`
            : ''
        }

        ${
          cs.showWeightBox || cs.handlingNote
            ? `<div style="margin-top:8px;display:flex;justify-content:space-between;align-items:center;gap:8px;border-top:1px solid #e2e8f0;padding-top:6px;font-size:10px;color:#475569;">
                 <span>${escapeHtml(cs.handlingNote)}</span>
                 ${cs.showWeightBox ? '<span style="border:1px solid #94a3b8;padding:2px 8px;border-radius:4px;white-space:nowrap;">Wt: _____ kg</span>' : ''}
               </div>`
            : ''
        }
      </div>
    `;
  };

  let bodyHtml = '';
  if (layout === 'A4_TWO_UP') {
    const pairs = [];
    for (let i = 0; i < orders.length; i += 2) {
      const first = renderSlip(orders[i]);
      const second = orders[i + 1]
        ? `<div style="border-top:1.5px dashed #94a3b8;margin:14px 0;"></div>${renderSlip(orders[i + 1])}`
        : '';
      pairs.push(`<section class="slip-page">${first}${second}</section>`);
    }
    bodyHtml = `<div class="slips-wrap">${pairs.join('')}</div>`;
  } else {
    bodyHtml = `<div class="slips-wrap">${orders.map((o) => `<section class="slip-page">${renderSlip(o)}</section>`).join('')}</div>`;
  }

  const pageCss =
    layout === 'LABEL_4X6'
      ? 'size: 100mm 150mm; margin: 4mm;'
      : layout === 'A5'
        ? 'size: A5 portrait; margin: 8mm;'
        : 'size: A4 portrait; margin: 10mm;';

  const maxW = layout === 'LABEL_4X6' ? '390px' : layout === 'A5' ? '540px' : '740px';

  return wrapPrintDocument({
    title: `Courier Packing Slips (${orders.length})`,
    pageCss,
    extraStyles: `
      .slips-wrap { max-width: ${maxW}; margin: ${previewMode ? '16px auto' : '0 auto'}; padding: ${previewMode ? '0 10px 24px' : '12px'}; }
      .slip-page { background: #fff; padding: 14px; border: ${cs.borderStyle === 'dashed' ? '1px dashed #94a3b8' : '1px solid #cbd5e1'}; border-radius: 10px; margin-bottom: 18px; }
      .courier-slip { width: 100%; }
      @media print {
        .slips-wrap { max-width: 100%; padding: 0; margin: 0; }
        .slip-page { border: none; border-radius: 0; padding: 0; margin: 0; page-break-after: always; break-after: page; }
        .slip-page:last-child { page-break-after: auto; break-after: auto; }
      }
    `,
    bodyHtml,
    fontFamily: cfg.fontFamily,
    previewMode,
  });
}

function openPrintPopup(html, width = 880, height = 920) {
  const win = window.open('', '_blank', `width=${width},height=${height}`);
  if (!win) return false;
  win.document.write(html);
  win.document.close();
  return true;
}

/**
 * Print one or multiple customer invoices using the active store invoice configuration.
 */
export function printOrderInvoices(orders = [], configOverride) {
  if (!Array.isArray(orders) || orders.length === 0) return false;
  return openPrintPopup(buildInvoicesDocumentHtml(orders, configOverride, { previewMode: false }));
}

/**
 * Print a warehouse picklist & packing checklist for selected orders.
 */
export function printOrderPicklist(orders = [], configOverride) {
  if (!Array.isArray(orders) || orders.length === 0) return false;
  return openPrintPopup(buildPicklistDocumentHtml(orders, configOverride, { previewMode: false }));
}

/**
 * Print courier packing slips / shipping labels for one or multiple orders.
 */
export function printCourierPackingSlips(orders = [], configOverride) {
  if (!Array.isArray(orders) || orders.length === 0) return false;
  return openPrintPopup(
    buildCourierSlipsDocumentHtml(orders, configOverride, { previewMode: false }),
    720,
    860
  );
}
