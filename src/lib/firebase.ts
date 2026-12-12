import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { ServiceItem, SiteConfig, VisitLog } from '../types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const OWNER_EMAIL = 'd9474026@gmail.com';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function buildFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): Error {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  const json = JSON.stringify(errInfo);
  console.error('Firestore Error: ', json);
  return new Error(json);
}

export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Firebase offline — check configuration.');
      return false;
    }
    return true;
  }
}

export function isOwnerUser(user: User | null): boolean {
  if (!user) return false;
  return user.email === OWNER_EMAIL && user.emailVerified;
}

export async function signInOwnerWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutOwner(): Promise<void> {
  await signOut(auth);
}

export async function fetchSiteConfigFromCloud(): Promise<SiteConfig | null> {
  const path = 'site_config/main';
  try {
    const snap = await getDoc(doc(db, 'site_config', 'main'));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    return data as unknown as SiteConfig;
  } catch (err) {
    buildFirestoreError(err, OperationType.GET, path);
    return null;
  }
}

export async function saveSiteConfigToCloud(config: SiteConfig): Promise<boolean> {
  const path = 'site_config/main';
  try {
    await setDoc(doc(db, 'site_config', 'main'), {
      shopNameHi: (config.shopNameHi || 'Shri Ji').slice(0, 160),
      shopNameEn: (config.shopNameEn || 'Shri Ji').slice(0, 160),
      shopSubHi: (config.shopSubHi || '').slice(0, 200),
      shopSubEn: (config.shopSubEn || '').slice(0, 200),
      cscId: (config.cscId || '').slice(0, 40),
      propHi: (config.propHi || '').slice(0, 120),
      propEn: (config.propEn || '').slice(0, 120),
      addressHi: (config.addressHi || '').slice(0, 200),
      addressEn: (config.addressEn || '').slice(0, 200),
      timingsHi: (config.timingsHi || '').slice(0, 120),
      timingsEn: (config.timingsEn || '').slice(0, 120),
      phonePrimary: (config.phonePrimary || '').slice(0, 20),
      phoneSecondary: (config.phoneSecondary || '').slice(0, 20),
      whatsappNumber: (config.whatsappNumber || '').slice(0, 20),
      announcementHi: (config.announcementHi || '').slice(0, 400),
      announcementEn: (config.announcementEn || '').slice(0, 400),
      announcementActive: Boolean(config.announcementActive),
      catalogTitleHi: (config.catalogTitleHi || '').slice(0, 120),
      catalogTitleEn: (config.catalogTitleEn || '').slice(0, 120),
      probTitleHi: (config.probTitleHi || '').slice(0, 140),
      probTitleEn: (config.probTitleEn || '').slice(0, 140),
      probDescHi: (config.probDescHi || '').slice(0, 500),
      probDescEn: (config.probDescEn || '').slice(0, 500),
      popularChips: (config.popularChips || []).map((c) => String(c).slice(0, 60)).slice(0, 16),
      editedSections: config.editedSections || {},
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    buildFirestoreError(err, OperationType.WRITE, path);
    return false;
  }
}

export async function fetchServicesFromCloud(): Promise<ServiceItem[] | null> {
  const path = 'services';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const items: ServiceItem[] = [];
    snap.forEach((d) => {
      items.push(d.data() as ServiceItem);
    });
    items.sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
    return items;
  } catch (err) {
    buildFirestoreError(err, OperationType.LIST, path);
    return null;
  }
}

function sanitizeServicePayload(service: ServiceItem, fallbackSortOrder?: number) {
  return {
    id: service.id.slice(0, 80),
    cat: service.cat,
    icon: (service.icon || '🏛️').slice(0, 16),
    hi: (service.hi || 'सेवा').slice(0, 180),
    en: (service.en || service.hi || 'Service').slice(0, 180),
    descHi: (service.descHi || '').slice(0, 600),
    descEn: (service.descEn || '').slice(0, 600),
    kw: (service.kw || '').slice(0, 500),
    docs: (service.docs || []).map((d) => String(d).slice(0, 200)).slice(0, 25),
    hidden: Boolean(service.hidden),
    isHighlighted: Boolean(service.isHighlighted),
    highlightTag: (service.highlightTag || '').slice(0, 40),
    lastEditedAtMs: service.lastEditedAtMs || Date.now(),
    sortOrder: service.sortOrder ?? fallbackSortOrder ?? 0,
    updatedAt: serverTimestamp(),
  };
}

export async function saveServiceToCloud(service: ServiceItem): Promise<boolean> {
  const path = `services/${service.id}`;
  try {
    await setDoc(doc(db, 'services', service.id), sanitizeServicePayload(service));
    return true;
  } catch (err) {
    buildFirestoreError(err, OperationType.WRITE, path);
    return false;
  }
}

export async function seedAllServicesToCloud(services: ServiceItem[]): Promise<boolean> {
  const path = 'services';
  try {
    const batch = writeBatch(db);
    services.forEach((s, idx) => {
      batch.set(doc(db, 'services', s.id), sanitizeServicePayload(s, idx));
    });
    await batch.commit();
    return true;
  } catch (err) {
    buildFirestoreError(err, OperationType.WRITE, path);
    return false;
  }
}

export async function deleteServiceFromCloud(serviceId: string): Promise<boolean> {
  const path = `services/${serviceId}`;
  try {
    await deleteDoc(doc(db, 'services', serviceId));
    return true;
  } catch (err) {
    buildFirestoreError(err, OperationType.DELETE, path);
    return false;
  }
}

export async function logVisitToCloud(log: VisitLog): Promise<boolean> {
  const path = `visit_logs/${log.id}`;
  try {
    await setDoc(doc(db, 'visit_logs', log.id), {
      eventType: log.eventType,
      serviceId: (log.serviceId || '').slice(0, 80),
      serviceTitle: (log.serviceTitle || '').slice(0, 180),
      lang: log.lang,
      deviceType: log.deviceType,
      visitorId: log.visitorId.slice(0, 64),
      viewedAtMs: log.viewedAtMs,
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    buildFirestoreError(err, OperationType.CREATE, path);
    return false;
  }
}

export async function fetchVisitLogsFromCloud(): Promise<VisitLog[]> {
  const path = 'visit_logs';
  try {
    const q = query(
      collection(db, path),
      orderBy('viewedAtMs', 'desc'),
      limit(250)
    );
    const snap = await getDocs(q);
    const list: VisitLog[] = [];
    snap.forEach((d) => {
      const data = d.data() as Omit<VisitLog, 'id'>;
      list.push({ id: d.id, ...data });
    });
    return list;
  } catch (err) {
    buildFirestoreError(err, OperationType.LIST, path);
    return [];
  }
}
