import { useEffect, useMemo, useRef, useState } from 'react';

const BRIDGE_SCRIPT = '<script>' + String.raw`(function(){
var slotEl=null;
var slotReservedHeight=0;
function findOrCreateSlot(){
  var existing=document.querySelector('[data-funnel-checkout]');
  if(existing){
    existing.innerHTML='';
    existing.style.cssText='display:block;width:100%;border:0;background:transparent;padding:0;margin:24px auto;box-sizing:border-box;';
    existing.setAttribute('data-funnel-checkout-slot','1');
    return existing;
  }
  var walker=document.createTreeWalker(document.body,NodeFilter.SHOW_COMMENT,null);
  var node;
  while((node=walker.nextNode())){
    if(/^\s*FUNNEL_CHECKOUT\s*$/i.test(node.nodeValue||'')){
      var d=document.createElement('div');
      d.setAttribute('data-funnel-checkout-slot','1');
      d.style.cssText='display:block;width:100%;border:0;background:transparent;padding:0;margin:24px auto;box-sizing:border-box;';
      node.parentNode.replaceChild(d,node);
      return d;
    }
  }
  var textWalker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,null);
  var tn;
  while((tn=textWalker.nextNode())){
    if(/\{\{\s*FUNNEL_CHECKOUT\s*\}\}/i.test(tn.nodeValue||'')){
      var d2=document.createElement('div');
      d2.setAttribute('data-funnel-checkout-slot','1');
      d2.style.cssText='display:block;width:100%;border:0;background:transparent;padding:0;margin:24px auto;box-sizing:border-box;';
      tn.parentNode.replaceChild(d2,tn);
      return d2;
    }
  }
  return null;
}
function docHeight(){
  var b=document.body;
  var de=document.documentElement;
  if(!b)return 0;
  var r=b.getBoundingClientRect();
  var maxBottom=Math.ceil(r.bottom+(window.scrollY||0));
  return Math.max(maxBottom,b.scrollHeight||0,de?de.scrollHeight||0:0);
}
function send(){
  if(!document.body)return;
  if(!slotEl){slotEl=findOrCreateSlot();}
  if(slotEl&&slotReservedHeight>0){
    slotEl.style.minHeight=slotReservedHeight+'px';
    slotEl.style.height=slotReservedHeight+'px';
  }
  var slotInfo=null;
  if(slotEl){
    var sr=slotEl.getBoundingClientRect();
    slotInfo={
      top:Math.round(sr.top+(window.scrollY||0)),
      left:Math.round(sr.left+(window.scrollX||0)),
      width:Math.round(sr.width)
    };
  }
  parent.postMessage({__rawFrame:1,type:'layout',height:docHeight(),hasSlot:!!slotEl,slot:slotInfo},'*');
}
window.addEventListener('message',function(e){
  var d=e.data;
  if(!d||d.__rawParent!==1)return;
  if(d.type==='slotHeight'&&Number.isFinite(d.height)){
    slotReservedHeight=Math.max(0,Math.ceil(d.height));
    if(!slotEl)slotEl=findOrCreateSlot();
    if(slotEl){
      slotEl.style.minHeight=slotReservedHeight+'px';
      slotEl.style.height=slotReservedHeight+'px';
    }
    send();
  }else if(d.type==='scrollToSlot'){
    if(!slotEl)slotEl=findOrCreateSlot();
    if(slotEl){
      var sr=slotEl.getBoundingClientRect();
      parent.postMessage({__rawFrame:1,type:'scrollTo',y:Math.round(sr.top+(window.scrollY||0))},'*');
    }
  }
});
document.addEventListener('click',function(e){
  var t=e.target;
  if(!t||!t.closest)return;
  var checkoutBtn=t.closest('a[href="#funnel-checkout"],button[data-checkout],[data-action="checkout"],button[formaction="#funnel-checkout"]');
  if(checkoutBtn){
    e.preventDefault();
    parent.postMessage({__rawFrame:1,type:'checkout',label:(checkoutBtn.innerText||'').trim().slice(0,80)},'*');
    return;
  }
  var anchor=t.closest('a[href]');
  if(anchor){
    var href=anchor.getAttribute('href')||'';
    if(href.charAt(0)==='#'&&href.length>1){
      var targetEl=document.getElementById(href.slice(1));
      if(targetEl){
        e.preventDefault();
        var tr=targetEl.getBoundingClientRect();
        parent.postMessage({__rawFrame:1,type:'scrollTo',y:Math.round(tr.top+(window.scrollY||0))},'*');
        return;
      }
    }
    if(/^tel:/i.test(href)||/wa\.me|whatsapp\.com/i.test(href)){
      parent.postMessage({__rawFrame:1,type:'ctaClick',kind:/^tel:/i.test(href)?'phone':'whatsapp',href:href.slice(0,180),label:(anchor.innerText||'').trim().slice(0,80)},'*');
    }else if(/^https?:/i.test(href)){
      parent.postMessage({__rawFrame:1,type:'ctaClick',kind:'link',href:href.slice(0,180),label:(anchor.innerText||'').trim().slice(0,80)},'*');
    }
  }
});
function watchImages(){
  var imgs=document.querySelectorAll('img');
  for(var i=0;i<imgs.length;i++){
    if(!imgs[i].complete){imgs[i].addEventListener('load',send,{once:true});imgs[i].addEventListener('error',send,{once:true});}
  }
}
if(window.ResizeObserver&&document.body){new ResizeObserver(send).observe(document.body);}
if(document.fonts&&document.fonts.ready){document.fonts.ready.then(send);}
window.addEventListener('load',function(){watchImages();send();});
window.addEventListener('resize',send);
watchImages();
send();
setTimeout(send,250);
setTimeout(send,900);
setTimeout(send,2000);
})();` + '</script>';

