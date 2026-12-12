import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  Phone,
  MessageCircle,
  MessageSquare,
  Search,
  X,
  Pencil,
  Sparkles,
  Plus,
  BarChart3,
  Globe,
  Check,
  Eraser,
  Lock,
  LogOut,
  RotateCcw,
  EyeOff,
} from 'lucide-react';
import { CATEGORIES, DEFAULT_SERVICES, DEFAULT_SITE_CONFIG } from './data/defaultData';
import {
  auth,
  deleteServiceFromCloud,
  fetchServicesFromCloud,
  fetchSiteConfigFromCloud,
  fetchVisitLogsFromCloud,
  isOwnerUser,
  logVisitToCloud,
  OWNER_EMAIL,
  saveServiceToCloud,
  saveSiteConfigToCloud,
  seedAllServicesToCloud,
  signInOwnerWithGoogle,
  signOutOwner,
  testFirestoreConnection,
} from './lib/firebase';
import {
  appendLocalVisitLog,
  detectDeviceType,
  formatExactDateTime,
  getOrCreateVisitorId,
  loadLocalConfig,
  loadLocalServices,
  loadLocalVisitLogs,
  mergeVisitLogs,
  saveLocalConfig,
  saveLocalServices,
} from './lib/storage';
import {
  CategoryId,
  EditableSectionKey,
  Lang,
  ServiceItem,
  SiteConfig,
  VisitLog,
} from './types';
import { ServiceModal } from './components/ServiceModal';
import { ServiceEditorModal } from './components/ServiceEditorModal';
import { SectionEditorModal } from './components/SectionEditorModal';
import { AnalyticsModal } from './components/AnalyticsModal';
import { GoOnlineModal } from './components/GoOnlineModal';
import { ChatModal } from './components/ChatModal';
import { OwnerLockModal } from './components/OwnerLockModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

