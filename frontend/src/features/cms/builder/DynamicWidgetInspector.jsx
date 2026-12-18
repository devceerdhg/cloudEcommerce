import { CustomSelect } from '../../../components/common/FormControls';

function Field({ label, children }) {
  return (
    <div>
      <label className="mb-1 block text-[11px] font-semibold text-slate-600">{label}</label>
      {children}
    </div>
  );
}

const inputCls =
  'min-h-[34px] w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 outline-none focus:border-[#B76E79]';
const areaCls =
  'w-full rounded-lg border border-slate-200 bg-white p-2 text-xs text-slate-900 outline-none focus:border-[#B76E79]';

export function DynamicWidgetInspector({ widget, onPatch }) {
  const c = widget?.content || {};
  const t = widget?.widgetType;
  const set = (field, value) => onPatch({ [field]: value });

  switch (t) {
    case 'CTA':
      return (
        <div className="space-y-2.5">
          <Field label="Eyebrow / Tag">
            <input value={c.eyebrow || ''} onChange={(e) => set('eyebrow', e.target.value)} placeholder="Limited Offer" className={inputCls} />
          </Field>
          <Field label="Heading">
            <input value={c.title || ''} onChange={(e) => set('title', e.target.value)} placeholder="Upgrade Your Everyday Style" className={inputCls} />
          </Field>
          <Field label="Subtitle">
            <textarea rows={2} value={c.subtitle || ''} onChange={(e) => set('subtitle', e.target.value)} className={areaCls} />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Primary Label">
              <input value={c.primaryLabel || ''} onChange={(e) => set('primaryLabel', e.target.value)} placeholder="Shop Now" className={inputCls} />
            </Field>
            <Field label="Primary URL">
              <input value={c.primaryUrl || ''} onChange={(e) => set('primaryUrl', e.target.value)} placeholder="/shop" className={`${inputCls} font-mono`} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Secondary Label">
              <input value={c.secondaryLabel || ''} onChange={(e) => set('secondaryLabel', e.target.value)} placeholder="View Deals" className={inputCls} />
            </Field>
            <Field label="Secondary URL">
              <input value={c.secondaryUrl || ''} onChange={(e) => set('secondaryUrl', e.target.value)} placeholder="/campaigns" className={`${inputCls} font-mono`} />
            </Field>
          </div>
        </div>
      );

    case 'COUNTER':
      return (
        <div className="space-y-2.5">
          <Field label="Target Number">
            <input type="number" value={c.target ?? 12500} onChange={(e) => set('target', Number(e.target.value))} className={inputCls} />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Prefix">
              <input value={c.prefix || ''} onChange={(e) => set('prefix', e.target.value)} placeholder="৳" className={inputCls} />
            </Field>
            <Field label="Suffix">
              <input value={c.suffix ?? '+'} onChange={(e) => set('suffix', e.target.value)} placeholder="+" className={inputCls} />
            </Field>
          </div>
          <Field label="Label">
            <input value={c.label || ''} onChange={(e) => set('label', e.target.value)} placeholder="Happy Customers" className={inputCls} />
          </Field>
        </div>
      );

    case 'PROGRESS_BAR':
      return (
        <div className="space-y-2.5">
          <Field label="Label">
            <input value={c.label || ''} onChange={(e) => set('label', e.target.value)} placeholder="Stock Remaining" className={inputCls} />
          </Field>
          <Field label="Percentage (0–100)">
            <input type="number" min={0} max={100} value={c.percent ?? 78} onChange={(e) => set('percent', Number(e.target.value))} className={inputCls} />
          </Field>
          <Field label="Note (optional)">
            <input value={c.note || ''} onChange={(e) => set('note', e.target.value)} placeholder="Hurry, almost sold out!" className={inputCls} />
          </Field>
        </div>
      );

    case 'ANIMATED_HEADLINE':
      return (
        <div className="space-y-2.5">
          <Field label="Prefix Text">
            <input value={c.prefix || ''} onChange={(e) => set('prefix', e.target.value)} placeholder="Jewelry That Feels" className={inputCls} />
          </Field>
          <Field label="Rotating Words (one per line)">
            <textarea
              rows={3}
              value={(Array.isArray(c.words) ? c.words : ['Timeless', 'Elegant', 'Handcrafted']).join('\n')}
              onChange={(e) => set('words', e.target.value.split('\n').filter((w) => w.trim()))}
              className={areaCls}
            />
          </Field>
          <Field label="Suffix Text">
            <input value={c.suffix || ''} onChange={(e) => set('suffix', e.target.value)} className={inputCls} />
          </Field>
        </div>
      );

    case 'ICON':
      return (
        <Field label="Icon Size (px)">
          <input type="number" min={16} max={96} value={c.size ?? 40} onChange={(e) => set('size', Number(e.target.value))} className={inputCls} />
        </Field>
      );

    case 'ICON_LIST':
      return (
        <Field label="List Items (one per line)">
          <textarea
            rows={5}
            value={(Array.isArray(c.items) ? c.items.map((i) => (typeof i === 'string' ? i : i.text)) : [
              '100% authentic curated products',
              'Inside Dhaka 24–48 hours delivery',
              'Cash on Delivery nationwide',
              '7-day hassle-free exchange',
            ]).join('\n')}
            onChange={(e) => set('items', e.target.value.split('\n').filter((l) => l.trim()))}
            className={areaCls}
          />
        </Field>
      );

    case 'COUPON_BOX':
      return (
        <div className="space-y-2.5">
          <Field label="Small Label">
            <input value={c.label || ''} onChange={(e) => set('label', e.target.value)} placeholder="Exclusive Coupon" className={inputCls} />
          </Field>
          <Field label="Headline">
            <input value={c.title || ''} onChange={(e) => set('title', e.target.value)} placeholder="Get 10% Off Your First Order" className={inputCls} />
          </Field>
          <Field label="Coupon Code">
            <input value={c.code || ''} onChange={(e) => set('code', e.target.value.toUpperCase())} placeholder="WELCOME10" className={`${inputCls} font-mono font-bold`} />
          </Field>
        </div>
      );

    case 'ALERT_NOTICE':
      return (
        <div className="space-y-2.5">
          <Field label="Tone">
            <CustomSelect
              value={c.tone || 'INFO'}
              onChange={(v) => set('tone', v)}
              options={[
                { value: 'INFO', label: 'Info (Rose)' },
                { value: 'SUCCESS', label: 'Success (Green)' },
                { value: 'WARNING', label: 'Warning (Amber)' },
              ]}
            />
          </Field>
          <Field label="Title">
            <input value={c.title || ''} onChange={(e) => set('title', e.target.value)} placeholder="Notice" className={inputCls} />
          </Field>
          <Field label="Message">
            <textarea rows={3} value={c.message || ''} onChange={(e) => set('message', e.target.value)} placeholder="Free delivery inside Dhaka on orders over ৳2,000." className={areaCls} />
          </Field>
        </div>
      );

    case 'MAP':
      return (
        <div className="space-y-2.5">
          <Field label="Address / Place">
            <input value={c.address || ''} onChange={(e) => set('address', e.target.value)} placeholder="Dhaka, Bangladesh" className={inputCls} />
          </Field>
          <Field label="Custom Embed URL (optional)">
            <input value={c.embedUrl || ''} onChange={(e) => set('embedUrl', e.target.value)} placeholder="https://maps.google.com/..." className={`${inputCls} font-mono`} />
          </Field>
        </div>
      );

    case 'HTML':
      return (
        <Field label="Custom HTML / Embed Code">
          <textarea rows={8} value={c.html || ''} onChange={(e) => set('html', e.target.value)} placeholder="<div>Your HTML here</div>" className={`${areaCls} font-mono text-[11px]`} />
        </Field>
      );

    case 'FACEBOOK_EMBED':
      return (
        <Field label="Facebook Page URL">
          <input value={c.pageUrl || ''} onChange={(e) => set('pageUrl', e.target.value)} placeholder="https://www.facebook.com/yourpage" className={inputCls} />
        </Field>
      );

    case 'SOCIAL_ICONS': {
      const links = c.links || {};
      const setLink = (k, v) => set('links', { ...links, [k]: v });
      return (
        <div className="space-y-2">
          {['facebook', 'instagram', 'youtube', 'whatsapp', 'email'].map((k) => (
            <Field key={k} label={k.charAt(0).toUpperCase() + k.slice(1)}>
              <input value={links[k] || ''} onChange={(e) => setLink(k, e.target.value)} placeholder={`https://${k}.com/...`} className={inputCls} />
            </Field>
          ))}
        </div>
      );
    }

    case 'SHARE_BUTTONS':
      return (
        <Field label="Label">
          <input value={c.label || ''} onChange={(e) => set('label', e.target.value)} placeholder="Share:" className={inputCls} />
        </Field>
      );

    case 'POSTS_GRID':
      return (
        <div className="space-y-2.5">
          <Field label="Section Title">
            <input value={c.title || ''} onChange={(e) => set('title', e.target.value)} placeholder="Latest Updates" className={inputCls} />
          </Field>
          <Field label="Posts Limit">
            <input type="number" min={1} max={12} value={c.limit ?? 3} onChange={(e) => set('limit', Number(e.target.value))} className={inputCls} />
          </Field>
        </div>
      );

    case 'PRODUCT_CAROUSEL':
      return (
        <div className="space-y-2.5">
          <Field label="Section Title">
            <input value={c.title || ''} onChange={(e) => set('title', e.target.value)} placeholder="Trending Products" className={inputCls} />
          </Field>
          <Field label="Category Slug (optional)">
            <input value={c.category || ''} onChange={(e) => set('category', e.target.value)} className={`${inputCls} font-mono`} />
          </Field>
          <Field label="Limit">
            <input type="number" min={2} max={24} value={c.limit ?? 8} onChange={(e) => set('limit', Number(e.target.value))} className={inputCls} />
          </Field>
        </div>
      );

    case 'ADD_TO_CART':
      return (
        <div className="space-y-2.5">
          <Field label="Product Slug *">
            <input value={c.productSlug || ''} onChange={(e) => set('productSlug', e.target.value)} placeholder="e.g. rose-gold-pin" className={`${inputCls} font-mono`} />
          </Field>
          <Field label="Button Label">
            <input value={c.label || ''} onChange={(e) => set('label', e.target.value)} placeholder="Add to Cart" className={inputCls} />
          </Field>
        </div>
      );

    case 'PRODUCT_GALLERY':
      return (
        <Field label="Product Slug *">
          <input value={c.productSlug || ''} onChange={(e) => set('productSlug', e.target.value)} placeholder="e.g. rose-gold-pin" className={`${inputCls} font-mono`} />
        </Field>
      );

    case 'SEARCH_BAR':
      return (
        <Field label="Placeholder Text">
          <input value={c.placeholder || ''} onChange={(e) => set('placeholder', e.target.value)} placeholder="Search products, categories..." className={inputCls} />
        </Field>
      );

    case 'NAV_MENU':
      return (
        <Field label="Menu Location">
          <CustomSelect
            value={c.location || 'HEADER'}
            onChange={(v) => set('location', v)}
            options={[
              { value: 'HEADER', label: 'Main Header Menu' },
              { value: 'FOOTER_QUICK', label: 'Footer Quick Links' },
              { value: 'FOOTER_POLICY', label: 'Footer Policies' },
              { value: 'MOBILE', label: 'Mobile Drawer Menu' },
            ]}
          />
        </Field>
      );

    case 'REVIEWS_DISPLAY':
      return (
        <div className="grid grid-cols-2 gap-2">
          <Field label="Avg Rating">
            <input type="number" step="0.1" min={1} max={5} value={c.rating ?? 4.9} onChange={(e) => set('rating', Number(e.target.value))} className={inputCls} />
          </Field>
          <Field label="Total Reviews">
            <input type="number" min={0} value={c.totalReviews ?? 328} onChange={(e) => set('totalReviews', Number(e.target.value))} className={inputCls} />
          </Field>
        </div>
      );

    case 'ORDER_TRACKING':
      return (
        <Field label="Heading">
          <input value={c.title || ''} onChange={(e) => set('title', e.target.value)} placeholder="Track Your Order" className={inputCls} />
        </Field>
      );

    case 'BEFORE_AFTER':
      return (
        <div className="space-y-2.5">
          <Field label="Before Image URL">
            <input value={c.beforeImage || ''} onChange={(e) => set('beforeImage', e.target.value)} className={inputCls} />
          </Field>
          <Field label="After Image URL">
            <input value={c.afterImage || ''} onChange={(e) => set('afterImage', e.target.value)} className={inputCls} />
          </Field>
        </div>
      );

    case 'WHATSAPP_CHAT':
      return (
        <div className="space-y-2.5">
          <Field label="WhatsApp Number (8801...)">
            <input value={c.phone || ''} onChange={(e) => set('phone', e.target.value)} placeholder="8801700000000" className={`${inputCls} font-mono`} />
          </Field>
          <Field label="Button Label">
            <input value={c.label || ''} onChange={(e) => set('label', e.target.value)} placeholder="Chat on WhatsApp" className={inputCls} />
          </Field>
          <Field label="Pre-filled Message">
            <textarea rows={2} value={c.message || ''} onChange={(e) => set('message', e.target.value)} className={areaCls} />
          </Field>
        </div>
      );

    case 'OFF_CANVAS':
      return (
        <div className="space-y-2.5">
          <Field label="Trigger Button Label">
            <input value={c.buttonLabel || ''} onChange={(e) => set('buttonLabel', e.target.value)} placeholder="Open Quick Panel" className={inputCls} />
          </Field>
          <Field label="Drawer Title">
            <input value={c.title || ''} onChange={(e) => set('title', e.target.value)} placeholder="Quick Info Drawer" className={inputCls} />
          </Field>
          <Field label="Drawer Content">
            <textarea rows={4} value={c.body || ''} onChange={(e) => set('body', e.target.value)} className={areaCls} />
          </Field>
        </div>
      );

    case 'IMAGE_GALLERY':
      return (
        <Field label="Image URLs (one per line)">
          <textarea
            rows={5}
            value={(Array.isArray(c.images) ? c.images : []).join('\n')}
            onChange={(e) => set('images', e.target.value.split('\n').map((s) => s.trim()).filter(Boolean))}
            placeholder="https://..."
            className={`${areaCls} font-mono text-[11px]`}
          />
        </Field>
      );

    case 'TOC':
      return (
        <div className="space-y-2.5">
          <Field label="Heading">
            <input value={c.title || ''} onChange={(e) => set('title', e.target.value)} placeholder="Table of Contents" className={inputCls} />
          </Field>
          <Field label="Items (one per line)">
            <textarea
              rows={4}
              value={(Array.isArray(c.items) ? c.items : ['1. Overview', '2. Key Features', '3. Delivery & Returns', '4. FAQ']).join('\n')}
              onChange={(e) => set('items', e.target.value.split('\n').filter((l) => l.trim()))}
              className={areaCls}
            />
          </Field>
        </div>
      );

    case 'QUICK_ORDER':
      return (
        <div className="space-y-2.5">
          <Field label="Heading">
            <input value={c.title || ''} onChange={(e) => set('title', e.target.value)} placeholder="Quick Order Now" className={inputCls} />
          </Field>
          <Field label="Submit Button Label">
            <input value={c.buttonLabel || ''} onChange={(e) => set('buttonLabel', e.target.value)} placeholder="Confirm Cash on Delivery Order" className={inputCls} />
          </Field>
        </div>
      );

    case 'STICKY_MOBILE_BAR':
      return (
        <div className="space-y-2.5">
          <Field label="Small Label">
            <input value={c.label || ''} onChange={(e) => set('label', e.target.value)} placeholder="Special Offer" className={inputCls} />
          </Field>
          <Field label="Price Text">
            <input value={c.price || ''} onChange={(e) => set('price', e.target.value)} placeholder="৳1,290" className={inputCls} />
          </Field>
          <Field label="Button Label">
            <input value={c.buttonLabel || ''} onChange={(e) => set('buttonLabel', e.target.value)} placeholder="Order Now" className={inputCls} />
          </Field>
          <Field label="Button URL">
            <input value={c.url || ''} onChange={(e) => set('url', e.target.value)} placeholder="/shop" className={`${inputCls} font-mono`} />
          </Field>
        </div>
      );

    case 'CHARTS':
      return (
        <div className="space-y-2.5">
          <Field label="Chart Title">
            <input value={c.title || ''} onChange={(e) => set('title', e.target.value)} placeholder="Sales Growth" className={inputCls} />
          </Field>
          <Field label="Data (label:value per line)">
            <textarea
              rows={4}
              value={(Array.isArray(c.data) ? c.data : [{ label: 'Q1', value: 65 }, { label: 'Q2', value: 82 }, { label: 'Q3', value: 54 }, { label: 'Q4', value: 95 }])
                .map((d) => `${d.label}:${d.value}`)
                .join('\n')}
              onChange={(e) =>
                set(
                  'data',
                  e.target.value
                    .split('\n')
                    .map((line) => line.split(':'))
                    .filter(([l]) => l?.trim())
                    .map(([label, val]) => ({ label: label.trim(), value: Number(val) || 0 }))
                )
              }
              className={`${areaCls} font-mono`}
            />
          </Field>
        </div>
      );

    case 'COMPARISON_TABLE':
      return (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <Field label="Column A Title">
              <input value={c.colA || ''} onChange={(e) => set('colA', e.target.value)} placeholder="Premium Pack" className={inputCls} />
            </Field>
            <Field label="Column B Title">
              <input value={c.colB || ''} onChange={(e) => set('colB', e.target.value)} placeholder="Standard Pack" className={inputCls} />
            </Field>
          </div>
          <Field label="Rows (Feature|A|B per line)">
            <textarea
              rows={4}
              value={(Array.isArray(c.rows) ? c.rows : [{ feature: 'Delivery', a: '24 Hours', b: '48 Hours' }])
                .map((r) => `${r.feature}|${r.a}|${r.b}`)
                .join('\n')}
              onChange={(e) =>
                set(
                  'rows',
                  e.target.value
                    .split('\n')
                    .map((l) => l.split('|'))
                    .filter(([f]) => f?.trim())
                    .map(([feature, a, b]) => ({ feature: feature.trim(), a: (a || '').trim(), b: (b || '').trim() }))
                )
              }
              className={`${areaCls} font-mono text-[11px]`}
            />
          </Field>
        </div>
      );

    case 'HOTSPOT_IMAGE':
      return (
        <Field label="Background Image URL">
          <input value={c.image || ''} onChange={(e) => set('image', e.target.value)} placeholder="https://..." className={inputCls} />
        </Field>
      );

    case 'SIDEBAR':
      return (
        <div className="space-y-2.5">
          <Field label="Heading">
            <input value={c.title || ''} onChange={(e) => set('title', e.target.value)} placeholder="Quick Navigation" className={inputCls} />
          </Field>
          <Field label="Links (Label|/url per line)">
            <textarea
              rows={4}
              value={(Array.isArray(c.links) ? c.links : [{ label: 'All Products', url: '/shop' }])
                .map((l) => `${l.label}|${l.url}`)
                .join('\n')}
              onChange={(e) =>
                set(
                  'links',
                  e.target.value
                    .split('\n')
                    .map((l) => l.split('|'))
                    .filter(([lbl]) => lbl?.trim())
                    .map(([label, url]) => ({ label: label.trim(), url: (url || '/').trim() }))
                )
              }
              className={`${areaCls} font-mono text-[11px]`}
            />
          </Field>
        </div>
      );

    case 'BREADCRUMB':
      return (
        <Field label="Trail (Label|/url per line)">
          <textarea
            rows={4}
            value={(Array.isArray(c.items) ? c.items : [{ label: 'Home', url: '/' }, { label: 'Shop', url: '/shop' }])
              .map((l) => `${l.label}|${l.url || ''}`)
              .join('\n')}
            onChange={(e) =>
              set(
                'items',
                e.target.value
                  .split('\n')
                  .map((l) => l.split('|'))
                  .filter(([lbl]) => lbl?.trim())
                  .map(([label, url]) => ({ label: label.trim(), url: (url || '').trim() }))
              )
            }
            className={`${areaCls} font-mono text-[11px]`}
          />
        </Field>
      );

    case 'TESTIMONIAL_CAROUSEL':
      return (
        <Field label="Quotes (Quote|Author|Role per line)">
          <textarea
            rows={5}
            value={(Array.isArray(c.items) ? c.items : [{ quote: 'Loved it!', author: 'Farhana', role: 'Dhaka' }])
              .map((it) => `${it.quote}|${it.author}|${it.role}`)
              .join('\n')}
            onChange={(e) =>
              set(
                'items',
                e.target.value
                  .split('\n')
                  .map((l) => l.split('|'))
                  .filter(([q]) => q?.trim())
                  .map(([quote, author, role]) => ({
                    quote: quote.trim(),
                    author: (author || 'Customer').trim(),
                    role: (role || '').trim(),
                  }))
              )
            }
            className={`${areaCls} text-[11px]`}
          />
        </Field>
      );

    case 'TRUST_STRIP':
      return (
        <Field label="Badges (Title|Description per line)">
          <textarea
            rows={4}
            value={(Array.isArray(c.items) ? c.items : [])
              .map((it) => `${it.title}|${it.desc}`)
              .join('\n')}
            onChange={(e) =>
              set(
                'items',
                e.target.value
                  .split('\n')
                  .map((l) => l.split('|'))
                  .filter(([title]) => title?.trim())
                  .map(([title, desc]) => ({ title: title.trim(), desc: (desc || '').trim() }))
              )
            }
            className={`${areaCls} text-[11px]`}
          />
        </Field>
      );

    case 'CART_ICON':
    case 'LOGIN_BOX':
      return (
        <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600">
          This widget automatically reflects live storefront state. Customize its spacing and colors in the <strong>Style</strong> &amp; <strong>Advanced</strong> tabs.
        </p>
      );

    default: {
      const entries = Object.entries(c).filter(([, v]) => typeof v !== 'object' || v === null);
      if (!entries.length) {
        return (
          <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 text-[11px] text-slate-500">
            Configure this widget&rsquo;s appearance in the <strong>Style</strong> and <strong>Advanced</strong> tabs.
          </p>
        );
      }
      return (
        <div className="space-y-2.5">
          {entries.map(([key, val]) => (
            <Field key={key} label={key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase())}>
              <input
                value={String(val ?? '')}
                onChange={(e) => set(key, typeof val === 'number' ? Number(e.target.value) : e.target.value)}
                className={inputCls}
              />
            </Field>
          ))}
        </div>
      );
    }
  }
}
