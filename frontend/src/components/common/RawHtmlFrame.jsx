import { useEffect, useMemo, useRef, useState } from 'react';

const BRIDGE_SCRIPT = `<script>(function(){
function h(){var b=document.body;if(!b)return 0;var r=b.getBoundingClientRect();return Math.ceil(r.bottom+(window.scrollY||0))}
function send(){parent.postMessage({__rawFrame:1,type:'height',height:h()},'*')}
if(window.ResizeObserver&&document.body){new ResizeObserver(send).observe(document.body)}
window.addEventListener('load',send);window.addEventListener('resize',send);
document.addEventListener('click',function(e){var a=e.target&&e.target.closest&&e.target.closest('a[href="#funnel-checkout"]');if(a){e.preventDefault();parent.postMessage({__rawFrame:1,type:'checkout'},'*')}});
send();setTimeout(send,300);setTimeout(send,1200);
})();<\/script>`;

function injectBridge(html) {
  const src = String(html || '');
  const idx = src.toLowerCase().lastIndexOf('</body>');
  if (idx === -1) return `${src}${BRIDGE_SCRIPT}`;
  return `${src.slice(0, idx)}${BRIDGE_SCRIPT}${src.slice(idx)}`;
}

/**
 * Renders sanitized standalone HTML in a locked-down iframe:
 * - no same-origin access (opaque origin), no forms
 * - only our tiny bridge script runs (auto-height + #funnel-checkout clicks via postMessage)
 */
export function RawHtmlFrame({ html, title = 'Page', onCheckoutClick, className = '' }) {
  const ref = useRef(null);
  const [height, setHeight] = useState(480);
  const srcDoc = useMemo(() => injectBridge(html), [html]);

  useEffect(() => {
    const onMessage = (e) => {
      if (!ref.current || e.source !== ref.current.contentWindow) return;
      const data = e.data;
      if (!data || data.__rawFrame !== 1) return;
      if (data.type === 'height' && Number.isFinite(data.height)) {
        setHeight(Math.max(60, Math.min(60000, data.height)));
      } else if (data.type === 'checkout') {
        onCheckoutClick?.();
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onCheckoutClick]);

  return (
    <iframe
      ref={ref}
      title={title}
      srcDoc={srcDoc}
      sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
      scrolling="no"
      style={{ height }}
      className={`block w-full border-0 bg-white ${className}`}
    />
  );
}
