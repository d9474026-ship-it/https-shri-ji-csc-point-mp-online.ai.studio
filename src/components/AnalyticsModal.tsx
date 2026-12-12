import React, { useMemo, useState } from 'react';
import {
  X,
  Users,
  Eye,
  Clock,
  TrendingUp,
  Download,
  RefreshCw,
  LogIn,
  Smartphone,
  Monitor,
  Tablet,
} from 'lucide-react';
import { formatExactDateTime } from '../lib/storage';
import { Lang, ServiceItem, VisitLog } from '../types';

interface AnalyticsModalProps {
  isOpen: boolean;
  lang: Lang;
  logs: VisitLog[];
  services: ServiceItem[];
  isOwnerSignedIn: boolean;
  ownerEmail: string | null;
  isSyncing: boolean;
  onClose: () => void;
  onRefresh: () => void;
  onSignIn: () => void;
}

type LogFilter = 'all' | 'today' | 'service_view' | 'whatsapp_click';

export const AnalyticsModal: React.FC<AnalyticsModalProps> = ({
  isOpen,
  lang,
  logs,
  services,
  isOwnerSignedIn,
  ownerEmail,
  isSyncing,
  onClose,
  onRefresh,
  onSignIn,
}) => {
  const [activeTab, setActiveTab] = useState<'timeline' | 'services'>('timeline');
  const [filter, setFilter] = useState<LogFilter>('all');

  const stats = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const todayMs = startOfToday.getTime();

    const uniqueVisitors = new Set(logs.map((l) => l.visitorId)).size;
    const totalVisits = logs.filter((l) => l.eventType === 'visit').length;
    const todayLogs = logs.filter((l) => l.viewedAtMs >= todayMs).length;
    const serviceViews = logs.filter((l) => l.eventType === 'service_view');

    const serviceMap = new Map<
      string,
      { id: string; title: string; count: number; lastSeenMs: number }
    >();

    for (const log of serviceViews) {
      const sid = log.serviceId || 'unknown';
      const found = services.find((s) => s.id === sid);
      const title =
        found?.hi || log.serviceTitle || sid;
      const existing = serviceMap.get(sid);
      if (!existing) {
        serviceMap.set(sid, {
          id: sid,
          title,
          count: 1,
          lastSeenMs: log.viewedAtMs,
        });
      } else {
        existing.count += 1;
        if (log.viewedAtMs > existing.lastSeenMs) {
          existing.lastSeenMs = log.viewedAtMs;
        }
      }
    }

    const rankedServices = Array.from(serviceMap.values()).sort(
      (a, b) => b.count - a.count
    );

    const filteredLogs = logs.filter((l) => {
      if (filter === 'today') return l.viewedAtMs >= todayMs;
      if (filter === 'service_view') return l.eventType === 'service_view';
      if (filter === 'whatsapp_click') return l.eventType === 'whatsapp_click';
      return true;
    });

    return {
      uniqueVisitors,
      totalVisits,
      todayLogs,
      totalServiceViews: serviceViews.length,
      rankedServices,
      filteredLogs,
    };
  }, [logs, services, filter]);

  if (!isOpen) return null;

  const exportCsv = () => {
    const header = 'DateTime,Event,Service,Device,Language,VisitorID\n';
    const rows = logs
      .map((l) => {
        const dt = new Date(l.viewedAtMs).toLocaleString('en-IN');
        const srv = (l.serviceTitle || '').replace(/"/g, '""');
        return `"${dt}","${l.eventType}","${srv}","${l.deviceType}","${l.lang}","${l.visitorId}"`;
      })
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `shriji-viewers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  const getEventLabel = (l: VisitLog) => {
    if (l.eventType === 'visit') {
      return lang === 'hi' ? 'मुख्य पोर्टल खोला' : 'Opened Portal';
    }
    if (l.eventType === 'service_view') {
      return `${lang === 'hi' ? 'देखा:' : 'Viewed:'} ${l.serviceTitle || l.serviceId}`;
    }
    if (l.eventType === 'whatsapp_click') {
      return `${lang === 'hi' ? 'WhatsApp बुकिंग:' : 'WhatsApp Click:'} ${l.serviceTitle || 'General'}`;
    }
    return lang === 'hi' ? 'ऐप सेव / इंस्टॉल' : 'Saved App';
  };

  const renderDeviceIcon = (device: VisitLog['deviceType']) => {
    if (device === 'Mobile') return <Smartphone className="h-3.5 w-3.5 text-slate-500" />;
    if (device === 'Tablet') return <Tablet className="h-3.5 w-3.5 text-slate-500" />;
    return <Monitor className="h-3.5 w-3.5 text-slate-500" />;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-3 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 bg-gradient-to-r from-[#0a2463] to-[#1649b8] px-5 py-4 text-white">
          <div>
            <h3 className="text-base font-bold">
              {lang === 'hi'
                ? '📊 कितने लोगों ने कब देखा (Visitor & Time Report)'
                : '📊 Visitor Count & View Timeline'}
            </h3>
            <p className="mt-0.5 text-xs text-blue-100">
              {isOwnerSignedIn
                ? `क्लाउड डेटा सिंक चालू (${ownerEmail})`
                : 'अभी इस ब्राउज़र का डेटा दिख रहा है · सभी मोबाइल की गिनती के लिए Google से साइन इन करें'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {!isOwnerSignedIn && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3">
              <div className="text-xs text-blue-950">
                <strong className="block text-sm">
                  {lang === 'hi'
                    ? 'सभी ग्राहकों के मोबाइल का डेटा एक साथ देखें'
                    : 'Sync Visitor Logs Across All Devices'}
                </strong>
                {lang === 'hi'
                  ? 'Google अकाउंट से साइन इन करने पर हर विज़िटर का रियल-टाइम डेटा जुड़ता है।'
                  : 'Sign in with owner Google account to view cloud logs from all visitors.'}
              </div>
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#0a2463] px-4 text-xs font-bold text-white hover:bg-blue-900 cursor-pointer"
              >
                <LogIn className="h-4 w-4" />
                Google से साइन इन करें
              </button>
            </div>
          )}

          {/* 4 KPI Summary Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Users className="h-4 w-4 text-blue-700" />
                {lang === 'hi' ? 'कुल अलग लोग' : 'Unique Visitors'}
              </div>
              <div className="mt-1.5 text-2xl font-extrabold text-[#0a2463] tabular-nums">
                {stats.uniqueVisitors}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Eye className="h-4 w-4 text-emerald-600" />
                {lang === 'hi' ? 'पोर्टल खोला गया' : 'Total Visits'}
              </div>
              <div className="mt-1.5 text-2xl font-extrabold text-emerald-700 tabular-nums">
                {stats.totalVisits}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Clock className="h-4 w-4 text-orange-600" />
                {lang === 'hi' ? 'आज की गतिविधि' : "Today's Activity"}
              </div>
              <div className="mt-1.5 text-2xl font-extrabold text-orange-600 tabular-nums">
                {stats.todayLogs}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <TrendingUp className="h-4 w-4 text-blue-700" />
                {lang === 'hi' ? 'सेवाएं देखी गईं' : 'Service Views'}
              </div>
              <div className="mt-1.5 text-2xl font-extrabold text-slate-900 tabular-nums">
                {stats.totalServiceViews}
              </div>
            </div>
          </div>

          {/* Sub-navigation & Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setActiveTab('timeline')}
                className={`min-h-[38px] rounded-lg px-3.5 text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'timeline'
                    ? 'bg-white text-[#0a2463] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lang === 'hi' ? 'कब देखा (तारीख व समय)' : 'Exact Date & Time Log'}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('services')}
                className={`min-h-[38px] rounded-lg px-3.5 text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'services'
                    ? 'bg-white text-[#0a2463] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lang === 'hi' ? 'किस सेवा को कितनी बार देखा' : 'By Service'}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onRefresh}
                disabled={isSyncing}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                {lang === 'hi' ? 'रिफ्रेश' : 'Refresh'}
              </button>
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </button>
            </div>
          </div>

          {activeTab === 'timeline' && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: lang === 'hi' ? 'सभी' : 'All' },
                    { id: 'today', label: lang === 'hi' ? 'सिर्फ आज' : 'Today' },
                    { id: 'service_view', label: lang === 'hi' ? 'सेवा देखी' : 'Service Views' },
                    { id: 'whatsapp_click', label: lang === 'hi' ? 'WhatsApp बुकिंग' : 'WhatsApp Clicks' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilter(f.id)}
                    className={`min-h-[34px] rounded-lg border px-3 text-xs font-bold transition-colors cursor-pointer ${
                      filter === f.id
                        ? 'border-[#0a2463] bg-[#0a2463] text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {stats.filteredLogs.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                  {lang === 'hi'
                    ? 'अभी इस श्रेणी में कोई विज़िटर लॉग नहीं है।'
                    : 'No viewer activity recorded for this filter yet.'}
                </div>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                  {stats.filteredLogs.slice(0, 60).map((log) => (
                    <div
                      key={log.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900">
                          {getEventLabel(log)}
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            {renderDeviceIcon(log.deviceType)}
                            {log.deviceType}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{log.lang === 'hi' ? 'हिंदी' : 'English'}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">ID: {log.visitorId.slice(-6)}</span>
                        </div>
                      </div>
                      <div className="tabular-nums text-xs font-bold text-[#0a2463]">
                        {formatExactDateTime(log.viewedAtMs, lang)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'services' && (
            <div>
              {stats.rankedServices.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                  {lang === 'hi'
                    ? 'अभी किसी सेवा पर क्लिक नहीं हुआ है।'
                    : 'No service clicks recorded yet.'}
                </div>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                  {stats.rankedServices.map((item, idx) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-slate-900">
                          {idx + 1}. {item.title}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
                          {lang === 'hi' ? 'आखिरी बार देखा:' : 'Last viewed:'}{' '}
                          {formatExactDateTime(item.lastSeenMs, lang)}
                        </div>
                      </div>
                      <div className="shrink-0 text-sm font-extrabold text-[#0a2463] tabular-nums">
                        {item.count} {lang === 'hi' ? 'बार' : 'views'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
