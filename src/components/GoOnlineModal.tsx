import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  X,
  Globe,
  Copy,
  Check,
  Download,
  Printer,
  ExternalLink,
  QrCode,
  FileCode,
} from 'lucide-react';
import { downloadStandaloneSnapshotHtml } from '../lib/storage';
import { Lang, ServiceItem, SiteConfig } from '../types';

interface GoOnlineModalProps {
  isOpen: boolean;
  initialTab?: 'guide' | 'qr';
  lang: Lang;
  config: SiteConfig;
  services: ServiceItem[];
  onClose: () => void;
}

export const GoOnlineModal: React.FC<GoOnlineModalProps> = ({
  isOpen,
  initialTab = 'guide',
  lang,
  config,
  services,
  onClose,
}) => {
  const [tab, setTab] = useState<'guide' | 'qr'>(initialTab);
  const [copied, setCopied] = useState(false);
  const [qrUrl, setQrUrl] = useState('');
  const [qrTitle, setQrTitle] = useState(
    '📲 "Shri Ji" ऐप खोलने के लिए स्कैन करें'
  );
  const [qrSub, setQrSub] = useState(
    'सभी सरकारी योजनाओं, दस्तावेजों व ऑनलाइन सेवाओं की जानकारी पाएं'
  );
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const currentLiveUrl =
    typeof window !== 'undefined' ? window.location.origin : '';

  useEffect(() => {
    if (!isOpen) return;
    setTab(initialTab);
    if (!qrUrl && currentLiveUrl) {
      setQrUrl(currentLiveUrl);
    }
  }, [isOpen, initialTab, currentLiveUrl, qrUrl]);

  useEffect(() => {
    if (!isOpen || tab !== 'qr' || !canvasRef.current || !qrUrl) return;
    QRCode.toCanvas(
      canvasRef.current,
      qrUrl,
      {
        width: 210,
        margin: 2,
        color: { dark: '#0a2463', light: '#ffffff' },
      },
      (err) => {
        if (err) console.error('QR generation failed', err);
      }
    );
  }, [isOpen, tab, qrUrl]);

  if (!isOpen) return null;

  const copyLiveUrl = async () => {
    try {
      await navigator.clipboard.writeText(currentLiveUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const setQrPreset = (mode: 'site' | 'wa' | 'call') => {
    if (mode === 'site') {
      setQrUrl(currentLiveUrl);
      setQrTitle('📲 "Shri Ji" ऐप खोलने के लिए स्कैन करें');
      setQrSub('सभी सरकारी योजनाओं, दस्तावेजों व ऑनलाइन सेवाओं की जानकारी पाएं');
    } else if (mode === 'wa') {
      const wa = `https://wa.me/${config.whatsappNumber}?text=${encodeURIComponent(
        'नमस्ते श्री जी CSC पॉइंट, मुझे ऑनलाइन सेवा की जानकारी चाहिए।'
      )}`;
      setQrUrl(wa);
      setQrTitle('💬 WhatsApp पर मैसेज करने के लिए स्कैन करें');
      setQrSub('अपना काम या समस्या सीधे श्री जी CSC पॉइंट पर भेजें');
    } else {
      setQrUrl(`tel:${config.phonePrimary}`);
      setQrTitle('📞 सीधे कॉल करने के लिए स्कैन करें');
      setQrSub(`${config.propHi} (${config.phonePrimary}) से बात करें`);
    }
  };

  const downloadQrPng = () => {
    if (!canvasRef.current) return;
    const url = canvasRef.current.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Shri-Ji-QR-Poster.png';
    a.click();
  };

  const printQr = () => {
    document.body.classList.add('printing-qr');
    window.print();
    setTimeout(() => document.body.classList.remove('printing-qr'), 400);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-3 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 bg-gradient-to-r from-[#0a2463] to-[#1649b8] px-5 py-4 text-white">
          <div>
            <h3 className="text-base font-bold">
              {lang === 'hi'
                ? '🌐 ऑनलाइन कैसे चढ़ाएं व QR पोस्टर बनाएं'
                : '🌐 How to Publish Online & QR Poster'}
            </h3>
            <p className="mt-0.5 text-xs text-blue-100">
              {lang === 'hi'
                ? 'फ्री होस्टिंग, कस्टम डोमेन व दुकान का प्रिंटेबल QR पोस्टर'
                : 'Free hosting steps, custom domain setup & printable shop QR poster'}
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

        <div className="border-b border-slate-200 px-5 pt-3 pb-2.5">
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setTab('guide')}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-bold cursor-pointer ${
                tab === 'guide'
                  ? 'bg-white text-[#0a2463] shadow-xs'
                  : 'text-slate-600'
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              {lang === 'hi' ? 'ऑनलाइन चढ़ाने की विधि' : 'Go Online Steps'}
            </button>
            <button
              type="button"
              onClick={() => setTab('qr')}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-bold cursor-pointer ${
                tab === 'qr'
                  ? 'bg-white text-[#0a2463] shadow-xs'
                  : 'text-slate-600'
              }`}
            >
              <QrCode className="h-3.5 w-3.5" />
              {lang === 'hi' ? 'दुकान का QR पोस्टर' : 'Shop QR Poster'}
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {tab === 'guide' && (
            <div className="space-y-4">
              {/* Step 1: Current Live App URL */}
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2.5">
                <div className="text-xs font-bold text-emerald-800">
                  तरीका 1 · AI Studio से शेयर लिंक चालू करें
                </div>
                <p className="text-sm text-slate-700">
                  यदि शेयर लिंक (<code>ais-pre-...</code>) पर <strong>404</strong> दिख रहा है, तो पहले AI Studio में ऊपर दाईं ओर <strong>Share App / Deploy</strong> बटन दबाकर ऐप को पब्लिश करें — तभी पब्लिक लिंक चालू होगा। या नीचे <strong>तरीका 2 (Netlify Drop)</strong> से तुरंत अपनी पक्की वेबसाइट बनाएं:
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <code className="flex-1 truncate rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800">
                    {currentLiveUrl}
                  </code>
                  <button
                    type="button"
                    onClick={copyLiveUrl}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'कॉपी हुआ' : 'लिंक कॉपी'}
                  </button>
                </div>
              </div>

              {/* Step 2: Netlify Drop (2-minute free website) */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
                <div className="text-sm font-bold text-[#0a2463]">
                  तरीका 2 · खुद की फ्री वेबसाइट बनाएं (Netlify Drop — 2 मिनट में)
                </div>
                <ol className="list-decimal space-y-1.5 pl-5 text-sm text-slate-700">
                  <li>
                    नीचे <strong>&quot;स्टैंडअलोन index.html डाउनलोड करें&quot;</strong> बटन दबाएं (इसमें आपकी सभी ताज़ा एडिट की हुई सेवाएं व हाइलाइट शामिल रहेंगे)।
                  </li>
                  <li>
                    फोन या कंप्यूटर में{' '}
                    <a
                      href="https://app.netlify.com/drop"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-blue-700 underline"
                    >
                      app.netlify.com/drop <ExternalLink className="h-3 w-3" />
                    </a>{' '}
                    खोलें और अपना एक नया फोल्डर बनाकर उसमें <code className="rounded bg-slate-100 px-1">index.html</code> रखकर ड्रॉप कर दें।
                  </li>
                  <li>
                    तुरंत आपको <strong>https://shrijicsc.netlify.app</strong> जैसा फ्री पक्का लिंक मिल जाएगा!
                  </li>
                </ol>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => downloadStandaloneSnapshotHtml(config, services)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0a2463] px-4 text-xs font-bold text-white hover:bg-blue-900 cursor-pointer"
                  >
                    <FileCode className="h-4 w-4" />
                    स्टैंडअलोन index.html डाउनलोड करें
                  </button>
                </div>
              </div>

              {/* Step 3: Custom Domain & Google Business */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <div className="text-sm font-bold text-[#0a2463]">
                  तरीका 3 · अपनी दुकान के नाम का .in डोमेन व Google Maps जोड़ें
                </div>
                <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                  <li>
                    <strong>कस्टम डोमेन:</strong> Netlify या Vercel पर फ्री अकाउंट बनाकर <strong>shrijicsc.in</strong> जैसा डोमेन (Hostinger / GoDaddy से ₹500–₹700/साल) जोड़ सकते हैं।
                  </li>
                  <li>
                    <strong>Google Maps &amp; WhatsApp Business:</strong> अपनी वेबसाइट लिंक को WhatsApp Business प्रोफाइल और Google Maps में <strong>Website</strong> की जगह डालें ताकि गाँव-शहर के लोग खोजकर सीधे पहुँचें।
                  </li>
                  <li>
                    <strong>दुकान पर QR लगाएं:</strong> बगल के <strong>&quot;दुकान का QR पोस्टर&quot;</strong> टैब से पोस्टर प्रिंट करके काउंटर पर चिपकाएं।
                  </li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'qr' && (
            <div className="space-y-4">
              <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="flex flex-wrap gap-2">
                  <input
                    type="url"
                    value={qrUrl}
                    onChange={(e) => setQrUrl(e.target.value)}
                    placeholder="https://..."
                    className="min-h-[42px] flex-1 rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setQrPreset('site')}
                    className="min-h-[36px] rounded-lg border border-blue-200 bg-blue-50 px-3 text-xs font-bold text-[#0a2463] cursor-pointer"
                  >
                    🌐 पोर्टल लिंक QR
                  </button>
                  <button
                    type="button"
                    onClick={() => setQrPreset('wa')}
                    className="min-h-[36px] rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-xs font-bold text-emerald-800 cursor-pointer"
                  >
                    💬 WhatsApp QR
                  </button>
                  <button
                    type="button"
                    onClick={() => setQrPreset('call')}
                    className="min-h-[36px] rounded-lg border border-orange-200 bg-orange-50 px-3 text-xs font-bold text-orange-800 cursor-pointer"
                  >
                    📞 कॉल QR
                  </button>
                  <button
                    type="button"
                    onClick={downloadQrPng}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-slate-800 px-3 text-xs font-bold text-white cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    PNG सेव
                  </button>
                  <button
                    type="button"
                    onClick={printQr}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[#0a2463] px-3 text-xs font-bold text-white cursor-pointer"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    प्रिंट करें
                  </button>
                </div>
              </div>

              <div
                id="qr-print-root"
                className="overflow-hidden rounded-2xl border-2 border-[#0a2463] bg-white text-center"
              >
                <div className="h-1.5 bg-gradient-to-r from-[#ff9933] via-white to-[#138808]" />
                <div className="bg-gradient-to-br from-[#0a2463] to-[#1649b8] px-4 py-4 text-white">
                  <div className="text-xs font-semibold text-amber-200 tabular-nums">
                    CSC ID: {config.cscId}
                  </div>
                  <h4 className="mt-1 text-lg font-extrabold">{config.shopNameHi}</h4>
                  <p className="text-xs text-blue-100">
                    प्रो.: {config.propHi} · {config.addressHi}
                  </p>
                </div>
                <div className="p-5">
                  <div className="text-base font-extrabold text-orange-600">{qrTitle}</div>
                  <p className="mt-1 text-xs text-slate-600">{qrSub}</p>
                  <div className="my-3 inline-block rounded-2xl border-2 border-dashed border-[#0a2463] bg-slate-50 p-3">
                    <canvas ref={canvasRef} className="mx-auto rounded-lg bg-white" />
                  </div>
                  <div className="mx-auto max-w-md break-all text-[11px] font-semibold text-blue-900">
                    {qrUrl}
                  </div>
                </div>
                <div className="bg-[#0a2463] px-4 py-2.5 text-xs text-white tabular-nums">
                  📞 संपर्क / WhatsApp: <strong className="text-amber-200">{config.phonePrimary}, {config.phoneSecondary}</strong> · ⏰ {config.timingsHi}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