function absolutizeUploadsUrls(html, origin) {
  if (!origin) return html;
  return String(html || '')
    .replace(/(\b(?:src|poster|href)\s*=\s*["'])\/uploads\//gi, `$1${origin}/uploads/`)
    .replace(/(url\(\s*["']?)\/uploads\//gi, `$1${origin}/uploads/`);
}

function injectBridge(html, origin) {
  const src = absolutizeUploadsUrls(html, origin);
  const idx = src.toLowerCase().lastIndexOf('</body>');
  if (idx === -1) return `${src}${BRIDGE_SCRIPT}`;
  return `${src.slice(0, idx)}${BRIDGE_SCRIPT}${src.slice(idx)}`;
}

/**
 * Renders sanitized standalone HTML inside ONE locked-down iframe:
 * - NO allow-same-origin, NO allow-forms (opaque origin)
 * - Auto-height via ResizeObserver + image/font load observers + postMessage
 * - Optional checkoutSlot overlay synced accurately to <!-- FUNNEL_CHECKOUT --> position
 *   without ever splitting the HTML document or duplicating <head> CSS.
 */
export function RawHtmlFrame({
  html,
  title = 'Page',
  checkoutSlot = null,
  onCheckoutClick,
  onCtaClick,
  className = '',
}) {
  const wrapperRef = useRef(null);
  const iframeRef = useRef(null);
  const slotOverlayRef = useRef(null);

  const [height, setHeight] = useState(480);
  const [slotState, setSlotState] = useState({ hasSlot: false, top: 0, left: 0, width: 0 });
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const srcDoc = useMemo(() => injectBridge(html, origin), [html, origin]);

  const useInlineOverlay =
    Boolean(checkoutSlot) && slotState.hasSlot && slotState.width >= 300;

  // Send real React checkout slot height back into the iframe so content flows naturally below it
  useEffect(() => {
    if (!useInlineOverlay || !slotOverlayRef.current || !iframeRef.current?.contentWindow) {
      return undefined;
    }
    const postSlotHeight = () => {
      const h = slotOverlayRef.current?.getBoundingClientRect().height || 0;
      if (h > 0) {
        iframeRef.current?.contentWindow?.postMessage(
          { __rawParent: 1, type: 'slotHeight', height: Math.ceil(h) },
          '*'
        );
      }
    };
    const ro = new ResizeObserver(postSlotHeight);
    ro.observe(slotOverlayRef.current);
    postSlotHeight();
    const t = setTimeout(postSlotHeight, 250);
    return () => {
      ro.disconnect();
      clearTimeout(t);
    };
  }, [useInlineOverlay, srcDoc]);

  useEffect(() => {
    const onMessage = (e) => {
      if (!iframeRef.current || e.source !== iframeRef.current.contentWindow) return;
      const data = e.data;
      if (!data || data.__rawFrame !== 1) return;

      if (data.type === 'layout' || data.type === 'height') {
        if (Number.isFinite(data.height)) {
          setHeight(Math.max(80, Math.min(60000, data.height)));
        }
        if (data.hasSlot && data.slot) {
          setSlotState({
            hasSlot: true,
            top: Number(data.slot.top) || 0,
            left: Number(data.slot.left) || 0,
            width: Number(data.slot.width) || 0,
          });
        } else if (data.type === 'layout') {
          setSlotState((prev) => (prev.hasSlot ? { hasSlot: false, top: 0, left: 0, width: 0 } : prev));
        }
      } else if (data.type === 'checkout') {
        onCheckoutClick?.(data.label || '');
      } else if (data.type === 'scrollTo' && Number.isFinite(data.y)) {
        const wrapperTop =
          (wrapperRef.current?.getBoundingClientRect().top || 0) + (window.scrollY || 0);
        window.scrollTo({ top: Math.max(0, wrapperTop + data.y - 16), behavior: 'smooth' });
      } else if (data.type === 'ctaClick') {
        onCtaClick?.(data);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onCheckoutClick, onCtaClick]);

  return (
    <div ref={wrapperRef} className="relative w-full">
      <iframe
        ref={iframeRef}
        title={title}
        srcDoc={srcDoc}
        sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
        scrolling="no"
        style={{ height }}
        className={`block w-full border-0 bg-white ${className}`}
      />

      {useInlineOverlay && (
        <div
          id="live-funnel-checkout"
          ref={slotOverlayRef}
          style={{
            top: slotState.top,
            left: slotState.left,
            width: slotState.width,
          }}
          className="absolute z-20 px-3 py-4 sm:px-4"
        >
          <div className="mx-auto max-w-5xl">{checkoutSlot}</div>
        </div>
      )}

      {Boolean(checkoutSlot) && !useInlineOverlay && (
        <section
          id="live-funnel-checkout"
          className="border-t border-[#E6DCDF] bg-[#FAF7F5] px-4 py-12 sm:px-6"
        >
          <div className="mx-auto max-w-5xl">{checkoutSlot}</div>
        </section>
      )}
    </div>
  );
}
