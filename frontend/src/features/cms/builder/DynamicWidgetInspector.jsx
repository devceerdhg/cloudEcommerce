import { CustomSelect } from '../../../components/common/FormControls';
import {
  Field,
  IconPickerField,
  MediaUploadField,
  MultiMediaGalleryField,
  inspectorAreaCls,
  inspectorInputCls,
} from './InspectorControls';
import { CORE_INSPECTED_TYPES, CoreWidgetInspector } from './CoreWidgetInspector';
import { COLUMN_PRESETS, createId, createWidget } from './builderSchema';

export function DynamicWidgetInspector({
  widget,
  onPatch,
  onUploadImage,
  uploading,
  onOpenFunnelSetup,
}) {
  const c = widget?.content || {};
  const t = widget?.widgetType;
  const set = (field, value) => onPatch({ [field]: value });

  if (CORE_INSPECTED_TYPES.has(t)) {
    return (
      <CoreWidgetInspector
        widget={widget}
        onPatch={onPatch}
        onUploadImage={onUploadImage}
        uploading={uploading}
      />
    );
  }

  switch (t) {
    case 'CTA':
      return (
        <div className="space-y-2.5">
          <Field label="Design Layout">
            <CustomSelect
              value={c.skin || 'centered'}
              onChange={(v) => set('skin', v)}
              options={[
                { value: 'centered', label: 'Centered Editorial' },
                { value: 'split', label: 'Side-by-Side Split' },
                { value: 'framed', label: 'Framed Border Box' },
              ]}
            />
          </Field>
          <Field label="Eyebrow / Tag">
            <input value={c.eyebrow || ''} onChange={(e) => set('eyebrow', e.target.value)} placeholder="LIMITED EDITION" className={inspectorInputCls} />
          </Field>
          <Field label="Heading">
            <input value={c.title || ''} onChange={(e) => set('title', e.target.value)} placeholder="Upgrade Your Everyday Style" className={inspectorInputCls} />
          </Field>
          <Field label="Subtitle">
            <textarea rows={2} value={c.subtitle || ''} onChange={(e) => set('subtitle', e.target.value)} className={inspectorAreaCls} />
          </Field>
          <MediaUploadField
            label="Background Image (optional)"
            value={c.bgImage || ''}
            uploading={uploading}
            onUploadFile={onUploadImage}
            onChange={(val) => set('bgImage', val)}
          />
          <div className="grid grid-cols-2 gap-2">
            <Field label="Primary Label">
              <input value={c.primaryLabel || ''} onChange={(e) => set('primaryLabel', e.target.value)} placeholder="Shop Now" className={inspectorInputCls} />
            </Field>
            <Field label="Primary URL">
              <input value={c.primaryUrl || ''} onChange={(e) => set('primaryUrl', e.target.value)} placeholder="/shop" className={`${inspectorInputCls} font-mono`} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Secondary Label">
              <input value={c.secondaryLabel || ''} onChange={(e) => set('secondaryLabel', e.target.value)} placeholder="View Deals" className={inspectorInputCls} />
            </Field>
            <Field label="Secondary URL">
              <input value={c.secondaryUrl || ''} onChange={(e) => set('secondaryUrl', e.target.value)} placeholder="/campaigns" className={`${inspectorInputCls} font-mono`} />
            </Field>
          </div>
        </div>
      );

    case 'COUNTER':
      return (
        <div className="space-y-2.5">
          <Field label="Card Style">
            <CustomSelect
              value={c.skin || 'card'}
              onChange={(v) => set('skin', v)}
              options={[
                { value: 'card', label: 'White Editorial Card' },
                { value: 'blush', label: 'Rose Blush Card' },
                { value: 'dark', label: 'Espresso Dark Card' },
              ]}
            />
          </Field>
          <IconPickerField label="Optional Icon" value={c.icon || 'Sparkles'} onChange={(v) => set('icon', v)} />
          <Field label="Target Number">
            <input type="number" value={c.target ?? 12500} onChange={(e) => set('target', Number(e.target.value))} className={inspectorInputCls} />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Prefix">
              <input value={c.prefix || ''} onChange={(e) => set('prefix', e.target.value)} placeholder="৳" className={inspectorInputCls} />
            </Field>
            <Field label="Suffix">
              <input value={c.suffix ?? '+'} onChange={(e) => set('suffix', e.target.value)} placeholder="+" className={inspectorInputCls} />
            </Field>
          </div>
          <Field label="Title Label">
            <input value={c.label || ''} onChange={(e) => set('label', e.target.value)} placeholder="Happy Customers" className={inspectorInputCls} />
          </Field>
          <Field label="Subtitle (optional)">
            <input value={c.subtitle || ''} onChange={(e) => set('subtitle', e.target.value)} placeholder="Across 64 districts" className={inspectorInputCls} />
          </Field>
        </div>
      );

    case 'PROGRESS_BAR':
      return (
        <div className="space-y-2.5">
          <Field label="Label">
            <input value={c.label || ''} onChange={(e) => set('label', e.target.value)} placeholder="Limited Stock Claimed" className={inspectorInputCls} />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Percent (0–100)">
              <input type="number" min={0} max={100} value={c.percent ?? 78} onChange={(e) => set('percent', Number(e.target.value))} className={inspectorInputCls} />
            </Field>
            <Field label="Bar Height (px)">
              <input type="number" min={4} max={28} value={c.barHeight ?? 12} onChange={(e) => set('barHeight', Number(e.target.value))} className={inspectorInputCls} />
            </Field>
          </div>
          <Field label="Note (optional)">
            <input value={c.note || ''} onChange={(e) => set('note', e.target.value)} placeholder="Hurry, almost sold out!" className={inspectorInputCls} />
          </Field>
        </div>
      );

    case 'ANIMATED_HEADLINE':
      return (
        <div className="space-y-2.5">
          <Field label="Highlight Style">
            <CustomSelect
              value={c.skin || 'underline'}
              onChange={(v) => set('skin', v)}
              options={[
                { value: 'underline', label: 'Rose Underline' },
                { value: 'pill', label: 'Blush Pill Badge' },
                { value: 'gradient', label: 'Rosewood Gradient Text' },
              ]}
            />
          </Field>
          <Field label="Prefix Text">
            <input value={c.prefix || ''} onChange={(e) => set('prefix', e.target.value)} placeholder="Jewelry That Feels" className={inspectorInputCls} />
          </Field>
          <Field label="Rotating Words (one per line)">
            <textarea
              rows={3}
              value={(Array.isArray(c.words) ? c.words : ['Timeless', 'Elegant', 'Handcrafted']).join('\n')}
              onChange={(e) => set('words', e.target.value.split('\n').filter((w) => w.trim()))}
              className={inspectorAreaCls}
            />
          </Field>
          <Field label="Suffix Text">
            <input value={c.suffix || ''} onChange={(e) => set('suffix', e.target.value)} className={inspectorInputCls} />
          </Field>
        </div>
      );

    case 'ICON':
      return (
        <div className="space-y-2.5">
          <IconPickerField value={c.icon || 'Sparkles'} onChange={(v) => set('icon', v)} />
          <Field label="Frame Shape">
            <CustomSelect
              value={c.skin || 'rounded'}
              onChange={(v) => set('skin', v)}
              options={[
                { value: 'rounded', label: 'Rounded Square' },
                { value: 'circle', label: 'Circle Badge' },
                { value: 'outline', label: 'Outlined Ring' },
                { value: 'plain', label: 'Bare Icon Only' },
              ]}
            />
          </Field>
          <Field label="Icon Size (px)">
            <input type="number" min={16} max={96} value={c.size ?? 36} onChange={(e) => set('size', Number(e.target.value))} className={inspectorInputCls} />
          </Field>
          <Field label="Caption (optional)">
            <input value={c.caption || ''} onChange={(e) => set('caption', e.target.value)} className={inspectorInputCls} />
          </Field>
          <Field label="Link URL (optional)">
            <input value={c.link || ''} onChange={(e) => set('link', e.target.value)} placeholder="/shop" className={`${inspectorInputCls} font-mono`} />
          </Field>
        </div>
      );

    case 'ICON_LIST':
      return (
        <div className="space-y-2.5">
          <IconPickerField label="Bullet Icon" value={c.icon || 'Check'} onChange={(v) => set('icon', v)} />
          <Field label="Layout Style">
            <CustomSelect
              value={c.skin || 'classic'}
              onChange={(v) => set('skin', v)}
              options={[
                { value: 'classic', label: 'Clean Vertical List' },
                { value: 'cards', label: '2-Column Feature Cards' },
                { value: 'divided', label: 'Divided Border Box' },
              ]}
            />
          </Field>
          <Field label="List Items (one per line)">
            <textarea
              rows={5}
              value={(Array.isArray(c.items)
                ? c.items.map((i) => (typeof i === 'string' ? i : i.text))
                : [
                    '100% authentic curated products',
                    'Inside Dhaka 24–48 hours delivery',
                    'Cash on Delivery nationwide',
                    '7-day hassle-free exchange',
                  ]
              ).join('\n')}
              onChange={(e) => set('items', e.target.value.split('\n').filter((l) => l.trim()))}
              className={inspectorAreaCls}
            />
          </Field>
        </div>
      );

    case 'COUPON_BOX':
      return (
        <div className="space-y-2.5">
          <Field label="Ticket Design">
            <CustomSelect
              value={c.skin || 'dashed'}
              onChange={(v) => set('skin', v)}
              options={[
                { value: 'dashed', label: 'Rose Dashed Ticket' },
                { value: 'dark', label: 'Espresso VIP Ticket' },
              ]}
            />
          </Field>
          <Field label="Small Label">
            <input value={c.label || ''} onChange={(e) => set('label', e.target.value)} placeholder="Exclusive Voucher" className={inspectorInputCls} />
          </Field>
          <Field label="Headline">
            <input value={c.title || ''} onChange={(e) => set('title', e.target.value)} placeholder="Get 10% Off Your First Order" className={inspectorInputCls} />
          </Field>
          <Field label="Coupon Code">
            <input value={c.code || ''} onChange={(e) => set('code', e.target.value.toUpperCase())} placeholder="WELCOME10" className={`${inspectorInputCls} font-mono font-bold`} />
          </Field>
          <Field label="Expiry / Terms Note">
            <input value={c.expiry || ''} onChange={(e) => set('expiry', e.target.value)} placeholder="Valid on orders above ৳1,500" className={inspectorInputCls} />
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
                { value: 'INFO', label: 'Rose Blush Info' },
                { value: 'DARK', label: 'Espresso Announcement' },
                { value: 'SUCCESS', label: 'Emerald Success' },
                { value: 'WARNING', label: 'Amber Notice' },
              ]}
            />
          </Field>
          <Field label="Title">
            <input value={c.title || ''} onChange={(e) => set('title', e.target.value)} placeholder="Festive Dispatch Notice" className={inspectorInputCls} />
          </Field>
          <Field label="Message">
            <textarea rows={3} value={c.message || ''} onChange={(e) => set('message', e.target.value)} className={inspectorAreaCls} />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Action Label">
              <input value={c.actionLabel || ''} onChange={(e) => set('actionLabel', e.target.value)} placeholder="Shop Now" className={inspectorInputCls} />
            </Field>
            <Field label="Action URL">
              <input value={c.actionUrl || ''} onChange={(e) => set('actionUrl', e.target.value)} placeholder="/shop" className={`${inspectorInputCls} font-mono`} />
            </Field>
          </div>
        </div>
      );

    case 'MAP':
      return (
        <div className="space-y-2.5">
          <Field label="Address / Place">
            <input value={c.address || ''} onChange={(e) => set('address', e.target.value)} placeholder="Banani, Dhaka, Bangladesh" className={inspectorInputCls} />
          </Field>
          <Field label="Map Height (px)">
            <input type="number" min={180} max={640} value={c.height ?? 300} onChange={(e) => set('height', Number(e.target.value))} className={inspectorInputCls} />
          </Field>
          <Field label="Custom Embed URL (optional)">
            <input value={c.embedUrl || ''} onChange={(e) => set('embedUrl', e.target.value)} placeholder="https://maps.google.com/..." className={`${inspectorInputCls} font-mono`} />
          </Field>
        </div>
      );

    case 'HTML':
      return (
        <Field label="Custom HTML / Embed Code">
          <textarea rows={8} value={c.html || ''} onChange={(e) => set('html', e.target.value)} placeholder="<div>Your HTML here</div>" className={`${inspectorAreaCls} font-mono text-[11px]`} />
        </Field>
      );

    case 'FACEBOOK_EMBED':
      return (
        <Field label="Facebook Page URL">
          <input value={c.pageUrl || ''} onChange={(e) => set('pageUrl', e.target.value)} placeholder="https://www.facebook.com/yourpage" className={inspectorInputCls} />
        </Field>
      );

    case 'SOCIAL_ICONS': {
      const links = c.links || {};
      const setLink = (k, v) => set('links', { ...links, [k]: v });
      return (
        <div className="space-y-2">
          <Field label="Button Style">
            <CustomSelect
              value={c.skin || 'circle'}
              onChange={(v) => set('skin', v)}
              options={[
                { value: 'circle', label: 'Clean White Circles' },
                { value: 'dark', label: 'Espresso Circles' },
                { value: 'pills', label: 'Labeled Pills' },
              ]}
            />
          </Field>
          {['facebook', 'instagram', 'youtube', 'whatsapp', 'email'].map((k) => (
            <Field key={k} label={k.charAt(0).toUpperCase() + k.slice(1)}>
              <input value={links[k] || ''} onChange={(e) => setLink(k, e.target.value)} placeholder={`https://${k}.com/...`} className={inspectorInputCls} />
            </Field>
          ))}
        </div>
      );
    }

    case 'SHARE_BUTTONS':
      return (
        <Field label="Label">
          <input value={c.label || ''} onChange={(e) => set('label', e.target.value)} placeholder="Share:" className={inspectorInputCls} />
        </Field>
      );

    case 'POSTS_GRID':
      return (
        <div className="space-y-2.5">
          <Field label="Section Title">
            <input value={c.title || ''} onChange={(e) => set('title', e.target.value)} placeholder="Editorial Journal" className={inspectorInputCls} />
          </Field>
          <Field label="Posts Limit">
            <input type="number" min={1} max={12} value={c.limit ?? 3} onChange={(e) => set('limit', Number(e.target.value))} className={inspectorInputCls} />
          </Field>
        </div>
      );

    case 'PRODUCT_CAROUSEL':
      return (
        <div className="space-y-2.5">
          <Field label="Section Title">
            <input value={c.title || ''} onChange={(e) => set('title', e.target.value)} placeholder="Trending Right Now" className={inspectorInputCls} />
          </Field>
          <Field label="Category Slug (optional)">
            <input value={c.category || ''} onChange={(e) => set('category', e.target.value)} className={`${inspectorInputCls} font-mono`} />
          </Field>
          <Field label="Limit">
            <input type="number" min={2} max={24} value={c.limit ?? 8} onChange={(e) => set('limit', Number(e.target.value))} className={inspectorInputCls} />
          </Field>
        </div>
      );

    case 'ADD_TO_CART':
      return (
        <div className="space-y-2.5">
          <Field label="Product Slug *">
            <input value={c.productSlug || ''} onChange={(e) => set('productSlug', e.target.value)} placeholder="e.g. rose-gold-pin" className={`${inspectorInputCls} font-mono`} />
          </Field>
          <Field label="Button Label">
            <input value={c.label || ''} onChange={(e) => set('label', e.target.value)} placeholder="Add to Cart" className={inspectorInputCls} />
          </Field>
        </div>
      );

    case 'PRODUCT_GALLERY':
      return (
        <Field label="Product Slug *">
          <input value={c.productSlug || ''} onChange={(e) => set('productSlug', e.target.value)} placeholder="e.g. rose-gold-pin" className={`${inspectorInputCls} font-mono`} />
        </Field>
      );

    case 'SITE_LOGO':
      return (
        <div className="space-y-2.5">
          <Field label="Brand Subtitle">
            <input value={c.subtitle ?? ''} onChange={(e) => set('subtitle', e.target.value)} placeholder="Fresh Organic Market" className={inspectorInputCls} />
          </Field>
          <Field label={`Logo Height (${Number(c.logoHeight) || 36}px)`}>
            <input type="range" min={24} max={64} step={2} value={Number(c.logoHeight) || 36} onChange={(e) => set('logoHeight', Number(e.target.value))} className="w-full accent-indigo-600" />
          </Field>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input type="checkbox" checked={c.showStoreName !== false} onChange={(e) => set('showStoreName', e.target.checked)} />
            <span>Show Store Name Next to Logo</span>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Name Color">
              <input value={c.nameColor || '#5F9C3F'} onChange={(e) => set('nameColor', e.target.value)} className={`${inspectorInputCls} font-mono`} />
            </Field>
            <Field label="Subtitle Color">
              <input value={c.subtitleColor || '#4E6542'} onChange={(e) => set('subtitleColor', e.target.value)} className={`${inspectorInputCls} font-mono`} />
            </Field>
          </div>
        </div>
      );

    case 'SEARCH_BAR':
      return (
        <div className="space-y-2.5">
          <Field label="Placeholder Text">
            <input value={c.placeholder || ''} onChange={(e) => set('placeholder', e.target.value)} placeholder="Search products, categories..." className={inspectorInputCls} />
          </Field>
          <Field label="Button Label">
            <input value={c.buttonLabel || 'Search'} onChange={(e) => set('buttonLabel', e.target.value)} className={inspectorInputCls} />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Border Color">
              <input value={c.borderColor || '#7BB662'} onChange={(e) => set('borderColor', e.target.value)} className={`${inspectorInputCls} font-mono`} />
            </Field>
            <Field label="BG Color">
              <input value={c.bgColor || '#FAFBF2'} onChange={(e) => set('bgColor', e.target.value)} className={`${inspectorInputCls} font-mono`} />
            </Field>
            <Field label="Button BG">
              <input value={c.buttonBg || '#F5BD1E'} onChange={(e) => set('buttonBg', e.target.value)} className={`${inspectorInputCls} font-mono`} />
            </Field>
            <Field label="Button Text">
              <input value={c.buttonColor || '#1F3314'} onChange={(e) => set('buttonColor', e.target.value)} className={`${inspectorInputCls} font-mono`} />
            </Field>
          </div>
        </div>
      );

    case 'NAV_MENU':
      return (
        <div className="space-y-2.5">
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input type="checkbox" checked={Boolean(c.showCategories)} onChange={(e) => set('showCategories', e.target.checked)} />
            <span>Load Live Store Categories</span>
          </label>
          {c.showCategories ? (
            <div className="grid grid-cols-2 gap-2">
              <Field label="All Items Label">
                <input value={c.allItemsLabel ?? 'All Fresh Items'} onChange={(e) => set('allItemsLabel', e.target.value)} className={inspectorInputCls} />
              </Field>
              <Field label="Max Categories">
                <input type="number" min={1} max={15} value={Number(c.limit) || 7} onChange={(e) => set('limit', Number(e.target.value))} className={inspectorInputCls} />
              </Field>
            </div>
          ) : (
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
          )}
          <div className="grid grid-cols-2 gap-2">
            <Field label="Right CTA Label">
              <input value={c.ctaLabel || ''} onChange={(e) => set('ctaLabel', e.target.value)} placeholder="Honey Deals" className={inspectorInputCls} />
            </Field>
            <Field label="Right CTA URL">
              <input value={c.ctaUrl || ''} onChange={(e) => set('ctaUrl', e.target.value)} placeholder="/campaigns" className={inspectorInputCls} />
            </Field>
            <Field label="CTA BG">
              <input value={c.ctaBg || '#F5BD1E'} onChange={(e) => set('ctaBg', e.target.value)} className={`${inspectorInputCls} font-mono`} />
            </Field>
            <Field label="CTA Text">
              <input value={c.ctaColor || '#1F3314'} onChange={(e) => set('ctaColor', e.target.value)} className={`${inspectorInputCls} font-mono`} />
            </Field>
          </div>
        </div>
      );

    case 'REVIEWS_DISPLAY':
      return (
        <div className="grid grid-cols-2 gap-2">
          <Field label="Avg Rating">
            <input type="number" step="0.1" min={1} max={5} value={c.rating ?? 4.9} onChange={(e) => set('rating', Number(e.target.value))} className={inspectorInputCls} />
          </Field>
          <Field label="Total Reviews">
            <input type="number" min={0} value={c.totalReviews ?? 328} onChange={(e) => set('totalReviews', Number(e.target.value))} className={inspectorInputCls} />
          </Field>
        </div>
      );

    case 'ORDER_TRACKING':
      return (
        <Field label="Heading">
          <input value={c.title || ''} onChange={(e) => set('title', e.target.value)} placeholder="Track Your Order" className={inspectorInputCls} />
        </Field>
      );

    case 'BEFORE_AFTER':
      return (
        <div className="space-y-2.5">
          <MediaUploadField
            label="Before Image"
            value={c.beforeImage || ''}
            uploading={uploading}
            onUploadFile={onUploadImage}
            onChange={(val) => set('beforeImage', val)}
          />
          <MediaUploadField
            label="After Image"
            value={c.afterImage || ''}
            uploading={uploading}
            onUploadFile={onUploadImage}
            onChange={(val) => set('afterImage', val)}
          />
          <div className="grid grid-cols-2 gap-2">
            <Field label="Before Label">
              <input value={c.beforeLabel || 'Before'} onChange={(e) => set('beforeLabel', e.target.value)} className={inspectorInputCls} />
            </Field>
            <Field label="After Label">
              <input value={c.afterLabel || 'After'} onChange={(e) => set('afterLabel', e.target.value)} className={inspectorInputCls} />
            </Field>
          </div>
          <Field label="Aspect Ratio">
            <CustomSelect
              value={c.aspectRatio || '16/10'}
              onChange={(v) => set('aspectRatio', v)}
              options={[
                { value: '16/10', label: 'Wide (16:10)' },
                { value: '4/3', label: 'Classic (4:3)' },
                { value: '1/1', label: 'Square (1:1)' },
              ]}
            />
          </Field>
        </div>
      );

    case 'WHATSAPP_CHAT':
      return (
        <div className="space-y-2.5">
          <Field label="WhatsApp Number (8801...)">
            <input value={c.phone || ''} onChange={(e) => set('phone', e.target.value)} placeholder="8801700000000" className={`${inspectorInputCls} font-mono`} />
          </Field>
          <Field label="Button Label">
            <input value={c.label || ''} onChange={(e) => set('label', e.target.value)} placeholder="Chat on WhatsApp" className={inspectorInputCls} />
          </Field>
          <Field label="Pre-filled Message">
            <textarea rows={2} value={c.message || ''} onChange={(e) => set('message', e.target.value)} className={inspectorAreaCls} />
          </Field>
        </div>
      );

    case 'OFF_CANVAS':
      return (
        <div className="space-y-2.5">
          <Field label="Trigger Button Label">
            <input value={c.buttonLabel || ''} onChange={(e) => set('buttonLabel', e.target.value)} placeholder="Open Size & Care Guide" className={inspectorInputCls} />
          </Field>
          <Field label="Drawer Title">
            <input value={c.title || ''} onChange={(e) => set('title', e.target.value)} placeholder="Quick Info Drawer" className={inspectorInputCls} />
          </Field>
          <Field label="Drawer Content">
            <textarea rows={4} value={c.body || ''} onChange={(e) => set('body', e.target.value)} className={inspectorAreaCls} />
          </Field>
        </div>
      );

    case 'IMAGE_GALLERY': {
      const imgs = Array.isArray(c.images) ? c.images : [];
      const clickAction = c.clickAction || 'lightbox';
      const linkMap =
        c.imageLinks && typeof c.imageLinks === 'object' && !Array.isArray(c.imageLinks)
          ? c.imageLinks
          : {};
      const getLinkVal = (url, idx) =>
        linkMap[url] ?? (Array.isArray(c.imageLinks) ? c.imageLinks[idx] : '') ?? '';
      return (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <Field label="Columns">
              <CustomSelect
                value={String(c.columns || 4)}
                onChange={(v) => set('columns', Number(v))}
                options={[
                  { value: '2', label: '2 Columns' },
                  { value: '3', label: '3 Columns' },
                  { value: '4', label: '4 Columns' },
                ]}
              />
            </Field>
            <Field label="Aspect Ratio">
              <CustomSelect
                value={c.aspectRatio || '1/1'}
                onChange={(v) => set('aspectRatio', v)}
                options={[
                  { value: '1/1', label: '1:1 Square' },
                  { value: '4/5', label: '4:5 Portrait' },
                  { value: '16/9', label: '16:9 Landscape' },
                ]}
              />
            </Field>
          </div>
          <Field label="Click Action">
            <CustomSelect
              value={clickAction}
              onChange={(v) => set('clickAction', v)}
              options={[
                { value: 'lightbox', label: 'Lightbox (Zoom)' },
                { value: 'link', label: 'Link (Open URL)' },
              ]}
            />
          </Field>
          <MultiMediaGalleryField
            label="Gallery Images"
            images={imgs}
            onChange={(next) => set('images', next)}
          />
          {clickAction === 'link' && (
            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
              <Field label="Open Links In">
                <CustomSelect
                  value={c.openLinksInNewTab ? 'new' : 'same'}
                  onChange={(v) => set('openLinksInNewTab', v === 'new')}
                  options={[
                    { value: 'same', label: 'Same Tab' },
                    { value: 'new', label: 'New Tab' },
                  ]}
                />
              </Field>
              {imgs.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-slate-600">Image Links</p>
                  {imgs.map((url, idx) => (
                    <div key={`${idx}-${url}`} className="flex items-center gap-2">
                      <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-white">
                        <img
                          src={url}
                          alt={`Gallery ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute bottom-0 right-0 rounded-tl bg-slate-900/75 px-1 text-[8px] font-bold text-white">
                          #{idx + 1}
                        </span>
                      </div>
                      <input
                        type="text"
                        value={getLinkVal(url, idx)}
                        onChange={(e) =>
                          set('imageLinks', {
                            ...linkMap,
                            [url]: e.target.value,
                          })
                        }
                        placeholder="https://... or /product/..."
                        className={inspectorInputCls}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      );
    }

    case 'TOC':
      return (
        <div className="space-y-2.5">
          <Field label="Heading">
            <input value={c.title || ''} onChange={(e) => set('title', e.target.value)} placeholder="Table of Contents" className={inspectorInputCls} />
          </Field>
          <Field label="Items (one per line)">
            <textarea
              rows={4}
              value={(Array.isArray(c.items) ? c.items : ['1. Overview', '2. Key Features', '3. Delivery & Returns', '4. FAQ']).join('\n')}
              onChange={(e) => set('items', e.target.value.split('\n').filter((l) => l.trim()))}
              className={inspectorAreaCls}
            />
          </Field>
        </div>
      );

    case 'QUICK_ORDER':
      return (
        <div className="space-y-2.5">
          <Field label="Eyebrow Badge">
            <input value={c.eyebrow || ''} onChange={(e) => set('eyebrow', e.target.value)} placeholder="Cash on Delivery" className={inspectorInputCls} />
          </Field>
          <Field label="Heading">
            <input value={c.title || ''} onChange={(e) => set('title', e.target.value)} placeholder="Quick Order Now" className={inspectorInputCls} />
          </Field>
          <Field label="Price Pill (optional)">
            <input value={c.priceTag || ''} onChange={(e) => set('priceTag', e.target.value)} placeholder="৳1,490 • Free Delivery" className={inspectorInputCls} />
          </Field>
          <Field label="Offer Summary Note (optional)">
            <input value={c.offerSummary || ''} onChange={(e) => set('offerSummary', e.target.value)} placeholder="Includes gift box + 7-day replacement" className={inspectorInputCls} />
          </Field>
          <Field label="Submit Button Label">
            <input value={c.buttonLabel || ''} onChange={(e) => set('buttonLabel', e.target.value)} placeholder="Confirm Cash on Delivery Order" className={inspectorInputCls} />
          </Field>
        </div>
      );

    case 'STICKY_MOBILE_BAR':
      return (
        <div className="space-y-2.5">
          <Field label="Small Label">
            <input value={c.label || ''} onChange={(e) => set('label', e.target.value)} placeholder="Special Offer" className={inspectorInputCls} />
          </Field>
          <Field label="Price Text">
            <input value={c.price || ''} onChange={(e) => set('price', e.target.value)} placeholder="৳1,290" className={inspectorInputCls} />
          </Field>
          <Field label="Button Label">
            <input value={c.buttonLabel || ''} onChange={(e) => set('buttonLabel', e.target.value)} placeholder="Order Now" className={inspectorInputCls} />
          </Field>
          <Field label="Button URL">
            <input value={c.url || ''} onChange={(e) => set('url', e.target.value)} placeholder="/shop" className={`${inspectorInputCls} font-mono`} />
          </Field>
        </div>
      );

    case 'CHARTS':
      return (
        <div className="space-y-2.5">
          <Field label="Chart Title">
            <input value={c.title || ''} onChange={(e) => set('title', e.target.value)} placeholder="Customer Satisfaction" className={inspectorInputCls} />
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
              className={`${inspectorAreaCls} font-mono`}
            />
          </Field>
        </div>
      );

    case 'COMPARISON_TABLE':
      return (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <Field label="Highlighted Col A">
              <input value={c.colA || ''} onChange={(e) => set('colA', e.target.value)} placeholder="Signature Edition" className={inspectorInputCls} />
            </Field>
            <Field label="Standard Col B">
              <input value={c.colB || ''} onChange={(e) => set('colB', e.target.value)} placeholder="Standard" className={inspectorInputCls} />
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
              className={`${inspectorAreaCls} font-mono text-[11px]`}
            />
          </Field>
        </div>
      );

    case 'HOTSPOT_IMAGE': {
      const pins = Array.isArray(c.pins) && c.pins.length
        ? c.pins
        : [
            { x: 35, y: 42, title: 'Rose Gold Pin', price: '৳490', url: '/shop' },
            { x: 64, y: 60, title: 'Pearl Earrings', price: '৳890', url: '/shop' },
          ];
      const updatePin = (idx, key, val) => {
        const next = pins.map((p, i) => (i === idx ? { ...p, [key]: val } : p));
        set('pins', next);
      };
      return (
        <div className="space-y-2.5">
          <MediaUploadField
            label="Lookbook Image"
            value={c.image || ''}
            uploading={uploading}
            onUploadFile={onUploadImage}
            onChange={(val) => set('image', val)}
          />
          <div className="space-y-2">
            <p className="text-[11px] font-bold text-slate-700">Interactive Pins</p>
            {pins.map((pin, idx) => (
              <div key={idx} className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2">
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    value={pin.title || ''}
                    placeholder="Product Name"
                    onChange={(e) => updatePin(idx, 'title', e.target.value)}
                    className={inspectorInputCls}
                  />
                  <input
                    value={pin.price || ''}
                    placeholder="৳490"
                    onChange={(e) => updatePin(idx, 'price', e.target.value)}
                    className={inspectorInputCls}
                  />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="number"
                    min={5}
                    max={95}
                    value={pin.x ?? 50}
                    onChange={(e) => updatePin(idx, 'x', Number(e.target.value))}
                    placeholder="X %"
                    className={inspectorInputCls}
                  />
                  <input
                    type="number"
                    min={5}
                    max={95}
                    value={pin.y ?? 50}
                    onChange={(e) => updatePin(idx, 'y', Number(e.target.value))}
                    placeholder="Y %"
                    className={inspectorInputCls}
                  />
                </div>
                <input
                  value={pin.url || ''}
                  placeholder="/product/slug"
                  onChange={(e) => updatePin(idx, 'url', e.target.value)}
                  className={`${inspectorInputCls} font-mono`}
                />
                <button
                  type="button"
                  onClick={() => set('pins', pins.filter((_, i) => i !== idx))}
                  className="text-[10px] font-semibold text-rose-600 hover:underline"
                >
                  Remove Pin
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                set('pins', [...pins, { x: 50, y: 50, title: 'New Item', price: '৳990', url: '/shop' }])
              }
              className="w-full rounded-lg border border-dashed border-slate-300 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-[#C25972]"
            >
              + Add Hotspot Pin
            </button>
          </div>
        </div>
      );
    }

    case 'SIDEBAR':
      return (
        <div className="space-y-2.5">
          <Field label="Heading">
            <input value={c.title || ''} onChange={(e) => set('title', e.target.value)} placeholder="Quick Navigation" className={inspectorInputCls} />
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
              className={`${inspectorAreaCls} font-mono text-[11px]`}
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
            className={`${inspectorAreaCls} font-mono text-[11px]`}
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
            className={`${inspectorAreaCls} text-[11px]`}
          />
        </Field>
      );

    case 'TRUST_STRIP':
      return (
        <div className="space-y-2.5">
          <Field label="Visual Layout">
            <CustomSelect
              value={c.skin || 'bar'}
              onChange={(v) => set('skin', v)}
              options={[
                { value: 'bar', label: 'Unified White Bar' },
                { value: 'tiles', label: '4 Individual Tiles' },
                { value: 'dark', label: 'Espresso Luxe Strip' },
              ]}
            />
          </Field>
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
              className={`${inspectorAreaCls} text-[11px]`}
            />
          </Field>
        </div>
      );

    case 'FUNNEL_CHECKOUT':
      return (
        <div className="space-y-2.5">
          <div className="space-y-2 rounded-xl border border-[#E8CBD3] bg-[#F9EEF1] p-2.5 text-[11px] text-[#1F171A]">
            <p>
              <strong>Funnel-only widget.</strong> Automatically connects to this funnel&rsquo;s Packages, Order Bumps, Shipping Fees &amp; Payment settings.
            </p>
            {onOpenFunnelSetup && (
              <button
                type="button"
                onClick={onOpenFunnelSetup}
                className="w-full rounded-lg bg-[#1F171A] px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-[#C25972]"
              >
                Manage Packages, Bumps &amp; Shipping
              </button>
            )}
          </div>
          <Field label="Checkout Layout">
            <CustomSelect
              value={c.layoutVariant || 'clean-two-column'}
              onChange={(v) => set('layoutVariant', v)}
              options={[
                { value: 'clean-two-column', label: 'Two Column (Classic)' },
                { value: 'cartflows-vsl-longform', label: 'Single Column (VSL)' },
                { value: 'bento-modular', label: 'Bento Modular' },
                { value: 'obsidian-cyber-tech', label: 'Obsidian Dark Vault' },
              ]}
            />
          </Field>
          <Field label="Button Shape">
            <CustomSelect
              value={c.buttonRadius || 'rounded'}
              onChange={(v) => set('buttonRadius', v)}
              options={[
                { value: 'rounded', label: 'Modern Rounded' },
                { value: 'pill', label: 'Smooth Pill' },
                { value: 'sharp', label: 'Sharp Editorial' },
              ]}
            />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Primary Button">
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={c.primaryColor || '#1F171A'}
                  onChange={(e) => set('primaryColor', e.target.value)}
                  className="h-8 w-8 cursor-pointer rounded border border-slate-200"
                />
                <input
                  value={c.primaryColor || ''}
                  onChange={(e) => set('primaryColor', e.target.value)}
                  placeholder="Auto"
                  className={`${inspectorInputCls} font-mono text-[10px]`}
                />
              </div>
            </Field>
            <Field label="Accent Badge">
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={c.accentColor || '#C25972'}
                  onChange={(e) => set('accentColor', e.target.value)}
                  className="h-8 w-8 cursor-pointer rounded border border-slate-200"
                />
                <input
                  value={c.accentColor || ''}
                  onChange={(e) => set('accentColor', e.target.value)}
                  placeholder="Auto"
                  className={`${inspectorInputCls} font-mono text-[10px]`}
                />
              </div>
            </Field>
          </div>
          <Field label="Heading Override">
            <input value={c.heading || ''} onChange={(e) => set('heading', e.target.value)} placeholder="Complete Your Order" className={inspectorInputCls} />
          </Field>
          <Field label="Subheading Override">
            <textarea rows={2} value={c.subheading || ''} onChange={(e) => set('subheading', e.target.value)} className={inspectorAreaCls} />
          </Field>
          <Field label="Button Text Override">
            <input value={c.ctaText || ''} onChange={(e) => set('ctaText', e.target.value)} placeholder="Confirm Order Now" className={inspectorInputCls} />
          </Field>
          <Field label="Guarantee Line">
            <input value={c.guaranteeText || ''} onChange={(e) => set('guaranteeText', e.target.value)} className={inspectorInputCls} />
          </Field>
        </div>
      );

    case 'INNER_ROW': {
      const innerCols = Array.isArray(c.columns) ? c.columns : [];
      const applyInnerPreset = (presetId) => {
        const preset = COLUMN_PRESETS.find((p) => p.id === presetId) || COLUMN_PRESETS[1];
        const nextCols = preset.widths.map((w, idx) => ({
          id: innerCols[idx]?.id || createId('icol'),
          widthPct: w,
          widgets: innerCols[idx]?.widgets || [],
        }));
        onPatch({ columnsLayout: preset.id, columns: nextCols });
      };
      const addChildWidget = (colIdx, wType) => {
        const nextCols = innerCols.map((colObj, idx) =>
          idx === colIdx
            ? { ...colObj, widgets: [...(colObj.widgets || []), createWidget(wType)] }
            : colObj
        );
        onPatch({ columns: nextCols });
      };
      const removeChildWidget = (colIdx, wId) => {
        const nextCols = innerCols.map((colObj, idx) =>
          idx === colIdx
            ? { ...colObj, widgets: (colObj.widgets || []).filter((w) => w.id !== wId) }
            : colObj
        );
        onPatch({ columns: nextCols });
      };
      return (
        <div className="space-y-3">
          <Field label="Columns Layout">
            <CustomSelect
              value={c.columnsLayout || '50-50'}
              onChange={applyInnerPreset}
              options={COLUMN_PRESETS.map((p) => ({ value: p.id, label: p.label }))}
            />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Gap">
              <input value={c.gap || '24px'} onChange={(e) => set('gap', e.target.value)} className={inspectorInputCls} />
            </Field>
            <Field label="Max Width">
              <input value={c.maxWidth || '100%'} onChange={(e) => set('maxWidth', e.target.value)} className={inspectorInputCls} />
            </Field>
          </div>
          <Field label="Vertical Align">
            <CustomSelect
              value={c.verticalAlign || 'center'}
              onChange={(v) => set('verticalAlign', v)}
              options={[
                { value: 'flex-start', label: 'Top' },
                { value: 'center', label: 'Center' },
                { value: 'flex-end', label: 'Bottom' },
                { value: 'stretch', label: 'Stretch' },
              ]}
            />
          </Field>
          <div className="space-y-2 border-t border-slate-200 pt-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Inner Columns ({innerCols.length})
            </p>
            {innerCols.map((colObj, idx) => (
              <div key={colObj.id || idx} className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-2">
                <div className="flex items-center justify-between text-[10px] font-bold text-slate-600">
                  <span>Col {idx + 1} ({Math.round(colObj.widthPct || 0)}%)</span>
                  <div className="flex flex-wrap gap-1">
                    {['HEADING', 'RICH_TEXT', 'IMAGE', 'BUTTON'].map((wt) => (
                      <button
                        key={wt}
                        type="button"
                        onClick={() => addChildWidget(idx, wt)}
                        className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[9px] font-semibold text-slate-700 hover:border-[#C25972] hover:text-[#C25972]"
                      >
                        +{wt === 'RICH_TEXT' ? 'TEXT' : wt}
                      </button>
                    ))}
                  </div>
                </div>
                {(colObj.widgets || []).map((cw) => (
                  <div
                    key={cw.id}
                    className="flex items-center justify-between rounded bg-white px-2 py-1 text-[10px] text-slate-700"
                  >
                    <span className="truncate font-semibold">
                      {cw.widgetType}: {cw.content?.text || cw.content?.label || cw.content?.alt || ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeChildWidget(idx, cw.id)}
                      className="ml-2 text-rose-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      );
    }

    case 'CART_ICON':
      return (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <Field label="Button Label">
              <input value={c.label ?? 'Basket'} onChange={(e) => set('label', e.target.value)} className={inspectorInputCls} />
            </Field>
            <Field label="Icon Style">
              <CustomSelect
                value={c.iconStyle || 'bag'}
                onChange={(v) => set('iconStyle', v)}
                options={[
                  { value: 'bag', label: 'Bag' },
                  { value: 'basket', label: 'Basket' },
                ]}
              />
            </Field>
          </div>
          <div className="flex flex-wrap gap-3 text-xs font-medium text-slate-700">
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={c.showLabel !== false} onChange={(e) => set('showLabel', e.target.checked)} />
              <span>Label</span>
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={Boolean(c.showWishlist)} onChange={(e) => set('showWishlist', e.target.checked)} />
              <span>Wishlist</span>
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={Boolean(c.showAccount)} onChange={(e) => set('showAccount', e.target.checked)} />
              <span>Account</span>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Button BG">
              <input value={c.buttonBg || '#5F9C3F'} onChange={(e) => set('buttonBg', e.target.value)} className={`${inspectorInputCls} font-mono`} />
            </Field>
            <Field label="Button Text">
              <input value={c.buttonColor || '#FFFFFF'} onChange={(e) => set('buttonColor', e.target.value)} className={`${inspectorInputCls} font-mono`} />
            </Field>
            <Field label="Badge BG">
              <input value={c.badgeBg || '#FFE134'} onChange={(e) => set('badgeBg', e.target.value)} className={`${inspectorInputCls} font-mono`} />
            </Field>
            <Field label="Badge Text">
              <input value={c.badgeColor || '#1F3314'} onChange={(e) => set('badgeColor', e.target.value)} className={`${inspectorInputCls} font-mono`} />
            </Field>
          </div>
        </div>
      );

    case 'LOGIN_BOX':
      return (
        <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600">
          This widget automatically reflects live storefront state. Customize its frame, colors, and hover effects in the <strong>Style</strong> &amp; <strong>Advanced</strong> tabs.
        </p>
      );

    default: {
      const entries = Object.entries(c).filter(([, v]) => typeof v !== 'object' || v === null);
      if (!entries.length) {
        return (
          <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 text-[11px] text-slate-500">
            Customize colors, surface cards, borders, typography, and motion in the <strong>Style</strong> and <strong>Advanced</strong> tabs.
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
                className={inspectorInputCls}
              />
            </Field>
          ))}
        </div>
      );
    }
  }
}
