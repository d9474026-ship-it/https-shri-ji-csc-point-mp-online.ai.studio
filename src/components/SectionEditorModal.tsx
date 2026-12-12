import React, { useEffect, useState } from 'react';
import { X, Save, Sparkles } from 'lucide-react';
import { EditableSectionKey, Lang, SiteConfig } from '../types';

interface SectionEditorModalProps {
  section: EditableSectionKey | null;
  config: SiteConfig;
  lang: Lang;
  onClose: () => void;
  onSave: (
    updated: SiteConfig,
    sectionKey: EditableSectionKey,
    highlightSection: boolean
  ) => void;
}

const SECTION_TITLES: Record<EditableSectionKey, { hi: string; en: string }> = {
  header: { hi: 'दुकान का नाम, CSC ID व पता एडिट करें', en: 'Edit Shop Name, CSC ID & Address' },
  announcement: { hi: 'ताज़ा सूचना / नोटिस पट्टी एडिट करें', en: 'Edit Notice / Announcement Banner' },
  timings: { hi: 'दुकान खुलने का समय एडिट करें', en: 'Edit Shop Timings' },
  contact: { hi: 'फ़ोन व WhatsApp नंबर एडिट करें', en: 'Edit Phone & WhatsApp Numbers' },
  chips: { hi: 'लोकप्रिय खोज बटन (Search Chips) एडिट करें', en: 'Edit Popular Search Chips' },
  catalog: { hi: 'सेवा सेक्शन का शीर्षक एडिट करें', en: 'Edit Catalog Heading' },
  problemForm: { hi: 'परेशानी फॉर्म का शीर्षक व संदेश एडिट करें', en: 'Edit Problem Form Text' },
  footer: { hi: 'फुटर जानकारी एडिट करें', en: 'Edit Footer Details' },
};

