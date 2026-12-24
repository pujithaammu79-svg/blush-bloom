import { Instagram } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { buildGeneralWhatsAppMessage, buildWhatsAppUrl } from '../lib/whatsapp';
import { BlushBloomMark } from './BotanicalVisuals';
import { WhatsAppIcon } from './WhatsAppFloatingButton';

export function Footer() {
  const { settings } = useStore();
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    buildGeneralWhatsAppMessage()
  );
  const instagramHandle = settings.instagramUsername.replace(/^@/, '').trim();
  const instagramUrl = instagramHandle
    ? `https://instagram.com/${instagramHandle}`
    : 'https://instagram.com';

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <footer className="border-t border-[#45343A]/10 dark:border-[#F7ECEE]/10 bg-[#FFF8F3] dark:bg-[#1B1317] text-[#45343A] dark:text-[#F7ECEE]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#45343A]/8 dark:border-[#F7ECEE]/10">
          {/* Brand (tap logo to open Admin Panel) */}
          <div className="md:col-span-5 space-y-3">
            <Link
              to="/admin"
              aria-label="Blush & Bloom — Open Admin Panel"
              title="Open Admin Panel"
              className="inline-flex items-center gap-2 group"
            >
              <BlushBloomMark className="w-14 h-14 transition-transform duration-300 group-hover:scale-105" />
              <span className="font-display text-2xl font-semibold group-hover:text-[#A95F73] dark:group-hover:text-[#F8DDE3] transition-colors">
                Blush &amp; Bloom
              </span>
            </Link>
            <p className="font-display italic text-lg text-[#A95F73] dark:text-[#F8DDE3]">
              “Flowers That Last, Memories That Bloom.”
            </p>
            <p className="text-sm text-[#45343A]/70 dark:text-[#F7ECEE]/70 max-w-sm leading-relaxed">
              Handcrafted pipe-cleaner bouquets thoughtfully made for birthdays, anniversaries,
              celebrations, and timeless gifting.
            </p>
          </div>

          {/* Quick links */}
          <div className="md:col-span-4 space-y-3">
            <h3 className="font-display text-lg font-semibold">Quick Links</h3>
            <ul className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-sm text-[#45343A]/75 dark:text-[#F7ECEE]/75">
              <li>
                <button
                  type="button"
                  onClick={() => scrollTo('home')}
                  className="hover:text-[#A95F73] dark:hover:text-[#F8DDE3] transition-colors cursor-pointer"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollTo('collection')}
                  className="hover:text-[#A95F73] dark:hover:text-[#F8DDE3] transition-colors cursor-pointer"
                >
                  Collection
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollTo('custom-bouquets')}
                  className="hover:text-[#A95F73] dark:hover:text-[#F8DDE3] transition-colors cursor-pointer"
                >
                  Custom Orders
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollTo('about')}
                  className="hover:text-[#A95F73] dark:hover:text-[#F8DDE3] transition-colors cursor-pointer"
                >
                  About
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollTo('contact')}
                  className="hover:text-[#A95F73] dark:hover:text-[#F8DDE3] transition-colors cursor-pointer"
                >
                  Contact
                </button>
              </li>
              <li>
                <Link
                  to="/admin"
                  className="hover:text-[#A95F73] dark:hover:text-[#F8DDE3] transition-colors"
                >
                  Admin
                </Link>
              </li>
            </ul>
          </div>

          {/* Connect */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="font-display text-lg font-semibold">Connect</h3>
            <div className="flex items-center gap-3">
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow Blush & Bloom on Instagram"
                className="w-10 h-10 rounded-full border border-[#45343A]/15 dark:border-[#F7ECEE]/20 flex items-center justify-center hover:border-[#C98294] hover:text-[#A95F73] dark:hover:text-[#F8DDE3] transition-colors"
              >
                <Instagram className="w-[18px] h-[18px]" strokeWidth={1.6} />
              </a>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Chat with Blush & Bloom on WhatsApp"
                className="w-10 h-10 rounded-full border border-[#45343A]/15 dark:border-[#F7ECEE]/20 flex items-center justify-center hover:border-[#C98294] hover:text-[#A95F73] dark:hover:text-[#F8DDE3] transition-colors"
              >
                <WhatsAppIcon className="w-[18px] h-[18px]" />
              </a>
            </div>
            {instagramHandle && (
              <p className="text-xs text-[#45343A]/60 dark:text-[#F7ECEE]/60">@{instagramHandle}</p>
            )}
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#45343A]/60 dark:text-[#F7ECEE]/60">
          <p>© 2026 Blush &amp; Bloom. All Rights Reserved.</p>
          <p>Handcrafted with care · Made to last</p>
        </div>
      </div>
    </footer>
  );
}
