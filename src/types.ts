export type Lang = 'hi' | 'en';

export type CategoryId =
  | 'all'
  | 'govt'
  | 'cert'
  | 'exam'
  | 'bank'
  | 'telecom'
  | 'print';

export interface CategoryDef {
  id: CategoryId;
  icon: string;
  hi: string;
  en: string;
}

export interface ServiceItem {
  id: string;
  cat: Exclude<CategoryId, 'all'>;
  icon: string;
  hi: string;
  en: string;
  descHi: string;
  descEn: string;
  kw: string;
  docs: string[];
  hidden?: boolean;
  isHighlighted?: boolean;
  highlightTag?: string;
  lastEditedAtMs?: number;
  sortOrder?: number;
}

export interface EditedSectionMeta {
  updatedAtMs: number;
  summary?: string;
}

export type EditableSectionKey =
  | 'header'
  | 'announcement'
  | 'timings'
  | 'contact'
  | 'chips'
  | 'catalog'
  | 'problemForm'
  | 'footer';

export interface SiteConfig {
  shopNameHi: string;
  shopNameEn: string;
  shopSubHi: string;
  shopSubEn: string;
  cscId: string;
  propHi: string;
  propEn: string;
  addressHi: string;
  addressEn: string;
  timingsHi: string;
  timingsEn: string;
  phonePrimary: string;
  phoneSecondary: string;
  whatsappNumber: string;
  announcementHi: string;
  announcementEn: string;
  announcementActive: boolean;
  catalogTitleHi: string;
  catalogTitleEn: string;
  probTitleHi: string;
  probTitleEn: string;
  probDescHi: string;
  probDescEn: string;
  popularChips: string[];
  editedSections: Partial<Record<EditableSectionKey, EditedSectionMeta>>;
}

export interface VisitLog {
  id: string;
  eventType: 'visit' | 'service_view' | 'app_install' | 'whatsapp_click';
  serviceId?: string;
  serviceTitle?: string;
  lang: Lang;
  deviceType: 'Mobile' | 'Desktop' | 'Tablet';
  visitorId: string;
  viewedAtMs: number;
}

export interface ChatMessage {
  who: 'bot' | 'user';
  text: string;
  time: string;
  forwardText?: string;
}
