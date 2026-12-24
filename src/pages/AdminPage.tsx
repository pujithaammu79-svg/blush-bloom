import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore';
import {
  ArrowLeft,
  Bell,
  BellRing,
  Eye,
  EyeOff,
  FolderOpen,
  Image,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MessageSquareHeart,
  Moon,
  Package,
  Settings,
  ShoppingBag,
  Sun,
  VolumeX,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AdminCategoriesTab } from '../components/admin/AdminCategoriesTab';
import { AdminEnquiriesTab } from '../components/admin/AdminEnquiriesTab';
import { AdminGalleryTab } from '../components/admin/AdminGalleryTab';
import { AdminProductsTab } from '../components/admin/AdminProductsTab';
import { AdminRequestsTab } from '../components/admin/AdminRequestsTab';
import { AdminSettingsTab } from '../components/admin/AdminSettingsTab';
import { AdminTestimonialsTab } from '../components/admin/AdminTestimonialsTab';
import { BlushBloomMark } from '../components/BotanicalVisuals';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { useTheme } from '../context/ThemeContext';
import {
  AdminGateStatus,
  fetchAdminGateStatus,
  logoutAdminGate,
  setupAdminPassword,
  verifyAdminPassword,
} from '../lib/adminGate';
import {
  STARTER_CATEGORIES,
  STARTER_GALLERY,
  STARTER_PRODUCTS,
  STARTER_TESTIMONIALS,
} from '../lib/defaults';
import { db } from '../lib/firebase';
import {
  fetchAdmins,
  fetchEnquiries,
  seedStarterStorefront,
} from '../lib/firestore';
import {
  getNotificationPermission,
  requestOrderNotificationPermission,
  showOrderNotification,
  startFifteenSecondOrderRing,
  stopOrderRing,
  unlockOrderAudio,
} from '../lib/orderAlert';
import { AdminRecord, CustomRequest, Enquiry } from '../types';

type AdminTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'gallery'
  | 'requests'
  | 'enquiries'
  | 'testimonials'
  | 'settings';

const NAV_TABS: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'products', label: 'Bouquet Rows', icon: Package },
  { id: 'requests', label: 'Incoming Orders', icon: ShoppingBag },
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'categories', label: 'Categories', icon: FolderOpen },
  { id: 'gallery', label: 'Gallery', icon: Image },
  { id: 'enquiries', label: 'Enquiries', icon: Mail },
  { id: 'testimonials', label: 'Testimonials', icon: MessageSquareHeart },
  { id: 'settings', label: 'Store Settings', icon: Settings },
];