export const SectionEditorModal: React.FC<SectionEditorModalProps> = ({
  section,
  config,
  lang,
  onClose,
  onSave,
}) => {
  const [draft, setDraft] = useState<SiteConfig>(config);
  const [chipsText, setChipsText] = useState('');
  const [highlightSection, setHighlightSection] = useState(true);

  useEffect(() => {
    if (!section) return;
    setDraft(config);
    setChipsText(config.popularChips.join(', '));
    setHighlightSection(true);
  }, [section, config]);

  if (!section) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextConfig: SiteConfig = {
      ...draft,
      popularChips: chipsText
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean)
        .slice(0, 16),
    };
    onSave(nextConfig, section, highlightSection);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-3 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-gradient-to-r from-[#0a2463] to-[#1649b8] px-5 py-4 text-white">
          <div>
            <h3 className="text-base font-bold">
              ✏️ {lang === 'hi' ? SECTION_TITLES[section].hi : SECTION_TITLES[section].en}
            </h3>
            <p className="text-xs text-blue-100">
              {lang === 'hi'
                ? 'सेव करने पर यह हिस्सा हाइलाइट होकर दिखेगा'
                : 'Saving will highlight this updated section on the site'}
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
          {(section === 'header' || section === 'footer') && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    दुकान का नाम (हिंदी)
                  </label>
                  <input
                    type="text"
                    required
                    value={draft.shopNameHi}
                    onChange={(e) => setDraft({ ...draft, shopNameHi: e.target.value })}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Shop Name (English)
                  </label>
                  <input
                    type="text"
                    required
                    value={draft.shopNameEn}
                    onChange={(e) => setDraft({ ...draft, shopNameEn: e.target.value })}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    टैगलाइन (हिंदी)
                  </label>
                  <input
                    type="text"
                    value={draft.shopSubHi}
                    onChange={(e) => setDraft({ ...draft, shopSubHi: e.target.value })}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Tagline (English)
                  </label>
                  <input
                    type="text"
                    value={draft.shopSubEn}
                    onChange={(e) => setDraft({ ...draft, shopSubEn: e.target.value })}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    CSC ID
                  </label>
                  <input
                    type="text"
                    required
                    value={draft.cscId}
                    onChange={(e) => setDraft({ ...draft, cscId: e.target.value })}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    प्रोपराइटर (हिंदी)
                  </label>
                  <input
                    type="text"
                    value={draft.propHi}
                    onChange={(e) => setDraft({ ...draft, propHi: e.target.value })}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Proprietor (English)
                  </label>
                  <input
                    type="text"
                    value={draft.propEn}
                    onChange={(e) => setDraft({ ...draft, propEn: e.target.value })}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    पता (हिंदी)
                  </label>
                  <input
                    type="text"
                    value={draft.addressHi}
                    onChange={(e) => setDraft({ ...draft, addressHi: e.target.value })}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Address (English)
                  </label>
                  <input
                    type="text"
                    value={draft.addressEn}
                    onChange={(e) => setDraft({ ...draft, addressEn: e.target.value })}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
              </div>
            </>
          )}

          {section === 'timings' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  दुकान समय (हिंदी)
                </label>
                <input
                  type="text"
                  value={draft.timingsHi}
                  onChange={(e) => setDraft({ ...draft, timingsHi: e.target.value })}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Shop Timings (English)
                </label>
                <input
                  type="text"
                  value={draft.timingsEn}
                  onChange={(e) => setDraft({ ...draft, timingsEn: e.target.value })}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
            </div>
          )}

          {section === 'contact' && (
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  मुख्य फ़ोन नंबर
                </label>
                <input
                  type="tel"
                  required
                  value={draft.phonePrimary}
                  onChange={(e) => setDraft({ ...draft, phonePrimary: e.target.value })}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  दूसरा फ़ोन नंबर
                </label>
                <input
                  type="tel"
                  value={draft.phoneSecondary}
                  onChange={(e) => setDraft({ ...draft, phoneSecondary: e.target.value })}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  WhatsApp नंबर (91 सहित)
                </label>
                <input
                  type="tel"
                  required
                  value={draft.whatsappNumber}
                  onChange={(e) => setDraft({ ...draft, whatsappNumber: e.target.value })}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm tabular-nums"
                />
              </div>
            </div>
          )}

          {section === 'announcement' && (
            <div className="space-y-3">
              <label className="inline-flex items-center gap-2 text-sm font-bold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.announcementActive}
                  onChange={(e) =>
                    setDraft({ ...draft, announcementActive: e.target.checked })
                  }
                  className="h-4 w-4 accent-amber-600"
                />
                ताज़ा सूचना पट्टी पोर्टल पर दिखाएं
              </label>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  सूचना संदेश (हिंदी)
                </label>
                <textarea
                  rows={2}
                  value={draft.announcementHi}
                  onChange={(e) => setDraft({ ...draft, announcementHi: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Announcement Message (English)
                </label>
                <textarea
                  rows={2}
                  value={draft.announcementEn}
                  onChange={(e) => setDraft({ ...draft, announcementEn: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-3 text-sm"
                />
              </div>
            </div>
          )}

          {section === 'chips' && (
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                लोकप्रिय खोज शब्द (कॉमा से अलग लिखें)
              </label>
              <input
                type="text"
                value={chipsText}
                onChange={(e) => setChipsText(e.target.value)}
                placeholder="कृषि यंत्र, आयुष्मान, समग्र, खसरा"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
          )}

          {section === 'catalog' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  सेवा सेक्शन शीर्षक (हिंदी)
                </label>
                <input
                  type="text"
                  value={draft.catalogTitleHi}
                  onChange={(e) => setDraft({ ...draft, catalogTitleHi: e.target.value })}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Catalog Heading (English)
                </label>
                <input
                  type="text"
                  value={draft.catalogTitleEn}
                  onChange={(e) => setDraft({ ...draft, catalogTitleEn: e.target.value })}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
            </div>
          )}

          {section === 'problemForm' && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    फॉर्म शीर्षक (हिंदी)
                  </label>
                  <input
                    type="text"
                    value={draft.probTitleHi}
                    onChange={(e) => setDraft({ ...draft, probTitleHi: e.target.value })}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Form Title (English)
                  </label>
                  <input
                    type="text"
                    value={draft.probTitleEn}
                    onChange={(e) => setDraft({ ...draft, probTitleEn: e.target.value })}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  विवरण (हिंदी)
                </label>
                <textarea
                  rows={2}
                  value={draft.probDescHi}
                  onChange={(e) => setDraft({ ...draft, probDescHi: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Description (English)
                </label>
                <textarea
                  rows={2}
                  value={draft.probDescEn}
                  onChange={(e) => setDraft({ ...draft, probDescEn: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 p-3 text-sm"
                />
              </div>
            </div>
          )}

          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-amber-900 cursor-pointer">
              <input
                type="checkbox"
                checked={highlightSection}
                onChange={(e) => setHighlightSection(e.target.checked)}
                className="h-4 w-4 accent-amber-600"
              />
              <Sparkles className="h-4 w-4 text-amber-600" />
              बदलाव करने के बाद इस सेक्शन को हाइलाइट दिखाएं
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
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
              सेव &amp; अपडेट करें
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
