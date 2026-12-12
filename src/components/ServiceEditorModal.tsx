import React, { useEffect, useState } from 'react';
import { X, Save, Sparkles, Trash2, Eye, EyeOff } from 'lucide-react';
import { CATEGORIES } from '../data/defaultData';
import { CategoryId, Lang, ServiceItem } from '../types';

interface ServiceEditorModalProps {
  isOpen: boolean;
  editingService: ServiceItem | null;
  lang: Lang;
  onClose: () => void;
  onSave: (service: ServiceItem, isNew: boolean) => void;
  onDelete?: (id: string) => void;
}

const EMOJI_PRESETS = ['🏛️', '🚜', '🏥', '📄', '🏡', '💳', '🎓', '🏦', '📱', '🚆', '🖨️', '📸', '⚖️', '🌾', '🛡️'];
const HIGHLIGHT_TAGS = ['अपडेटेड', 'नया जोड़ा', 'जरूरी सूचना', 'खास ऑफर'];

export const ServiceEditorModal: React.FC<ServiceEditorModalProps> = ({
  isOpen,
  editingService,
  lang,
  onClose,
  onSave,
  onDelete,
}) => {
  const [cat, setCat] = useState<Exclude<CategoryId, 'all'>>('govt');
  const [icon, setIcon] = useState('🏛️');
  const [hi, setHi] = useState('');
  const [en, setEn] = useState('');
  const [descHi, setDescHi] = useState('');
  const [descEn, setDescEn] = useState('');
  const [docsText, setDocsText] = useState('');
  const [kw, setKw] = useState('');
  const [hidden, setHidden] = useState(false);
  const [isHighlighted, setIsHighlighted] = useState(true);
  const [highlightTag, setHighlightTag] = useState('अपडेटेड');

  useEffect(() => {
    if (!isOpen) return;
    if (editingService) {
      setCat(editingService.cat);
      setIcon(editingService.icon);
      setHi(editingService.hi);
      setEn(editingService.en);
      setDescHi(editingService.descHi);
      setDescEn(editingService.descEn);
      setDocsText(editingService.docs.join('\n'));
      setKw(editingService.kw || '');
      setHidden(Boolean(editingService.hidden));
      setIsHighlighted(true);
      setHighlightTag(editingService.highlightTag || 'अपडेटेड');
    } else {
      setCat('govt');
      setIcon('🏛️');
      setHi('');
      setEn('');
      setDescHi('');
      setDescEn('');
      setDocsText('');
      setKw('');
      setHidden(false);
      setIsHighlighted(true);
      setHighlightTag('नया जोड़ा');
    }
  }, [isOpen, editingService]);

  if (!isOpen) return null;

  const isNew = !editingService;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanHi = hi.trim();
    if (!cleanHi) return;
    const cleanEn = en.trim() || cleanHi;
    const cleanDescHi = descHi.trim() || `${cleanHi} के ऑनलाइन आवेदन एवं जानकारी की सुविधा।`;
    const cleanDescEn = descEn.trim() || cleanDescHi;
    const docs = docsText
      .split(/[\n,]+/)
      .map((x) => x.trim())
      .filter(Boolean)
      .slice(0, 25);

    const payload: ServiceItem = {
      id: editingService?.id || `srv_${Date.now()}`,
      cat,
      icon: icon.trim() || '🏛️',
      hi: cleanHi,
      en: cleanEn,
      descHi: cleanDescHi,
      descEn: cleanDescEn,
      kw: `${kw.trim()} ${cleanHi} ${cleanEn}`.trim(),
      docs,
      hidden,
      isHighlighted,
      highlightTag: isHighlighted ? highlightTag.trim() || 'अपडेटेड' : '',
      lastEditedAtMs: Date.now(),
      sortOrder: editingService?.sortOrder ?? 0,
    };
    onSave(payload, isNew);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-3 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-gradient-to-r from-[#0a2463] to-[#1649b8] px-5 py-4 text-white">
          <div>
            <h3 className="text-base font-bold">
              {isNew
                ? lang === 'hi'
                  ? '➕ नई सेवा / योजना जोड़ें'
                  : '➕ Add New Service / Scheme'
                : lang === 'hi'
                ? '✏️ सेवा / योजना एडिट करें'
                : '✏️ Edit Service / Scheme'}
            </h3>
            <p className="text-xs text-blue-100">
              {lang === 'hi'
                ? 'बदलाव सेव होते ही कार्ड पर हाइलाइट अपने-आप दिखने लगेगा'
                : 'Saved changes automatically highlight on the live portal'}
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

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                श्रेणी (Category)
              </label>
              <select
                value={cat}
                onChange={(e) =>
                  setCat(e.target.value as Exclude<CategoryId, 'all'>)
                }
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
              >
                {CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.icon} {c.hi}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                आइकन (Icon Emoji)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={8}
                  value={icon}
                  onChange={(e) => setIcon(e.target.value)}
                  className="min-h-[44px] w-16 rounded-xl border border-slate-300 text-center text-lg"
                />
                <div className="flex flex-wrap gap-1">
                  {EMOJI_PRESETS.slice(0, 7).map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setIcon(em)}
                      className={`h-8 w-8 rounded-lg border text-sm cursor-pointer ${
                        icon === em
                          ? 'border-blue-600 bg-blue-50'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                योजना का नाम (हिंदी) *
              </label>
              <input
                type="text"
                required
                value={hi}
                onChange={(e) => setHi(e.target.value)}
                placeholder="जैसे: किसान कृषि यंत्र योजना"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Service Name (English)
              </label>
              <input
                type="text"
                value={en}
                onChange={(e) => setEn(e.target.value)}
                placeholder="e.g. Krishi Yantra Yojana"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                विवरण (हिंदी)
              </label>
              <textarea
                rows={2}
                value={descHi}
                onChange={(e) => setDescHi(e.target.value)}
                placeholder="ग्राहकों के लिए आसान जानकारी..."
                className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Description (English)
              </label>
              <textarea
                rows={2}
                value={descEn}
                onChange={(e) => setDescEn(e.target.value)}
                placeholder="Short English summary..."
                className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              आवश्यक दस्तावेज (हर दस्तावेज नई लाइन या कॉमा से लिखें)
            </label>
            <textarea
              rows={3}
              value={docsText}
              onChange={(e) => setDocsText(e.target.value)}
              placeholder={'आधार कार्ड\nसमग्र आईडी\nबैंक पासबुक'}
              className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              खोज शब्द (Search Keywords)
            </label>
            <input
              type="text"
              value={kw}
              onChange={(e) => setKw(e.target.value)}
              placeholder="krishi yantra tractor kisan subsidy"
              className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="rounded-xl border border-amber-300 bg-amber-50/80 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-sm font-bold text-amber-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isHighlighted}
                  onChange={(e) => setIsHighlighted(e.target.checked)}
                  className="h-4 w-4 accent-amber-600"
                />
                <Sparkles className="h-4 w-4 text-amber-600" />
                एडिट हाइलाइट दिखाएं (Highlight this change)
              </label>

              <button
                type="button"
                onClick={() => setHidden(!hidden)}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 text-xs font-bold cursor-pointer ${
                  hidden
                    ? 'border-red-300 bg-red-50 text-red-700'
                    : 'border-emerald-300 bg-emerald-50 text-emerald-700'
                }`}
              >
                {hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {hidden ? 'ग्राहकों से छुपा हुआ' : 'ग्राहकों को दिख रहा है'}
              </button>
            </div>

            {isHighlighted && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-amber-800">
                  हाइलाइट लेबल:
                </span>
                {HIGHLIGHT_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setHighlightTag(tag)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-bold cursor-pointer ${
                      highlightTag === tag
                        ? 'border-amber-600 bg-amber-600 text-white'
                        : 'border-amber-300 bg-white text-amber-900'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
                <input
                  type="text"
                  maxLength={24}
                  value={highlightTag}
                  onChange={(e) => setHighlightTag(e.target.value)}
                  placeholder="कस्टम लेबल"
                  className="h-8 w-28 rounded-lg border border-amber-300 bg-white px-2 text-xs font-semibold"
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            {editingService && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  onDelete(editingService.id);
                  onClose();
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 text-sm font-bold text-red-700 hover:bg-red-100 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
                हटाएं
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                रद्द करें
              </button>
              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white hover:bg-emerald-700 cursor-pointer"
              >
                <Save className="h-4 w-4" />
                सेव &amp; हाइलाइट करें
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