export function AdminPage() {
  const { user, authReady, isAdmin, isSuperAdmin, checkingRole, authError, signInWithGoogle, logout } =
    useAuth();
  const { theme, toggleTheme } = useTheme();
  const {
    settings,
    categories,
    products,
    gallery,
    testimonials,
    isUsingStarterFallbacks,
    refreshStore,
  } = useStore();

  // Server-side Admin Passcode Gate state
  const [gateStatus, setGateStatus] = useState<AdminGateStatus | null>(null);
  const [gateLoading, setGateLoading] = useState(true);
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [gateSubmitting, setGateSubmitting] = useState(false);
  const [gateError, setGateError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('products');
  const [requests, setRequests] = useState<CustomRequest[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [admins, setAdmins] = useState<AdminRecord[]>([]);
  const [loadingPrivate, setLoadingPrivate] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState<string | null>(null);

  // Real-time Order Alert state (15s ring + OS notification)
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => getNotificationPermission());
  const [isRinging, setIsRinging] = useState(false);
  const [incomingOrderAlert, setIncomingOrderAlert] = useState<CustomRequest | null>(null);
  const seenOrderIdsRef = useRef<Set<string> | null>(null);

  // Load passcode gate session on mount
  useEffect(() => {
    let active = true;
    fetchAdminGateStatus()
      .then((status) => {
        if (active) setGateStatus(status);
      })
      .catch((err) => {
        if (active) {
          setGateStatus({ configured: true, mode: 'env', unlocked: false });
          setGateError(
            err instanceof Error
              ? err.message
              : 'Unable to reach the admin authentication API.'
          );
        }
      })
      .finally(() => {
        if (active) setGateLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Stop ringing if leaving Admin completely
  useEffect(() => {
    return () => {
      stopOrderRing();
    };
  }, []);

  const triggerOrderAlert = useCallback((order: CustomRequest) => {
    setIncomingOrderAlert(order);
    setIsRinging(true);
    startFifteenSecondOrderRing(() => {
      setIsRinging(false);
    });
    void showOrderNotification(
      'New Blush & Bloom Order!',
      `${order.customerName} ordered ${order.quantity} × ${order.preferredFlowers || order.bouquetType}`
    );
  }, []);

  const handleStopRing = useCallback(() => {
    stopOrderRing();
    setIsRinging(false);
  }, []);

  const handleEnableAlerts = useCallback(async () => {
    const result = await requestOrderNotificationPermission();
    setNotificationPermission(result);
    if (result === 'granted') {
      void showOrderNotification(
        'Blush & Bloom Alerts Enabled',
        'You will receive a notification and 15-second ring whenever a new order is placed.'
      );
    }
  }, []);

  const handleTestRing = useCallback(() => {
    void unlockOrderAudio();
    setIsRinging(true);
    startFifteenSecondOrderRing(() => {
      setIsRinging(false);
    });
    if (getNotificationPermission() === 'granted') {
      void showOrderNotification(
        'Test Order Alert (15s Ring)',
        'Your Blush & Bloom order notification and ring tone are working!'
      );
    }
  }, []);

  const loadPrivateData = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingPrivate(true);
    try {
      const [enqs, adm] = await Promise.all([
        fetchEnquiries().catch(() => []),
        isSuperAdmin ? fetchAdmins().catch(() => []) : Promise.resolve([]),
      ]);
      setEnquiries(enqs);
      setAdmins(adm);
    } finally {
      setLoadingPrivate(false);
    }
  }, [isAdmin, isSuperAdmin]);

  // Real-time Firestore listener for incoming orders
  useEffect(() => {
    if (!authReady || !isAdmin || !gateStatus?.unlocked) {
      seenOrderIdsRef.current = null;
      return;
    }

    void loadPrivateData();

    const q = query(
      collection(db, 'customRequests'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const docs: CustomRequest[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CustomRequest, 'id'>),
        }));
        setRequests(docs);

        if (seenOrderIdsRef.current === null) {
          seenOrderIdsRef.current = new Set(docs.map((d) => d.id));
          return;
        }

        const newOrders = docs.filter((d) => !seenOrderIdsRef.current!.has(d.id));
        for (const order of docs) {
          seenOrderIdsRef.current.add(order.id);
        }

        if (newOrders.length > 0) {
          triggerOrderAlert(newOrders[0]);
        }
      },
      (error) => {
        console.error('Real-time orders listener error:', error);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [authReady, isAdmin, gateStatus?.unlocked, loadPrivateData, triggerOrderAlert]);

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGateError(null);
    if (!passwordInput.trim()) {
      setGateError('Please enter the password.');
      return;
    }
    setGateSubmitting(true);
    try {
      await unlockOrderAudio();
      await verifyAdminPassword(passwordInput);
      setPasswordInput('');
      setShowPassword(false);
      setGateStatus((prev) =>
        prev ? { ...prev, unlocked: true } : { configured: true, mode: 'env', unlocked: true }
      );
    } catch (err) {
      setGateError(err instanceof Error ? err.message : 'Incorrect password.');
    } finally {
      setGateSubmitting(false);
    }
  };

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGateError(null);
    if (passwordInput.trim().length < 6) {
      setGateError('Please choose a password with at least 6 characters.');
      return;
    }
    if (passwordInput !== confirmPasswordInput) {
      setGateError('Passwords do not match.');
      return;
    }
    setGateSubmitting(true);
    try {
      await unlockOrderAudio();
      await setupAdminPassword(passwordInput);
      setPasswordInput('');
      setConfirmPasswordInput('');
      setShowPassword(false);
      setShowConfirmPassword(false);
      setGateStatus({ configured: true, mode: 'claimed', unlocked: true });
    } catch (err) {
      setGateError(err instanceof Error ? err.message : 'Could not save password.');
    } finally {
      setGateSubmitting(false);
    }
  };

  const handleManualLogout = async () => {
    handleStopRing();
    await logoutAdminGate();
    await logout();
    setGateStatus((prev) => (prev ? { ...prev, unlocked: false } : null));
  };

  const handleRefreshAll = async () => {
    await Promise.all([refreshStore(), loadPrivateData()]);
  };

  const handleSeedStarter = async () => {
    setSeeding(true);
    setSeedMessage(null);
    try {
      const res = await seedStarterStorefront();
      await handleRefreshAll();
      setSeedMessage(
        `Starter structure saved (${res.categories} categories, ${res.products} products, ${res.gallery} gallery slots, ${res.testimonials} placeholder reviews).`
      );
    } catch (err) {
      setSeedMessage(
        err instanceof Error ? `Setup failed: ${err.message}` : 'Unable to seed starter data.'
      );
    } finally {
      setSeeding(false);
    }
  };

  // Loading state
  if (gateLoading || !authReady || checkingRole) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF8F3] dark:bg-[#1B1317] text-[#45343A] dark:text-[#F7ECEE]">
        <Loader2 className="w-6 h-6 animate-spin text-[#C98294]" />
      </div>
    );
  }

  // Step 1: Server-Verified Admin Password Gate (persists until manual Sign Out)
  if (!gateStatus?.unlocked) {
    const isFirstRunSetup = gateStatus?.mode === 'unset';
    return (
      <div className="min-h-screen flex items-center justify-center px-5 py-10 bg-gradient-to-b from-[#F8DDE3]/55 to-[#FFF8F3] dark:from-[#2A1C23] dark:to-[#1B1317] text-[#45343A] dark:text-[#F7ECEE]">
        <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#261C21] p-8 sm:p-10 shadow-[0_24px_60px_-28px_rgba(69,52,58,0.28)] space-y-6">
          <div className="flex flex-col items-center justify-center gap-2 text-center">
            <BlushBloomMark className="w-24 h-24" />
            <span className="font-display text-3xl font-semibold">Blush &amp; Bloom</span>
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A95F73] dark:text-[#D99AA9]">
              <Lock className="w-3.5 h-3.5" />
              <span>{isFirstRunSetup ? 'Set Up Admin Password' : 'Owner Admin Lock'}</span>
            </p>
          </div>

          <p className="text-sm text-center text-[#45343A]/72 dark:text-[#F7ECEE]/72">
            {isFirstRunSetup
              ? 'Create your admin panel password once to protect the portal. Once unlocked, this device stays logged in until you manually sign out.'
              : 'Enter the owner password to open the Blush & Bloom Admin Panel. Once logged in, you stay signed in until you manually log out.'}
          </p>

          {gateError && (
            <p className="text-xs text-[#A95F73] bg-[#F8DDE3]/50 dark:bg-[#3A232B] px-4 py-2.5 rounded-xl text-center">
              {gateError}
            </p>
          )}

          <form
            onSubmit={isFirstRunSetup ? handleSetupSubmit : handleUnlockSubmit}
            className="space-y-4"
          >
            <div>
              <label htmlFor="admin-passcode" className="block text-xs font-medium mb-1.5">
                {isFirstRunSetup ? 'Choose Admin Password' : 'Admin Password'}
              </label>
              <div className="relative">
                <input
                  id="admin-passcode"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoFocus
                  autoComplete={isFirstRunSetup ? 'new-password' : 'current-password'}
                  placeholder="Enter password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full rounded-xl bg-[#FFF8F3] dark:bg-[#1E1519] border border-[#45343A]/15 dark:border-[#F7ECEE]/15 pl-4 pr-11 py-3 text-sm focus:border-[#C98294] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 flex items-center justify-center w-11 text-[#45343A]/55 dark:text-[#F7ECEE]/55 hover:text-[#A95F73] dark:hover:text-[#F8DDE3] transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {isFirstRunSetup && (
              <div>
                <label htmlFor="admin-passcode-confirm" className="block text-xs font-medium mb-1.5">
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    id="admin-passcode-confirm"
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    placeholder="Re-enter password"
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    className="w-full rounded-xl bg-[#FFF8F3] dark:bg-[#1E1519] border border-[#45343A]/15 dark:border-[#F7ECEE]/15 pl-4 pr-11 py-3 text-sm focus:border-[#C98294] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    title={showConfirmPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 flex items-center justify-center w-11 text-[#45343A]/55 dark:text-[#F7ECEE]/55 hover:text-[#A95F73] dark:hover:text-[#F8DDE3] transition-colors cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={gateSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-[#C98294] hover:bg-[#A95F73] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              {gateSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isFirstRunSetup ? 'Set Password & Open Admin' : 'Unlock Admin Panel'}</span>
            </button>
          </form>

          <div className="flex flex-col items-center gap-3 pt-2 border-t border-[#45343A]/8 dark:border-[#F7ECEE]/8">
            <PWAInstallButton />
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs text-[#45343A]/65 dark:text-[#F7ECEE]/65 hover:text-[#A95F73]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Storefront</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Step 2: Google Sign-In Gate (for Firestore verified admin permissions, persisted permanently)
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center px-5 bg-gradient-to-b from-[#F8DDE3]/50 to-[#FFF8F3] dark:from-[#2A1C23] dark:to-[#1B1317] text-[#45343A] dark:text-[#F7ECEE]">
        <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#261C21] p-8 sm:p-10 shadow-[0_24px_60px_-28px_rgba(69,52,58,0.28)] text-center space-y-6">
          <div className="flex flex-col items-center justify-center gap-2.5">
            <BlushBloomMark className="w-24 h-24" />
            <span className="font-display text-3xl font-semibold">Blush &amp; Bloom</span>
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-semibold">Connect Owner Account</h1>
            <p className="text-sm text-[#45343A]/72 dark:text-[#F7ECEE]/72">
              Sign in once with your authorized Google account to load live orders, ring alerts, and
              manage bouquet photos. You will remain signed in until you manually tap Sign Out.
            </p>
          </div>
          {authError && (
            <p className="text-xs text-[#A95F73] bg-[#F8DDE3]/50 dark:bg-[#3A232B] px-4 py-2.5 rounded-xl">
              {authError}
            </p>
          )}
          <button
            type="button"
            onClick={() => {
              void unlockOrderAudio();
              void signInWithGoogle();
            }}
            className="w-full py-3.5 px-6 rounded-full bg-[#C98294] hover:bg-[#A95F73] text-white text-sm font-medium transition-colors cursor-pointer"
          >
            Sign in with Google
          </button>
          <div className="flex flex-col items-center gap-2.5">
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => {
                void handleManualLogout();
              }}
              className="text-xs text-[#45343A]/60 dark:text-[#F7ECEE]/60 hover:text-[#A95F73] cursor-pointer"
            >
              Lock Admin Panel
            </button>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs text-[#45343A]/65 dark:text-[#F7ECEE]/65 hover:text-[#A95F73]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Storefront</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Authenticated non-admin gate
  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center px-5 bg-[#FFF8F3] dark:bg-[#1B1317] text-[#45343A] dark:text-[#F7ECEE]">
        <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#261C21] p-8 text-center space-y-5 shadow-[0_24px_60px_-28px_rgba(69,52,58,0.22)]">
          <BlushBloomMark className="w-20 h-20 mx-auto" />
          <h1 className="font-display text-3xl font-semibold">Access Restricted</h1>
          <p className="text-sm text-[#45343A]/75 dark:text-[#F7ECEE]/75">
            Signed in as <strong>{user.email}</strong>, which is not listed as an authorized Blush
            &amp; Bloom administrator.
          </p>
          <p className="text-[11px] font-mono bg-[#FFF8F3] dark:bg-[#1E1519] rounded-xl px-3 py-2 break-all text-[#45343A]/70 dark:text-[#F7ECEE]/70">
            UID: {user.uid}
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                void handleManualLogout();
              }}
              className="px-5 py-2.5 rounded-full bg-[#45343A] dark:bg-[#C98294] text-white text-sm font-medium cursor-pointer"
            >
              Sign Out
            </button>
            <Link
              to="/"
              className="px-5 py-2.5 rounded-full border border-[#45343A]/15 dark:border-[#F7ECEE]/20 text-sm"
            >
              Back to Store
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const newRequestsCount = requests.filter((r) => r.status === 'new').length;
  const newEnquiriesCount = enquiries.filter((e) => e.status === 'new').length;

  return (
    <div className="min-h-screen bg-[#FFF8F3] dark:bg-[#1B1317] text-[#45343A] dark:text-[#F7ECEE]">
      {/* Live 15-Second Incoming Order Alert Banner */}
      {(incomingOrderAlert || isRinging) && (
        <div className="sticky top-0 z-50 bg-[#A95F73] text-white px-5 py-3 shadow-lg">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <BellRing className={`w-5 h-5 shrink-0 ${isRinging ? 'animate-bounce' : ''}`} />
              <div className="text-xs sm:text-sm min-w-0">
                <span className="font-semibold">
                  {isRinging ? 'Ringing — New Order Received!' : 'New Order Received'}
                </span>
                {incomingOrderAlert && (
                  <span className="ml-2 opacity-95">
                    {incomingOrderAlert.customerName} · {incomingOrderAlert.quantity} ×{' '}
                    {incomingOrderAlert.preferredFlowers || incomingOrderAlert.bouquetType}
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('requests');
                  handleStopRing();
                  setIncomingOrderAlert(null);
                }}
                className="px-4 py-1.5 rounded-full bg-white text-[#A95F73] text-xs font-semibold cursor-pointer"
              >
                View Order
              </button>
              {isRinging && (
                <button
                  type="button"
                  onClick={handleStopRing}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full border border-white/50 text-white text-xs font-medium cursor-pointer"
                >
                  <VolumeX className="w-3.5 h-3.5" />
                  <span>Stop Ring</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Top Bar */}
      <header className="sticky top-0 z-30 h-16 bg-white/90 dark:bg-[#21171C]/90 backdrop-blur-md border-b border-[#45343A]/10 dark:border-[#F7ECEE]/10 px-4 sm:px-8 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <BlushBloomMark className="w-9 h-9 shrink-0" />
          <span className="font-display text-lg sm:text-2xl font-semibold truncate">
            Blush &amp; Bloom Admin
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton compact />
          {notificationPermission !== 'granted' ? (
            <button
              type="button"
              onClick={() => {
                void handleEnableAlerts();
              }}
              aria-label="Enable order notifications"
              title="Enable order notifications & 15s ring"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#F8DDE3]/75 dark:bg-[#3A2730] hover:bg-[#C98294] hover:text-white text-xs font-medium transition-colors cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Enable Alerts</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleTestRing}
              title="Alerts active — click to test 15s ring"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#A8B5A0]/20 text-[#4C6242] dark:text-[#B5C2AD] text-xs font-medium cursor-pointer"
            >
              <BellRing className="w-3.5 h-3.5" />
              <span>Alerts On</span>
            </button>
          )}
          <Link
            to="/"
            className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#45343A]/15 dark:border-[#F7ECEE]/15 text-xs font-medium hover:border-[#C98294] whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Storefront</span>
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-[#F8DDE3]/60 dark:hover:bg-[#31242A] cursor-pointer"
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => {
              void handleManualLogout();
            }}
            aria-label="Sign out and lock admin app"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F8DDE3]/65 dark:bg-[#31242A] hover:bg-[#C98294] hover:text-white text-xs font-medium transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar Tabs */}
        <aside className="lg:col-span-3">
          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0">
            {NAV_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2.5 px-4 py-2.5 rounded-2xl text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#C98294] text-white'
                      : 'text-[#45343A]/78 dark:text-[#F7ECEE]/78 hover:bg-[#F8DDE3]/60 dark:hover:bg-[#2A1F24]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" strokeWidth={1.7} />
                  <span>{tab.label}</span>
                  {tab.id === 'requests' && newRequestsCount > 0 && (
                    <span className="ml-auto text-[11px] font-semibold tabular-nums opacity-95">
                      ({newRequestsCount})
                    </span>
                  )}
                  {tab.id === 'enquiries' && newEnquiriesCount > 0 && (
                    <span className="ml-auto text-[11px] tabular-nums opacity-90">
                      ({newEnquiriesCount})
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Workspace */}
        <main className="lg:col-span-9 min-w-0">
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="space-y-1">
                <h1 className="font-display text-4xl font-semibold">Studio Overview</h1>
                <p className="text-sm text-[#45343A]/70 dark:text-[#F7ECEE]/70">
                  Signed in as {user.email} · Stays logged in until you manually tap Sign Out
                </p>
              </div>

              {/* Starter Seeding Prompt when Firestore is still empty */}
              {isUsingStarterFallbacks && (
                <div className="rounded-3xl bg-[#F8DDE3]/50 dark:bg-[#312128] p-6 sm:p-7 space-y-4">
                  <div className="space-y-1">
                    <h2 className="font-display text-2xl font-semibold">
                      Initialize Your Firestore Catalog
                    </h2>
                    <p className="text-sm text-[#45343A]/80 dark:text-[#F7ECEE]/80 max-w-2xl">
                      Your Firestore database is currently empty, so the storefront is displaying
                      your sample bouquets. Click below once to save all {STARTER_CATEGORIES.length}{' '}
                      bouquet categories, {STARTER_PRODUCTS.length} bouquets,{' '}
                      {STARTER_GALLERY.length} gallery slots, and {STARTER_TESTIMONIALS.length}{' '}
                      placeholder testimonials into Firestore—or simply edit or upload an image in{' '}
                      <strong>Bouquet Rows</strong> and it saves automatically.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={handleSeedStarter}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#C98294] hover:bg-[#A95F73] text-white text-sm font-medium disabled:opacity-60 cursor-pointer"
                  >
                    {seeding && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Save Starter Catalog to Firestore</span>
                  </button>
                  {seedMessage && <p className="text-xs font-medium">{seedMessage}</p>}
                </div>
              )}

              {/* Metrics */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
                {[
                  {
                    label: 'Incoming Orders',
                    value: requests.length,
                    sub: newRequestsCount > 0 ? `${newRequestsCount} new` : undefined,
                    tab: 'requests' as AdminTab,
                  },
                  { label: 'Bouquets', value: products.length, tab: 'products' as AdminTab },
                  { label: 'Categories', value: categories.length, tab: 'categories' as AdminTab },
                  { label: 'Gallery Photos', value: gallery.length, tab: 'gallery' as AdminTab },
                  {
                    label: 'Enquiries',
                    value: loadingPrivate ? '—' : enquiries.length,
                    sub: newEnquiriesCount > 0 ? `${newEnquiriesCount} new` : undefined,
                    tab: 'enquiries' as AdminTab,
                  },
                  {
                    label: 'Testimonials',
                    value: testimonials.length,
                    tab: 'testimonials' as AdminTab,
                  },
                ].map((stat) => (
                  <button
                    key={stat.label}
                    type="button"
                    onClick={() => setActiveTab(stat.tab)}
                    className="text-left rounded-2xl bg-white dark:bg-[#261C21] p-6 shadow-[0_10px_28px_-20px_rgba(69,52,58,0.18)] hover:-translate-y-0.5 transition-transform cursor-pointer space-y-1.5"
                  >
                    <p className="text-xs text-[#45343A]/65 dark:text-[#F7ECEE]/65">{stat.label}</p>
                    <p className="font-display text-4xl font-semibold tabular-nums">{stat.value}</p>
                    {stat.sub && (
                      <p className="text-[11px] text-[#A95F73] dark:text-[#D99AA9]">{stat.sub}</p>
                    )}
                  </button>
                ))}
              </div>

              {/* Order Alert & App Install Card */}
              <div className="rounded-3xl bg-white dark:bg-[#261C21] p-6 sm:p-7 space-y-4 shadow-[0_10px_28px_-20px_rgba(69,52,58,0.18)]">
                <h2 className="font-display text-2xl font-semibold">App &amp; Order Alerts</h2>
                <p className="text-sm text-[#45343A]/78 dark:text-[#F7ECEE]/78">
                  Install <strong>BB Admin</strong> to your phone or desktop home screen and enable
                  notifications so every new website order sends an alert and rings for 15 seconds.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <PWAInstallButton />
                  {notificationPermission !== 'granted' ? (
                    <button
                      type="button"
                      onClick={() => {
                        void handleEnableAlerts();
                      }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#C98294] hover:bg-[#A95F73] text-white text-sm font-medium cursor-pointer"
                    >
                      <Bell className="w-4 h-4" />
                      <span>Enable Notification &amp; 15s Ring</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleTestRing}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#C98294] text-[#A95F73] dark:text-[#F8DDE3] text-sm font-medium cursor-pointer"
                    >
                      <BellRing className="w-4 h-4" />
                      <span>Test 15s Ring Alert</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'products' && (
            <AdminProductsTab
              products={products}
              categories={categories}
              currencySymbol={settings.currencySymbol}
              isUsingStarterFallbacks={isUsingStarterFallbacks}
              onChanged={handleRefreshAll}
            />
          )}

          {activeTab === 'categories' && (
            <AdminCategoriesTab categories={categories} onChanged={handleRefreshAll} />
          )}

          {activeTab === 'gallery' && (
            <AdminGalleryTab items={gallery} onChanged={handleRefreshAll} />
          )}

          {activeTab === 'requests' && (
            <AdminRequestsTab
              requests={requests}
              notificationPermission={notificationPermission}
              isRinging={isRinging}
              onEnableAlerts={handleEnableAlerts}
              onTestRing={handleTestRing}
              onStopRing={handleStopRing}
              onChanged={loadPrivateData}
            />
          )}

          {activeTab === 'enquiries' && (
            <AdminEnquiriesTab enquiries={enquiries} onChanged={loadPrivateData} />
          )}

          {activeTab === 'testimonials' && (
            <AdminTestimonialsTab testimonials={testimonials} onChanged={handleRefreshAll} />
          )}

          {activeTab === 'settings' && (
            <AdminSettingsTab
              settings={settings}
              isSuperAdmin={isSuperAdmin}
              admins={admins}
              onChanged={handleRefreshAll}
            />
          )}
        </main>
      </div>
    </div>
  );
}
