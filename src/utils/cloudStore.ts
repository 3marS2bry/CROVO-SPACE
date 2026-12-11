import {
  GoogleAuthProvider,
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  FIREBASE_OAUTH_CLIENT_ID,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  prewarmGoogleAuth,
} from '../firebase';
import type { BookItem, NewsColor, NewsItemRecord, NewsSize } from '../types';
import type {
  AdminPollItem,
  AdminPollVoteItem,
  AdminUserItem,
  AuthUser,
  CommentItem,
  OrderReceipt,
  PollState,
  PublicConfig,
  QuestionStatsResponse,
} from './api';
import {
  OFFICIAL_WHATSAPP_DIGITS,
  resolveOptionalTelegramGroupUrl,
  resolvePaymentWalletNumber,
  resolveTelegramChannelUrl,
  resolveTelegramContactUrl,
  sanitizeOptionalBackupWhatsappDigits,
  sanitizeOptionalTelegramGroupUrl,
  sanitizeWhatsappDigits,
} from '../config/contact';

function isValidFirestoreId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{1,128}$/.test(id);
}

function generateCloudId(prefix: string): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${prefix}_${hex}`;
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof val === 'string' && val) {
    return val;
  }
  return new Date().toISOString();
}

export function isFirebaseUserSignedIn(): boolean {
  return Boolean(auth.currentUser);
}

export function getFirebaseUid(): string | null {
  return auth.currentUser?.uid || null;
}

function normalizeCloudUserId(uid: string): string {
  return uid.startsWith('fb_') ? uid.slice(3) : uid;
}

function resolveVerifiedUid(uid?: string | null): string | null {
  const activeUid = auth.currentUser?.uid || null;
  if (!activeUid || !uid || !isValidFirestoreId(activeUid)) return null;
  const raw = normalizeCloudUserId(uid);
  return raw === activeUid ? activeUid : null;
}

export async function getFirebaseIdToken(forceRefresh = false): Promise<string | null> {
  try {
    await auth.authStateReady();
  } catch {
    // ignore init error
  }
  if (!auth.currentUser) return null;
  try {
    return await auth.currentUser.getIdToken(forceRefresh);
  } catch {
    return null;
  }
}

export async function getFirebaseIdTokenIfReady(forceRefresh = false): Promise<string | null> {
  if (!auth.currentUser) return null;
  try {
    return await auth.currentUser.getIdToken(forceRefresh);
  } catch {
    return null;
  }
}

const inFlightProfileSyncs = new Map<string, Promise<AuthUser>>();
let pendingPreferredGrade: 'bac1' | 'bac2' | null = null;
let pendingPreferredName: string | null = null;

const SERIAL_NUMBER_REGEX = /^CRV-[0-9]{4,}$/;

const PROFILE_CACHE_TTL_MS = 15 * 60_000;
const ADMIN_PROBE_CACHE_TTL_MS = 15 * 60_000;
const OWNER_ADMIN_EMAIL = '3mars7bry@gmail.com';

export function isOwnerAdminEmail(email?: string | null, emailVerified?: boolean): boolean {
  return Boolean(
    emailVerified &&
      typeof email === 'string' &&
      email.trim().toLowerCase() === OWNER_ADMIN_EMAIL
  );
}

export function isFirestoreQuotaError(err: unknown): boolean {
  const code = String((err as { code?: string })?.code || '').toLowerCase();
  const msg = (err instanceof Error ? err.message : String(err || '')).toLowerCase();
  return (
    code === 'resource-exhausted' ||
    msg.includes('resource-exhausted') ||
    msg.includes('resource_exhausted') ||
    msg.includes('quota exceeded') ||
    msg.includes('quota') ||
    msg.includes('429')
  );
}

function isOfflineUnavailableOrQuotaError(err: unknown): boolean {
  if (isFirestoreQuotaError(err)) return true;
  const code = String((err as { code?: string })?.code || '').toLowerCase();
  const msg = (err instanceof Error ? err.message : String(err || '')).toLowerCase();
  return (
    code === 'unavailable' ||
    msg.includes('the client is offline') ||
    msg.includes('client is offline') ||
    msg.includes('could not reach cloud firestore backend') ||
    msg.includes('unavailable')
  );
}

function readCachedCloudProfile(uid: string): AuthUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`crovo_cloud_profile_${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { savedAt?: number; user?: AuthUser };
    if (!parsed?.user || Date.now() - Number(parsed.savedAt || 0) > PROFILE_CACHE_TTL_MS) {
      return null;
    }
    return parsed.user;
  } catch {
    return null;
  }
}

function writeCachedCloudProfile(uid: string, user: AuthUser): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      `crovo_cloud_profile_${uid}`,
      JSON.stringify({ savedAt: Date.now(), user })
    );
  } catch {
    // ignore storage quota errors
  }
}

function hasRecentNegativeAdminProbe(uid: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(`crovo_admin_probe_${uid}`);
    if (!raw) return false;
    return Date.now() - Number(raw) < ADMIN_PROBE_CACHE_TTL_MS;
  } catch {
    return false;
  }
}

function recordNegativeAdminProbe(uid: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`crovo_admin_probe_${uid}`, String(Date.now()));
  } catch {
    // ignore
  }
}

function normalizeSerialNumber(val: unknown): string | null {
  return typeof val === 'string' && SERIAL_NUMBER_REGEX.test(val.trim()) ? val.trim() : null;
}

function mapUserProfileDoc(
  uid: string,
  data: Record<string, unknown>,
  fallbackName: string,
  fallbackEmail: string,
  isAdminBootstrap: boolean
): AuthUser {
  const profileRole = data.role === 'admin' || isAdminBootstrap ? 'admin' : 'user';
  const profileStatus = data.status === 'suspended' ? 'suspended' : 'active';
  const profileGrade = data.grade === 'bac2' ? 'bac2' : 'bac1';

  return {
    id: uid,
    serialNumber: normalizeSerialNumber(data.serialNumber),
    name: typeof data.name === 'string' && data.name ? data.name : fallbackName,
    email: typeof data.email === 'string' && data.email ? data.email : fallbackEmail,
    grade: profileGrade,
    role: profileRole,
    status: profileStatus,
    suspendReason: null,
  };
}

