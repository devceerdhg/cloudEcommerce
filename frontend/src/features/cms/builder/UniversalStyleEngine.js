import { SHADOW_PRESETS } from './builderPresets';

export function pickResponsiveValue(val, mode = 'desktop', fallback = '') {
  if (val && typeof val === 'object' && !Array.isArray(val)) {
    if (mode === 'mobile') return val.mobile || val.tablet || val.desktop || fallback;
    if (mode === 'tablet') return val.tablet || val.desktop || val.mobile || fallback;
    return val.desktop || val.tablet || val.mobile || fallback;
  }
  return val !== undefined && val !== null && val !== '' ? val : fallback;
}

export function resolveShadowCss(token) {
  if (!token || token === 'none') return undefined;
  const preset = SHADOW_PRESETS.find((p) => p.value === token);
  return preset ? preset.css : token;
}

export function buildBackgroundStyles(bg = {}) {
  if (!bg || bg.type === 'none') return {};
  if (bg.type === 'gradient') {
    const angle = Number.isFinite(Number(bg.gradientAngle)) ? Number(bg.gradientAngle) : 135;
    const from = bg.gradientFrom || '#1F171A';
    const to = bg.gradientTo || '#C25972';
    const customGrad = bg.customGradient ? String(bg.customGradient).trim() : '';
    const isRadial = bg.gradientType === 'radial';
    const radialPos = bg.radialPosition || '80% 20%';
    const gradExpr =
      customGrad ||
      (isRadial
        ? `radial-gradient(circle at ${radialPos}, ${from} 0%, ${to} 68%)`
        : `linear-gradient(${angle}deg, ${from} 0%, ${to} 100%)`);
    if (bg.image) {
      return {
        backgroundImage: `url(${bg.image}), ${gradExpr}`,
        backgroundSize: `${bg.size || 'auto'}, cover`,
        backgroundPosition: `${bg.position || 'center'}, center`,
        backgroundRepeat: `${bg.repeat || 'no-repeat'}, no-repeat`,
        ...(bg.blendMode ? { backgroundBlendMode: bg.blendMode } : {}),
        ...(bg.attachment === 'fixed' ? { backgroundAttachment: 'fixed' } : {}),
      };
    }
    return {
      backgroundImage: gradExpr,
      ...(bg.attachment === 'fixed' ? { backgroundAttachment: 'fixed' } : {}),
    };
  }
  if (bg.type === 'image' && bg.image) {
    const overlay = bg.overlay || '';
    const layers = [];
    if (overlay) {
      layers.push(
        /gradient\(/i.test(overlay) ? overlay : `linear-gradient(${overlay}, ${overlay})`
      );
    }
    layers.push(`url(${bg.image})`);
    return {
      backgroundImage: layers.join(', '),
      backgroundSize: bg.size || 'cover',
      backgroundPosition: bg.position || 'center',
      backgroundRepeat: bg.repeat || 'no-repeat',
      ...(bg.attachment === 'fixed' ? { backgroundAttachment: 'fixed' } : {}),
      ...(bg.blendMode ? { backgroundBlendMode: bg.blendMode } : {}),
    };
  }
  if ((bg.type === 'color' || !bg.type) && bg.color) {
    return { backgroundColor: bg.color };
  }
  return {};
}

export function isHiddenInPreview(visibility = {}, previewMode = 'desktop', isAuthenticated = false, isEditing = false) {
  if (!visibility) return false;
  if (!isEditing) {
    if (visibility.auth === 'LOGGED_IN' && !isAuthenticated) return true;
    if (visibility.auth === 'GUEST' && isAuthenticated) return true;
  }
  if (previewMode === 'desktop' && visibility.desktop === false) return true;
  if (previewMode === 'tablet' && visibility.tablet === false) return true;
  if (previewMode === 'mobile' && visibility.mobile === false) return true;
  return false;
}

export function buildSectionInlineStyle(section, previewMode = 'desktop') {
  const st = section?.settings || {};
  const padding = pickResponsiveValue(st.padding, previewMode, '48px 24px');
  const margin = pickResponsiveValue(st.margin, previewMode, '');
  const maxWidth = st.boxed === false ? '100%' : st.maxWidth || '1280px';
  const isFlexWithHeight = st.layoutEngine === 'flexbox' && Boolean(st.minHeight);

  return {
    ...buildBackgroundStyles(st.background || {}),
    padding,
    ...(margin ? { margin } : {}),
    maxWidth,
    minHeight: st.minHeight || undefined,
    ...(isFlexWithHeight ? { display: 'flex', alignItems: st.alignItems || 'center' } : {}),
    borderRadius: st.borderRadius || '0px',
    borderStyle: st.borderStyle && st.borderStyle !== 'none' ? st.borderStyle : undefined,
    borderWidth: st.borderStyle && st.borderStyle !== 'none' ? st.borderWidth || '1px' : undefined,
    borderColor: st.borderStyle && st.borderStyle !== 'none' ? st.borderColor || '#E6DCDF' : undefined,
    boxShadow: resolveShadowCss(st.boxShadow),
    position: st.position || undefined,
    zIndex: st.zIndex || undefined,
    overflow: st.overflow || undefined,
  };
}

export function buildColumnInlineStyle(col, sec, previewMode = 'desktop') {
  const st = col?.settings || {};
  const isFlexEngine = sec?.settings?.layoutEngine === 'flexbox';
  const isStacked = previewMode === 'mobile' && !isFlexEngine;
  const padding = pickResponsiveValue(st.padding, previewMode, '');
  const colCount = sec?.columns?.length || 1;
  const gapPx = parseInt(sec?.settings?.gap || '24', 10) || 24;
  const gapShare = colCount > 1 ? `${Math.round(((colCount - 1) * gapPx) / colCount)}px` : '0px';

  const widthMode = st.widthMode || 'percent';
  const parentDir = isFlexEngine
    ? pickResponsiveValue(sec?.settings?.flexDirection, previewMode, 'row')
    : 'row';
  const isParentColumn = String(parentDir).startsWith('column');

  let widthVal;
  let flexVal;
  if (isFlexEngine) {
    if (isParentColumn) {
      widthVal = '100%';
      flexVal = '0 0 auto';
    } else if (widthMode === 'auto') {
      widthVal = 'auto';
      flexVal = '0 0 auto';
    } else if (widthMode === 'grow') {
      widthVal = 'auto';
      flexVal = '1 1 0%';
    } else if (widthMode === 'fixed') {
      const fw = st.fixedWidth || '280px';
      widthVal = fw;
      flexVal = `0 0 ${fw}`;
    } else {
      widthVal = previewMode === 'mobile' ? '100%' : `${col.widthPct || 100}%`;
      flexVal = previewMode === 'mobile' ? 'none' : `0 0 calc(${col.widthPct || 100}% - ${gapShare})`;
    }
  } else {
    widthVal = isStacked ? '100%' : `${col.widthPct || 100}%`;
    flexVal = isStacked ? 'none' : `0 0 calc(${col.widthPct || 100}% - ${gapShare})`;
  }

  const innerDir = st.flexDirection
    ? pickResponsiveValue(st.flexDirection, previewMode, 'column')
    : 'column';
  const orderVal = pickResponsiveValue(st.order, previewMode, undefined);

  return {
    width: widthVal,
    flex: flexVal,
    maxWidth: st.maxWidth || undefined,
    minWidth: widthMode === 'grow' ? 0 : undefined,
    display: 'flex',
    flexDirection: innerDir,
    flexWrap: st.flexWrap || undefined,
    justifyContent: st.justifyContent || st.verticalAlign || undefined,
    alignItems: st.alignItems || undefined,
    gap: st.widgetGap || undefined,
    order: orderVal !== undefined && orderVal !== '' ? Number(orderVal) : undefined,
    ...buildBackgroundStyles(st.background || {}),
    ...(padding ? { padding } : {}),
    minHeight: st.minHeight || undefined,
    overflow: st.overflow || undefined,
    borderRadius: st.borderRadius || undefined,
    borderStyle: st.borderStyle && st.borderStyle !== 'none' ? st.borderStyle : undefined,
    borderWidth: st.borderStyle && st.borderStyle !== 'none' ? st.borderWidth || '1px' : undefined,
    borderColor: st.borderStyle && st.borderStyle !== 'none' ? st.borderColor || '#E6DCDF' : undefined,
    boxShadow: resolveShadowCss(st.boxShadow),
    ...(st.sticky && !isStacked ? { position: 'sticky', top: st.stickyTop || '88px', alignSelf: 'flex-start' } : {}),
  };
}

export function buildGoogleFontsUrl(googleFonts = []) {
  const clean = [...new Set((Array.isArray(googleFonts) ? googleFonts : []).map((f) => String(f || '').trim()).filter(Boolean))];
  if (clean.length === 0) return '';
  const families = clean
    .slice(0, 10)
    .map((f) => `family=${encodeURIComponent(f).replace(/%20/g, '+')}:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400`)
    .join('&');
  return `https://fonts.googleapis.com/css2?${families}&display=swap`;
}

export function generateCustomFontsCss(customFonts = []) {
  if (!Array.isArray(customFonts) || customFonts.length === 0) return '';
  const rules = [];
  for (const font of customFonts) {
    const name = String(font?.name || '').replace(/["'\\]/g, '').trim();
    const url = String(font?.url || '').trim();
    if (!name || !url || !/^(?:https?:\/\/|\/uploads\/)/i.test(url)) continue;
    const ext = url.split('?')[0].split('.').pop()?.toLowerCase() || '';
    const formatMap = {
      woff2: 'woff2',
      woff: 'woff',
      ttf: 'truetype',
      otf: 'opentype',
    };
    const fmt = font?.format || formatMap[ext] || '';
    const weight = String(font?.weight || '400').trim() || '400';
    rules.push(
      `@font-face { font-family: "${name}"; src: url("${url}")${fmt ? ` format("${fmt}")` : ''}; font-weight: ${weight}; font-style: normal; font-display: swap; }`
    );
  }
  return rules.join('\n');
}

export function buildWidgetWrapperStyle(widget, previewMode = 'desktop') {
  const s = widget?.style || {};
  const adv = widget?.advanced || {};
  const margin = pickResponsiveValue(adv.margin, previewMode, '0 0 12px 0');
  const padding = pickResponsiveValue(s.padding, previewMode, pickResponsiveValue(adv.padding, previewMode, ''));
  const align = pickResponsiveValue(s.align, previewMode, '');

  const bgObj =
    s.backgroundType === 'gradient'
      ? {
          type: 'gradient',
          gradientAngle: s.gradientAngle,
          gradientFrom: s.gradientFrom,
          gradientTo: s.gradientTo,
        }
      : s.backgroundType === 'image'
      ? { type: 'image', image: s.backgroundImage, overlay: s.backgroundOverlay }
      : s.backgroundType === 'none'
      ? { type: 'none' }
      : s.wrapperBg
      ? { type: 'color', color: s.wrapperBg }
      : { type: 'none' };

  return {
    margin,
    ...(padding ? { padding } : {}),
    ...(align ? { textAlign: align } : {}),
    ...buildBackgroundStyles(bgObj),
    ...(s.fontFamily ? { fontFamily: s.fontFamily } : {}),
    ...(s.letterSpacing ? { letterSpacing: s.letterSpacing } : {}),
    ...(s.lineHeight ? { lineHeight: s.lineHeight } : {}),
    ...(s.textTransform ? { textTransform: s.textTransform } : {}),
    ...(s.fontStyle ? { fontStyle: s.fontStyle } : {}),
    borderRadius: s.wrapperRadius || undefined,
    borderStyle: s.borderStyle && s.borderStyle !== 'none' ? s.borderStyle : undefined,
    borderWidth: s.borderStyle && s.borderStyle !== 'none' ? s.borderWidth || '1px' : undefined,
    borderColor: s.borderStyle && s.borderStyle !== 'none' ? s.borderColor || '#E6DCDF' : undefined,
    boxShadow: widget?.widgetType === 'BUTTON' ? undefined : resolveShadowCss(s.boxShadow),
    ...(s.backdropBlur ? { backdropFilter: `blur(${s.backdropBlur})`, WebkitBackdropFilter: `blur(${s.backdropBlur})` } : {}),
    opacity: s.opacity !== undefined && s.opacity !== '' && Number(s.opacity) < 100 ? Number(s.opacity) / 100 : undefined,
    width: adv.width || undefined,
    maxWidth: adv.maxWidth || undefined,
    zIndex: adv.zIndex || undefined,
    position: pickResponsiveValue(adv.position, previewMode, '') || undefined,
    top: pickResponsiveValue(adv.top, previewMode, '') || undefined,
    right: pickResponsiveValue(adv.right, previewMode, '') || undefined,
    bottom: pickResponsiveValue(adv.bottom, previewMode, '') || undefined,
    left: pickResponsiveValue(adv.left, previewMode, '') || undefined,
    transform: pickResponsiveValue(adv.transform, previewMode, '') || undefined,
    perspective: adv.perspective || undefined,
    overflow: adv.overflow || undefined,
    transition: 'all 240ms cubic-bezier(0.22, 1, 0.36, 1)',
  };
}

// Generates scoped CSS for hover effects, entrance animations, loop animations, scroll reveal & `selector` custom CSS
export function generateBuilderScopedCss(builderData, isEditing = false) {
  const rules = [
    `@keyframes cmsFadeIn { from { opacity: 0; } to { opacity: 1; } }`,
    `@keyframes cmsFadeUp { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: translateY(0); } }`,
    `@keyframes cmsFadeDown { from { opacity: 0; transform: translateY(-18px); } to { opacity: 1; transform: translateY(0); } }`,
    `@keyframes cmsSlideLeft { from { opacity: 0; transform: translateX(24px); } to { opacity: 1; transform: translateX(0); } }`,
    `@keyframes cmsSlideRight { from { opacity: 0; transform: translateX(-24px); } to { opacity: 1; transform: translateX(0); } }`,
    `@keyframes cmsZoomIn { from { opacity: 0; transform: scale(0.94); } to { opacity: 1; transform: scale(1); } }`,
    `@keyframes cmsFloat { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-10px); } }`,
    `@keyframes cmsFloatSlow { 0%, 100% { transform: translate(0px, 0px); } 33% { transform: translate(6px, -8px); } 66% { transform: translate(-5px, -4px); } }`,
    `@keyframes cmsBob { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-14px); } }`,
    `@keyframes cmsPulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.06); } }`,
    `@keyframes cmsGlowPulse { 0%, 100% { filter: brightness(1); } 50% { filter: brightness(1.18); } }`,
    `@keyframes cmsSpinSlow { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`,
    `@keyframes cmsShimmer { 0%, 100% { opacity: 0.45; } 50% { opacity: 0.95; } }`,
  ];

  const animMap = {
    'fade-in': 'cmsFadeIn',
    'fade-up': 'cmsFadeUp',
    'fade-down': 'cmsFadeDown',
    'slide-left': 'cmsSlideLeft',
    'slide-right': 'cmsSlideRight',
    'zoom-in': 'cmsZoomIn',
  };

  const loopMap = {
    float: 'cmsFloat',
    'float-slow': 'cmsFloatSlow',
    bob: 'cmsBob',
    pulse: 'cmsPulse',
    'glow-pulse': 'cmsGlowPulse',
    'spin-slow': 'cmsSpinSlow',
    shimmer: 'cmsShimmer',
  };

  const hoverTransformMap = {
    lift: 'translateY(-4px)',
    'lift-lg': 'translateY(-8px)',
    scale: 'scale(1.02)',
  };

  const scopeRule = (id, rawCss) => {
    if (!rawCss || !String(rawCss).trim()) return;
    const text = String(rawCss).trim();
    if (text.includes('selector')) {
      rules.push(text.replace(/selector/g, `[data-bid="${id}"]`));
    } else if (text.includes('{')) {
      rules.push(text);
    } else {
      rules.push(`[data-bid="${id}"] { ${text} }`);
    }
  };

  const pushVisibilityMedia = (id, vis) => {
    if (isEditing || !vis) return;
    if (vis.desktop === false) {
      rules.push(`@media (min-width: 1024px) { [data-bid="${id}"] { display: none !important; } }`);
    }
    if (vis.tablet === false) {
      rules.push(`@media (min-width: 640px) and (max-width: 1023px) { [data-bid="${id}"] { display: none !important; } }`);
    }
    if (vis.mobile === false) {
      rules.push(`@media (max-width: 639px) { [data-bid="${id}"] { display: none !important; } }`);
    }
  };

  const pushAnimation = (id, anim) => {
    if (!anim) return;
    const parts = [];
    if (anim.entrance && anim.entrance !== 'none' && animMap[anim.entrance]) {
      const kf = animMap[anim.entrance];
      const dur = Number(anim.durationMs) || 500;
      const delay = Number(anim.delayMs) || 0;
      if (anim.scrollReveal && !isEditing) {
        rules.push(
          `[data-bid="${id}"][data-cms-reveal="pending"] { opacity: 0; }`
        );
        rules.push(
          `[data-bid="${id}"][data-cms-reveal="in"] { animation: ${kf} ${dur}ms cubic-bezier(0.22,1,0.36,1) ${delay}ms both; }`
        );
      } else {
        parts.push(`${kf} ${dur}ms cubic-bezier(0.22,1,0.36,1) ${delay}ms both`);
      }
    }
    if (anim.loop && anim.loop !== 'none' && loopMap[anim.loop]) {
      const lkf = loopMap[anim.loop];
      const ldur = Number(anim.loopDurationMs) || 5000;
      const ldelay = Number(anim.loopDelayMs) || 0;
      parts.push(`${lkf} ${ldur}ms ease-in-out ${ldelay}ms infinite`);
    }
    if (parts.length > 0) {
      rules.push(`[data-bid="${id}"] { animation: ${parts.join(', ')}; }`);
    }
  };

  for (const sec of builderData?.sections || []) {
    pushVisibilityMedia(sec.id, sec.settings?.visibility);
    pushAnimation(sec.id, sec.settings?.animation);
    scopeRule(sec.id, sec.settings?.customCss);

    if (Array.isArray(sec.settings?.floatingLayers)) {
      sec.settings.floatingLayers.forEach((layer, lIdx) => {
        if (!layer || !layer.loopAnimation || layer.loopAnimation === 'none') return;
        const lkf = loopMap[layer.loopAnimation];
        if (!lkf) return;
        const lid = layer.id || `${sec.id}_fl_${lIdx}`;
        const ldur = Number(layer.loopDurationMs) || 6000;
        const ldelay = Number(layer.loopDelayMs) || 0;
        rules.push(
          `[data-fl-id="${lid}"] { animation: ${lkf} ${ldur}ms ease-in-out ${ldelay}ms infinite; }`
        );
      });
    }

    const walkWidget = (w) => {
      if (!w) return;
      const s = w.style || {};
      const adv = w.advanced || {};
      pushVisibilityMedia(w.id, adv.visibility);
      pushAnimation(w.id, adv.animation);
      scopeRule(w.id, adv.customCss);

      const hoverDecls = [];
      if (s.hoverEffect && hoverTransformMap[s.hoverEffect]) {
        hoverDecls.push(`transform: ${hoverTransformMap[s.hoverEffect]};`);
      }
      if (s.hoverEffect === 'glow') {
        hoverDecls.push(`box-shadow: 0 12px 28px -6px rgba(194, 89, 114, 0.3); border-color: #C25972 !important;`);
      }
      if (s.hoverEffect === 'dim') {
        hoverDecls.push(`opacity: 0.88;`);
      }
      if (s.hoverBg) hoverDecls.push(`background-color: ${s.hoverBg} !important;`);
      if (s.hoverColor) hoverDecls.push(`color: ${s.hoverColor} !important;`);
      if (s.hoverBorderColor) hoverDecls.push(`border-color: ${s.hoverBorderColor} !important;`);
      if (hoverDecls.length) {
        rules.push(`[data-bid="${w.id}"]:hover { ${hoverDecls.join(' ')} }`);
      }
      if (w.widgetType === 'INNER_ROW' && Array.isArray(w.content?.columns)) {
        for (const ic of w.content.columns) {
          for (const cw of ic.widgets || []) walkWidget(cw);
        }
      }
    };

    for (const col of sec.columns || []) {
      scopeRule(col.id, col.settings?.customCss);
      for (const w of col.widgets || []) walkWidget(w);
    }
  }

  const customFontRules = generateCustomFontsCss(builderData?.pageSettings?.customFonts);
  if (customFontRules) {
    rules.unshift(customFontRules);
  }

  if (builderData?.pageSettings?.customCss) {
    rules.push(builderData.pageSettings.customCss);
  }

  return rules.join('\n');
}
