import { CustomSelect } from '../../../components/common/FormControls';
import {
  Field,
  IconPickerField,
  MediaUploadField,
  inspectorAreaCls,
  inspectorInputCls,
} from './InspectorControls';

export const CORE_INSPECTED_TYPES = new Set([
  'HEADING',
  'RICH_TEXT',
  'IMAGE',
  'BUTTON',
  'SPACER',
  'DIVIDER',
  'ICON_BOX',
  'MARQUEE',
  'VIDEO',
  'PRODUCT_GRID',
  'CATEGORY_GRID',
  'PRODUCT_SPOTLIGHT',
  'COUNTDOWN',
  'TESTIMONIAL',
  'PRICING',
  'FAQ',
  'TABS',
  'HERO_SLIDER',
  'FORM',
]);

function Row({ children }) {
  return <div className="grid grid-cols-2 gap-2">{children}</div>;
}

function Text({ label, value, onChange, placeholder, mono }) {
  return (
    <Field label={label}>
      <input
        value={value ?? ''}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={`${inspectorInputCls} ${mono ? 'font-mono' : ''}`}
      />
    </Field>
  );
}

function Num({ label, value, onChange, min, max }) {
  return (
    <Field label={label}>
      <input
        type="number"
        min={min}
        max={max}
        value={value ?? ''}
        onChange={(e) => onChange(Number(e.target.value))}
        className={inspectorInputCls}
      />
    </Field>
  );
}

function ListEditor({ items, onChange, fields, newItem, addLabel, titleOf }) {
  return (
    <div className="space-y-2">
      {items.map((item, idx) => (
        <div key={idx} className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/60 p-2">
          <p className="text-[10px] font-bold uppercase text-slate-400">
            {titleOf ? titleOf(item, idx) : `Item ${idx + 1}`}
          </p>
          {fields.map((f) =>
            f.area ? (
              <textarea
                key={f.key}
                rows={2}
                value={item[f.key] || ''}
                placeholder={f.placeholder}
                onChange={(e) =>
                  onChange(items.map((it, i) => (i === idx ? { ...it, [f.key]: e.target.value } : it)))
                }
                className={inspectorAreaCls}
              />
            ) : (
              <input
                key={f.key}
                value={item[f.key] || ''}
                placeholder={f.placeholder}
                onChange={(e) =>
                  onChange(items.map((it, i) => (i === idx ? { ...it, [f.key]: e.target.value } : it)))
                }
                className={inspectorInputCls}
              />
            )
          )}
          <button
            type="button"
            onClick={() => onChange(items.filter((_, i) => i !== idx))}
            className="text-[10px] font-semibold text-rose-600 hover:underline"
          >
            Remove
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...items, newItem()])}
        className="w-full rounded-lg border border-dashed border-slate-300 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-[#C25972]"
      >
        + {addLabel}
      </button>
    </div>
  );
}

