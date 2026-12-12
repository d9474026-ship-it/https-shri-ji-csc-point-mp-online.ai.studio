import React, { useState } from 'react';
import { X, CheckCircle2, MessageCircle, Pencil, Sparkles } from 'lucide-react';
import { CATEGORIES } from '../data/defaultData';
import { formatExactDateTime } from '../lib/storage';
import { Lang, ServiceItem } from '../types';

interface ServiceModalProps {
  service: ServiceItem | null;
  lang: Lang;
  editMode: boolean;
  whatsappNumber: string;
  onClose: () => void;
  onEditService: (service: ServiceItem) => void;
  onLogWhatsapp: (service: ServiceItem) => void;
}

export const ServiceModal: React.FC<ServiceModalProps> = ({
  service,
  lang,
  editMode,
  whatsappNumber,
  onClose,
  onEditService,
  onLogWhatsapp,
}) => {
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [note, setNote] = useState('');

  if (!service) return null;

  const catObj = CATEGORIES.find((c) => c.id === service.cat) || CATEGORIES[1];

  const handleBook = (e: React.FormEvent) => {
    e.preventDefault();
    onLogWhatsapp(service);
    const msg = `🙏 *नमस्ते श्री जी CSC पॉइंट & MP Online*\n📌 *सेवा बुकिंग*\n\n🔹 *सेवा:* ${service.hi} (${service.en})\n👤 *नाम:* ${name.trim()}\n📞 *मोबाइल:* ${mobile.trim()}${
      note.trim() ? `\n📝 *नोट:* ${note.trim()}` : ''
    }`;
    const url = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 bg-gradient-to-br from-[#0a2463] to-[#1649b8] px-5 py-4 text-white">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-amber-200">
              {catObj.icon} {lang === 'hi' ? catObj.hi : catObj.en}
            </div>
            <h3 className="mt-1 text-lg font-bold leading-snug text-white">
              {service.icon} {lang === 'hi' ? service.hi : service.en}
            </h3>
            <p className="text-xs text-blue-100">
              {lang === 'hi' ? service.en : service.hi}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {editMode && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEditService(service);
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-600 transition-colors cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" />
                {lang === 'hi' ? 'एडिट' : 'Edit'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="space-y-4 p-5">
          {service.isHighlighted && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
              <span className="inline-flex items-center gap-1.5 font-bold">
                <Sparkles className="h-4 w-4 text-amber-600" />
                {service.highlightTag || (lang === 'hi' ? 'हाल ही में अपडेटेड' : 'Recently Updated')}
              </span>
              {service.lastEditedAtMs && (
                <span className="tabular-nums font-medium text-amber-700">
                  {formatExactDateTime(service.lastEditedAtMs, lang)}
                </span>
              )}
            </div>
          )}

          <p className="text-sm leading-relaxed text-slate-600">
            {lang === 'hi' ? service.descHi : service.descEn}
          </p>

          <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4">
            <h4 className="mb-2.5 text-sm font-bold text-[#0a2463]">
              {lang === 'hi'
                ? 'आवश्यक दस्तावेज (Required Documents)'
                : 'Required Documents (आवश्यक दस्तावेज)'}
            </h4>
            {service.docs.length > 0 ? (
              <ul className="space-y-2">
                {service.docs.map((docItem, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 text-sm font-medium text-slate-800"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{docItem}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500">
                {lang === 'hi'
                  ? 'आवश्यक दस्तावेजों की जानकारी के लिए संपर्क करें।'
                  : 'Contact shop for document details.'}
              </p>
            )}
          </div>

          <form
            onSubmit={handleBook}
            className="space-y-3 rounded-xl border border-orange-200 bg-orange-50/50 p-4"
          >
            <h4 className="text-sm font-bold text-orange-800">
              {lang === 'hi'
                ? 'इस सेवा के लिए सीधे WhatsApp बुकिंग करें'
                : 'Book This Service Directly on WhatsApp'}
            </h4>
            <div className="grid gap-2.5">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={lang === 'hi' ? 'आपका नाम *' : 'Your Name *'}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm focus:border-blue-600 focus:outline-none"
              />
              <input
                type="tel"
                required
                maxLength={10}
                pattern="[0-9]{10}"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder={
                  lang === 'hi' ? '10 अंकों का मोबाइल नंबर *' : '10-digit Mobile Number *'
                }
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm focus:border-blue-600 focus:outline-none"
              />
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={
                  lang === 'hi'
                    ? 'अतिरिक्त जानकारी (वैकल्पिक)'
                    : 'Additional Note (Optional)'
                }
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm focus:border-blue-600 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 transition-colors cursor-pointer"
              >
                <MessageCircle className="h-4 w-4" />
                {lang === 'hi'
                  ? 'WhatsApp पर बुक करें'
                  : 'Book on WhatsApp'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