export async function syncCloudUserProfile(
  fbUser: User,
  preferredGrade?: 'bac1' | 'bac2',
  serialNumber?: string | null,
  preferredName?: string
): Promise<AuthUser> {
  const uid = fbUser.uid;
  const existingPromise = inFlightProfileSyncs.get(uid);
  if (existingPromise && !preferredGrade && !preferredName && !serialNumber) {
    return existingPromise;
  }
  if (existingPromise) {
    try {
      await existingPromise;
    } catch {
      // proceed to re-sync with explicit preferences
    }
  }

  const effectiveGrade: 'bac1' | 'bac2' =
    preferredGrade || pendingPreferredGrade || 'bac1';
  const effectivePreferredName = (preferredName || pendingPreferredName || '').trim();
  const validSerial = normalizeSerialNumber(serialNumber);

  const isOwnerUser = isOwnerAdminEmail(fbUser.email, fbUser.emailVerified);

  // Use cached profile on routine reloads when no explicit profile edits were requested
  if (!preferredGrade && !preferredName && !validSerial && !pendingPreferredGrade && !pendingPreferredName) {
    const cached = readCachedCloudProfile(uid);
    if (cached && cached.status === 'active') {
      return isOwnerUser && cached.role !== 'admin' ? { ...cached, role: 'admin' } : cached;
    }
  }

  const syncTask = (async (): Promise<AuthUser> => {
    const userPath = `users/${uid}`;
    const userRef = doc(db, 'users', uid);

    let existingSnap;
    try {
      existingSnap = await getDoc(userRef);
    } catch (err) {
      if (isOfflineUnavailableOrQuotaError(err)) {
        const cached = readCachedCloudProfile(uid);
        if (cached) {
          return isOwnerUser && cached.role !== 'admin' ? { ...cached, role: 'admin' } : cached;
        }
        return buildImmediateAuthUser(fbUser, effectiveGrade);
      }
      handleFirestoreError(err, OperationType.GET, userPath);
    }

    const normalizedEmail = (fbUser.email || '').trim().toLowerCase().slice(0, 160);
    const displayName = (effectivePreferredName || fbUser.displayName || normalizedEmail.split('@')[0] || 'طالب CROVO')
      .trim()
      .slice(0, 80);
    const safeName = displayName.length >= 2 ? displayName : `${displayName} طالب`;
    const safeEmail = normalizedEmail.length >= 3 ? normalizedEmail : `${uid}@users.crovo.local`.slice(0, 160);

    const isOwnerEmail = isOwnerAdminEmail(normalizedEmail, fbUser.emailVerified);
    const existingDocRole = existingSnap.exists() ? existingSnap.data().role : null;
    let isAdminBootstrap = isOwnerEmail || existingDocRole === 'admin';

    if (!isAdminBootstrap && existingSnap.exists() && fbUser.emailVerified && !hasRecentNegativeAdminProbe(uid)) {
      try {
        const adminMarkerRef = doc(db, 'admins', uid);
        const adminMarkerSnap = await getDoc(adminMarkerRef);
        if (adminMarkerSnap.exists()) {
          isAdminBootstrap = true;
        } else {
          recordNegativeAdminProbe(uid);
        }
      } catch (err) {
        isAdminBootstrap = false;
        if (!isOfflineUnavailableOrQuotaError(err)) {
          recordNegativeAdminProbe(uid);
        }
      }
    } else if (isOwnerEmail) {
      // Ensure admins/{uid} marker exists in Firestore best-effort without blocking or burning probes
      void setDoc(
        doc(db, 'admins', uid),
        { uid, email: safeEmail, createdAt: serverTimestamp() },
        { merge: true }
      ).catch(() => {});
    }

    if (!existingSnap.exists()) {
      const basePayload: Record<string, unknown> = {
        uid,
        name: safeName,
        email: safeEmail,
        grade: effectiveGrade === 'bac2' ? 'bac2' : 'bac1',
        role: 'user',
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (fbUser.photoURL && fbUser.photoURL.length <= 500) {
        basePayload.photoUrl = fbUser.photoURL;
      }

      let assignedSerial: string | null = null;
      try {
        assignedSerial = await runTransaction(db, async (tx) => {
          const counterRef = doc(db, 'counters', 'user_serial');
          const freshUserSnap = await tx.get(userRef);
          if (freshUserSnap.exists()) {
            const existingSerial = normalizeSerialNumber(freshUserSnap.data().serialNumber);
            if (existingSerial) return existingSerial;
          }
          const counterSnap = await tx.get(counterRef);
          const nextCount = counterSnap.exists() ? Number(counterSnap.data().count || 1000) + 1 : 1001;
          const nextSerial = `CRV-${nextCount}`;
          if (counterSnap.exists()) {
            tx.update(counterRef, { count: nextCount, updatedAt: serverTimestamp() });
          } else {
            tx.set(counterRef, { id: 'user_serial', count: 1001, updatedAt: serverTimestamp() });
          }
          if (!freshUserSnap.exists()) {
            tx.set(userRef, { ...basePayload, serialNumber: nextSerial });
          } else {
            tx.update(userRef, { serialNumber: nextSerial, updatedAt: serverTimestamp() });
          }
          return nextSerial;
        });
      } catch (txErr) {
        if (isOfflineUnavailableOrQuotaError(txErr)) {
          return readCachedCloudProfile(uid) || buildImmediateAuthUser(fbUser, effectiveGrade);
        }
        // Fallback single-doc create if transaction contended or counter blocked
        try {
          if (validSerial) basePayload.serialNumber = validSerial;
          await setDoc(userRef, basePayload);
          assignedSerial = validSerial;
        } catch (err) {
          if (isOfflineUnavailableOrQuotaError(err)) {
            return readCachedCloudProfile(uid) || buildImmediateAuthUser(fbUser, effectiveGrade);
          }
          try {
            const recheckSnap = await getDocFromServer(userRef);
            if (recheckSnap.exists()) {
              return mapUserProfileDoc(uid, recheckSnap.data(), safeName, safeEmail, isAdminBootstrap);
            }
          } catch {
            // Fall through to structured error handling below
          }
          handleFirestoreError(err, OperationType.CREATE, userPath);
        }
      }

      const createdUser: AuthUser = {
        id: uid,
        serialNumber: assignedSerial,
        name: safeName,
        email: safeEmail,
        grade: effectiveGrade === 'bac2' ? 'bac2' : 'bac1',
        role: isAdminBootstrap ? 'admin' : 'user',
        status: 'active',
        suspendReason: null,
      };
      writeCachedCloudProfile(uid, createdUser);
      return createdUser;
    }

    const existingData = existingSnap.data();
    const mapped = mapUserProfileDoc(uid, existingData, safeName, normalizedEmail, isAdminBootstrap);
    if (!mapped.serialNumber) {
      try {
        const allocatedSerial = await runTransaction(db, async (tx) => {
          const counterRef = doc(db, 'counters', 'user_serial');
          const freshUserSnap = await tx.get(userRef);
          const currentSerial = freshUserSnap.exists()
            ? normalizeSerialNumber(freshUserSnap.data().serialNumber)
            : null;
          if (currentSerial) return currentSerial;

          const counterSnap = await tx.get(counterRef);
          const nextCount = counterSnap.exists() ? Number(counterSnap.data().count || 1000) + 1 : 1001;
          const nextSerial = `CRV-${nextCount}`;
          if (counterSnap.exists()) {
            tx.update(counterRef, { count: nextCount, updatedAt: serverTimestamp() });
          } else {
            tx.set(counterRef, { id: 'user_serial', count: 1001, updatedAt: serverTimestamp() });
          }
          tx.update(userRef, { serialNumber: nextSerial, updatedAt: serverTimestamp() });
          return nextSerial;
        });
        mapped.serialNumber = allocatedSerial;
      } catch {
        // Non-fatal fallback
      }
    }
    writeCachedCloudProfile(uid, mapped);
    return mapped;
  })();

  inFlightProfileSyncs.set(uid, syncTask);
  try {
    return await syncTask;
  } finally {
    inFlightProfileSyncs.delete(uid);
  }
}

function mapFirebaseAuthError(err: unknown): Error {
  const rawCode = String((err as { code?: string })?.code || '');
  const rawMsg = err instanceof Error ? err.message : String(err || '');
  const code = rawCode || (rawMsg.match(/\(?(auth\/[a-z0-9-]+)\)?/i)?.[1] || '').toLowerCase();

  if (code === 'auth/operation-not-allowed' || rawMsg.includes('PASSWORD_LOGIN_DISABLED')) {
    return new Error(
      'تسجيل الدخول بالبريد الإلكتروني وكلمة المرور غير مفعّل حالياً في إعدادات Firebase Authentication — اضغط على «المتابعة باستخدام حساب Google» بالأعلى للدخول الفوري.'
    );
  }

  switch (code) {
    case 'auth/email-already-in-use':
      return new Error('البريد الإلكتروني مستخدم بالفعل. جرّب تسجيل الدخول أو استخدم حساب Google.');
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return new Error('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
    case 'auth/weak-password':
      return new Error('كلمة المرور ضعيفة، يجب أن تكون 6 أحرف أو أرقام على الأقل.');
    case 'auth/invalid-email':
      return new Error('صيغة البريد الإلكتروني غير صحيحة.');
    case 'auth/popup-blocked':
      return new Error('المتصفح منع النافذة المنبثقة لتسجيل الدخول بحساب Google. اسمح بالـ Popups لهذا الموقع ثم أعد المحاولة.');
    case 'auth/popup-closed-by-user':
      return new Error('تم إغلاق نافذة تسجيل الدخول بحساب Google قبل إتمام العملية.');
    case 'auth/cancelled-popup-request':
      return new Error('تم فتح أكثر من نافذة دخول في نفس الوقت — انتظر لحظة وحاول مرة واحدة.');
    case 'auth/unauthorized-domain':
      return new Error(
        `هذا النطاق (${typeof window !== 'undefined' ? window.location.hostname : ''}) غير مضاف ضمن Authorized Domains في Firebase Authentication.`
      );
    case 'auth/operation-not-supported-in-this-environment':
      return new Error('بيئة المتصفح الحالية لا تدعم نافذة Google المنبثقة. افتح الموقع في نافذة مستقلة ثم سجّل الدخول.');
    case 'auth/account-exists-with-different-credential':
      return new Error('هذا البريد مرتبط بطريقة دخول أخرى. جرّب الدخول باستخدام حساب Google.');
    case 'auth/user-disabled':
      return new Error('تم تعطيل هذا الحساب من قِبل الإدارة.');
    case 'auth/too-many-requests':
      return new Error('تم حظر المحاولات مؤقتاً بسبب كثرة التجارب، حاول بعد دقائق.');
    case 'auth/network-request-failed':
      return new Error('تعذر الاتصال بخدمة المصادقة. تأكد من اتصالك بالإنترنت وحاول تاني.');
    default:
      if (isFirestoreQuotaError(err)) {
        return new Error('تم بلوغ الحد اليومي لقراءة Firestore مؤقتاً، لكن يمكنك المتابعة بحساب Google.');
      }
      return err instanceof Error ? err : new Error('تعذر إتمام عملية المصادقة عبر Firebase.');
  }
}

export async function registerWithEmailCloud(payload: {
  name: string;
  email: string;
  password: string;
  grade: 'bac1' | 'bac2';
  serialNumber?: string | null;
}): Promise<AuthUser> {
  pendingPreferredGrade = payload.grade;
  pendingPreferredName = payload.name.trim() || null;
  try {
    let user: User;
    try {
      const cred = await createUserWithEmailAndPassword(auth, payload.email.trim(), payload.password);
      user = cred.user;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/email-already-in-use') {
        try {
          const cred = await signInWithEmailAndPassword(auth, payload.email.trim(), payload.password);
          user = cred.user;
        } catch {
          throw new Error(
            'هذا البريد الإلكتروني مسجّل بالفعل بكلمة مرور مختلفة. انتقل إلى تبويب «لديّ حساب» لتسجيل الدخول أو استخدم Google.'
          );
        }
      } else {
        throw err;
      }
    }
    if (payload.name.trim()) {
      await updateProfile(user, { displayName: payload.name.trim().slice(0, 80) }).catch(() => {});
    }
    return await syncCloudUserProfile(user, payload.grade, payload.serialNumber, payload.name);
  } catch (err) {
    throw mapFirebaseAuthError(err);
  } finally {
    pendingPreferredGrade = null;
    pendingPreferredName = null;
  }
}

export async function signInWithEmailCloud(payload: {
  email: string;
  password: string;
  serialNumber?: string | null;
  name?: string;
  grade?: 'bac1' | 'bac2';
}): Promise<AuthUser> {
  try {
    const cred = await signInWithEmailAndPassword(auth, payload.email.trim(), payload.password);
    return await syncCloudUserProfile(cred.user, payload.grade, payload.serialNumber, payload.name);
  } catch (err) {
    throw mapFirebaseAuthError(err);
  }
}

export async function logCloudActivity(
  uid: string,
  payload: { eventType: string; label: string; path?: string; detail?: string }
): Promise<void> {
  const verifiedUid = resolveVerifiedUid(uid) || getFirebaseUid();
  if (!verifiedUid || !isValidFirestoreId(verifiedUid)) return;
  const id = generateCloudId('act');
  try {
    await setDoc(doc(db, 'users', verifiedUid, 'activities', id), {
      id,
      userId: verifiedUid,
      eventType: payload.eventType.trim().slice(0, 40) || 'activity',
      label: payload.label.trim().slice(0, 120) || 'نشاط',
      path: payload.path ? payload.path.trim().slice(0, 200) : '',
      detail: payload.detail ? payload.detail.trim().slice(0, 240) : '',
      createdAt: serverTimestamp(),
    });
  } catch {
    // Best-effort secondary mirror; never break UI action
  }
}

interface GoogleGsiAccounts {
  id: {
    initialize: (config: {
      client_id: string;
      callback: (response: { credential?: string }) => void;
      auto_select?: boolean;
      cancel_on_tap_outside?: boolean;
      context?: 'signin' | 'signup' | 'use';
      itp_support?: boolean;
      use_fedcm_for_prompt?: boolean;
    }) => void;
    prompt: (momentListener?: (notification: {
      isNotDisplayed?: () => boolean;
      isSkippedMoment?: () => boolean;
      isDismissedMoment?: () => boolean;
    }) => void) => void;
    cancel: () => void;
  };
}

function getWindowGoogleGsi(): GoogleGsiAccounts | null {
  if (typeof window === 'undefined') return null;
  const g = (window as unknown as { google?: { accounts?: GoogleGsiAccounts } }).google;
  return g?.accounts?.id ? g.accounts : null;
}

function buildImmediateAuthUser(fbUser: User, preferredGrade: 'bac1' | 'bac2' = 'bac1'): AuthUser {
  const normalizedEmail = (fbUser.email || '').trim().toLowerCase().slice(0, 160);
  const displayName = (fbUser.displayName || normalizedEmail.split('@')[0] || 'طالب CROVO')
    .trim()
    .slice(0, 80);
  const safeName = displayName.length >= 2 ? displayName : `${displayName} طالب`;
  const isOwner = isOwnerAdminEmail(normalizedEmail, fbUser.emailVerified);
  return {
    id: fbUser.uid,
    serialNumber: null,
    name: safeName,
    email: normalizedEmail,
    grade: preferredGrade,
    role: isOwner ? 'admin' : 'user',
    status: 'active',
    suspendReason: null,
  };
}

function isFedCmAllowedInDocument(): boolean {
  if (typeof document === 'undefined' || typeof window === 'undefined') return false;
  try {
    const docAny = document as unknown as {
      permissionsPolicy?: { allowsFeature?: (feature: string) => boolean };
      featurePolicy?: { allowsFeature?: (feature: string) => boolean };
    };
    const policy = docAny.permissionsPolicy || docAny.featurePolicy;
    if (policy && typeof policy.allowsFeature === 'function') {
      if (!policy.allowsFeature('identity-credentials-get')) {
        return false;
      }
    } else if (window.self !== window.top) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function launchInstantGoogleChooser(_options: {
  preferredGrade?: 'bac1' | 'bac2';
  onSignedIn: (user: AuthUser) => void;
}): () => void {
  prewarmGoogleAuth();
  return () => {};
}

export async function signInWithGoogleCloud(preferredGrade: 'bac1' | 'bac2' = 'bac1'): Promise<AuthUser> {
  pendingPreferredGrade = preferredGrade;
  prewarmGoogleAuth();
  try {
    getWindowGoogleGsi()?.id.cancel();
  } catch {
    // ignore GIS cancel errors
  }
  try {
    let credential;
    try {
      credential = await signInWithPopup(auth, googleProvider);
    } catch (popupErr: unknown) {
      const msg = popupErr instanceof Error ? popupErr.message : String(popupErr || '');
      if (
        msg.includes('Pending promise was never set') ||
        msg.includes('auth/popup-closed-by-user') ||
        msg.includes('auth/popup-blocked') ||
        msg.includes('auth/cancelled-popup-request')
      ) {
        await signInWithRedirect(auth, googleProvider);
        return new Promise(() => {}); // Will redirect away
      }
      throw popupErr;
    }
    if (!credential.user.emailVerified) {
      throw new Error('حساب Google غير موثق البريد الإلكتروني.');
    }
    try {
      return await syncCloudUserProfile(credential.user, preferredGrade);
    } catch {
      return buildImmediateAuthUser(credential.user, preferredGrade);
    }
  } catch (err) {
    throw mapFirebaseAuthError(err);
  } finally {
    pendingPreferredGrade = null;
  }
}

export async function signOutCloud(): Promise<void> {
  if (auth.currentUser) {
    await signOut(auth);
  }
}

export function subscribeFirebaseAuth(
  onUser: (user: AuthUser | null, fbUser: User | null) => void
): () => void {
  return onAuthStateChanged(auth, async (fbUser) => {
    if (!fbUser) {
      onUser(null, null);
      return;
    }
    try {
      const profile = await syncCloudUserProfile(fbUser);
      onUser(profile, fbUser);
    } catch {
      onUser(buildImmediateAuthUser(fbUser, pendingPreferredGrade || 'bac1'), fbUser);
    }
  });
}

// ==================== TOOL LIKES (FIRESTORE) ====================

let sharedToolCount = 0;
let hasSharedToolCount = false;

export function subscribeToolLikesCloud(
  uid: string | null,
  onUpdate: (state: { count: number; liked: boolean }) => void
): () => void {
  let active = true;
  const verifiedUid = resolveVerifiedUid(uid);

  void (async () => {
    try {
      const [counterSnap, likeSnap] = await Promise.all([
        getDoc(doc(db, 'counters', 'tool')),
        verifiedUid ? getDoc(doc(db, 'tool_likes', verifiedUid)) : Promise.resolve(null),
      ]);
      if (!active) return;
      sharedToolCount = counterSnap.exists() ? Math.max(0, Number(counterSnap.data().count || 0)) : 0;
      hasSharedToolCount = true;
      onUpdate({
        count: sharedToolCount,
        liked: Boolean(likeSnap && likeSnap.exists()),
      });
    } catch {
      if (hasSharedToolCount && active) {
        onUpdate({ count: sharedToolCount, liked: false });
      }
    }
  })();

  return () => {
    active = false;
  };
}

const inFlightLikeOps = new Map<string, Promise<{ count: number; liked: boolean }>>();

async function getFreshSnap(ref: ReturnType<typeof doc>) {
  try {
    return await getDocFromServer(ref);
  } catch (err) {
    if (isOfflineUnavailableOrQuotaError(err)) {
      return getDoc(ref);
    }
    throw err;
  }
}

export async function toggleToolLikeCloud(
  uid: string,
  desiredLiked?: boolean
): Promise<{ count: number; liked: boolean }> {
  const verifiedUid = resolveVerifiedUid(uid) || getFirebaseUid();
  if (!verifiedUid || !isValidFirestoreId(verifiedUid)) {
    throw new Error('معرف المستخدم غير صالح.');
  }
  const opKey = `tool:${verifiedUid}`;
  const inFlight = inFlightLikeOps.get(opKey);
  if (inFlight) {
    return inFlight;
  }

  const task = (async (): Promise<{ count: number; liked: boolean }> => {
    const counterRef = doc(db, 'counters', 'tool');
    const likeRef = doc(db, 'tool_likes', verifiedUid);

    let counterSnap;
    let likeSnap;
    try {
      [counterSnap, likeSnap] = await Promise.all([getFreshSnap(counterRef), getFreshSnap(likeRef)]);
    } catch (err) {
      if (isFirestoreQuotaError(err)) {
        throw new Error('تم بلوغ الحد اليومي لقاعدة البيانات مؤقتاً. حاول مرة أخرى لاحقاً.');
      }
      handleFirestoreError(err, OperationType.GET, 'counters/tool');
    }

    const currentCount = counterSnap.exists() ? Math.max(0, Number(counterSnap.data().count || 0)) : 0;
    const currentlyLiked = likeSnap.exists();
    const shouldLike = typeof desiredLiked === 'boolean' ? desiredLiked : !currentlyLiked;

    if (shouldLike === currentlyLiked) {
      return { count: currentCount, liked: currentlyLiked };
    }

    const batch = writeBatch(db);
    let nextCount = currentCount;

    if (shouldLike) {
      nextCount = currentCount + 1;
      batch.set(likeRef, {
        userId: verifiedUid,
        createdAt: serverTimestamp(),
      });
      if (counterSnap.exists()) {
        batch.update(counterRef, {
          count: nextCount,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(counterRef, {
          id: 'tool',
          count: 1,
          updatedAt: serverTimestamp(),
        });
      }
    } else {
      nextCount = Math.max(0, currentCount - 1);
      batch.delete(likeRef);
      if (counterSnap.exists()) {
        batch.update(counterRef, {
          count: nextCount,
          updatedAt: serverTimestamp(),
        });
      }
    }

    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'counters/tool');
    }

    return { count: nextCount, liked: shouldLike };
  })();

  inFlightLikeOps.set(opKey, task);
  try {
    return await task;
  } finally {
    inFlightLikeOps.delete(opKey);
  }
}

// ==================== COMMENTS & REVIEWS (FIRESTORE) ====================

let likesCollectionGroupUnsupportedUntil = 0;

function sortCloudCommentsByLikesThenNewest(items: CommentItem[]): CommentItem[] {
  return items.sort((a, b) => {
    const likesDiff = (b.likesCount || 0) - (a.likesCount || 0);
    if (likesDiff !== 0) return likesDiff;
    return Date.parse(b.createdAt) - Date.parse(a.createdAt);
  });
}

async function fetchLikedCommentIdsCloud(verifiedUid: string): Promise<Set<string>> {
  const likedSet = new Set<string>();
  if (!verifiedUid || Date.now() < likesCollectionGroupUnsupportedUntil) {
    return likedSet;
  }
  try {
    const snap = await getDocs(
      query(collectionGroup(db, 'likes'), where('userId', '==', verifiedUid), limit(200))
    );
    for (const d of snap.docs) {
      const data = d.data();
      const cid =
        typeof data.commentId === 'string' && data.commentId
          ? data.commentId
          : d.ref.parent.parent?.id || '';
      if (cid) likedSet.add(cid);
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err || '');
    if (/index|failed-precondition|permission/i.test(msg)) {
      likesCollectionGroupUnsupportedUntil = Date.now() + 10 * 60_000;
    }
  }
  return likedSet;
}

export function subscribeCloudComments(
  currentUid: string | null,
  onUpdate: (comments: CommentItem[]) => void,
  onError?: (err: Error) => void
): () => void {
  let active = true;
  void fetchApprovedCommentsCloudOneShot(currentUid)
    .then((mapped) => {
      if (active) onUpdate(mapped);
    })
    .catch((err) => {
      if (!active) return;
      if (isOfflineUnavailableOrQuotaError(err)) {
        if (onError) onError(err instanceof Error ? err : new Error(String(err)));
        return;
      }
      try {
        handleFirestoreError(err, OperationType.LIST, 'comments');
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    });

  return () => {
    active = false;
  };
}

export async function fetchApprovedCommentsCloudOneShot(
  currentUid?: string | null
): Promise<CommentItem[]> {
  const verifiedUid = resolveVerifiedUid(currentUid || null);
  const q = query(
    collection(db, 'comments'),
    where('status', '==', 'approved'),
    limit(200)
  );
  const [snapshot, likedSet] = await Promise.all([
    getDocs(q),
    verifiedUid ? fetchLikedCommentIdsCloud(verifiedUid) : Promise.resolve(new Set<string>()),
  ]);

  const mapped: CommentItem[] = snapshot.docs.map((d) => {
    const data = d.data();
    const beforeUrl =
      typeof data.attachmentBeforeDataUrl === 'string' && data.attachmentBeforeDataUrl
        ? data.attachmentBeforeDataUrl
        : null;
    const afterUrl =
      typeof data.attachmentAfterDataUrl === 'string' && data.attachmentAfterDataUrl
        ? data.attachmentAfterDataUrl
        : null;
    return {
      id: d.id,
      authorName: String(data.authorName || ''),
      grade: String(data.grade || 'تانية بكالوريا'),
      rating: Number(data.rating || 5),
      content: String(data.content || ''),
      avatarUrl: typeof data.avatarDataUrl === 'string' ? data.avatarDataUrl : null,
      attachmentUrl: beforeUrl,
      attachmentBeforeUrl: beforeUrl,
      attachmentAfterUrl: afterUrl,
      contactPhone: null,
      showContactPublicly: false,
      isVerified: Boolean(data.isVerified),
      isOwner: Boolean(verifiedUid && data.authorUid === verifiedUid),
      likesCount: Math.max(0, Number(data.likesCount || 0)),
      hasLiked: likedSet.has(d.id),
      targetType: data.targetType === 'lesson' ? ('lesson' as const) : ('general' as const),
      targetGrade: data.targetGrade === 'bac1' || data.targetGrade === 'bac2' ? data.targetGrade : null,
      targetSection:
        data.targetSection === 'js' || data.targetSection === 'py' || data.targetSection === 'fin'
          ? data.targetSection
          : null,
      chapterNum: typeof data.chapterNum === 'number' ? data.chapterNum : null,
      lessonOrder: typeof data.lessonOrder === 'number' ? data.lessonOrder : null,
      lessonTitle: typeof data.lessonTitle === 'string' ? data.lessonTitle : null,
      questionKey: typeof data.questionKey === 'string' ? data.questionKey : null,
      createdAt: toIsoString(data.createdAt),
      updatedAt: data.updatedAt ? toIsoString(data.updatedAt) : null,
      source: 'cloud' as const,
    };
  });

  return sortCloudCommentsByLikesThenNewest(mapped);
}

export async function createCloudComment(
  uid: string,
  payload: {
    id?: string;
    authorName: string;
    grade: string;
    rating: number;
    content: string;
    contactPhone?: string;
    targetType?: 'general' | 'lesson';
    targetGrade?: 'bac1' | 'bac2';
    targetSection?: 'js' | 'py' | 'fin';
    chapterNum?: number;
    lessonOrder?: number;
    lessonTitle?: string;
    questionKey?: string;
    avatarDataUrl?: string | null;
    attachmentBeforeDataUrl?: string | null;
    attachmentAfterDataUrl?: string | null;
  }
): Promise<CommentItem> {
  const verifiedUid = resolveVerifiedUid(uid) || getFirebaseUid();
  if (!verifiedUid || !isValidFirestoreId(verifiedUid)) {
    throw new Error('سجّل دخولك الأول عشان تقدر تنشر تعليقك.');
  }

  const authorName = payload.authorName.trim().slice(0, 60);
  const grade = payload.grade.trim().slice(0, 60) || 'تانية بكالوريا';
  const content = payload.content.trim().slice(0, 600);
  const rating = Math.min(5, Math.max(1, Math.round(Number(payload.rating) || 5)));

  if (authorName.length < 2) {
    throw new Error('من فضلك اكتب اسمك (حرفين على الأقل).');
  }
  if (content.length < 4) {
    throw new Error('التعليق لازم يكون 4 أحرف على الأقل.');
  }
  if (/https?:\/\/|www\./i.test(`${authorName} ${content}`)) {
    throw new Error('ممنوع إضافة روابط خارجية داخل التعليقات لمنع السبام.');
  }

  const id = payload.id && isValidFirestoreId(payload.id) ? payload.id : generateCloudId('cmt');
  const commentRef = doc(db, 'comments', id);
  const isLessonTarget =
    payload.targetType === 'lesson' &&
    typeof payload.chapterNum === 'number' &&
    Number.isInteger(payload.chapterNum) &&
    payload.chapterNum >= 1 &&
    payload.chapterNum <= 200;

  const docBody: Record<string, unknown> = {
    id,
    authorUid: verifiedUid,
    authorName,
    grade,
    rating,
    content,
    isVerified: false,
    status: 'approved',
    likesCount: 0,
    reportsCount: 0,
    targetType: isLessonTarget ? 'lesson' : 'general',
    createdAt: serverTimestamp(),
  };

  if (isLessonTarget) {
    docBody.chapterNum = Math.round(payload.chapterNum!);
    if (payload.targetGrade === 'bac1' || payload.targetGrade === 'bac2') {
      docBody.targetGrade = payload.targetGrade;
    }
    if (payload.targetSection === 'js' || payload.targetSection === 'py' || payload.targetSection === 'fin') {
      docBody.targetSection = payload.targetSection;
    }
    if (
      typeof payload.lessonOrder === 'number' &&
      Number.isInteger(payload.lessonOrder) &&
      payload.lessonOrder >= 1 &&
      payload.lessonOrder <= 100
    ) {
      docBody.lessonOrder = Math.round(payload.lessonOrder);
    }
    if (typeof payload.lessonTitle === 'string' && payload.lessonTitle.trim()) {
      const cleanLessonTitle = payload.lessonTitle.trim().slice(0, 160);
      if (/https?:\/\/|www\./i.test(cleanLessonTitle)) {
        throw new Error('ممنوع إضافة روابط خارجية داخل التعليقات.');
      }
      docBody.lessonTitle = cleanLessonTitle;
    }
    if (typeof payload.questionKey === 'string' && /^[a-zA-Z0-9_-]{4,128}$/.test(payload.questionKey.trim())) {
      docBody.questionKey = payload.questionKey.trim();
    }
  }

  const SAFE_IMAGE_DATA_URL_RE = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
  if (
    payload.avatarDataUrl &&
    payload.avatarDataUrl.length <= 120000 &&
    SAFE_IMAGE_DATA_URL_RE.test(payload.avatarDataUrl)
  ) {
    docBody.avatarDataUrl = payload.avatarDataUrl;
  }
  if (
    payload.attachmentBeforeDataUrl &&
    payload.attachmentBeforeDataUrl.length <= 320000 &&
    SAFE_IMAGE_DATA_URL_RE.test(payload.attachmentBeforeDataUrl)
  ) {
    docBody.attachmentBeforeDataUrl = payload.attachmentBeforeDataUrl;
  }
  if (
    payload.attachmentAfterDataUrl &&
    payload.attachmentAfterDataUrl.length <= 320000 &&
    SAFE_IMAGE_DATA_URL_RE.test(payload.attachmentAfterDataUrl)
  ) {
    docBody.attachmentAfterDataUrl = payload.attachmentAfterDataUrl;
  }

  const batch = writeBatch(db);
  batch.set(commentRef, docBody);

  const cleanedPhone = payload.contactPhone ? payload.contactPhone.trim().replace(/[\s-]/g, '') : '';
  if (cleanedPhone) {
    if (!/^\+?\d{8,15}$/.test(cleanedPhone)) {
      throw new Error('رقم الهاتف غير صحيح. اكتب رقم موبايل صحيح أو اتركه فاضي.');
    }
    batch.set(doc(db, 'comments', id, 'private', 'contact'), {
      commentId: id,
      authorUid: verifiedUid,
      contactPhone: cleanedPhone,
      createdAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `comments/${id}`);
  }

  const nowIso = new Date().toISOString();
  return {
    id,
    authorName,
    grade,
    rating,
    content,
    avatarUrl: (docBody.avatarDataUrl as string) || null,
    attachmentUrl: (docBody.attachmentBeforeDataUrl as string) || null,
    attachmentBeforeUrl: (docBody.attachmentBeforeDataUrl as string) || null,
    attachmentAfterUrl: (docBody.attachmentAfterDataUrl as string) || null,
    contactPhone: null,
    showContactPublicly: false,
    isVerified: false,
    isOwner: true,
    likesCount: 0,
    hasLiked: false,
    targetType: isLessonTarget ? 'lesson' : 'general',
    targetGrade: (docBody.targetGrade as 'bac1' | 'bac2') || null,
    targetSection: (docBody.targetSection as 'js' | 'py' | 'fin') || null,
    chapterNum: typeof docBody.chapterNum === 'number' ? docBody.chapterNum : null,
    lessonOrder: typeof docBody.lessonOrder === 'number' ? docBody.lessonOrder : null,
    lessonTitle: typeof docBody.lessonTitle === 'string' ? docBody.lessonTitle : null,
    questionKey: typeof docBody.questionKey === 'string' ? docBody.questionKey : null,
    createdAt: nowIso,
    updatedAt: null,
    source: 'cloud',
  };
}

export async function updateCloudComment(
  commentId: string,
  payload: { authorName?: string; grade?: string; rating?: number; content: string }
): Promise<void> {
  if (!isValidFirestoreId(commentId)) throw new Error('معرّف التعليق غير صالح.');
  const commentRef = doc(db, 'comments', commentId);
  const content = payload.content.trim().slice(0, 600);
  if (content.length < 4) throw new Error('التعليق لازم يكون 4 أحرف على الأقل.');
  if (/https?:\/\/|www\./i.test(content)) {
    throw new Error('ممنوع إضافة روابط خارجية داخل التعليقات لمنع السبام.');
  }

  const updateFields: Record<string, unknown> = {
    content,
    updatedAt: serverTimestamp(),
  };
  if (typeof payload.rating === 'number') {
    updateFields.rating = Math.min(5, Math.max(1, Math.round(payload.rating)));
  }
  if (typeof payload.authorName === 'string' && payload.authorName.trim().length >= 2) {
    updateFields.authorName = payload.authorName.trim().slice(0, 60);
  }
  if (typeof payload.grade === 'string' && payload.grade.trim().length >= 2) {
    updateFields.grade = payload.grade.trim().slice(0, 60);
  }

  try {
    await updateDoc(commentRef, updateFields);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `comments/${commentId}`);
  }
}

export async function deleteCloudComment(commentId: string): Promise<void> {
  if (!isValidFirestoreId(commentId)) throw new Error('معرّف التعليق غير صالح.');
  try {
    await deleteDoc(doc(db, 'comments', commentId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `comments/${commentId}`);
  }
}

export async function toggleCloudCommentLike(
  commentId: string,
  uid: string,
  desiredLiked?: boolean
): Promise<{ count: number; liked: boolean }> {
  const verifiedUid = resolveVerifiedUid(uid) || getFirebaseUid();
  if (!isValidFirestoreId(commentId) || !verifiedUid || !isValidFirestoreId(verifiedUid)) {
    throw new Error('معرف غير صالح.');
  }

  const opKey = `comment:${commentId}:${verifiedUid}`;
  const inFlight = inFlightLikeOps.get(opKey);
  if (inFlight) {
    return inFlight;
  }

  const task = (async (): Promise<{ count: number; liked: boolean }> => {
    const commentRef = doc(db, 'comments', commentId);
    const likeRef = doc(db, 'comments', commentId, 'likes', verifiedUid);

    let commentSnap;
    let likeSnap;
    try {
      [commentSnap, likeSnap] = await Promise.all([getFreshSnap(commentRef), getFreshSnap(likeRef)]);
    } catch (err) {
      if (isFirestoreQuotaError(err)) {
        throw new Error('تم بلوغ الحد اليومي لقاعدة البيانات مؤقتاً. حاول مرة أخرى لاحقاً.');
      }
      handleFirestoreError(err, OperationType.GET, `comments/${commentId}`);
    }

    if (!commentSnap.exists()) {
      throw new Error('التعليق غير موجود.');
    }

    const currentCount = Math.max(0, Number(commentSnap.data().likesCount || 0));
    const currentlyLiked = likeSnap.exists();
    const shouldLike = typeof desiredLiked === 'boolean' ? desiredLiked : !currentlyLiked;

    if (shouldLike === currentlyLiked) {
      return { count: currentCount, liked: currentlyLiked };
    }

    const batch = writeBatch(db);
    const nextCount = shouldLike ? currentCount + 1 : Math.max(0, currentCount - 1);

    if (shouldLike) {
      batch.set(likeRef, {
        commentId,
        userId: verifiedUid,
        createdAt: serverTimestamp(),
      });
    } else {
      batch.delete(likeRef);
    }

    batch.update(commentRef, { likesCount: nextCount });

    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `comments/${commentId}/likes/${verifiedUid}`);
    }

    return { count: nextCount, liked: shouldLike };
  })();

  inFlightLikeOps.set(opKey, task);
  try {
    return await task;
  } finally {
    inFlightLikeOps.delete(opKey);
  }
}

export async function reportCloudComment(
  commentId: string,
  uid: string,
  reason: string
): Promise<{ flaggedForReview: boolean; message: string }> {
  const verifiedUid = resolveVerifiedUid(uid) || getFirebaseUid();
  if (!isValidFirestoreId(commentId) || !verifiedUid || !isValidFirestoreId(verifiedUid)) {
    throw new Error('معرف غير صالح.');
  }

  const commentRef = doc(db, 'comments', commentId);
  const reportRef = doc(db, 'comments', commentId, 'reports', verifiedUid);

  let commentSnap;
  let existingReport;
  try {
    [commentSnap, existingReport] = await Promise.all([getDoc(commentRef), getDoc(reportRef)]);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `comments/${commentId}/reports/${verifiedUid}`);
  }

  if (!commentSnap.exists()) {
    throw new Error('التعليق غير موجود.');
  }
  if (existingReport.exists()) {
    throw new Error('أنت بلغت عن التعليق ده قبل كده بالفعل.');
  }

  const nextReports = Math.max(0, Number(commentSnap.data().reportsCount || 0)) + 1;
  const flaggedForReview = nextReports >= 3;

  const batch = writeBatch(db);
  batch.set(reportRef, {
    commentId,
    userId: verifiedUid,
    reason: reason.trim().slice(0, 120) || 'محتوى غير مناسب',
    createdAt: serverTimestamp(),
  });
  batch.update(commentRef, {
    reportsCount: nextReports,
    status: flaggedForReview ? 'flagged' : 'approved',
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `comments/${commentId}/reports/${verifiedUid}`);
  }

  return {
    flaggedForReview,
    message: 'تم استلام بلاغك وهيتم مراجعته من الإدارة.',
  };
}

// ==================== SITE CONFIG (CROSS-DEPLOYMENT SYNC) ====================

function stripUndefinedDeep<T>(val: T): T {
  if (Array.isArray(val)) {
    return val.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return val;
}

export function subscribeSiteConfigCloud(
  onUpdate: (partialConfig: Partial<PublicConfig>) => void
): () => void {
  let active = true;
  void getDoc(doc(db, 'site_config', 'public'))
    .then((snap) => {
      if (!active || !snap.exists()) return;
      const d = snap.data();
      const partial: Partial<PublicConfig> = {
        qureoOldPrice: Number(d.qureoOldPrice || 99),
        qureoOfferPrice: Number(d.qureoOfferPrice || 99),
        bundleOldPrice: Number(d.bundleOldPrice || 199),
        bundleOfferPrice: Number(d.bundleOfferPrice || 199),
        offerEndsAt: typeof d.offerEndsAt === 'string' ? d.offerEndsAt : new Date(Date.now() - 3600_000).toISOString(),
        adminWhatsappDisplay: sanitizeWhatsappDigits(
          typeof d.whatsappNumber === 'string' ? d.whatsappNumber : undefined,
          OFFICIAL_WHATSAPP_DIGITS
        ),
        paymentWalletNumber: resolvePaymentWalletNumber({
          paymentWalletNumber: typeof d.paymentWalletNumber === 'string' ? d.paymentWalletNumber : undefined,
        }),
        backupWhatsappEnabled: Boolean(d.backupWhatsappEnabled),
        backupWhatsappNumber: sanitizeOptionalBackupWhatsappDigits(
          typeof d.backupWhatsappNumber === 'string' ? d.backupWhatsappNumber : undefined
        ),
        telegramChannelUrl: resolveTelegramChannelUrl({
          telegramChannelUrl: typeof d.telegramChannelUrl === 'string' ? d.telegramChannelUrl : undefined,
        }),
        telegramContactUrl: resolveTelegramContactUrl({
          telegramContactUrl: typeof d.telegramContactUrl === 'string' ? d.telegramContactUrl : undefined,
        }),
        telegramGroupUrl: resolveOptionalTelegramGroupUrl({
          telegramGroupUrl: typeof d.telegramGroupUrl === 'string' ? d.telegramGroupUrl : undefined,
        }),
        notificationsEnabled: typeof d.notificationsEnabled === 'boolean' ? d.notificationsEnabled : true,
        notificationsIntervalDays: Number(d.notificationsIntervalDays || 3),
        competitionMode: Boolean(d.competitionMode),
      };
      if (d.promoBanner && typeof d.promoBanner === 'object') {
        partial.promoBanner = d.promoBanner as PublicConfig['promoBanner'];
      }
      if (d.libraryAd && typeof d.libraryAd === 'object') {
        partial.libraryAd = d.libraryAd as PublicConfig['libraryAd'];
      }
      if (Array.isArray(d.ads)) {
        partial.ads = d.ads as PublicConfig['ads'];
      }
      if (Array.isArray(d.toolServices)) {
        partial.toolServices = d.toolServices as PublicConfig['toolServices'];
      }
      if (Array.isArray(d.toolVideos)) {
        partial.toolVideos = d.toolVideos as PublicConfig['toolVideos'];
      }
      onUpdate(partial);
    })
    .catch(() => {
      // Ignore read errors silently
    });
  return () => {
    active = false;
  };
}

export async function syncSiteConfigToCloud(
  config: Partial<PublicConfig> & {
    whatsappNumber?: string;
    offerText?: string;
    offerDurationHours?: number;
  }
): Promise<void> {
  if (!auth.currentUser) return;
  try {
    const safeWhatsapp = sanitizeWhatsappDigits(
      config.whatsappNumber || config.adminWhatsappDisplay,
      OFFICIAL_WHATSAPP_DIGITS
    );
    const safePaymentWallet = resolvePaymentWalletNumber(config);
    const safeBackupWhatsapp = sanitizeOptionalBackupWhatsappDigits(config.backupWhatsappNumber);
    const safeBackupEnabled = Boolean(config.backupWhatsappEnabled && safeBackupWhatsapp);
    const safeTelegramChannel = resolveTelegramChannelUrl(config);
    const safeTelegramContact = resolveTelegramContactUrl(config);
    const safeTelegramGroup = sanitizeOptionalTelegramGroupUrl(config.telegramGroupUrl);

    const cleanLibAd = config.libraryAd ? stripUndefinedDeep({ ...config.libraryAd }) : undefined;
    if (cleanLibAd && typeof cleanLibAd.imageUrl === 'string' && cleanLibAd.imageUrl.length > 350_000) {
      delete cleanLibAd.imageUrl;
    }

    const payload: Record<string, unknown> = {
      id: 'public',
      qureoOldPrice: Math.max(1, Math.round(Number(config.qureoOldPrice || 99))),
      qureoOfferPrice: Math.max(1, Math.round(Number(config.qureoOfferPrice || 99))),
      bundleOldPrice: Math.max(1, Math.round(Number(config.bundleOldPrice || 199))),
      bundleOfferPrice: Math.max(1, Math.round(Number(config.bundleOfferPrice || 199))),
      offerDurationHours: Math.max(1, Number(config.offerDurationHours || 48)),
      offerEndsAt: typeof config.offerEndsAt === 'string' ? config.offerEndsAt.slice(0, 64) : new Date(Date.now() - 3600_000).toISOString(),
      whatsappNumber: safeWhatsapp,
      paymentWalletNumber: safePaymentWallet,
      backupWhatsappNumber: safeBackupWhatsapp,
      backupWhatsappEnabled: safeBackupEnabled,
      telegramChannelUrl: safeTelegramChannel,
      telegramContactUrl: safeTelegramContact,
      telegramGroupUrl: safeTelegramGroup,
      notificationsEnabled: config.notificationsEnabled !== false,
      notificationsIntervalDays: Math.max(1, Math.min(365, Math.round(Number(config.notificationsIntervalDays || 3)))),
      competitionMode: Boolean(config.competitionMode),
      updatedAt: serverTimestamp(),
    };
    if (typeof config.offerText === 'string' && config.offerText.trim()) {
      payload.offerText = config.offerText.trim().slice(0, 400);
    }
    if (config.promoBanner) {
      payload.promoBanner = stripUndefinedDeep(config.promoBanner);
    }
    if (cleanLibAd) {
      payload.libraryAd = cleanLibAd;
    }
    if (Array.isArray(config.ads)) {
      payload.ads = stripUndefinedDeep(config.ads.slice(0, 40));
    }
    if (Array.isArray(config.toolServices)) {
      payload.toolServices = stripUndefinedDeep(config.toolServices.slice(0, 30));
    }
    if (Array.isArray(config.toolVideos)) {
      payload.toolVideos = stripUndefinedDeep(config.toolVideos.slice(0, 30));
    }

    await setDoc(doc(db, 'site_config', 'public'), payload, { merge: false });
  } catch {
    // Non-fatal if user is not admin in Firebase
  }
}

// ==================== POLLS (CROSS-DEPLOYMENT SYNC) ====================

function mapPollDocToState(
  id: string,
  d: Record<string, unknown>,
  userChoice: string | null
): PollState {
  const rawOptions = Array.isArray(d.options) ? (d.options as Array<Record<string, unknown>>) : [];
  const totalVotes = rawOptions.reduce((sum, o) => sum + Math.max(0, Number(o.count || 0)), 0);
  const options = rawOptions.map((o) => {
    const count = Math.max(0, Number(o.count || 0));
    return {
      key: String(o.key || ''),
      label: String(o.label || ''),
      count,
      percent: totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0,
    };
  });
  const nowMs = Date.now();
  const startsAt = typeof d.startsAt === 'string' && d.startsAt ? d.startsAt : null;
  const endsAt = typeof d.endsAt === 'string' && d.endsAt ? d.endsAt : null;
  const notStarted = Boolean(startsAt && Number.isFinite(Date.parse(startsAt)) && nowMs < Date.parse(startsAt));
  const expired = Boolean(endsAt && Number.isFinite(Date.parse(endsAt)) && nowMs >= Date.parse(endsAt));
  const closed = d.isOpen === false || expired;
  const upcoming = notStarted && !closed;
  const ext = options.find((o) => o.key === 'extend') || options[0];
  const eno = options.find((o) => o.key === 'enough') || options[1];

  return {
    pollId: id,
    question: String(d.question || 'إيه رأيكم نمد العرض؟'),
    closed,
    upcoming,
    allowMessage: Boolean(d.allowMessage),
    startsAt,
    endsAt,
    requiresAuth: true,
    totalVotes,
    extendCount: ext?.count || 0,
    enoughCount: eno?.count || 0,
    extendPercent: ext?.percent || 0,
    enoughPercent: eno?.percent || 0,
    userChoice,
    options,
  };
}

export function subscribeActivePollCloud(
  uid: string | null,
  onUpdate: (poll: PollState) => void
): () => void {
  let active = true;
  void getDocs(query(collection(db, 'polls'), limit(20)))
    .then(async (snap) => {
      if (!active || snap.empty) return;
      const docs = snap.docs
        .map((d) => ({ id: d.id, data: d.data() }))
        .sort((a, b) => Date.parse(toIsoString(b.data.createdAt)) - Date.parse(toIsoString(a.data.createdAt)));
      const latest = docs[0];
      let userChoice: string | null = null;
      const verifiedUid = resolveVerifiedUid(uid);
      if (verifiedUid) {
        try {
          const voteSnap = await getDoc(doc(db, 'polls', latest.id, 'votes', verifiedUid));
          if (voteSnap.exists()) {
            userChoice = String(voteSnap.data().choice || '');
          }
        } catch {
          // ignore
        }
      }
      if (active) {
        onUpdate(mapPollDocToState(latest.id, latest.data, userChoice));
      }
    })
    .catch(() => {
      // ignore read errors
    });
  return () => {
    active = false;
  };
}

export async function votePollCloud(
  pollId: string,
  uid: string,
  choice: string,
  message?: string
): Promise<PollState | null> {
  const verifiedUid = resolveVerifiedUid(uid) || getFirebaseUid();
  if (!isValidFirestoreId(pollId) || !verifiedUid || !isValidFirestoreId(verifiedUid)) return null;
  const pollRef = doc(db, 'polls', pollId);
  const voteRef = doc(db, 'polls', pollId, 'votes', verifiedUid);
  const cleanMessage = typeof message === 'string' ? message.trim().slice(0, 300) : '';

  try {
    const resultState = await runTransaction(db, async (tx) => {
      const [pollSnap, voteSnap] = await Promise.all([tx.get(pollRef), tx.get(voteRef)]);
      if (!pollSnap.exists()) return null;
      if (voteSnap.exists()) {
        throw new Error('لقد قمت بالتصويت مسبقًا في هذا الاستطلاع.');
      }
      const data = pollSnap.data();
      if (data.isOpen === false) {
        throw new Error('التصويت مغلق حالياً من الإدارة.');
      }
      const nowMs = Date.now();
      if (typeof data.startsAt === 'string' && data.startsAt) {
        const startMs = Date.parse(data.startsAt);
        if (Number.isFinite(startMs) && nowMs < startMs) {
          throw new Error('لم يبدأ وقت التصويت في هذا الاستفتاء بعد.');
        }
      }
      if (typeof data.endsAt === 'string' && data.endsAt) {
        const endMs = Date.parse(data.endsAt);
        if (Number.isFinite(endMs) && nowMs >= endMs) {
          throw new Error('انتهت مدة التصويت في هذا الاستفتاء.');
        }
      }
      if (cleanMessage && !data.allowMessage) {
        throw new Error('هذا الاستفتاء لا يقبل إرفاق رسالة نصية.');
      }
      if (cleanMessage && /https?:\/\/|www\./i.test(cleanMessage)) {
        throw new Error('ممنوع إضافة روابط داخل الرسالة المرفقة.');
      }

      const rawOptions = Array.isArray(data.options) ? (data.options as Array<Record<string, unknown>>) : [];
      const updatedOptions = rawOptions.map((o) =>
        o.key === choice ? { ...o, count: Number(o.count || 0) + 1 } : o
      );
      const nextTotal = Number(data.totalVotes || 0) + 1;

      const voteBody: Record<string, unknown> = {
        pollId,
        userId: verifiedUid,
        choice,
        createdAt: serverTimestamp(),
      };
      if (cleanMessage && data.allowMessage) {
        voteBody.message = cleanMessage;
      }

      tx.set(voteRef, voteBody);
      tx.update(pollRef, {
        options: updatedOptions,
        totalVotes: nextTotal,
        updatedAt: serverTimestamp(),
      });

      return mapPollDocToState(
        pollId,
        { ...data, options: updatedOptions, totalVotes: nextTotal },
        choice
      );
    });
    return resultState;
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message.includes('مسبقًا') ||
        err.message.includes('مغلق') ||
        err.message.includes('يبدأ') ||
        err.message.includes('انتهت') ||
        err.message.includes('رسالة') ||
        err.message.includes('روابط'))
    ) {
      throw err;
    }
    return null;
  }
}

export async function listAllPollsAdminCloud(): Promise<AdminPollItem[]> {
  if (!auth.currentUser) return [];
  try {
    const snap = await getDocs(query(collection(db, 'polls'), limit(50)));
    const nowMs = Date.now();
    return snap.docs
      .map((d) => {
        const data = d.data();
        const rawOptions = Array.isArray(data.options) ? (data.options as Array<Record<string, unknown>>) : [];
        const totalVotes = rawOptions.reduce((sum, o) => sum + Math.max(0, Number(o.count || 0)), 0);
        const startsAt = typeof data.startsAt === 'string' && data.startsAt ? data.startsAt : null;
        const endsAt = typeof data.endsAt === 'string' && data.endsAt ? data.endsAt : null;
        const upcoming = Boolean(startsAt && Number.isFinite(Date.parse(startsAt)) && nowMs < Date.parse(startsAt));
        return {
          id: d.id,
          slug: d.id,
          question: String(data.question || ''),
          isOpen: data.isOpen !== false,
          allowMessage: Boolean(data.allowMessage),
          upcoming,
          startsAt,
          endsAt,
          createdAt: toIsoString(data.createdAt),
          updatedAt: data.updatedAt ? toIsoString(data.updatedAt) : null,
          totalVotes,
          options: rawOptions.map((o, idx) => {
            const votes = Math.max(0, Number(o.count || 0));
            return {
              key: String(o.key || `opt_${idx + 1}`),
              label: String(o.label || ''),
              sortOrder: idx,
              votes,
              percent: totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0,
            };
          }),
        };
      })
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  } catch {
    return [];
  }
}

export async function savePollToCloud(poll: {
  id: string;
  question: string;
  isOpen: boolean;
  allowMessage?: boolean;
  startsAt?: string | null;
  endsAt?: string | null;
  options: Array<{ key: string; label: string; count?: number; votes?: number }>;
}): Promise<void> {
  if (!auth.currentUser || !isValidFirestoreId(poll.id)) return;
  try {
    const pollRef = doc(db, 'polls', poll.id);
    const snap = await getDoc(pollRef);
    const normalizedOptions = poll.options.slice(0, 12).map((o) => ({
      key: o.key,
      label: o.label.trim().slice(0, 100),
      count: Math.max(0, Math.round(Number(o.count ?? o.votes ?? 0))),
    }));
    const totalVotes = normalizedOptions.reduce((sum, o) => sum + o.count, 0);

    const payload: Record<string, unknown> = {
      id: poll.id,
      question: poll.question.trim().slice(0, 240),
      options: normalizedOptions,
      totalVotes,
      isOpen: Boolean(poll.isOpen),
      allowMessage: Boolean(poll.allowMessage),
      createdAt: snap.exists() ? snap.data().createdAt : serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (poll.startsAt && poll.startsAt.trim()) payload.startsAt = poll.startsAt.trim().slice(0, 64);
    if (poll.endsAt && poll.endsAt.trim()) payload.endsAt = poll.endsAt.trim().slice(0, 64);

    await setDoc(pollRef, payload);
  } catch {
    // Non-fatal if user is not admin in Firestore
  }
}

export async function deletePollInCloud(pollId: string): Promise<void> {
  if (!auth.currentUser || !isValidFirestoreId(pollId)) return;
  try {
    const votesSnap = await getDocs(collection(db, 'polls', pollId, 'votes'));
    const batch = writeBatch(db);
    votesSnap.docs.slice(0, 450).forEach((v) => batch.delete(v.ref));
    batch.delete(doc(db, 'polls', pollId));
    await batch.commit();
  } catch {
    // ignore
  }
}

export async function fetchPollVotesAdminCloud(pollId: string): Promise<AdminPollVoteItem[]> {
  if (!auth.currentUser || !isValidFirestoreId(pollId)) return [];
  try {
    const [pollSnap, votesSnap] = await Promise.all([
      getDoc(doc(db, 'polls', pollId)),
      getDocs(query(collection(db, 'polls', pollId, 'votes'), limit(400))),
    ]);
    const rawOptions = pollSnap.exists() && Array.isArray(pollSnap.data().options)
      ? (pollSnap.data().options as Array<Record<string, unknown>>)
      : [];
    const labelMap = new Map<string, string>(
      rawOptions.map((o) => [String(o.key || ''), String(o.label || '')])
    );
    return votesSnap.docs
      .map((d) => {
        const v = d.data();
        const choice = String(v.choice || '');
        return {
          userId: String(v.userId || d.id),
          choice,
          choiceLabel: labelMap.get(choice) || choice,
          message: typeof v.message === 'string' && v.message.trim() ? v.message.trim() : null,
          createdAt: toIsoString(v.createdAt),
        };
      })
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  } catch {
    return [];
  }
}

export async function resetPollInCloud(pollId: string): Promise<void> {
  if (!auth.currentUser || !isValidFirestoreId(pollId)) return;
  try {
    const pollRef = doc(db, 'polls', pollId);
    const snap = await getDoc(pollRef);
    if (!snap.exists()) return;
    const data = snap.data();
    const rawOptions = Array.isArray(data.options) ? (data.options as Array<Record<string, unknown>>) : [];
    const resetOptions = rawOptions.map((o) => ({ key: String(o.key || ''), label: String(o.label || ''), count: 0 }));

    const votesSnap = await getDocs(collection(db, 'polls', pollId, 'votes'));
    const batch = writeBatch(db);
    votesSnap.docs.slice(0, 450).forEach((v) => batch.delete(v.ref));
    batch.update(pollRef, {
      options: resetOptions,
      totalVotes: 0,
      isOpen: true,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch {
    // ignore
  }
}

// ==================== ORDERS (CROSS-DEPLOYMENT PERSISTENCE — NO PLAINTEXT PASSWORDS) ====================

export interface CloudOrderItem {
  id: string;
  orderCode: string;
  userId: string | null;
  userSerialNumber: string | null;
  userEmail: string | null;
  fullName: string;
  grade: 'bac1' | 'bac2';
  platformLabel: string;
  sectionDetails: string;
  platformUsername: string;
  platformPassword: string | null;
  credentialsPurged: boolean;
  oldPrice: number;
  finalPrice: number;
  offerApplied: boolean;
  paymentMethod: string;
  status: 'new' | 'reviewing' | 'completed' | 'cancelled';
  createdAt: string;
  updatedAt: string | null;
}

export async function saveOrderMetadataCloud(payload: {
  order: OrderReceipt;
  authorUid: string;
  userSerialNumber?: string | null;
  userEmail?: string | null;
  platformUsername: string;
  credentialsPurged?: boolean;
}): Promise<void> {
  if (!auth.currentUser || !isValidFirestoreId(payload.order.id) || !isValidFirestoreId(payload.authorUid)) {
    return;
  }
  try {
    const ref = doc(db, 'orders', payload.order.id);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) return;

    const docData: Record<string, unknown> = {
      id: payload.order.id,
      orderCode: String(payload.order.orderCode).slice(0, 40),
      authorUid: payload.authorUid,
      fullName: String(payload.order.fullName || 'طالب').trim().slice(0, 120),
      grade: payload.order.grade === 'bac2' ? 'bac2' : 'bac1',
      platformLabel: String(payload.order.platformLabel || '').slice(0, 160),
      sectionDetails: String(payload.order.sectionDetails || '').slice(0, 240),
      platformUsername: String(payload.platformUsername || '-').slice(0, 160),
      credentialsPurged: Boolean(payload.credentialsPurged),
      oldPrice: Math.max(0, Math.round(Number(payload.order.oldPrice || 0))),
      finalPrice: Math.max(0, Math.round(Number(payload.order.finalPrice || 0))),
      offerApplied: Boolean(payload.order.offerApplied),
      paymentMethod: String(payload.order.paymentMethod || 'Vodafone Cash').slice(0, 80),
      status: payload.order.status || 'new',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (payload.userSerialNumber) docData.userSerialNumber = payload.userSerialNumber.slice(0, 32);
    if (payload.userEmail) docData.userEmail = payload.userEmail.slice(0, 160);

    await setDoc(ref, docData);
  } catch {
    // Non-fatal cloud backup
  }
}

export async function listOrdersAdminCloud(): Promise<CloudOrderItem[]> {
  if (!auth.currentUser) return [];
  try {
    const snap = await getDocs(query(collection(db, 'orders'), limit(300)));
    return snap.docs
      .map((d) => {
        const o = d.data();
        return {
          id: d.id,
          orderCode: String(o.orderCode || ''),
          userId: o.authorUid && o.authorUid !== 'guest_order' ? String(o.authorUid) : null,
          userSerialNumber: typeof o.userSerialNumber === 'string' ? o.userSerialNumber : null,
          userEmail: typeof o.userEmail === 'string' ? o.userEmail : null,
          fullName: String(o.fullName || ''),
          grade: (o.grade === 'bac2' ? 'bac2' : 'bac1') as 'bac1' | 'bac2',
          platformLabel: String(o.platformLabel || ''),
          sectionDetails: String(o.sectionDetails || ''),
          platformUsername: String(o.platformUsername || ''),
          platformPassword: null,
          credentialsPurged: Boolean(o.credentialsPurged),
          oldPrice: Number(o.oldPrice || 0),
          finalPrice: Number(o.finalPrice || 0),
          offerApplied: Boolean(o.offerApplied),
          paymentMethod: String(o.paymentMethod || ''),
          status: (o.status as CloudOrderItem['status']) || 'new',
          createdAt: toIsoString(o.createdAt),
          updatedAt: o.updatedAt ? toIsoString(o.updatedAt) : null,
        };
      })
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  } catch {
    return [];
  }
}

export async function updateOrderAdminCloud(
  id: string,
  payload: { status?: CloudOrderItem['status']; credentialsPurged?: boolean }
): Promise<void> {
  if (!auth.currentUser || !isValidFirestoreId(id)) return;
  try {
    const updates: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (payload.status) updates.status = payload.status;
    if (typeof payload.credentialsPurged === 'boolean') {
      updates.credentialsPurged = payload.credentialsPurged;
    }
    await updateDoc(doc(db, 'orders', id), updates);
  } catch {
    // Non-fatal
  }
}

export async function deleteOrderAdminCloud(id: string): Promise<void> {
  if (!auth.currentUser || !isValidFirestoreId(id)) return;
  try {
    await deleteDoc(doc(db, 'orders', id));
  } catch {
    // Non-fatal
  }
}

// ==================== QUESTION STATS, REPORTS & LIBRARY OVERRIDES ====================

export async function fetchQuestionStatsCloud(): Promise<QuestionStatsResponse | null> {
  try {
    const snap = await getDocs(query(collection(db, 'question_stats'), limit(500)));
    if (snap.empty) return null;
    const copyCounts: Record<string, number> = {};
    const items: QuestionStatsResponse['topQuestions'] = [];
    let totalCopies = 0;

    for (const d of snap.docs) {
      const s = d.data();
      const count = Math.max(0, Number(s.copyCount || 0));
      if (count > 0) {
        copyCounts[d.id] = count;
        totalCopies += count;
        items.push({
          questionKey: d.id,
          grade: s.grade === 'bac2' ? 'bac2' : 'bac1',
          section: s.section === 'py' || s.section === 'fin' ? s.section : 'js',
          chapterNum: Number(s.chapterNum || 1),
          qIndex: Number(s.qIndex || 0),
          questionTitle: String(s.questionTitle || ''),
          copyCount: count,
        });
      }
    }

    items.sort((a, b) => b.copyCount - a.copyCount);
    return { totalCopies, copyCounts, topQuestions: items.slice(0, 6) };
  } catch {
    return null;
  }
}

export async function incrementQuestionCopyCloud(payload: {
  questionKey: string;
  grade: 'bac1' | 'bac2';
  section: 'js' | 'py' | 'fin';
  chapterNum: number;
  qIndex: number;
  questionTitle: string;
  minCount?: number;
}): Promise<void> {
  if (!auth.currentUser || !isValidFirestoreId(payload.questionKey)) return;
  try {
    const ref = doc(db, 'question_stats', payload.questionKey);
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const nextTitle = payload.questionTitle.trim().slice(0, 300) || `السؤال ${payload.qIndex + 1}`;
      if (!snap.exists()) {
        tx.set(ref, {
          questionKey: payload.questionKey,
          grade: payload.grade,
          section: payload.section,
          chapterNum: Math.max(1, Math.round(payload.chapterNum)),
          qIndex: Math.max(0, Math.round(payload.qIndex)),
          questionTitle: nextTitle,
          copyCount: 1,
          updatedAt: serverTimestamp(),
        });
      } else {
        const cur = Number(snap.data().copyCount || 0);
        tx.update(ref, {
          copyCount: cur + 1,
          questionTitle: nextTitle,
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch {
    // Non-fatal background sync
  }
}

export async function saveQuestionReportCloud(payload: {
  id: string;
  reporterUid: string;
  questionKey: string;
  grade: 'bac1' | 'bac2';
  section: 'js' | 'py' | 'fin';
  chapterNum: number;
  qIndex: number;
  questionTitle: string;
  description: string;
  status?: 'pending' | 'reviewed' | 'resolved' | 'dismissed';
  adminNote?: string | null;
}): Promise<void> {
  if (!auth.currentUser || !isValidFirestoreId(payload.id) || !isValidFirestoreId(payload.questionKey)) return;
  try {
    const ref = doc(db, 'question_reports', payload.id);
    const snap = await getDoc(ref);
    if (snap.exists()) return;
    const data: Record<string, unknown> = {
      id: payload.id,
      reporterUid: isValidFirestoreId(payload.reporterUid) ? payload.reporterUid : 'guest_report',
      questionKey: payload.questionKey,
      grade: payload.grade,
      section: payload.section,
      chapterNum: Math.max(1, Math.round(payload.chapterNum)),
      qIndex: Math.max(0, Math.round(payload.qIndex)),
      questionTitle: payload.questionTitle.trim().slice(0, 300),
      description: payload.description.trim().slice(0, 600),
      status: payload.status || 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (payload.adminNote) data.adminNote = payload.adminNote.slice(0, 500);
    await setDoc(ref, data);
  } catch {
    // Non-fatal
  }
}

export async function listQuestionReportsAdminCloud() {
  if (!auth.currentUser) return [];
  try {
    const snap = await getDocs(query(collection(db, 'question_reports'), limit(200)));
    return snap.docs
      .map((d) => {
        const r = d.data();
        return {
          id: d.id,
          questionKey: String(r.questionKey || ''),
          grade: (r.grade === 'bac2' ? 'bac2' : 'bac1') as 'bac1' | 'bac2',
          section: (r.section === 'py' || r.section === 'fin' ? r.section : 'js') as 'js' | 'py' | 'fin',
          chapterNum: Number(r.chapterNum || 1),
          qIndex: Number(r.qIndex || 0),
          questionTitle: String(r.questionTitle || ''),
          description: String(r.description || ''),
          status: (r.status || 'pending') as 'pending' | 'reviewed' | 'resolved' | 'dismissed',
          adminNote: typeof r.adminNote === 'string' ? r.adminNote : null,
          createdAt: toIsoString(r.createdAt),
          updatedAt: r.updatedAt ? toIsoString(r.updatedAt) : null,
        };
      })
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  } catch {
    return [];
  }
}

export async function updateQuestionReportCloud(
  id: string,
  payload: { status?: 'pending' | 'reviewed' | 'resolved' | 'dismissed'; adminNote?: string }
): Promise<void> {
  if (!auth.currentUser || !isValidFirestoreId(id)) return;
  try {
    const updates: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (payload.status) updates.status = payload.status;
    if (typeof payload.adminNote === 'string') updates.adminNote = payload.adminNote.slice(0, 500);
    await updateDoc(doc(db, 'question_reports', id), updates);
  } catch {
    // Non-fatal
  }
}

export interface LibraryOverrideItem {
  id: string;
  grade: 'bac1' | 'bac2';
  section: 'js' | 'py' | 'fin';
  chapterNum: number;
  qIndex: number;
  qText: string;
  aText: string;
  isCode: boolean;
  deleted: boolean;
}

export function subscribeLibraryOverridesCloud(
  onUpdate: (items: LibraryOverrideItem[]) => void
): () => void {
  let active = true;
  void getDocs(query(collection(db, 'library_overrides'), limit(500)))
    .then((snap) => {
      if (!active) return;
      const items: LibraryOverrideItem[] = snap.docs.map((d) => {
        const x = d.data();
        return {
          id: d.id,
          grade: x.grade === 'bac2' ? 'bac2' : 'bac1',
          section: x.section === 'py' || x.section === 'fin' ? x.section : 'js',
          chapterNum: Number(x.chapterNum || 1),
          qIndex: Number(x.qIndex || 0),
          qText: String(x.qText || ''),
          aText: String(x.aText || ''),
          isCode: Boolean(x.isCode),
          deleted: Boolean(x.deleted),
        };
      });
      onUpdate(items);
    })
    .catch(() => {
      // ignore
    });
  return () => {
    active = false;
  };
}

export async function saveLibraryOverrideCloud(item: LibraryOverrideItem): Promise<void> {
  if (!auth.currentUser || !isValidFirestoreId(item.id)) return;
  try {
    await setDoc(doc(db, 'library_overrides', item.id), {
      id: item.id,
      grade: item.grade,
      section: item.section,
      chapterNum: Math.max(1, Math.round(item.chapterNum)),
      qIndex: Math.max(0, Math.round(item.qIndex)),
      qText: item.qText.trim().slice(0, 2000) || 'سؤال',
      aText: item.aText.trim().slice(0, 8000) || '-',
      isCode: Boolean(item.isCode),
      deleted: Boolean(item.deleted),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal
  }
}

// ==================== ADMIN USERS, ACTIVITIES & COMMENTS SYNC ====================

export async function listAllUsersAdminCloud(): Promise<AdminUserItem[]> {
  if (!auth.currentUser) return [];
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(500)));
    return snap.docs
      .map((d) => {
        const u = d.data();
        return {
          id: d.id,
          serialNumber: normalizeSerialNumber(u.serialNumber),
          name: String(u.name || ''),
          email: String(u.email || ''),
          grade: (u.grade === 'bac2' ? 'bac2' : 'bac1') as 'bac1' | 'bac2',
          role: (u.role === 'admin' ? 'admin' : 'user') as 'user' | 'admin',
          status: (u.status === 'suspended' ? 'suspended' : 'active') as 'active' | 'suspended',
          suspendReason: null,
          lastActiveAt: u.updatedAt ? toIsoString(u.updatedAt) : null,
          createdAt: toIsoString(u.createdAt),
          reviewsCount: 0,
          votesCount: 0,
          completedOrdersCount: 0,
        };
      })
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  } catch {
    return [];
  }
}

export async function fetchUserActivitiesCloud(uid: string) {
  const targetUid = normalizeCloudUserId(uid);
  if (!auth.currentUser || !targetUid || targetUid.startsWith('usr_') || !isValidFirestoreId(targetUid)) return [];
  try {
    const snap = await getDocs(query(collection(db, 'users', targetUid, 'activities'), limit(150)));
    return snap.docs
      .map((d) => {
        const a = d.data();
        return {
          id: d.id,
          eventType: String(a.eventType || 'activity'),
          path: typeof a.path === 'string' && a.path ? a.path : null,
          grade: null,
          section: null,
          chapterNum: null,
          query: typeof a.label === 'string' ? a.label : null,
          resultsCount: null,
          metaJson: typeof a.detail === 'string' && a.detail ? JSON.stringify({ detail: a.detail }) : null,
          createdAt: toIsoString(a.createdAt),
        };
      })
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  } catch {
    return [];
  }
}

export async function updateUserAdminCloud(
  uid: string,
  payload: { role?: 'user' | 'admin'; status?: 'active' | 'suspended'; grade?: 'bac1' | 'bac2' }
): Promise<void> {
  const targetUid = normalizeCloudUserId(uid);
  if (!auth.currentUser || !targetUid || targetUid.startsWith('usr_') || !isValidFirestoreId(targetUid)) return;
  try {
    const updates: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (payload.role) updates.role = payload.role;
    if (payload.status) updates.status = payload.status;
    if (payload.grade) updates.grade = payload.grade;
    await updateDoc(doc(db, 'users', targetUid), updates);
  } catch {
    // Non-fatal
  }
}

export async function listAllCommentsAdminCloud() {
  if (!auth.currentUser) return [];
  try {
    const snap = await getDocs(query(collection(db, 'comments'), limit(250)));
    return snap.docs
      .map((d) => {
        const c = d.data();
        const beforeUrl = typeof c.attachmentBeforeDataUrl === 'string' && c.attachmentBeforeDataUrl ? c.attachmentBeforeDataUrl : null;
        const afterUrl = typeof c.attachmentAfterDataUrl === 'string' && c.attachmentAfterDataUrl ? c.attachmentAfterDataUrl : null;
        return {
          id: d.id,
          authorName: String(c.authorName || ''),
          grade: String(c.grade || ''),
          rating: Number(c.rating || 5),
          content: String(c.content || ''),
          avatarUrl: typeof c.avatarDataUrl === 'string' ? c.avatarDataUrl : null,
          attachmentUrl: beforeUrl,
          attachmentBeforeUrl: beforeUrl,
          attachmentAfterUrl: afterUrl,
          contactPhone: null,
          showContactPublicly: false,
          isVerified: Boolean(c.isVerified),
          status: (c.status || 'approved') as 'approved' | 'pending' | 'hidden' | 'flagged',
          targetType: c.targetType === 'lesson' ? ('lesson' as const) : ('general' as const),
          targetGrade: (c.targetGrade === 'bac1' || c.targetGrade === 'bac2' ? c.targetGrade : null) as
            | 'bac1'
            | 'bac2'
            | null,
          targetSection: (c.targetSection === 'js' || c.targetSection === 'py' || c.targetSection === 'fin'
            ? c.targetSection
            : null) as 'js' | 'py' | 'fin' | null,
          chapterNum: typeof c.chapterNum === 'number' ? c.chapterNum : null,
          lessonOrder: typeof c.lessonOrder === 'number' ? c.lessonOrder : null,
          lessonTitle: typeof c.lessonTitle === 'string' ? c.lessonTitle : null,
          questionKey: typeof c.questionKey === 'string' ? c.questionKey : null,
          likesCount: Math.max(0, Number(c.likesCount || 0)),
          reportsCount: Math.max(0, Number(c.reportsCount || 0)),
          reports: [],
          createdAt: toIsoString(c.createdAt),
        };
      })
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  } catch {
    return [];
  }
}

export async function updateCommentAdminCloud(
  id: string,
  payload: { isVerified?: boolean; status?: 'approved' | 'hidden' | 'flagged'; clearReports?: boolean }
): Promise<void> {
  if (!auth.currentUser || !isValidFirestoreId(id)) return;
  try {
    const updates: Record<string, unknown> = {};
    if (typeof payload.isVerified === 'boolean') updates.isVerified = payload.isVerified;
    if (payload.status) updates.status = payload.status;
    if (payload.clearReports) updates.reportsCount = 0;
    if (Object.keys(updates).length > 0) {
      await updateDoc(doc(db, 'comments', id), updates);
    }
  } catch {
    // Non-fatal
  }
}

export async function deleteCommentAdminCloud(id: string): Promise<void> {
  if (!auth.currentUser || !isValidFirestoreId(id)) return;
  try {
    await deleteDoc(doc(db, 'comments', id));
  } catch {
    // Non-fatal
  }
}

// ==================== EDUCATIONAL NEWS & BREAKING ALERTS ====================

const VALID_CLOUD_NEWS_COLORS: Set<NewsColor> = new Set([
  'indigo',
  'sky',
  'emerald',
  'amber',
  'rose',
  'purple',
]);
const VALID_CLOUD_NEWS_SIZES: Set<NewsSize> = new Set(['sm', 'md', 'lg']);

function mapNewsDocToRecord(id: string, data: Record<string, unknown>): NewsItemRecord {
  const colorRaw = typeof data.color === 'string' ? data.color : 'indigo';
  const sizeRaw = typeof data.size === 'string' ? data.size : 'md';
  const isDraft = Boolean(data.isDraft);
  return {
    id,
    title: String(data.title || ''),
    content: String(data.content || ''),
    color: VALID_CLOUD_NEWS_COLORS.has(colorRaw as NewsColor) ? (colorRaw as NewsColor) : 'indigo',
    size: VALID_CLOUD_NEWS_SIZES.has(sizeRaw as NewsSize) ? (sizeRaw as NewsSize) : 'md',
    isUrgent: Boolean(data.isUrgent),
    displaySeconds: Math.max(0, Math.min(600, Math.round(Number(data.displaySeconds ?? 0)))),
    startsAt: typeof data.startsAt === 'string' && data.startsAt ? data.startsAt : null,
    endsAt: typeof data.endsAt === 'string' && data.endsAt ? data.endsAt : null,
    publishedAt: typeof data.publishedAt === 'string' && data.publishedAt ? data.publishedAt : null,
    isActive: isDraft ? false : data.isActive !== false,
    isDraft,
    showInTicker: data.showInTicker !== false,
    sortOrder: Math.max(0, Math.min(9999, Math.round(Number(data.sortOrder ?? 10)))),
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt || data.createdAt),
  };
}

export function isNewsItemValidClient(
  item: { isActive: boolean; isDraft?: boolean; publishedAt?: string | null; startsAt?: string | null; endsAt?: string | null },
  nowMs: number = Date.now()
): boolean {
  if (item.isDraft) return false;
  if (!item.isActive) return false;
  if (item.publishedAt) {
    const pubMs = Date.parse(item.publishedAt);
    if (Number.isFinite(pubMs) && nowMs < pubMs) return false;
  }
  if (item.startsAt) {
    const startMs = Date.parse(item.startsAt);
    if (Number.isFinite(startMs) && nowMs < startMs) return false;
  }
  if (item.endsAt) {
    const endMs = Date.parse(item.endsAt);
    if (Number.isFinite(endMs) && nowMs >= endMs) return false;
  }
  return true;
}

function sortNewsRecords(items: NewsItemRecord[]): NewsItemRecord[] {
  return [...items].sort((a, b) => {
    if (a.isUrgent !== b.isUrgent) return a.isUrgent ? -1 : 1;
    const orderA = Number(a.sortOrder ?? 10);
    const orderB = Number(b.sortOrder ?? 10);
    if (orderA !== orderB) return orderA - orderB;
    const dateA = Date.parse(a.publishedAt || a.createdAt);
    const dateB = Date.parse(b.publishedAt || b.createdAt);
    return dateB - dateA;
  });
}

export async function fetchActiveNewsCloud(): Promise<NewsItemRecord[]> {
  const q = query(collection(db, 'news'), where('isActive', '==', true), limit(50));
  const snap = await getDocs(q);
  const nowMs = Date.now();
  return sortNewsRecords(
    snap.docs
      .map((d) => mapNewsDocToRecord(d.id, d.data()))
      .filter((item) => isNewsItemValidClient(item, nowMs))
  );
}

export function subscribeActiveNewsCloud(
  onUpdate: (items: NewsItemRecord[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const q = query(collection(db, 'news'), where('isActive', '==', true), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const nowMs = Date.now();
      const valid = sortNewsRecords(
        snap.docs
          .map((d) => mapNewsDocToRecord(d.id, d.data()))
          .filter((item) => isNewsItemValidClient(item, nowMs))
      );
      onUpdate(valid);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function listAllNewsAdminCloud(): Promise<NewsItemRecord[]> {
  if (!auth.currentUser) return [];
  try {
    const snap = await getDocs(query(collection(db, 'news'), limit(100)));
    return sortNewsRecords(snap.docs.map((d) => mapNewsDocToRecord(d.id, d.data())));
  } catch {
    return [];
  }
}

export async function createNewsAdminCloud(payload: {
  id?: string;
  title: string;
  content: string;
  color: NewsColor;
  size: NewsSize;
  isUrgent: boolean;
  displaySeconds: number;
  startsAt?: string | null;
  endsAt?: string | null;
  publishedAt?: string | null;
  isActive: boolean;
  isDraft?: boolean;
  showInTicker?: boolean;
  sortOrder?: number;
}): Promise<NewsItemRecord> {
  if (!auth.currentUser) {
    throw new Error('يجب تسجيل الدخول بحساب الإدارة أولاً.');
  }
  const id = payload.id && isValidFirestoreId(payload.id) ? payload.id : generateCloudId('news');
  const title = payload.title.trim().slice(0, 180);
  const content = payload.content.trim().slice(0, 2000);
  if (title.length < 2 || content.length < 2) {
    throw new Error('عنوان الخبر والمحتوى مطلوبان.');
  }
  const isDraft = Boolean(payload.isDraft);
  const isActive = isDraft ? false : payload.isActive !== false;
  const sortOrder = Math.max(0, Math.min(9999, Math.round(Number(payload.sortOrder ?? 10))));
  const showInTicker = payload.showInTicker !== false;
  const docBody: Record<string, unknown> = {
    id,
    title,
    content,
    color: VALID_CLOUD_NEWS_COLORS.has(payload.color) ? payload.color : 'indigo',
    size: VALID_CLOUD_NEWS_SIZES.has(payload.size) ? payload.size : 'md',
    isUrgent: Boolean(payload.isUrgent),
    displaySeconds: Math.max(0, Math.min(600, Math.round(Number(payload.displaySeconds || 0)))),
    isActive,
    isDraft,
    showInTicker,
    sortOrder,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (payload.publishedAt && payload.publishedAt.trim()) {
    docBody.publishedAt = payload.publishedAt.trim().slice(0, 64);
  }
  if (payload.startsAt && payload.startsAt.trim()) {
    docBody.startsAt = payload.startsAt.trim().slice(0, 64);
  }
  if (payload.endsAt && payload.endsAt.trim()) {
    docBody.endsAt = payload.endsAt.trim().slice(0, 64);
  }
  await setDoc(doc(db, 'news', id), docBody);
  const nowIso = new Date().toISOString();
  return {
    id,
    title,
    content,
    color: docBody.color as NewsColor,
    size: docBody.size as NewsSize,
    isUrgent: docBody.isUrgent as boolean,
    displaySeconds: docBody.displaySeconds as number,
    startsAt: typeof docBody.startsAt === 'string' ? docBody.startsAt : null,
    endsAt: typeof docBody.endsAt === 'string' ? docBody.endsAt : null,
    publishedAt: typeof docBody.publishedAt === 'string' ? docBody.publishedAt : null,
    isActive,
    isDraft,
    showInTicker,
    sortOrder,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export async function updateNewsAdminCloud(
  id: string,
  payload: Partial<{
    title: string;
    content: string;
    color: NewsColor;
    size: NewsSize;
    isUrgent: boolean;
    displaySeconds: number;
    startsAt: string | null;
    endsAt: string | null;
    publishedAt: string | null;
    isActive: boolean;
    isDraft: boolean;
    showInTicker: boolean;
    sortOrder: number;
  }>
): Promise<void> {
  if (!auth.currentUser || !isValidFirestoreId(id)) return;
  const ref = doc(db, 'news', id);
  const snap = await getDoc(ref);
  if (!snap.exists()) return;
  const prev = snap.data();
  const nextIsDraft = payload.isDraft !== undefined ? Boolean(payload.isDraft) : Boolean(prev.isDraft);
  const nextIsActive = nextIsDraft
    ? false
    : typeof payload.isActive === 'boolean'
    ? payload.isActive
    : prev.isActive !== false;
  const nextDoc: Record<string, unknown> = {
    id,
    title: (typeof payload.title === 'string' ? payload.title : String(prev.title || '')).trim().slice(0, 180),
    content: (typeof payload.content === 'string' ? payload.content : String(prev.content || '')).trim().slice(0, 2000),
    color:
      payload.color && VALID_CLOUD_NEWS_COLORS.has(payload.color)
        ? payload.color
        : VALID_CLOUD_NEWS_COLORS.has(prev.color as NewsColor)
        ? prev.color
        : 'indigo',
    size:
      payload.size && VALID_CLOUD_NEWS_SIZES.has(payload.size)
        ? payload.size
        : VALID_CLOUD_NEWS_SIZES.has(prev.size as NewsSize)
        ? prev.size
        : 'md',
    isUrgent: typeof payload.isUrgent === 'boolean' ? payload.isUrgent : Boolean(prev.isUrgent),
    displaySeconds:
      payload.displaySeconds !== undefined
        ? Math.max(0, Math.min(600, Math.round(Number(payload.displaySeconds || 0))))
        : Math.max(0, Math.min(600, Math.round(Number(prev.displaySeconds || 0)))),
    isActive: nextIsActive,
    isDraft: nextIsDraft,
    showInTicker:
      payload.showInTicker !== undefined ? Boolean(payload.showInTicker) : prev.showInTicker !== false,
    sortOrder:
      payload.sortOrder !== undefined
        ? Math.max(0, Math.min(9999, Math.round(Number(payload.sortOrder || 0))))
        : Math.max(0, Math.min(9999, Math.round(Number(prev.sortOrder ?? 10)))),
    createdAt: prev.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const nextPublishedAt = payload.publishedAt !== undefined ? payload.publishedAt : prev.publishedAt;
  const nextStartsAt = payload.startsAt !== undefined ? payload.startsAt : prev.startsAt;
  const nextEndsAt = payload.endsAt !== undefined ? payload.endsAt : prev.endsAt;
  if (typeof nextPublishedAt === 'string' && nextPublishedAt.trim()) {
    nextDoc.publishedAt = nextPublishedAt.trim().slice(0, 64);
  }
  if (typeof nextStartsAt === 'string' && nextStartsAt.trim()) {
    nextDoc.startsAt = nextStartsAt.trim().slice(0, 64);
  }
  if (typeof nextEndsAt === 'string' && nextEndsAt.trim()) {
    nextDoc.endsAt = nextEndsAt.trim().slice(0, 64);
  }
  await setDoc(ref, nextDoc);
}

export async function deleteNewsAdminCloud(id: string): Promise<void> {
  if (!auth.currentUser || !isValidFirestoreId(id)) return;
  try {
    await deleteDoc(doc(db, 'news', id));
  } catch {
    // Non-fatal
  }
}

// ==================== BOOKS & PDF LIBRARY ====================

function mapBookDoc(id: string, raw: Record<string, unknown>): BookItem {
  const gradeRaw = String(raw.grade || 'all');
  const grade: BookItem['grade'] = gradeRaw === 'bac1' || gradeRaw === 'bac2' ? gradeRaw : 'all';
  const subjectRaw = String(raw.subject || 'general');
  const subject: BookItem['subject'] =
    subjectRaw === 'js' || subjectRaw === 'py' || subjectRaw === 'fin' ? subjectRaw : 'general';
  return {
    id,
    title: String(raw.title || ''),
    description: String(raw.description || ''),
    grade,
    subject,
    category: typeof raw.category === 'string' ? raw.category : '',
    coverUrl: typeof raw.coverUrl === 'string' ? raw.coverUrl : '',
    pdfUrl: typeof raw.pdfUrl === 'string' ? raw.pdfUrl : '',
    fileSize: typeof raw.fileSize === 'string' ? raw.fileSize : '',
    downloadsCount: Math.max(0, Number(raw.downloadsCount || 0)),
    isPublished: raw.isPublished !== false,
    sortOrder: Math.max(0, Number(raw.sortOrder ?? 10)),
    createdAt: toIsoString(raw.createdAt),
  };
}

export async function listAllBooksAdminCloud(): Promise<BookItem[]> {
  if (!auth.currentUser) return [];
  try {
    const snap = await getDocs(query(collection(db, 'books'), limit(100)));
    return snap.docs
      .map((d) => mapBookDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.sortOrder - b.sortOrder || Date.parse(b.createdAt) - Date.parse(a.createdAt));
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err || '');
    if (/quota|resource_exhausted|429/i.test(msg)) {
      throw new Error('تم بلوغ الحد اليومي لقراءة Firestore مؤقتاً. يرجى المحاولة بعد تجديد الحصة اليومية.');
    }
    handleFirestoreError(err, OperationType.LIST, 'books');
  }
}

export async function createBookAdminCloud(payload: {
  id?: string;
  title: string;
  description?: string;
  grade: BookItem['grade'];
  subject: BookItem['subject'];
  category?: string;
  coverUrl?: string;
  pdfUrl: string;
  fileSize?: string;
  isPublished: boolean;
  sortOrder?: number;
}): Promise<BookItem> {
  if (!auth.currentUser) throw new Error('يلزم تسجيل الدخول بحساب الإدارة أولاً.');
  const id = payload.id && isValidFirestoreId(payload.id) ? payload.id : generateCloudId('book');
  const normalizedPdfUrl = payload.pdfUrl.trim();
  if (normalizedPdfUrl.startsWith('data:application/pdf;base64,') && normalizedPdfUrl.length > 760_000) {
    throw new Error('لا يمكن حفظ ملف PDF كبير مباشرة في مستند Firestore بدون رفعه عبر الخادم (R2).');
  }
  const docBody: Record<string, unknown> = {
    id,
    title: payload.title.trim().slice(0, 180),
    description: (payload.description || '').trim().slice(0, 1200),
    grade: payload.grade,
    subject: payload.subject,
    category: (payload.category || '').trim().slice(0, 60),
    coverUrl: (payload.coverUrl || '').trim().slice(0, 220000),
    pdfUrl: normalizedPdfUrl,
    fileSize: (payload.fileSize || '').trim().slice(0, 32),
    downloadsCount: 0,
    isPublished: Boolean(payload.isPublished),
    sortOrder: Math.max(0, Math.min(9999, Math.round(Number(payload.sortOrder ?? 10)))),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  await setDoc(doc(db, 'books', id), docBody);
  return mapBookDoc(id, { ...docBody, createdAt: new Date().toISOString() });
}

export async function updateBookAdminCloud(
  id: string,
  payload: Partial<{
    title: string;
    description: string;
    grade: BookItem['grade'];
    subject: BookItem['subject'];
    category: string;
    coverUrl: string;
    pdfUrl: string;
    fileSize: string;
    isPublished: boolean;
    sortOrder: number;
  }>
): Promise<void> {
  if (!auth.currentUser || !isValidFirestoreId(id)) return;
  const ref = doc(db, 'books', id);
  const snap = await getDoc(ref);
  if (!snap.exists()) return;
  const prev = snap.data() as Record<string, unknown>;
  const resolvedPdfUrl = (
    payload.pdfUrl && !payload.pdfUrl.startsWith('/api/books/')
      ? payload.pdfUrl
      : String(prev.pdfUrl || '')
  ).trim();
  if (resolvedPdfUrl.startsWith('data:application/pdf;base64,') && resolvedPdfUrl.length > 760_000) {
    throw new Error('لا يمكن حفظ ملف PDF كبير مباشرة في مستند Firestore بدون رفعه عبر الخادم (R2).');
  }
  const nextDoc: Record<string, unknown> = {
    id,
    title: (payload.title !== undefined ? payload.title : String(prev.title || '')).trim().slice(0, 180),
    description: (payload.description !== undefined ? payload.description : String(prev.description || ''))
      .trim()
      .slice(0, 1200),
    grade: payload.grade || (prev.grade as BookItem['grade']) || 'all',
    subject: payload.subject || (prev.subject as BookItem['subject']) || 'general',
    category: (payload.category !== undefined ? payload.category : String(prev.category || '')).trim().slice(0, 60),
    coverUrl: (payload.coverUrl !== undefined ? payload.coverUrl : String(prev.coverUrl || ''))
      .trim()
      .slice(0, 220000),
    pdfUrl: resolvedPdfUrl,
    fileSize: (payload.fileSize !== undefined ? payload.fileSize : String(prev.fileSize || '')).trim().slice(0, 32),
    downloadsCount: Math.max(0, Number(prev.downloadsCount || 0)),
    isPublished: typeof payload.isPublished === 'boolean' ? payload.isPublished : prev.isPublished !== false,
    sortOrder:
      payload.sortOrder !== undefined
        ? Math.max(0, Math.min(9999, Math.round(Number(payload.sortOrder || 0))))
        : Math.max(0, Math.min(9999, Math.round(Number(prev.sortOrder ?? 10)))),
    createdAt: prev.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  await setDoc(ref, nextDoc);
}

export async function deleteBookAdminCloud(id: string): Promise<void> {
  if (!auth.currentUser || !isValidFirestoreId(id)) return;
  try {
    await deleteDoc(doc(db, 'books', id));
  } catch {
    // Non-fatal
  }
}