export function CoreWidgetInspector({ widget, onPatch, onUploadImage, uploading }) {
  const c = widget.content || {};
  const set = (k, v) => onPatch({ [k]: v });

  switch (widget.widgetType) {
    case 'HEADING':
      return (
        <div className="space-y-2.5">
          <Text label="Eyebrow (small tag above)" value={c.eyebrow} onChange={(v) => set('eyebrow', v)} placeholder="INTRODUCING" />
          {c.eyebrow && (
            <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2">
              <Row>
                <Text label="Eyebrow Color" value={c.eyebrowColor} onChange={(v) => set('eyebrowColor', v)} placeholder="#363636" mono />
                <Text label="Pill BG (opt.)" value={c.eyebrowBg} onChange={(v) => set('eyebrowBg', v)} placeholder="#FFE134" mono />
              </Row>
              <Row>
                <Text label="Eyebrow Size" value={c.eyebrowSize} onChange={(v) => set('eyebrowSize', v)} placeholder="11px" mono />
                <Text label="Weight" value={c.eyebrowWeight} onChange={(v) => set('eyebrowWeight', v)} placeholder="700" mono />
              </Row>
              <Row>
                <Text label="Eyebrow Font" value={c.eyebrowFont} onChange={(v) => set('eyebrowFont', v)} placeholder="Montserrat" />
                <IconPickerField label="Pill Icon" value={c.eyebrowIcon || ''} onChange={(v) => set('eyebrowIcon', v)} />
              </Row>
            </div>
          )}
          <Text label="Heading Text" value={c.text} onChange={(v) => set('text', v)} />
          <Row>
            <Field label="HTML Tag">
              <CustomSelect
                value={c.tag || 'h2'}
                onChange={(v) => set('tag', v)}
                options={['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].map((t) => ({ value: t, label: t.toUpperCase() }))}
              />
            </Field>
            <Field label="Design">
              <CustomSelect
                value={c.skin || 'editorial'}
                onChange={(v) => set('skin', v)}
                options={[
                  { value: 'editorial', label: 'Editorial' },
                  { value: 'accent-bar', label: 'Accent Bar' },
                  { value: 'gradient', label: 'Rose Gradient' },
                  { value: 'minimal', label: 'Minimal' },
                ]}
              />
            </Field>
          </Row>
          {c.skin === 'accent-bar' && (
            <Text label="Accent Bar Color" value={c.accentColor} onChange={(v) => set('accentColor', v)} placeholder="#FF887B" mono />
          )}
          <Text label="Link URL (optional)" value={c.link} onChange={(v) => set('link', v)} placeholder="/shop" mono />
        </div>
      );

    case 'RICH_TEXT':
      return (
        <Field label="Content (HTML) — or click text on canvas">
          <textarea
            rows={8}
            value={c.html || ''}
            onChange={(e) => set('html', e.target.value)}
            className={`${inspectorAreaCls} font-mono text-[11px]`}
          />
        </Field>
      );

    case 'IMAGE':
      return (
        <div className="space-y-2.5">
          <MediaUploadField
            label="Image"
            value={c.src || ''}
            uploading={uploading}
            onUploadFile={onUploadImage}
            onChange={(v) => set('src', v)}
          />
          <Text label="Alt Text (SEO)" value={c.alt} onChange={(v) => set('alt', v)} />
          <Text label="Caption" value={c.caption} onChange={(v) => set('caption', v)} />
          <Row>
            <Text label="Floating Badge" value={c.badgeText} onChange={(v) => set('badgeText', v)} placeholder="100% Pure" />
            <Text label="Badge BG" value={c.badgeBg} onChange={(v) => set('badgeBg', v)} placeholder="#FFF347" mono />
          </Row>
          <Text label="Link URL" value={c.link} onChange={(v) => set('link', v)} placeholder="/shop" mono />
          <Row>
            <Text label="Width" value={c.width} onChange={(v) => set('width', v)} placeholder="100% or 297px" mono />
            <Text label="Max Width" value={c.maxWidth} onChange={(v) => set('maxWidth', v)} placeholder="510px" mono />
          </Row>
          <Row>
            <Field label="Aspect Ratio">
              <CustomSelect
                value={c.aspectRatio || 'auto'}
                onChange={(v) => set('aspectRatio', v)}
                options={[
                  { value: 'auto', label: 'Original' },
                  { value: '16/9', label: '16:9 Wide' },
                  { value: '4/3', label: '4:3' },
                  { value: '1/1', label: '1:1 Square' },
                  { value: '4/5', label: '4:5 Portrait' },
                  { value: '21/9', label: '21:9 Cinematic' },
                ]}
              />
            </Field>
            <Field label="Image Fit">
              <CustomSelect
                value={c.objectFit || 'contain'}
                onChange={(v) => set('objectFit', v)}
                options={[
                  { value: 'contain', label: 'Contain (full)' },
                  { value: 'cover', label: 'Cover (crop)' },
                ]}
              />
            </Field>
          </Row>
        </div>
      );

    case 'BUTTON':
      return (
        <div className="space-y-2.5">
          <Text label="Button Label" value={c.label} onChange={(v) => set('label', v)} />
          <Text label="Link URL" value={c.url} onChange={(v) => set('url', v)} placeholder="/shop" mono />
          <Row>
            <Text label="2nd Button (opt.)" value={c.secondaryLabel} onChange={(v) => set('secondaryLabel', v)} placeholder="Hot Combo Deals" />
            <Text label="2nd Button URL" value={c.secondaryUrl} onChange={(v) => set('secondaryUrl', v)} placeholder="/campaigns" mono />
          </Row>
          <Row>
            <Field label="Variant">
              <CustomSelect
                value={c.variant || 'SOLID'}
                onChange={(v) => set('variant', v)}
                options={[
                  { value: 'SOLID', label: 'Solid' },
                  { value: 'OUTLINE', label: 'Outline' },
                  { value: 'GHOST', label: 'Ghost Link' },
                ]}
              />
            </Field>
            <Field label="Size">
              <CustomSelect
                value={c.size || 'MD'}
                onChange={(v) => set('size', v)}
                options={[
                  { value: 'SM', label: 'Small' },
                  { value: 'MD', label: 'Medium' },
                  { value: 'LG', label: 'Large' },
                ]}
              />
            </Field>
          </Row>
          <Row>
            <Text label="Custom Padding" value={c.customPadding} onChange={(v) => set('customPadding', v)} placeholder="13px 38px" mono />
            <Text label="Font Size" value={c.fontSize} onChange={(v) => set('fontSize', v)} placeholder="15px" mono />
          </Row>
          <Row>
            <Text label="Font Family" value={c.fontFamily} onChange={(v) => set('fontFamily', v)} placeholder="Montserrat" />
            <Text label="Font Weight" value={c.fontWeight} onChange={(v) => set('fontWeight', v)} placeholder="500" mono />
          </Row>
          <IconPickerField label="Leading Icon (optional)" value={c.icon || ''} onChange={(v) => set('icon', v)} />
          <label className="flex items-center justify-between rounded-lg border border-slate-200 px-2.5 py-2">
            <span className="text-[11px] font-medium text-slate-700">Full Width Button</span>
            <input type="checkbox" checked={Boolean(c.fullWidth)} onChange={(e) => set('fullWidth', e.target.checked)} />
          </label>
        </div>
      );

    case 'SPACER':
      return (
        <Field label={`Height (${c.height || 32}px)`}>
          <input
            type="range"
            min={4}
            max={240}
            value={c.height || 32}
            onChange={(e) => set('height', Number(e.target.value))}
            className="w-full accent-[#C25972]"
          />
        </Field>
      );

    case 'DIVIDER':
      return (
        <div className="space-y-2.5">
          <Row>
            <Field label="Line Style">
              <CustomSelect
                value={c.style || 'solid'}
                onChange={(v) => set('style', v)}
                options={[
                  { value: 'solid', label: 'Solid' },
                  { value: 'dashed', label: 'Dashed' },
                  { value: 'dotted', label: 'Dotted' },
                ]}
              />
            </Field>
            <Num label="Thickness (px)" value={c.thickness || 1} min={1} max={12} onChange={(v) => set('thickness', v)} />
          </Row>
          <Num label="Width (%)" value={c.widthPct || 100} min={10} max={100} onChange={(v) => set('widthPct', v)} />
          <Field label="Line Color">
            <input
              type="color"
              value={/^#[0-9a-fA-F]{6}$/.test(c.color || '') ? c.color : '#E6DCDF'}
              onChange={(e) => set('color', e.target.value)}
              className="h-8 w-full cursor-pointer rounded-lg border border-slate-200"
            />
          </Field>
        </div>
      );

    case 'ICON_BOX':
      return (
        <div className="space-y-2.5">
          <Field label="Layout / Design">
            <CustomSelect
              value={c.skin || 'top'}
              onChange={(v) => set('skin', v)}
              options={[
                { value: 'top', label: 'Icon on Top (Card)' },
                { value: 'left', label: 'Icon on Left (Card)' },
                { value: 'center', label: 'Centered (Card)' },
                { value: 'minimal', label: 'Minimal (Borderless)' },
                { value: 'watermark-num', label: 'Watermark Number (01., 02.)' },
              ]}
            />
          </Field>
          {c.skin === 'watermark-num' ? (
            <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2">
              <Row>
                <Text label="Number Label" value={c.watermarkNumber} onChange={(v) => set('watermarkNumber', v)} placeholder="01." mono />
                <Text label="Number Size" value={c.watermarkSize} onChange={(v) => set('watermarkSize', v)} placeholder="132px" mono />
              </Row>
              <Text label="Watermark Color" value={c.watermarkColor} onChange={(v) => set('watermarkColor', v)} placeholder="rgba(255,155,147,0.14)" mono />
              <Text label="Number Font" value={c.watermarkFont} onChange={(v) => set('watermarkFont', v)} placeholder="Montserrat" />
            </div>
          ) : (
            <>
              <IconPickerField value={c.icon || 'Sparkles'} onChange={(v) => set('icon', v)} />
              <Text label="Custom Icon URL (PNG/SVG, overrides Lucide)" value={c.customIconUrl} onChange={(v) => set('customIconUrl', v)} placeholder="https://... or /uploads/icon.svg" mono />
              <Row>
                <Text label="Icon Color" value={c.iconColor} onChange={(v) => set('iconColor', v)} placeholder="#FF887B" mono />
                <Text label="Icon BG" value={c.iconBg} onChange={(v) => set('iconBg', v)} placeholder="transparent" mono />
              </Row>
            </>
          )}
          <Text label="Badge (optional)" value={c.badge} onChange={(v) => set('badge', v)} placeholder="NEW" />
          <Text label="Title" value={c.title} onChange={(v) => set('title', v)} />
          <Field label="Description">
            <textarea rows={3} value={c.description || ''} onChange={(e) => set('description', e.target.value)} className={inspectorAreaCls} />
          </Field>
        </div>
      );

    case 'MARQUEE':
      return <Text label="Ticker Text" value={c.text} onChange={(v) => set('text', v)} />;

    case 'VIDEO':
      return (
        <div className="space-y-2.5">
          <Text label="Embed URL (YouTube/Vimeo)" value={c.url} onChange={(v) => set('url', v)} placeholder="https://www.youtube.com/embed/..." mono />
          <Text label="Title (accessibility)" value={c.title} onChange={(v) => set('title', v)} />
          <Field label="Aspect Ratio">
            <CustomSelect
              value={c.aspectRatio || '16/9'}
              onChange={(v) => set('aspectRatio', v)}
              options={[
                { value: '16/9', label: '16:9' },
                { value: '4/3', label: '4:3' },
                { value: '1/1', label: '1:1' },
                { value: '9/16', label: '9:16 Vertical Reel' },
              ]}
            />
          </Field>
        </div>
      );

    case 'PRODUCT_GRID':
      return (
        <div className="space-y-2.5">
          <Text label="Eyebrow" value={c.eyebrow} onChange={(v) => set('eyebrow', v)} placeholder="CURATED PICKS" />
          <Text label="Section Title" value={c.title} onChange={(v) => set('title', v)} />
          <Text label="Subtitle" value={c.subtitle} onChange={(v) => set('subtitle', v)} />
          <Field label="Filter / Sort">
            <CustomSelect
              value={c.filter || 'FEATURED'}
              onChange={(v) => set('filter', v)}
              options={[
                { value: 'FEATURED', label: 'Featured' },
                { value: 'NEWEST', label: 'Newest Arrivals' },
                { value: 'PRICE_LOW', label: 'Price: Low to High' },
                { value: 'PRICE_HIGH', label: 'Price: High to Low' },
                { value: 'TOP_RATED', label: 'Top Rated' },
              ]}
            />
          </Field>
          <Text label="Category Slug (optional)" value={c.category} onChange={(v) => set('category', v)} placeholder="e.g. nose-pin" mono />
          <Row>
            <Num label="Limit" value={c.limit || 4} min={1} max={24} onChange={(v) => set('limit', v)} />
            <Num label="Columns" value={c.columns || 4} min={1} max={5} onChange={(v) => set('columns', v)} />
          </Row>
          <Row>
            <Field label="Header Align">
              <CustomSelect
                value={c.headerAlign || 'left'}
                onChange={(v) => set('headerAlign', v)}
                options={[
                  { value: 'left', label: 'Left' },
                  { value: 'center', label: 'Center' },
                ]}
              />
            </Field>
            <Field label="Filter Tabs">
              <CustomSelect
                value={c.showTabs ? 'yes' : 'no'}
                onChange={(v) => set('showTabs', v === 'yes')}
                options={[
                  { value: 'no', label: 'Off' },
                  { value: 'yes', label: 'Show Tabs' },
                ]}
              />
            </Field>
          </Row>
          {c.showTabs && (
            <Field label="Tab Style">
              <CustomSelect
                value={c.tabStyle || 'pills'}
                onChange={(v) => set('tabStyle', v)}
                options={[
                  { value: 'pills', label: 'Rounded Pills' },
                  { value: 'underline', label: 'Editorial Underline' },
                  { value: 'boxed', label: 'Boxed Buttons' },
                ]}
              />
            </Field>
          )}
          <Field label="View All Link">
            <CustomSelect
              value={c.showViewAll === false ? 'no' : 'yes'}
              onChange={(v) => set('showViewAll', v === 'yes')}
              options={[
                { value: 'yes', label: 'Show' },
                { value: 'no', label: 'Hide' },
              ]}
            />
          </Field>
        </div>
      );

    case 'CATEGORY_GRID':
      return (
        <div className="space-y-2.5">
          <Text label="Eyebrow" value={c.eyebrow} onChange={(v) => set('eyebrow', v)} />
          <Text label="Section Title" value={c.title} onChange={(v) => set('title', v)} />
          <Field label="Card Design">
            <CustomSelect
              value={c.skin || 'circle'}
              onChange={(v) => set('skin', v)}
              options={[
                { value: 'circle', label: 'Round Avatar Cards' },
                { value: 'overlay', label: 'Photo Overlay Tiles' },
              ]}
            />
          </Field>
          <Row>
            <Num label="Limit" value={c.limit || 4} min={1} max={16} onChange={(v) => set('limit', v)} />
            <Num label="Columns" value={c.columns || 4} min={2} max={6} onChange={(v) => set('columns', v)} />
          </Row>
        </div>
      );

    case 'PRODUCT_SPOTLIGHT':
      return (
        <div className="space-y-2.5">
          <Text label="Product Slug *" value={c.productSlug} onChange={(v) => set('productSlug', v)} placeholder="rose-gold-nose-pin" mono />
          <Text label="Badge Label" value={c.badge} onChange={(v) => set('badge', v)} />
          <Text label="CTA Button Label" value={c.ctaLabel} onChange={(v) => set('ctaLabel', v)} />
        </div>
      );

    case 'COUNTDOWN':
      return (
        <div className="space-y-2.5">
          <Text label="Heading" value={c.title} onChange={(v) => set('title', v)} />
          <Field label="Target Date & Time">
            <input
              type="datetime-local"
              value={c.targetDate || ''}
              onChange={(e) => set('targetDate', e.target.value)}
              className={inspectorInputCls}
            />
          </Field>
        </div>
      );

    case 'TESTIMONIAL':
      return (
        <div className="space-y-2.5">
          <Field label="Card Design">
            <CustomSelect
              value={c.skin || 'classic'}
              onChange={(v) => set('skin', v)}
              options={[
                { value: 'classic', label: 'Classic Bordered Card' },
                { value: 'flat', label: 'Flat White (Borderless)' },
                { value: 'stacked-center', label: 'Centered Stacked (Quote + Avatar + Bar)' },
                { value: 'blush', label: 'Soft Blush' },
                { value: 'dark', label: 'Dark Espresso' },
                { value: 'centered', label: 'Centered Quote' },
              ]}
            />
          </Field>
          {c.skin === 'stacked-center' && (
            <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2">
              <Text label="Quote Watermark Icon URL" value={c.quoteIconUrl} onChange={(v) => set('quoteIconUrl', v)} placeholder="/uploads/quote.webp" mono />
              <Row>
                <Text label="Accent Bar Color" value={c.accentBarColor} onChange={(v) => set('accentBarColor', v)} placeholder="#DAFA02" mono />
                <Text label="Text Color" value={c.textColor} onChange={(v) => set('textColor', v)} placeholder="#232326" mono />
              </Row>
            </div>
          )}
          <MediaUploadField
            label="Client Avatar (optional)"
            value={c.avatar || ''}
            uploading={uploading}
            onUploadFile={onUploadImage}
            onChange={(v) => set('avatar', v)}
          />
          <Field label="Quote">
            <textarea rows={3} value={c.quote || ''} onChange={(e) => set('quote', e.target.value)} className={inspectorAreaCls} />
          </Field>
          <Row>
            <Text label="Author" value={c.author} onChange={(v) => set('author', v)} />
            <Text label="Role / City" value={c.role} onChange={(v) => set('role', v)} />
          </Row>
          <Row>
            <Num label="Stars (1-5)" value={c.rating || 5} min={1} max={5} onChange={(v) => set('rating', v)} />
            <Text label="Star Color" value={c.starColor} onChange={(v) => set('starColor', v)} placeholder="#FF887B" mono />
          </Row>
          <Text label="Card BG Color" value={c.cardBg} onChange={(v) => set('cardBg', v)} placeholder="#FFFFFF" mono />
        </div>
      );

    case 'PRICING':
      return (
        <div className="space-y-2.5">
          <Text label="Plan Title" value={c.title} onChange={(v) => set('title', v)} />
          <Row>
            <Text label="Price" value={c.price} onChange={(v) => set('price', v)} />
            <Text label="Period" value={c.period} onChange={(v) => set('period', v)} />
          </Row>
          <Field label="Features (one per line)">
            <textarea
              rows={4}
              value={(c.features || []).join('\n')}
              onChange={(e) => set('features', e.target.value.split('\n').filter((l) => l.trim()))}
              className={inspectorAreaCls}
            />
          </Field>
          <Row>
            <Text label="Button Label" value={c.buttonLabel} onChange={(v) => set('buttonLabel', v)} />
            <Text label="Button URL" value={c.buttonUrl} onChange={(v) => set('buttonUrl', v)} mono />
          </Row>
          <label className="flex items-center justify-between rounded-lg border border-slate-200 px-2.5 py-2">
            <span className="text-[11px] font-medium text-slate-700">Featured Highlight</span>
            <input type="checkbox" checked={Boolean(c.featured)} onChange={(e) => set('featured', e.target.checked)} />
          </label>
          {c.featured && <Text label="Badge Text" value={c.badge} onChange={(v) => set('badge', v)} placeholder="Most Popular" />}
        </div>
      );

    case 'FAQ':
      return (
        <div className="space-y-2.5">
          <Field label="Design">
            <CustomSelect
              value={c.skin || 'divided'}
              onChange={(v) => set('skin', v)}
              options={[
                { value: 'divided', label: 'Divided Card (Accordion)' },
                { value: 'cards', label: 'Separated Cards (Accordion)' },
                { value: 'minimal', label: 'Clean Minimal (Accordion)' },
                { value: 'grid-2col', label: '2-Column Open Grid' },
              ]}
            />
          </Field>
          {c.skin === 'grid-2col' && (
            <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2">
              <Row>
                <Text label="Underline Color" value={c.accentColor} onChange={(v) => set('accentColor', v)} placeholder="#FFD3CE" mono />
                <Text label="Question Size" value={c.questionSize} onChange={(v) => set('questionSize', v)} placeholder="18px" mono />
              </Row>
              <Row>
                <Text label="Question Color" value={c.questionColor} onChange={(v) => set('questionColor', v)} placeholder="#363636" mono />
                <Text label="Answer Color" value={c.answerColor} onChange={(v) => set('answerColor', v)} placeholder="#5A5A5A" mono />
              </Row>
              <Text label="Question Font" value={c.questionFont} onChange={(v) => set('questionFont', v)} placeholder="Domine" />
            </div>
          )}
          {(c.skin === 'cards' || !c.skin) && (
            <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2">
              <Row>
                <Text label="Active Border" value={c.activeBorderColor} onChange={(v) => set('activeBorderColor', v)} placeholder="#C25972" mono />
                <Text label="Active BG" value={c.activeBgColor} onChange={(v) => set('activeBgColor', v)} placeholder="#FAF7F5" mono />
              </Row>
              <Row>
                <Text label="Question Color" value={c.questionColor} onChange={(v) => set('questionColor', v)} placeholder="#1F171A" mono />
                <Text label="Answer Color" value={c.answerColor} onChange={(v) => set('answerColor', v)} placeholder="#6B5B61" mono />
              </Row>
            </div>
          )}
          <ListEditor
            items={c.items || []}
            onChange={(items) => set('items', items)}
            fields={[
              { key: 'q', placeholder: 'Question' },
              { key: 'a', placeholder: 'Answer', area: true },
            ]}
            newItem={() => ({ q: 'New question?', a: 'Answer here.' })}
            addLabel="Add FAQ Item"
            titleOf={(_, i) => `Q${i + 1}`}
          />
        </div>
      );

    case 'TABS':
      return (
        <div className="space-y-2.5">
          <Field label="Design">
            <CustomSelect
              value={c.skin || 'underline'}
              onChange={(v) => set('skin', v)}
              options={[
                { value: 'underline', label: 'Editorial Underline' },
                { value: 'pills', label: 'Rounded Pills' },
                { value: 'vertical', label: 'Vertical Side Tabs' },
              ]}
            />
          </Field>
          <ListEditor
            items={c.tabs || []}
            onChange={(items) => set('tabs', items)}
            fields={[
              { key: 'label', placeholder: 'Tab label' },
              { key: 'content', placeholder: 'Tab content', area: true },
            ]}
            newItem={() => ({ label: 'New Tab', content: 'Content here.' })}
            addLabel="Add Tab"
            titleOf={(_, i) => `Tab ${i + 1}`}
          />
        </div>
      );

    case 'HERO_SLIDER':
      return (
        <div className="space-y-2.5">
          <Row>
            <Field label="Text Align">
              <CustomSelect
                value={c.skin || 'center'}
                onChange={(v) => set('skin', v)}
                options={[
                  { value: 'center', label: 'Centered' },
                  { value: 'left', label: 'Left Aligned' },
                ]}
              />
            </Field>
            <Text label="Height" value={c.height} onChange={(v) => set('height', v)} placeholder="420px" mono />
          </Row>
          {(c.slides || []).map((slide, idx) => (
            <div key={idx} className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/60 p-2">
              <p className="text-[10px] font-bold uppercase text-slate-400">Slide {idx + 1}</p>
              {['eyebrow', 'heading', 'subtitle'].map((k) => (
                <input
                  key={k}
                  value={slide[k] || ''}
                  placeholder={k.charAt(0).toUpperCase() + k.slice(1)}
                  onChange={(e) =>
                    set('slides', c.slides.map((s2, i) => (i === idx ? { ...s2, [k]: e.target.value } : s2)))
                  }
                  className={inspectorInputCls}
                />
              ))}
              <MediaUploadField
                value={slide.image || ''}
                uploading={uploading}
                onUploadFile={onUploadImage}
                onChange={(v) => set('slides', c.slides.map((s2, i) => (i === idx ? { ...s2, image: v } : s2)))}
              />
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  value={slide.buttonLabel || ''}
                  placeholder="Button text"
                  onChange={(e) =>
                    set('slides', c.slides.map((s2, i) => (i === idx ? { ...s2, buttonLabel: e.target.value } : s2)))
                  }
                  className={inspectorInputCls}
                />
                <input
                  value={slide.buttonUrl || ''}
                  placeholder="/shop"
                  onChange={(e) =>
                    set('slides', c.slides.map((s2, i) => (i === idx ? { ...s2, buttonUrl: e.target.value } : s2)))
                  }
                  className={`${inspectorInputCls} font-mono`}
                />
              </div>
              <button
                type="button"
                onClick={() => set('slides', c.slides.filter((_, i) => i !== idx))}
                className="text-[10px] font-semibold text-rose-600 hover:underline"
              >
                Remove Slide
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              set('slides', [
                ...(c.slides || []),
                { eyebrow: '', heading: 'New Slide', subtitle: 'Subtitle text', buttonLabel: 'Shop Now', buttonUrl: '/shop', image: '' },
              ])
            }
            className="w-full rounded-lg border border-dashed border-slate-300 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-[#C25972]"
          >
            + Add Slide
          </button>
        </div>
      );

    case 'FORM':
      return (
        <div className="space-y-2.5">
          <Text label="Form Title" value={c.formName} onChange={(v) => set('formName', v)} />
          <Text label="Subtitle" value={c.subtitle} onChange={(v) => set('subtitle', v)} />
          <Text label="Submit Button Label" value={c.submitLabel} onChange={(v) => set('submitLabel', v)} />
          <p className="text-[11px] font-bold text-slate-700">Form Fields</p>
          {(c.fields || []).map((f, idx) => (
            <div key={idx} className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/60 p-2">
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  value={f.label || ''}
                  placeholder="Label"
                  onChange={(e) =>
                    set('fields', c.fields.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))
                  }
                  className={inspectorInputCls}
                />
                <input
                  value={f.name || ''}
                  placeholder="field_key"
                  onChange={(e) =>
                    set('fields', c.fields.map((x, i) => (i === idx ? { ...x, name: e.target.value.replace(/\s+/g, '_') } : x)))
                  }
                  className={`${inspectorInputCls} font-mono`}
                />
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <CustomSelect
                  value={f.type || 'text'}
                  onChange={(v) => set('fields', c.fields.map((x, i) => (i === idx ? { ...x, type: v } : x)))}
                  options={[
                    { value: 'text', label: 'Text' },
                    { value: 'tel', label: 'Phone' },
                    { value: 'email', label: 'Email' },
                    { value: 'number', label: 'Number' },
                    { value: 'textarea', label: 'Long Text' },
                  ]}
                />
                <label className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 text-[11px]">
                  <input
                    type="checkbox"
                    checked={Boolean(f.required)}
                    onChange={(e) =>
                      set('fields', c.fields.map((x, i) => (i === idx ? { ...x, required: e.target.checked } : x)))
                    }
                  />
                  Required
                </label>
              </div>
              <button
                type="button"
                onClick={() => set('fields', c.fields.filter((_, i) => i !== idx))}
                className="text-[10px] font-semibold text-rose-600 hover:underline"
              >
                Remove Field
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              set('fields', [
                ...(c.fields || []),
                { name: `field_${(c.fields || []).length + 1}`, label: 'New Field', type: 'text', required: false },
              ])
            }
            className="w-full rounded-lg border border-dashed border-slate-300 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-[#C25972]"
          >
            + Add Field
          </button>
        </div>
      );

    default:
      return null;
  }
}
