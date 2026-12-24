import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { BlushBloomMark } from './BotanicalVisuals';

const NAV_ITEMS = [
  { label: 'Home', id: 'home' },
  { label: 'Our Collection', id: 'collection' },
  { label: 'Custom Bouquets', id: 'custom-bouquets' },
  { label: 'About Us', id: 'about' },
  { label: 'Contact', id: 'contact' },
];

export function Navbar() {
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToSection = (sectionId: string) => {
    setMenuOpen(false);
    if (location.pathname !== '/') {
      navigate('/');
      window.setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
      return;
    }
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-colors duration-300 ${
        scrolled
          ? 'bg-[#FFF8F3]/92 dark:bg-[#1B1317]/92 backdrop-blur-md border-b border-[#45343A]/8 dark:border-[#F7ECEE]/10'
          : 'bg-[#FFF8F3]/80 dark:bg-[#1B1317]/80 backdrop-blur-sm border-b border-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-18 flex items-center justify-between gap-6">
        {/* Zone 1: Brand Wordmark (tap logo to open Admin Panel) */}
        <Link
          to="/admin"
          onClick={() => setMenuOpen(false)}
          className="inline-flex items-center gap-2 text-[#45343A] dark:text-[#F7ECEE] whitespace-nowrap shrink-0 group"
          aria-label="Blush & Bloom — Open Admin Panel"
          title="Open Admin Panel"
        >
          <BlushBloomMark className="w-11 h-11 transition-transform duration-300 group-hover:scale-105" />
          <span className="font-display text-2xl font-semibold tracking-tight leading-none">
            Blush &amp; Bloom
          </span>
        </Link>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#45343A]/80 dark:text-[#F7ECEE]/80"
        >
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollToSection(item.id)}
              className="relative py-1 whitespace-nowrap shrink-0 hover:text-[#A95F73] dark:hover:text-[#F8DDE3] transition-colors after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[1px] after:w-0 after:bg-[#C98294] after:transition-all after:duration-200 hover:after:w-full cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Theme Toggle + Primary Action */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
            title={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
            className="w-10 h-10 rounded-full flex items-center justify-center text-[#45343A]/80 dark:text-[#F7ECEE]/85 hover:bg-[#F8DDE3]/70 dark:hover:bg-[#31242A] transition-colors cursor-pointer shrink-0"
          >
            {theme === 'light' ? (
              <Moon className="w-[18px] h-[18px]" strokeWidth={1.6} />
            ) : (
              <Sun className="w-[18px] h-[18px]" strokeWidth={1.6} />
            )}
          </button>

          <button
            type="button"
            onClick={() => scrollToSection('custom-bouquets')}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-[#C98294] hover:bg-[#A95F73] text-white text-sm font-medium whitespace-nowrap shrink-0 transition-all duration-200 shadow-[0_8px_20px_-8px_rgba(201,130,148,0.65)] hover:-translate-y-0.5 cursor-pointer"
          >
            Order Now
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            className="lg:hidden w-10 h-10 rounded-full flex items-center justify-center text-[#45343A] dark:text-[#F7ECEE] hover:bg-[#F8DDE3]/70 dark:hover:bg-[#31242A] transition-colors cursor-pointer shrink-0"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Animated Mobile Navigation Drawer */}
      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            key="mobile-nav"
            aria-label="Mobile navigation"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="lg:hidden absolute inset-x-0 top-full bg-[#FFF8F3] dark:bg-[#1B1317] border-b border-[#45343A]/10 dark:border-[#F7ECEE]/10 shadow-[0_18px_40px_-20px_rgba(69,52,58,0.2)]"
          >
            <div className="px-6 py-6 flex flex-col gap-1">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  className="text-left py-3 px-2 text-base font-medium text-[#45343A] dark:text-[#F7ECEE] hover:text-[#A95F73] dark:hover:text-[#F8DDE3] border-b border-[#45343A]/6 dark:border-[#F7ECEE]/8 last:border-b-0 transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
              <div className="pt-4">
                <button
                  type="button"
                  onClick={() => scrollToSection('custom-bouquets')}
                  className="w-full py-3 rounded-full bg-[#C98294] hover:bg-[#A95F73] text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  Order Now
                </button>
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
