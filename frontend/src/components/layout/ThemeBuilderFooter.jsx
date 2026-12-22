import { Link } from 'react-router-dom';
import { useAdminMockStore } from '../../store/adminMockStore';
import { Footer } from './Footer';
import { MegaBazaarFooter } from './MegaBazaarFooter';
import { TechMallFooter } from './TechMallFooter';
import { OrganicFooter } from './OrganicFooter';
import { CitrusFooter } from './CitrusFooter';
import { PageBuilderRenderer } from '../../features/cms/builder/PageBuilderRenderer';
import { hasCustomBuilderSections } from '../../hooks/useActiveThemeParts';

// Minimal Centered Studio Footer ('minimal-center')
function MinimalCenterFooter() {
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName) || 'Studio';
  return (
    <footer className="mt-14 border-t border-[#E5E0D8] bg-[#FAF8F5] py-12 pb-28 text-center text-[#141414] md:pb-12">
      <div className="mx-auto max-w-4xl space-y-5 px-4">
        <p className="font-serif text-2xl tracking-[0.14em]">{storeName.toUpperCase()}</p>
        <div className="flex flex-wrap justify-center gap-6 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#66635E]">
          <Link to="/shop" className="hover:text-[#141414]">Shop</Link>
          <Link to="/campaigns" className="hover:text-[#141414]">Offers</Link>
          <Link to="/track-order" className="hover:text-[#141414]">Track Order</Link>
          <Link to="/account" className="hover:text-[#141414]">Account</Link>
          <Link to="/cart" className="hover:text-[#141414]">Bag</Link>
        </div>
        <p className="text-[11px] text-[#66635E]">
          © {new Date().getFullYear()} {storeName}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}

// Noir Editorial Footer ('luxury-dark')
function NoirEditorialFooter() {
  const storeName = useAdminMockStore((s) => s.generalSettings.storeName) || 'Maison';
  return (
    <footer className="mt-14 bg-[#1F171A] text-[#FAF7F5]">
      <div className="mx-auto grid max-w-[1400px] gap-8 px-6 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#C25972]">
            Private Edit
          </p>
          <h3 className="mt-2 font-serif text-3xl font-normal">{storeName}</h3>
          <p className="mt-3 max-w-md text-xs leading-relaxed text-[#FAF7F5]/70">
            Thoughtfully curated everyday essentials delivered nationwide with effortless returns and Cash on Delivery.
          </p>
        </div>
        <div>
          <h4 className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#FAF7F5]/60">Explore</h4>
          <ul className="mt-4 space-y-2.5 text-xs">
            <li><Link to="/shop" className="hover:text-[#C25972]">All Collections</Link></li>
            <li><Link to="/campaigns" className="hover:text-[#C25972]">Exclusive Offers</Link></li>
            <li><Link to="/wishlist" className="hover:text-[#C25972]">Saved Wishlist</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#FAF7F5]/60">Care</h4>
          <ul className="mt-4 space-y-2.5 text-xs">
            <li><Link to="/track-order" className="hover:text-[#C25972]">Track Order</Link></li>
            <li><Link to="/account" className="hover:text-[#C25972]">Member Account</Link></li>
            <li><Link to="/login" className="hover:text-[#C25972]">Sign In</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 pb-24 text-center text-[11px] text-[#FAF7F5]/50 md:pb-4">
        © {new Date().getFullYear()} {storeName} · Noir Editorial Footer
      </div>
    </footer>
  );
}

export function ThemeBuilderFooter({ variant, template }) {
  if (hasCustomBuilderSections(template)) {
    return (
      <footer className="mt-10 w-full">
        <PageBuilderRenderer builderData={template.builderData} />
      </footer>
    );
  }
  if (variant === 'luxury-dark') return <NoirEditorialFooter />;
  if (variant === 'megastore') return <MegaBazaarFooter />;
  if (variant === 'minimal-center') return <MinimalCenterFooter />;
  if (variant === 'tech-grid') return <TechMallFooter />;
  if (variant === 'organic-warm') return <OrganicFooter />;
  if (variant === 'citrus-meadow') return <CitrusFooter />;
  return <Footer />;
}