export default function App() {
  const [lang, setLang] = useState<Lang>('hi');
  const [config, setConfig] = useState<SiteConfig>(() => loadLocalConfig());
  const [services, setServices] = useState<ServiceItem[]>(() => loadLocalServices());
  const [visitLogs, setVisitLogs] = useState<VisitLog[]>(() => loadLocalVisitLogs());

  const [editMode, setEditMode] = useState(false);
  const [activeCat, setActiveCat] = useState<CategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyHighlightedFilter, setOnlyHighlightedFilter] = useState(false);

  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);
  const [serviceEditorOpen, setServiceEditorOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);
  const [editingSection, setEditingSection] = useState<EditableSectionKey | null>(null);

  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [goOnlineOpen, setGoOnlineOpen] = useState(false);
  const [goOnlineTab, setGoOnlineTab] = useState<'guide' | 'qr'>('guide');
  const [chatOpen, setChatOpen] = useState(false);

  const [ownerLockOpen, setOwnerLockOpen] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Problem form state
  const [pName, setPName] = useState('');
  const [pMobile, setPMobile] = useState('');
  const [pCat, setPCat] = useState('फॉर्म / दस्तावेज सुधार (Form / Document Correction)');
  const [pText, setPText] = useState('');

  const visitLoggedRef = useRef(false);
  const brandTapCountRef = useRef(0);
  const brandTapTimerRef = useRef<number | null>(null);

  const ownerSignedIn = isOwnerUser(authUser);
  const effectiveEditMode = ownerSignedIn && editMode;

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const recordVisitEvent = useCallback(
    (
      eventType: VisitLog['eventType'],
      extra?: { serviceId?: string; serviceTitle?: string }
    ) => {
      const log: VisitLog = {
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        eventType,
        serviceId: extra?.serviceId,
        serviceTitle: extra?.serviceTitle,
        lang,
        deviceType: detectDeviceType(),
        visitorId: getOrCreateVisitorId(),
        viewedAtMs: Date.now(),
      };
      const updated = appendLocalVisitLog(log);
      setVisitLogs(updated);
      logVisitToCloud(log).catch(() => {});
    },
    [lang]
  );

  // Lock down all owner state immediately if user is not verified owner
  useEffect(() => {
    if (!ownerSignedIn) {
      setEditMode(false);
      setServiceEditorOpen(false);
      setEditingService(null);
      setEditingSection(null);
      setAnalyticsOpen(false);
      setGoOnlineOpen(false);
    }
  }, [ownerSignedIn]);

  // Boot: test connection, load cloud config/services, watch auth state
  useEffect(() => {
    testFirestoreConnection();

    const unsub = onAuthStateChanged(auth, async (u) => {
      if (u && !isOwnerUser(u)) {
        // Unauthorized Google account: immediately sign out
        await signOutOwner().catch(() => {});
        setAuthUser(null);
        setAuthError(
          `🚫 अनुमति नहीं: केवल मालिक (${OWNER_EMAIL}) ही एडिट कर सकते हैं।`
        );
        return;
      }

      setAuthUser(u);
      if (isOwnerUser(u)) {
        setAuthError(null);
        setIsSyncing(true);
        const cloudLogs = await fetchVisitLogsFromCloud();
        if (cloudLogs.length > 0) {
          setVisitLogs((prev) => mergeVisitLogs(prev, cloudLogs));
        }
        setIsSyncing(false);
      }
    });

    (async () => {
      const [cloudCfg, cloudSrvs] = await Promise.all([
        fetchSiteConfigFromCloud(),
        fetchServicesFromCloud(),
      ]);
      if (cloudCfg) {
        const mergedCfg: SiteConfig = {
          ...DEFAULT_SITE_CONFIG,
          ...cloudCfg,
          editedSections: cloudCfg.editedSections || {},
        };
        setConfig(mergedCfg);
        saveLocalConfig(mergedCfg);
      }
      if (cloudSrvs && cloudSrvs.length > 0) {
        setServices(cloudSrvs);
        saveLocalServices(cloudSrvs);
      }
    })();

    // Support ?owner=shriji and Ctrl+Alt+A shortcut
    if (
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('owner') === 'shriji'
    ) {
      try {
        window.history.replaceState(null, '', window.location.pathname);
      } catch {
        // ignore
      }
      setOwnerLockOpen(true);
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.altKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setOwnerLockOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      unsub();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!visitLoggedRef.current) {
      visitLoggedRef.current = true;
      recordVisitEvent('visit');
    }
  }, [recordVisitEvent]);

  const handleBrandTap = (e: React.MouseEvent) => {
    e.preventDefault();
    if (ownerSignedIn) {
      setEditMode((v) => !v);
      return;
    }
    brandTapCountRef.current += 1;
    if (brandTapTimerRef.current) {
      window.clearTimeout(brandTapTimerRef.current);
    }
    if (brandTapCountRef.current >= 5) {
      brandTapCountRef.current = 0;
      setAuthError(null);
      setOwnerLockOpen(true);
    } else {
      brandTapTimerRef.current = window.setTimeout(() => {
        brandTapCountRef.current = 0;
      }, 1500);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const user = await signInOwnerWithGoogle();
      if (isOwnerUser(user)) {
        setOwnerLockOpen(false);
        setEditMode(true);
        showToast('✅ मालिक लॉगिन सफल! अब आप कुछ भी एडिट कर सकते हैं।');

        // Ensure cloud has initial data if empty
        const [existingCfg, existingSrvs] = await Promise.all([
          fetchSiteConfigFromCloud(),
          fetchServicesFromCloud(),
        ]);
        if (!existingCfg) {
          await saveSiteConfigToCloud(config);
        }
        if (!existingSrvs || existingSrvs.length === 0) {
          await seedAllServicesToCloud(services);
        }
        const cloudLogs = await fetchVisitLogsFromCloud();
        if (cloudLogs.length > 0) {
          setVisitLogs((prev) => mergeVisitLogs(prev, cloudLogs));
        }
      } else {
        await signOutOwner().catch(() => {});
        setAuthError(
          `🚫 यह अकाउंट (${user.email || 'unknown'}) मालिक नहीं है। केवल ${OWNER_EMAIL} से ही एडिट किया जा सकता है।`
        );
      }
    } catch {
      setAuthError('⚠️ Google लॉगिन रद्द हुआ या पॉपअप ब्लॉक था। कृपया फिर से प्रयास करें।');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleOwnerLockOut = async () => {
    setEditMode(false);
    await signOutOwner().catch(() => {});
    showToast('🔒 मालिक मोड लॉक हो गया — अब कोई कुछ भी एडिट नहीं कर सकता');
  };

  const handleSaveSection = async (
    updatedConfig: SiteConfig,
    sectionKey: EditableSectionKey,
    highlightSection: boolean
  ) => {
    if (!ownerSignedIn) return;
    const nextEdited = { ...updatedConfig.editedSections };
    if (highlightSection) {
      nextEdited[sectionKey] = { updatedAtMs: Date.now() };
    } else {
      delete nextEdited[sectionKey];
    }
    const finalConfig: SiteConfig = {
      ...updatedConfig,
      editedSections: nextEdited,
    };
    setConfig(finalConfig);
    saveLocalConfig(finalConfig);

    const ok = await saveSiteConfigToCloud(finalConfig);
    showToast(
      ok
        ? '✅ बदलाव ऑनलाइन सेव और हाइलाइट हो गया!'
        : '⚠️ बदलाव सेव नहीं हो सका — कृपया कनेक्शन जांचें'
    );
  };

  const handleSaveService = async (savedItem: ServiceItem, isNew: boolean) => {
    if (!ownerSignedIn) return;
    let nextServices: ServiceItem[];
    if (isNew) {
      nextServices = [savedItem, ...services].map((s, idx) => ({
        ...s,
        sortOrder: idx,
      }));
    } else {
      nextServices = services.map((s) => (s.id === savedItem.id ? savedItem : s));
    }
    setServices(nextServices);
    saveLocalServices(nextServices);

    await saveServiceToCloud(savedItem);
    showToast(
      isNew
        ? '✨ नई सेवा जोड़ी गई और हाइलाइट कर दी गई!'
        : '✨ सेवा अपडेट हुई और हाइलाइट कर दी गई!'
    );
  };

  const handleDeleteService = async (serviceId: string) => {
    if (!ownerSignedIn) return;
    const next = services.filter((s) => s.id !== serviceId);
    setServices(next);
    saveLocalServices(next);
    await deleteServiceFromCloud(serviceId);
    showToast('🗑️ सेवा हटा दी गई');
  };

  const clearSingleServiceHighlight = async (serviceId: string) => {
    if (!ownerSignedIn) return;
    const target = services.find((s) => s.id === serviceId);
    if (!target) return;
    const updated: ServiceItem = {
      ...target,
      isHighlighted: false,
      highlightTag: '',
    };
    const next = services.map((s) => (s.id === serviceId ? updated : s));
    setServices(next);
    saveLocalServices(next);
    await saveServiceToCloud(updated);
    showToast('हाइलाइट हटा दिया गया');
  };

  const clearSingleSectionHighlight = async (sectionKey: EditableSectionKey) => {
    if (!ownerSignedIn) return;
    const nextEdited = { ...config.editedSections };
    delete nextEdited[sectionKey];
    const nextConfig: SiteConfig = { ...config, editedSections: nextEdited };
    setConfig(nextConfig);
    saveLocalConfig(nextConfig);
    await saveSiteConfigToCloud(nextConfig);
  };

  const clearAllHighlights = async () => {
    if (!ownerSignedIn) return;
    const nextConfig: SiteConfig = { ...config, editedSections: {} };
    const nextServices = services.map((s) => ({
      ...s,
      isHighlighted: false,
      highlightTag: '',
    }));
    setConfig(nextConfig);
    setServices(nextServices);
    saveLocalConfig(nextConfig);
    saveLocalServices(nextServices);
    setOnlyHighlightedFilter(false);

    await Promise.all([
      saveSiteConfigToCloud(nextConfig),
      seedAllServicesToCloud(nextServices),
    ]);
    showToast('🧹 सभी एडिट हाइलाइट हटा दिए गए');
  };

  const resetDefaults = async () => {
    if (!ownerSignedIn) return;
    const freshConfig = { ...DEFAULT_SITE_CONFIG };
    const freshServices = DEFAULT_SERVICES.map((s, idx) => ({
      ...s,
      sortOrder: idx,
    }));
    setConfig(freshConfig);
    setServices(freshServices);
    saveLocalConfig(freshConfig);
    saveLocalServices(freshServices);
    await Promise.all([
      saveSiteConfigToCloud(freshConfig),
      seedAllServicesToCloud(freshServices),
    ]);
    showToast('🔄 डिफ़ॉल्ट डेटा वापस सेट हो गया');
  };

  const refreshAnalytics = async () => {
    if (!ownerSignedIn) return;
    const local = loadLocalVisitLogs();
    setIsSyncing(true);
    const cloud = await fetchVisitLogsFromCloud();
    setVisitLogs(mergeVisitLogs(local, cloud));
    setIsSyncing(false);
  };

  const visibleServices = useMemo(() => {
    if (effectiveEditMode) return services;
    return services.filter((s) => !s.hidden);
  }, [services, effectiveEditMode]);

  const highlightedServicesCount = useMemo(
    () => visibleServices.filter((s) => s.isHighlighted).length,
    [visibleServices]
  );

  const highlightedSectionsCount = Object.keys(config.editedSections || {}).length;
  const totalHighlightsCount = highlightedServicesCount + highlightedSectionsCount;

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleServices.filter((s) => {
      if (onlyHighlightedFilter && !s.isHighlighted) return false;
      if (activeCat !== 'all' && s.cat !== activeCat) return false;
      if (!q) return true;
      const hay = `${s.hi} ${s.en} ${s.descHi} ${s.descEn} ${s.kw}`.toLowerCase();
      return q.split(/\s+/).every((word) => hay.includes(word));
    });
  }, [visibleServices, onlyHighlightedFilter, activeCat, searchQuery]);

  const handleOpenService = (srv: ServiceItem) => {
    setSelectedService(srv);
    recordVisitEvent('service_view', {
      serviceId: srv.id,
      serviceTitle: srv.hi,
    });
  };

  const handleProblemSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    recordVisitEvent('whatsapp_click', { serviceTitle: pCat });
    const msg = `🙏 *नमस्ते श्री जी CSC पॉइंट & MP Online*\n⚠️ *ग्राहक समस्या*\n\n👤 *नाम:* ${pName.trim()}\n📞 *मोबाइल:* ${pMobile.trim()}\n📂 *प्रकार:* ${pCat}\n📝 *समस्या:*\n${pText.trim()}`;
    window.open(
      `https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent(msg)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const sectionHighlightMeta = (key: EditableSectionKey) =>
    config.editedSections?.[key];

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-20 text-slate-900 md:pb-8">
      {/* Tricolor Top Strip */}
      <div className="h-1 w-full bg-gradient-to-r from-[#ff9933] via-white to-[#138808]" />

      {/* Clean Single-Row Top Bar (Public Storefront Only — No Public Edit Controls) */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          {/* Zone 1: Brand Wordmark (5-tap stealth owner entry) */}
          <a
            href="#top"
            onClick={handleBrandTap}
            className="whitespace-nowrap shrink-0 text-base font-extrabold tracking-tight text-[#0a2463] select-none sm:text-lg"
          >
            Shri Ji CSC Point
          </a>

          {/* Zone 2: Clean Single-Line Customer Nav Links */}
          <nav className="hidden items-center gap-6 text-sm font-semibold text-slate-600 md:flex">
            <a
              href="#services-section"
              className="whitespace-nowrap shrink-0 hover:text-[#0a2463] transition-colors"
            >
              {lang === 'hi' ? 'सेवाएं' : 'Services'}
            </a>
            <a
              href="#problem-section"
              className="whitespace-nowrap shrink-0 hover:text-[#0a2463] transition-colors"
            >
              {lang === 'hi' ? 'समस्या भेजें' : 'Send Problem'}
            </a>
            <a
              href={`tel:${config.phonePrimary}`}
              className="whitespace-nowrap shrink-0 hover:text-[#0a2463] transition-colors tabular-nums"
            >
              {config.phonePrimary}
            </a>
          </nav>

          {/* Zone 3: Language Switch + Primary CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setLang(lang === 'hi' ? 'en' : 'hi')}
              className="min-h-[40px] rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {lang === 'hi' ? 'English' : 'हिंदी'}
            </button>

            <a
              href={`https://wa.me/${config.whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => recordVisitEvent('whatsapp_click')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 text-xs font-bold text-white hover:bg-emerald-700 whitespace-nowrap shrink-0 transition-colors"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp
            </a>
          </div>
        </div>
      </header>

      {/* Owner-Only Control Strip (ONLY visible when verified owner d9474026@gmail.com is signed in) */}
      {ownerSignedIn && (
        <div className="border-b border-amber-300 bg-amber-50">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5 px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-amber-950">
              <Lock className="h-4 w-4 text-emerald-700" />
              <span>
                {lang === 'hi'
                  ? `मालिक लॉगिन चालू (${authUser?.email})`
                  : `Owner Signed In (${authUser?.email})`}
              </span>
              {totalHighlightsCount > 0 && (
                <span className="text-amber-700 tabular-nums">
                  · ✨ {totalHighlightsCount} {lang === 'hi' ? 'हाइलाइट' : 'highlighted'}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setEditMode((v) => !v)}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 text-xs font-bold cursor-pointer ${
                  effectiveEditMode
                    ? 'bg-amber-600 text-white hover:bg-amber-700'
                    : 'bg-[#0a2463] text-white hover:bg-blue-900'
                }`}
              >
                {effectiveEditMode ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    {lang === 'hi' ? 'एडिट बंद करें' : 'Done Editing'}
                  </>
                ) : (
                  <>
                    <Pencil className="h-3.5 w-3.5" />
                    {lang === 'hi' ? 'एडिट मोड चालू करें' : 'Enable Edit Mode'}
                  </>
                )}
              </button>

              {effectiveEditMode && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingService(null);
                      setServiceEditorOpen(true);
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {lang === 'hi' ? 'नई सेवा' : 'Add Service'}
                  </button>

                  {totalHighlightsCount > 0 && (
                    <button
                      type="button"
                      onClick={clearAllHighlights}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Eraser className="h-3.5 w-3.5" />
                      {lang === 'hi' ? 'हाइलाइट हटाएं' : 'Clear Highlights'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={resetDefaults}
                    title="Reset to default data"
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => {
                  refreshAnalytics();
                  setAnalyticsOpen(true);
                }}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 text-xs font-bold text-[#0a2463] hover:bg-blue-50 cursor-pointer"
              >
                <BarChart3 className="h-3.5 w-3.5" />
                {lang === 'hi' ? 'किसने कब देखा' : 'Viewers'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setGoOnlineTab('guide');
                  setGoOnlineOpen(true);
                }}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 text-xs font-bold text-[#0a2463] hover:bg-blue-50 cursor-pointer"
              >
                <Globe className="h-3.5 w-3.5" />
                {lang === 'hi' ? 'ऑनलाइन & QR' : 'Go Online & QR'}
              </button>

              <button
                type="button"
                onClick={handleOwnerLockOut}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-red-600 px-3 text-xs font-bold text-white hover:bg-red-700 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                {lang === 'hi' ? 'लॉक करें' : 'Lock'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hero Storefront Banner */}
      <section
        id="top"
        className={`relative bg-gradient-to-br from-[#0a2463] via-[#0f368c] to-[#1649b8] text-white ${
          sectionHighlightMeta('header') || sectionHighlightMeta('timings') || sectionHighlightMeta('contact')
            ? 'ring-4 ring-amber-400/70'
            : ''
        }`}
      >
        <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
          {/* Clean unboxed metadata row */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-3 text-xs text-blue-100">
            <div className="flex flex-wrap items-center gap-2 tabular-nums">
              <span className="font-bold text-white">CSC ID: {config.cscId}</span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  sectionHighlightMeta('timings')
                    ? 'rounded bg-amber-400/25 px-1.5 py-0.5 font-bold text-amber-200'
                    : ''
                }
              >
                ⏰ {lang === 'hi' ? config.timingsHi : config.timingsEn}
              </span>
              {effectiveEditMode && (
                <button
                  type="button"
                  onClick={() => setEditingSection('timings')}
                  className="ml-1 inline-flex items-center gap-1 rounded bg-white/15 px-2 py-0.5 text-[11px] font-bold text-amber-200 hover:bg-white/25 cursor-pointer"
                >
                  <Pencil className="h-3 w-3" /> समय बदलें
                </button>
              )}
            </div>

            <div className="text-xs font-medium text-blue-100">
              {lang === 'hi' ? 'डिजिटल सेवा केंद्र' : 'Digital Seva Kendra'}
            </div>
          </div>

          {/* Shop Identity & Highlight Indicator */}
          {(sectionHighlightMeta('header') || sectionHighlightMeta('contact')) && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300/60 bg-amber-400/20 px-3.5 py-2 text-xs text-amber-100">
              <span className="inline-flex items-center gap-1.5 font-bold">
                <Sparkles className="h-4 w-4 text-amber-300" />
                {lang === 'hi'
                  ? 'दुकान की जानकारी अभी अपडेट की गई है'
                  : 'Shop details recently updated'}
                <span className="tabular-nums opacity-90">
                  ·{' '}
                  {formatExactDateTime(
                    sectionHighlightMeta('header')?.updatedAtMs ||
                      sectionHighlightMeta('contact')?.updatedAtMs ||
                      Date.now(),
                    lang
                  )}
                </span>
              </span>
              {effectiveEditMode && (
                <button
                  type="button"
                  onClick={() => {
                    clearSingleSectionHighlight('header');
                    clearSingleSectionHighlight('contact');
                    clearSingleSectionHighlight('timings');
                  }}
                  className="text-xs font-bold underline cursor-pointer"
                >
                  हाइलाइट हटाएं
                </button>
              )}
            </div>
          )}

          <div className="mt-5 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-balance sm:text-4xl">
                  {lang === 'hi' ? config.shopNameHi : config.shopNameEn}
                </h1>
                {effectiveEditMode && (
                  <button
                    type="button"
                    onClick={() => setEditingSection('header')}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-bold text-white hover:bg-amber-600 cursor-pointer"
                  >
                    <Pencil className="h-3 w-3" /> नाम/पता एडिट
                  </button>
                )}
              </div>

              <p className="mt-1.5 text-sm font-medium text-blue-100 sm:text-base">
                {lang === 'hi' ? config.shopSubHi : config.shopSubEn}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-blue-50">
                <span>
                  {lang === 'hi' ? 'प्रो.:' : 'Prop.:'}{' '}
                  <strong>{lang === 'hi' ? config.propHi : config.propEn}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>{lang === 'hi' ? config.addressHi : config.addressEn}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={`tel:${config.phonePrimary}`}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-orange-600 px-4 text-sm font-bold text-white hover:bg-orange-700 transition-colors"
              >
                <Phone className="h-4 w-4" />
                {lang === 'hi' ? 'अभी कॉल करें' : 'Call Now'}
              </a>

              <a
                href={`https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent(
                  'नमस्ते श्री जी CSC पॉइंट, मुझे ऑनलाइन सेवा की जानकारी चाहिए।'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => recordVisitEvent('whatsapp_click')}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-700 transition-colors"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </a>

              <button
                type="button"
                onClick={() => setChatOpen(true)}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-white px-4 text-sm font-bold text-[#0a2463] hover:bg-blue-50 transition-colors cursor-pointer"
              >
                <MessageSquare className="h-4 w-4" />
                {lang === 'hi' ? 'ऐप में मैसेज' : 'Message'}
              </button>

              <PWAInstallButton
                lang={lang}
                onInstalled={() => recordVisitEvent('app_install')}
              />

              {effectiveEditMode && (
                <button
                  type="button"
                  onClick={() => setEditingSection('contact')}
                  className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-500/20 px-3 text-xs font-bold text-amber-200 hover:bg-amber-500/30 cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  नंबर बदलें
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Editable Highlighted Announcement Banner */}
      {(config.announcementActive || effectiveEditMode) && (
        <div className="mx-auto max-w-6xl px-4 pt-4">
          <div
            className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${
              sectionHighlightMeta('announcement')
                ? 'edited-highlight-ring'
                : 'border-amber-200 bg-amber-50/80'
            }`}
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-amber-800">
                <span>📢 {lang === 'hi' ? 'ताज़ा सूचना' : 'Announcement'}</span>
                {sectionHighlightMeta('announcement') && (
                  <span className="inline-flex items-center gap-1 text-orange-700 tabular-nums">
                    · ✨ {lang === 'hi' ? 'अपडेटेड' : 'Updated'} ·{' '}
                    {formatExactDateTime(
                      sectionHighlightMeta('announcement')!.updatedAtMs,
                      lang
                    )}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-sm font-semibold text-slate-900">
                {config.announcementActive
                  ? lang === 'hi'
                    ? config.announcementHi
                    : config.announcementEn
                  : lang === 'hi'
                  ? '(सूचना पट्टी अभी बंद है — एडिट करके चालू कर सकते हैं)'
                  : '(Notice banner hidden)'}
              </p>
            </div>

            {effectiveEditMode && (
              <div className="flex items-center gap-2">
                {sectionHighlightMeta('announcement') && (
                  <button
                    type="button"
                    onClick={() => clearSingleSectionHighlight('announcement')}
                    className="rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs font-bold text-amber-800 cursor-pointer"
                  >
                    हाइलाइट हटाएं
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setEditingSection('announcement')}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-amber-600 px-3 text-xs font-bold text-white hover:bg-amber-700 cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" /> एडिट
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Search & Quick Chips Card */}
      <div className="mx-auto max-w-6xl px-4 pt-4">
        <div
          className={`rounded-2xl border bg-white p-4 shadow-xs ${
            sectionHighlightMeta('chips')
              ? 'edited-highlight-ring'
              : 'border-slate-200'
          }`}
        >
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  lang === 'hi'
                    ? 'सेवा खोजें (जैसे: कृषि यंत्र, आयुष्मान, खसरा, Jamin, जाति, PAN, Fino)...'
                    : 'Search services (e.g. Krishi Yantra, Ayushman, Khasra, Caste, PAN)...'
                }
                className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-slate-50 pr-10 pl-10 text-sm focus:border-[#0a2463] focus:bg-white focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <a
              href="#problem-section"
              className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-orange-600 px-5 text-sm font-bold text-white hover:bg-orange-700 whitespace-nowrap shrink-0 transition-colors"
            >
              {lang === 'hi' ? 'अपनी परेशानी लिखें' : 'Send Your Problem'}
            </a>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-500">
              {lang === 'hi' ? 'लोकप्रिय खोज:' : 'Popular:'}
            </span>
            {config.popularChips.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => {
                  setSearchQuery(chip);
                  setActiveCat('all');
                }}
                className="min-h-[34px] rounded-lg border border-blue-200 bg-blue-50 px-3 text-xs font-semibold text-[#0a2463] hover:bg-blue-100 cursor-pointer"
              >
                {chip}
              </button>
            ))}

            {effectiveEditMode && (
              <button
                type="button"
                onClick={() => setEditingSection('chips')}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-amber-100 px-2.5 text-xs font-bold text-amber-900 hover:bg-amber-200 cursor-pointer"
              >
                <Pencil className="h-3 w-3" /> चिप्स बदलें
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4">
        {/* Services Catalog */}
        <section id="services-section" className="pt-7">
          <div
            className={`mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl p-1 ${
              sectionHighlightMeta('catalog') ? 'edited-highlight-ring p-3' : ''
            }`}
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl font-extrabold text-[#0a2463] sm:text-2xl">
                {lang === 'hi' ? config.catalogTitleHi : config.catalogTitleEn}
              </h2>
              <span className="text-sm font-semibold text-slate-500 tabular-nums">
                · {filteredServices.length}{' '}
                {lang === 'hi' ? 'सेवाएं' : 'Services'}
              </span>
              {sectionHighlightMeta('catalog') && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-orange-700">
                  · ✨ अपडेटेड
                </span>
              )}
              {effectiveEditMode && (
                <button
                  type="button"
                  onClick={() => setEditingSection('catalog')}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900 cursor-pointer"
                >
                  <Pencil className="h-3 w-3" /> शीर्षक एडिट
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {highlightedServicesCount > 0 && (
                <button
                  type="button"
                  onClick={() => setOnlyHighlightedFilter((v) => !v)}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors cursor-pointer ${
                    onlyHighlightedFilter
                      ? 'border-amber-600 bg-amber-500 text-white'
                      : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {lang === 'hi'
                    ? `सिर्फ नए/अपडेटेड देखें (${highlightedServicesCount})`
                    : `Updated Only (${highlightedServicesCount})`}
                </button>
              )}

              {effectiveEditMode && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingService(null);
                    setServiceEditorOpen(true);
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  {lang === 'hi' ? 'नई सेवा जोड़ें' : 'Add Service'}
                </button>
              )}
            </div>
          </div>

          {/* Category Tabs */}
          <div className="flex gap-2 overflow-x-auto pb-3">
            {CATEGORIES.map((c) => {
              const count =
                c.id === 'all'
                  ? visibleServices.length
                  : visibleServices.filter((s) => s.cat === c.id).length;
              const isActive = activeCat === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveCat(c.id)}
                  className={`inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    isActive
                      ? 'border-[#0a2463] bg-[#0a2463] text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>{c.icon}</span>
                  <span>{lang === 'hi' ? c.hi : c.en}</span>
                  <span
                    className={`tabular-nums ${
                      isActive ? 'text-blue-200' : 'text-slate-400'
                    }`}
                  >
                    ({count})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Services Grid */}
          {filteredServices.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <h3 className="text-base font-bold text-slate-800">
                {lang === 'hi'
                  ? 'कोई सेवा नहीं मिली'
                  : 'No matching service found'}
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                {lang === 'hi'
                  ? 'कृपया खोज शब्द बदलें या नीचे हमें सीधे मैसेज करें।'
                  : 'Try another search term or message us directly.'}
              </p>
              <button
                type="button"
                onClick={() => setChatOpen(true)}
                className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-orange-600 px-5 text-sm font-bold text-white cursor-pointer"
              >
                <MessageSquare className="h-4 w-4" />
                {lang === 'hi' ? 'ऐप में मैसेज करें' : 'Message in App'}
              </button>
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredServices.map((s) => {
                const catObj =
                  CATEGORIES.find((c) => c.id === s.cat) || CATEGORIES[1];
                const isHl = Boolean(s.isHighlighted);
                return (
                  <div
                    key={s.id}
                    className={`group flex flex-col justify-between rounded-2xl border p-4 transition-all ${
                      isHl
                        ? 'edited-highlight-ring'
                        : 'border-slate-200 bg-white hover:border-blue-400 hover:shadow-sm'
                    } ${s.hidden ? 'opacity-60' : ''}`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        effectiveEditMode
                          ? (setEditingService(s), setServiceEditorOpen(true))
                          : handleOpenService(s)
                      }
                      className="text-left cursor-pointer"
                    >
                      {/* Highlighted Status Strip (Clean unboxed metadata) */}
                      {isHl && (
                        <div className="mb-2 flex items-center justify-between gap-2 text-xs font-bold text-amber-800">
                          <span className="inline-flex items-center gap-1">
                            <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                            {s.highlightTag ||
                              (lang === 'hi' ? 'अपडेटेड' : 'Updated')}
                          </span>
                          {s.lastEditedAtMs && (
                            <span className="tabular-nums font-semibold text-amber-700">
                              {formatExactDateTime(s.lastEditedAtMs, lang)}
                            </span>
                          )}
                        </div>
                      )}

                      <div className="flex items-start gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-xl">
                          {s.icon}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] font-semibold text-slate-500">
                            {lang === 'hi' ? catObj.hi : catObj.en}
                            {s.hidden && ' · छुपे हुए'}
                          </div>
                          <h3 className="mt-0.5 text-base font-extrabold leading-snug text-slate-900">
                            {lang === 'hi' ? s.hi : s.en}
                          </h3>
                          <div className="text-xs font-medium text-slate-500">
                            {lang === 'hi' ? s.en : s.hi}
                          </div>
                        </div>
                      </div>

                      <p className="mt-3 line-clamp-2 text-sm text-slate-600">
                        {lang === 'hi' ? s.descHi : s.descEn}
                      </p>
                    </button>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                      <span className="text-xs font-semibold text-blue-700 tabular-nums">
                        📋 {s.docs.length}{' '}
                        {lang === 'hi' ? 'दस्तावेज' : 'Docs'}
                      </span>

                      <div className="flex items-center gap-2">
                        {effectiveEditMode ? (
                          <>
                            {isHl && (
                              <button
                                type="button"
                                onClick={() => clearSingleServiceHighlight(s.id)}
                                className="min-h-[36px] rounded-lg border border-amber-300 bg-white px-2.5 text-xs font-bold text-amber-800 hover:bg-amber-50 cursor-pointer"
                              >
                                हाइलाइट हटाएं
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setEditingService(s);
                                setServiceEditorOpen(true);
                              }}
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[#0a2463] px-3 text-xs font-bold text-white hover:bg-blue-900 cursor-pointer"
                            >
                              <Pencil className="h-3 w-3" /> एडिट
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleOpenService(s)}
                            className="min-h-[36px] rounded-lg bg-orange-50 px-3 text-xs font-bold text-orange-700 hover:bg-orange-100 cursor-pointer"
                          >
                            {lang === 'hi' ? 'बुक करें →' : 'Book Now →'}
                          </button>
                        )}
                      </div>
                    </div>

                    {s.hidden && effectiveEditMode && (
                      <div className="mt-2 flex items-center gap-1 text-xs font-semibold text-red-600">
                        <EyeOff className="h-3.5 w-3.5" /> ग्राहकों को नहीं दिख रहा
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Problem / Enquiry Form */}
        <section id="problem-section" className="pt-10">
          <div
            className={`rounded-2xl border p-5 sm:p-7 ${
              sectionHighlightMeta('problemForm')
                ? 'edited-highlight-ring'
                : 'border-orange-200 bg-white'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-xl font-extrabold text-[#0a2463] sm:text-2xl">
                  {lang === 'hi' ? config.probTitleHi : config.probTitleEn}
                </h2>
                <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
                  {lang === 'hi' ? config.probDescHi : config.probDescEn}
                </p>
              </div>
              {effectiveEditMode && (
                <button
                  type="button"
                  onClick={() => setEditingSection('problemForm')}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-amber-500 px-3 text-xs font-bold text-white cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" /> एडिट
                </button>
              )}
            </div>

            <form
              onSubmit={handleProblemSubmit}
              className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2"
            >
              <div>
                <label className="mb-1 block text-xs font-bold text-[#0a2463]">
                  {lang === 'hi'
                    ? 'ग्राहक का नाम (Customer Name) *'
                    : 'Customer Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder={
                    lang === 'hi' ? 'अपना पूरा नाम लिखें' : 'Enter your full name'
                  }
                  className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 text-sm focus:border-[#0a2463] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#0a2463]">
                  {lang === 'hi'
                    ? 'मोबाइल नंबर (Mobile Number) *'
                    : 'Mobile Number *'}
                </label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  pattern="[0-9]{10}"
                  value={pMobile}
                  onChange={(e) => setPMobile(e.target.value)}
                  placeholder={
                    lang === 'hi' ? '10 अंकों का मोबाइल नंबर' : '10-digit mobile number'
                  }
                  className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 text-sm tabular-nums focus:border-[#0a2463] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-[#0a2463]">
                  {lang === 'hi'
                    ? 'समस्या का प्रकार (Problem Category) *'
                    : 'Problem Category *'}
                </label>
                <select
                  value={pCat}
                  onChange={(e) => setPCat(e.target.value)}
                  className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 text-sm focus:border-[#0a2463] focus:bg-white focus:outline-none"
                >
                  <option value="फॉर्म / दस्तावेज सुधार (Form / Document Correction)">
                    फॉर्म / दस्तावेज सुधार (Form / Document Correction)
                  </option>
                  <option value="सरकारी योजना जानकारी (Govt Scheme Information)">
                    सरकारी योजना जानकारी (Govt Scheme Information)
                  </option>
                  <option value="बैंकिंग / पेमेंट समस्या (Banking / Payment Issue)">
                    बैंकिंग / पेमेंट समस्या (Banking / Payment Issue)
                  </option>
                  <option value="नया आवेदन (New Application)">
                    नया आवेदन (New Application)
                  </option>
                  <option value="अन्य (Other)">अन्य (Other)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-[#0a2463]">
                  {lang === 'hi'
                    ? 'अपनी परेशानी विस्तार से लिखें *'
                    : 'Describe Your Problem *'}
                </label>
                <textarea
                  required
                  rows={3}
                  value={pText}
                  onChange={(e) => setPText(e.target.value)}
                  placeholder={
                    lang === 'hi'
                      ? 'यहाँ अपनी समस्या लिखें... जैसे: मेरे समग्र ID या आधार में नाम गलत है'
                      : 'Write your issue here...'
                  }
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3.5 text-sm focus:border-[#0a2463] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white hover:bg-emerald-700 transition-colors cursor-pointer"
                >
                  <MessageCircle className="h-4 w-4" />
                  {lang === 'hi'
                    ? 'सीधे WhatsApp पर भेजें / Send Problem on WhatsApp'
                    : 'Send Problem on WhatsApp'}
                </button>
              </div>
            </form>
          </div>
        </section>
      </main>

      {/* Quiet Footer (With Discrete Owner Login Trigger) */}
      <footer className="mt-12 bg-[#0a2463] text-slate-200">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-8 md:grid-cols-3">
          <div>
            <h3 className="text-base font-extrabold text-white">
              {lang === 'hi' ? config.shopNameHi : config.shopNameEn}
            </h3>
            <p className="mt-1 text-sm text-slate-300">
              {lang === 'hi' ? `प्रो.: ${config.propHi}` : `Prop.: ${config.propEn}`}
            </p>
            <p className="text-sm text-slate-300 tabular-nums">
              CSC ID: <strong>{config.cscId}</strong>
            </p>
            <p className="text-sm text-slate-300">
              {lang === 'hi' ? config.addressHi : config.addressEn}
            </p>
          </div>

          <div>
            <h3 className="text-base font-extrabold text-white">
              {lang === 'hi' ? 'दुकान खुलने का समय' : 'Shop Timings'}
            </h3>
            <p className="mt-1 text-sm text-slate-300">
              {lang === 'hi' ? config.timingsHi : config.timingsEn}
            </p>
            <p className="text-xs text-slate-400">
              {lang === 'hi' ? 'सभी दिन खुला' : 'Open all days'}
            </p>
          </div>

          <div>
            <h3 className="text-base font-extrabold text-white">
              {lang === 'hi' ? 'संपर्क / WhatsApp' : 'Contact / WhatsApp'}
            </h3>
            <div className="mt-1 space-y-1 text-sm tabular-nums">
              <div>
                <a
                  href={`tel:${config.phonePrimary}`}
                  className="font-bold text-white hover:underline"
                >
                  {config.phonePrimary}
                </a>{' '}
                (WhatsApp)
              </div>
              {config.phoneSecondary && (
                <div>
                  <a
                    href={`tel:${config.phoneSecondary}`}
                    className="font-bold text-white hover:underline"
                  >
                    {config.phoneSecondary}
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 border-t border-white/10 px-4 py-4 text-center text-xs text-slate-400">
          <span>
            © 2026 {lang === 'hi' ? config.shopNameHi : config.shopNameEn} —{' '}
            {lang === 'hi' ? config.addressHi : config.addressEn}
          </span>
          <span aria-hidden="true">·</span>
          {ownerSignedIn ? (
            <button
              type="button"
              onClick={handleOwnerLockOut}
              className="text-amber-300 hover:text-white underline cursor-pointer"
            >
              🔒 मालिक लॉक करें
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setAuthError(null);
                setOwnerLockOpen(true);
              }}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              🔐 मालिक लॉगिन
            </button>
          )}
        </div>
      </footer>

      {/* Mobile Compact Bottom Bar (<= 15% mobile height) */}
      <div className="fixed right-0 bottom-0 left-0 z-40 grid grid-cols-3 gap-2 border-t border-slate-200 bg-white/95 px-3 py-2 backdrop-blur-md md:hidden">
        <a
          href={`tel:${config.phonePrimary}`}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-orange-600 text-xs font-bold text-white"
        >
          <Phone className="h-4 w-4" />
          {lang === 'hi' ? 'कॉल' : 'Call'}
        </a>
        <button
          type="button"
          onClick={() => setChatOpen(true)}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#0a2463] text-xs font-bold text-white cursor-pointer"
        >
          <MessageSquare className="h-4 w-4" />
          {lang === 'hi' ? 'मैसेज' : 'Chat'}
        </button>
        <a
          href={`https://wa.me/${config.whatsappNumber}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => recordVisitEvent('whatsapp_click')}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-xs font-bold text-white"
        >
          <MessageCircle className="h-4 w-4" />
          WhatsApp
        </a>
      </div>

      {/* Toast Feedback */}
      {toastMsg && (
        <div className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-lg md:bottom-6">
          {toastMsg}
        </div>
      )}

      <OfflineIndicator lang={lang} />

      {/* Public Modals */}
      <ServiceModal
        service={selectedService}
        lang={lang}
        editMode={effectiveEditMode}
        whatsappNumber={config.whatsappNumber}
        onClose={() => setSelectedService(null)}
        onEditService={(srv) => {
          if (!ownerSignedIn) return;
          setEditingService(srv);
          setServiceEditorOpen(true);
        }}
        onLogWhatsapp={(srv) =>
          recordVisitEvent('whatsapp_click', {
            serviceId: srv.id,
            serviceTitle: srv.hi,
          })
        }
      />

      <ChatModal
        isOpen={chatOpen}
        lang={lang}
        config={config}
        services={services}
        onClose={() => setChatOpen(false)}
      />

      <OwnerLockModal
        isOpen={ownerLockOpen}
        lang={lang}
        authError={authError}
        isSigningIn={isSigningIn}
        onClose={() => setOwnerLockOpen(false)}
        onGoogleSignIn={handleGoogleSignIn}
      />

      {/* Owner-Only Modals (Strictly gated on ownerSignedIn) */}
      {ownerSignedIn && (
        <>
          <ServiceEditorModal
            isOpen={serviceEditorOpen}
            editingService={editingService}
            lang={lang}
            onClose={() => {
              setServiceEditorOpen(false);
              setEditingService(null);
            }}
            onSave={handleSaveService}
            onDelete={handleDeleteService}
          />

          <SectionEditorModal
            section={editingSection}
            config={config}
            lang={lang}
            onClose={() => setEditingSection(null)}
            onSave={handleSaveSection}
          />

          <AnalyticsModal
            isOpen={analyticsOpen}
            lang={lang}
            logs={visitLogs}
            services={services}
            isOwnerSignedIn={ownerSignedIn}
            ownerEmail={authUser?.email || null}
            isSyncing={isSyncing}
            onClose={() => setAnalyticsOpen(false)}
            onRefresh={refreshAnalytics}
            onSignIn={handleGoogleSignIn}
          />

          <GoOnlineModal
            isOpen={goOnlineOpen}
            initialTab={goOnlineTab}
            lang={lang}
            config={config}
            services={services}
            onClose={() => setGoOnlineOpen(false)}
          />
        </>
      )}
    </div>
  );
}
