import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { clearAuthSession, saveAuthSession } from './authSession';
import {
  type DepositStatus,
  type OrderStatus,
  type StoredDeposit,
  type StoredFavorite,
  type StoredLoginLog,
  type StoredOrder,
  type StoredRefill,
  type StoredTicket,
  type StoredUserProfile,
  type TicketStatus,
  type UserAccountStatus,
  type UserRole,
} from '../types/smm';

export const BOOTSTRAP_ADMIN_EMAIL = 'sadamanr@gmail.com';
export const USERNAME_EMAIL_DOMAIN = 'users.buzzerpanel.app';
export const USERNAME_REGEX = /^[a-z0-9_.-]{3,32}$/;

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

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
    providerInfo?: Array<{
      providerId?: string | null;
      email?: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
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
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidUsername(raw: string): boolean {
  return USERNAME_REGEX.test(normalizeUsername(raw));
}

function usernameToAuthEmail(username: string): string {
  return `${normalizeUsername(username)}@${USERNAME_EMAIL_DOMAIN}`;
}

function mapFirebaseAuthError(error: unknown): Error {
  const code =
    error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
  switch (code) {
    case 'auth/operation-not-allowed':
      return new Error(
        'Login Username & Password (Email/Password) belum diaktifkan di Firebase Console. Aktifkan di Authentication → Sign-in method → Email/Password.'
      );
    case 'auth/email-already-in-use':
      return new Error(
        'Username tersebut sudah digunakan oleh akun lain. Silakan pilih username berbeda.'
      );
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return new Error('Username atau password salah. Periksa kembali data login Anda.');
    case 'auth/weak-password':
      return new Error('Password terlalu lemah. Gunakan minimal 6 karakter.');
    case 'auth/too-many-requests':
      return new Error('Terlalu banyak percobaan gagal. Silakan tunggu beberapa saat lalu coba lagi.');
    case 'auth/user-disabled':
      return new Error('Akun ini telah dinonaktifkan oleh administrator.');
    case 'auth/popup-closed-by-user':
      return new Error('Jendela login Google ditutup sebelum proses masuk selesai.');
    default:
      return error instanceof Error ? error : new Error('Gagal memproses autentikasi.');
  }
}

export async function signInWithGoogle(preferredDisplayName?: string): Promise<User> {
  try {
    await setPersistence(auth, browserLocalPersistence);
    const result = await signInWithPopup(auth, googleProvider);
    await syncUserProfile(result.user, preferredDisplayName);
    saveAuthSession(result.user.uid, 'google');
    await recordLoginLogInFirestore(result.user);
    return result.user;
  } catch (error) {
    throw mapFirebaseAuthError(error);
  }
}

export async function signInWithUsernamePassword(
  usernameInput: string,
  password: string
): Promise<User> {
  const username = normalizeUsername(usernameInput);
  if (!isValidUsername(username)) {
    throw new Error(
      'Username harus 3–32 karakter (huruf kecil, angka, titik, garis bawah, atau tanda hubung).'
    );
  }
  if (!password || password.length < 6) {
    throw new Error('Password minimal 6 karakter.');
  }

  try {
    await setPersistence(auth, browserLocalPersistence);
    const result = await signInWithEmailAndPassword(auth, usernameToAuthEmail(username), password);
    await syncUserProfile(result.user, undefined, username);
    saveAuthSession(result.user.uid, 'password', username);
    await recordLoginLogInFirestore(result.user);
    return result.user;
  } catch (error) {
    throw mapFirebaseAuthError(error);
  }
}

export async function registerWithUsernamePassword(params: {
  username: string;
  password: string;
  displayName?: string;
}): Promise<User> {
  const username = normalizeUsername(params.username);
  if (!isValidUsername(username)) {
    throw new Error(
      'Username harus 3–32 karakter (huruf kecil, angka, titik, garis bawah, atau tanda hubung).'
    );
  }
  if (!params.password || params.password.length < 6) {
    throw new Error('Password minimal 6 karakter.');
  }

  const displayName = clampString(params.displayName || username, 120, username);

  try {
    await setPersistence(auth, browserLocalPersistence);
    const result = await createUserWithEmailAndPassword(
      auth,
      usernameToAuthEmail(username),
      params.password
    );
    await updateProfile(result.user, { displayName });
    await syncUserProfile(result.user, displayName, username);

    const usernameRef = doc(db, 'usernames', username);
    const usernameSnap = await getDoc(usernameRef);
    if (!usernameSnap.exists()) {
      await setDoc(usernameRef, {
        uid: result.user.uid,
        username,
        createdAt: serverTimestamp(),
      });
    }

    saveAuthSession(result.user.uid, 'password', username);
    await recordLoginLogInFirestore(result.user);
    return result.user;
  } catch (error) {
    throw mapFirebaseAuthError(error);
  }
}

export async function signOutUser(): Promise<void> {
  clearAuthSession();
  await signOut(auth);
}

function clampString(value: string, maxLen: number, fallback = ''): string {
  const trimmed = value.trim();
  if (!trimmed) {
    return fallback.slice(0, maxLen);
  }
  return trimmed.slice(0, maxLen);
}

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) {
    return ts.toMillis();
  }
  if (typeof ts === 'number') {
    return ts;
  }
  return Date.now();
}

function mapUserProfileDoc(id: string, data: Record<string, unknown>): StoredUserProfile {
  return {
    docId: id,
    uid: String(data.uid || id),
    displayName: String(data.displayName || 'Operator'),
    username: typeof data.username === 'string' && data.username ? data.username : undefined,
    email: String(data.email || ''),
    photoURL: String(data.photoURL || ''),
    role: data.role === 'admin' ? 'admin' : 'user',
    status: data.status === 'suspended' ? 'suspended' : 'active',
    balance: Number.isFinite(Number(data.balance)) ? Math.max(0, Number(data.balance)) : 0,
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

const profileSyncInFlight = new Map<string, Promise<void>>();

export async function syncUserProfile(
  user: User,
  preferredDisplayName?: string,
  preferredUsername?: string
): Promise<void> {
  const prev = profileSyncInFlight.get(user.uid) || Promise.resolve();
  const next = prev
    .catch(() => undefined)
    .then(() => runSyncUserProfile(user, preferredDisplayName, preferredUsername));
  profileSyncInFlight.set(user.uid, next);
  try {
    await next;
  } finally {
    if (profileSyncInFlight.get(user.uid) === next) {
      profileSyncInFlight.delete(user.uid);
    }
  }
}

async function runSyncUserProfile(
  user: User,
  preferredDisplayName?: string,
  preferredUsername?: string
): Promise<void> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const rawPreferred = (preferredDisplayName || '').trim();
  const rawUsername = preferredUsername
    ? normalizeUsername(preferredUsername)
    : user.email && user.email.toLowerCase().endsWith(`@${USERNAME_EMAIL_DOMAIN}`)
    ? normalizeUsername(user.email.split('@')[0])
    : '';
  const validUsername = isValidUsername(rawUsername) ? rawUsername : undefined;

  const displayName = clampString(
    rawPreferred || user.displayName || validUsername || user.email || 'Operator',
    120,
    'Operator'
  );
  const email = clampString(user.email || '', 200, 'user@example.com');
  const photoURL = clampString(user.photoURL || '', 500, '');
  const isBootstrap = Boolean(user.emailVerified) && email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;
  const defaultRole: UserRole = isBootstrap ? 'admin' : 'user';

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        displayName,
        ...(validUsername ? { username: validUsername } : {}),
        email,
        photoURL,
        role: defaultRole,
        status: 'active',
        balance: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existing = snap.data();
      const resolvedUsername =
        validUsername ||
        (typeof existing.username === 'string' && isValidUsername(existing.username)
          ? existing.username
          : undefined);
      const missingFields =
        !existing.role || !existing.status || typeof existing.balance !== 'number';
      if (missingFields) {
        await updateDoc(userRef, {
          displayName,
          ...(resolvedUsername ? { username: resolvedUsername } : {}),
          email,
          photoURL,
          role: existing.role === 'admin' || isBootstrap ? 'admin' : 'user',
          status: existing.status === 'suspended' ? 'suspended' : 'active',
          balance:
            typeof existing.balance === 'number' && existing.balance >= 0
              ? existing.balance
              : 0,
          updatedAt: serverTimestamp(),
        });
      } else if (isBootstrap && existing.role !== 'admin') {
        await updateDoc(userRef, {
          displayName,
          ...(resolvedUsername ? { username: resolvedUsername } : {}),
          email,
          photoURL,
          role: 'admin',
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(userRef, {
          displayName,
          ...(resolvedUsername ? { username: resolvedUsername } : {}),
          email,
          photoURL,
          updatedAt: serverTimestamp(),
        });
      }
    }

    if (isBootstrap) {
      const adminRef = doc(db, 'admins', user.uid);
      const adminSnap = await getDoc(adminRef);
      if (!adminSnap.exists()) {
        await setDoc(adminRef, {
          uid: user.uid,
          email,
          grantedBy: user.uid,
          createdAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export function subscribeCurrentUserProfile(
  userId: string,
  onData: (profile: StoredUserProfile | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `users/${userId}`;
  const ref = doc(db, 'users', userId);
  return onSnapshot(
    ref,
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null);
        return;
      }
      onData(mapUserProfileDoc(snapshot.id, snapshot.data() as Record<string, unknown>));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export function subscribeAllUsers(
  onData: (users: StoredUserProfile[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'users';
  const q = query(collection(db, path));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => mapUserProfileDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function updateUserByAdmin(
  targetUser: StoredUserProfile,
  updates: { role: UserRole; status: UserAccountStatus; balance: number },
  adminUid: string
): Promise<void> {
  const path = `users/${targetUser.uid}`;
  const safeBalance = Math.max(0, Math.round(Number(updates.balance) || 0));
  const batch = writeBatch(db);
  const userRef = doc(db, 'users', targetUser.uid);
  const adminRef = doc(db, 'admins', targetUser.uid);

  batch.update(userRef, {
    role: updates.role,
    status: updates.status,
    balance: safeBalance,
    updatedAt: serverTimestamp(),
  });

  if (updates.role === 'admin') {
    batch.set(adminRef, {
      uid: targetUser.uid,
      email: clampString(targetUser.email, 200, 'user@example.com'),
      grantedBy: adminUid,
      createdAt: serverTimestamp(),
    });
  } else if (targetUser.uid !== adminUid) {
    batch.delete(adminRef);
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeOrders(
  userId: string,
  onData: (orders: StoredOrder[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `users/${userId}/orders`;
  const q = query(collection(db, path), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: StoredOrder[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          return {
            docId: d.id,
            userId: String(data.userId || userId),
            orderId: Number(data.orderId || 0),
            serviceId: Number(data.serviceId || 0),
            serviceName: String(data.serviceName || ''),
            category: String(data.category || ''),
            serviceType: String(data.serviceType || 'Default'),
            link: String(data.link || ''),
            quantity: Number(data.quantity || 0),
            rate: Number(data.rate || 0),
            charge: Number(data.charge || 0),
            startCount: Number(data.startCount || 0),
            remains: Number(data.remains || 0),
            status: (data.status || 'Pending') as OrderStatus,
            canRefill: Boolean(data.canRefill),
            refillDays: Number(data.refillDays || 0),
            canCancel: Boolean(data.canCancel),
            idempotencyKey: String(data.idempotencyKey || ''),
            createdAtMs: toMillis(data.createdAt),
            updatedAtMs: toMillis(data.updatedAt),
          };
        })
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function saveOrderToFirestore(
  userId: string,
  order: Omit<StoredOrder, 'docId' | 'userId' | 'createdAtMs' | 'updatedAtMs'>
): Promise<void> {
  const docId = `ord_${order.orderId}`;
  const path = `users/${userId}/orders/${docId}`;
  const ref = doc(db, 'users', userId, 'orders', docId);

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      return;
    }
    await setDoc(ref, {
      userId,
      orderId: Math.max(1, Math.trunc(order.orderId)),
      serviceId: Math.max(0, Math.trunc(order.serviceId)),
      serviceName: clampString(order.serviceName, 300, `Layanan #${order.serviceId}`),
      category: clampString(order.category, 150, ''),
      serviceType: clampString(order.serviceType, 80, 'Default'),
      link: clampString(order.link, 500, '-'),
      quantity: Math.max(1, Math.trunc(order.quantity)),
      rate: Math.max(0, Number(order.rate) || 0),
      charge: Math.max(0, Number(order.charge) || 0),
      startCount: Math.max(0, Math.trunc(order.startCount || 0)),
      remains: Math.max(0, Math.trunc(order.remains || 0)),
      status: order.status,
      canRefill: Boolean(order.canRefill),
      refillDays: Math.max(0, Math.trunc(order.refillDays || 0)),
      canCancel: Boolean(order.canCancel),
      idempotencyKey: clampString(order.idempotencyKey, 200, ''),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateOrderStatusInFirestore(
  userId: string,
  orderId: number,
  updates: {
    status: OrderStatus;
    charge: number;
    startCount: number;
    remains: number;
  }
): Promise<void> {
  const docId = `ord_${orderId}`;
  const path = `users/${userId}/orders/${docId}`;
  const ref = doc(db, 'users', userId, 'orders', docId);
  try {
    await updateDoc(ref, {
      status: updates.status,
      charge: Math.max(0, Number(updates.charge) || 0),
      startCount: Math.max(0, Math.trunc(updates.startCount || 0)),
      remains: Math.max(0, Math.trunc(updates.remains || 0)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteOrderFromFirestore(userId: string, docId: string): Promise<void> {
  const path = `users/${userId}/orders/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'orders', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeRefills(
  userId: string,
  onData: (refills: StoredRefill[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `users/${userId}/refills`;
  const q = query(collection(db, path), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: StoredRefill[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          return {
            docId: d.id,
            userId: String(data.userId || userId),
            refillId: Number(data.refillId || 0),
            orderId: Number(data.orderId || 0),
            serviceName: String(data.serviceName || ''),
            status: String(data.status || 'Pending'),
            createdAtMs: toMillis(data.createdAt),
            updatedAtMs: toMillis(data.updatedAt),
          };
        })
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function saveRefillToFirestore(
  userId: string,
  refill: { refillId: number; orderId: number; serviceName: string; status: string }
): Promise<void> {
  const docId = `ref_${refill.refillId}`;
  const path = `users/${userId}/refills/${docId}`;
  const ref = doc(db, 'users', userId, 'refills', docId);
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      return;
    }
    await setDoc(ref, {
      userId,
      refillId: Math.max(1, Math.trunc(refill.refillId)),
      orderId: Math.max(1, Math.trunc(refill.orderId)),
      serviceName: clampString(refill.serviceName, 300, ''),
      status: clampString(refill.status, 80, 'Pending'),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateRefillStatusInFirestore(
  userId: string,
  refillId: number,
  status: string
): Promise<void> {
  const docId = `ref_${refillId}`;
  const path = `users/${userId}/refills/${docId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'refills', docId), {
      status: clampString(status, 80, 'Pending'),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeFavorites(
  userId: string,
  onData: (favorites: StoredFavorite[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `users/${userId}/favorites`;
  const q = query(collection(db, path), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: StoredFavorite[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          return {
            docId: d.id,
            userId: String(data.userId || userId),
            serviceId: Number(data.serviceId || 0),
            serviceName: String(data.serviceName || ''),
            category: String(data.category || ''),
            rate: Number(data.rate || 0),
            createdAtMs: toMillis(data.createdAt),
          };
        })
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function addFavoriteToFirestore(
  userId: string,
  service: { serviceId: number; serviceName: string; category: string; rate: number }
): Promise<void> {
  const docId = `srv_${service.serviceId}`;
  const path = `users/${userId}/favorites/${docId}`;
  try {
    await setDoc(doc(db, 'users', userId, 'favorites', docId), {
      userId,
      serviceId: Math.max(1, Math.trunc(service.serviceId)),
      serviceName: clampString(service.serviceName, 300, `Service #${service.serviceId}`),
      category: clampString(service.category, 150, ''),
      rate: Math.max(0, Number(service.rate) || 0),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeFavoriteFromFirestore(
  userId: string,
  serviceId: number
): Promise<void> {
  const docId = `srv_${serviceId}`;
  const path = `users/${userId}/favorites/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'favorites', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeDeposits(
  userId: string,
  onData: (deposits: StoredDeposit[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `users/${userId}/deposits`;
  const q = query(collection(db, path), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: StoredDeposit[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          return {
            docId: d.id,
            userId: String(data.userId || userId),
            depositId: String(data.depositId || d.id),
            method: String(data.method || 'QRIS'),
            amount: Number(data.amount || 0),
            bonus: Number(data.bonus || 0),
            status: (data.status || 'Pending') as DepositStatus,
            note: String(data.note || ''),
            createdAtMs: toMillis(data.createdAt),
            updatedAtMs: toMillis(data.updatedAt),
          };
        })
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function createDepositInFirestore(
  userId: string,
  deposit: { depositId: string; method: string; amount: number; bonus: number; note: string }
): Promise<void> {
  const docId = `dep_${deposit.depositId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const path = `users/${userId}/deposits/${docId}`;
  try {
    await setDoc(doc(db, 'users', userId, 'deposits', docId), {
      userId,
      depositId: clampString(deposit.depositId, 64, docId),
      method: clampString(deposit.method, 80, 'QRIS'),
      amount: Math.max(1000, Math.trunc(deposit.amount)),
      bonus: Math.max(0, Math.trunc(deposit.bonus)),
      status: 'Pending',
      note: clampString(deposit.note, 300, ''),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateDepositStatusInFirestore(
  userId: string,
  docId: string,
  status: DepositStatus
): Promise<void> {
  const path = `users/${userId}/deposits/${docId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'deposits', docId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeTickets(
  userId: string,
  onData: (tickets: StoredTicket[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `users/${userId}/tickets`;
  const q = query(collection(db, path), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: StoredTicket[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          return {
            docId: d.id,
            userId: String(data.userId || userId),
            ticketId: String(data.ticketId || d.id),
            subject: String(data.subject || ''),
            category: String(data.category || 'Umum'),
            orderIdRef: String(data.orderIdRef || ''),
            message: String(data.message || ''),
            status: (data.status || 'Open') as TicketStatus,
            createdAtMs: toMillis(data.createdAt),
            updatedAtMs: toMillis(data.updatedAt),
          };
        })
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function createTicketInFirestore(
  userId: string,
  ticket: { ticketId: string; subject: string; category: string; orderIdRef: string; message: string }
): Promise<void> {
  const docId = `tkt_${ticket.ticketId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const path = `users/${userId}/tickets/${docId}`;
  try {
    await setDoc(doc(db, 'users', userId, 'tickets', docId), {
      userId,
      ticketId: clampString(ticket.ticketId, 64, docId),
      subject: clampString(ticket.subject, 200, 'Bantuan Order'),
      category: clampString(ticket.category, 80, 'Umum'),
      orderIdRef: clampString(ticket.orderIdRef, 100, ''),
      message: clampString(ticket.message, 2000, '-'),
      status: 'Open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTicketStatusInFirestore(
  userId: string,
  docId: string,
  status: TicketStatus
): Promise<void> {
  const path = `users/${userId}/tickets/${docId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'tickets', docId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeLoginLogs(
  userId: string,
  onData: (logs: StoredLoginLog[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = `users/${userId}/loginLogs`;
  const q = query(collection(db, path), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: StoredLoginLog[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          return {
            docId: d.id,
            userId: String(data.userId || userId),
            email: String(data.email || ''),
            userAgent: String(data.userAgent || ''),
            provider: String(data.provider || 'Google'),
            createdAtMs: toMillis(data.createdAt),
          };
        })
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function recordLoginLogInFirestore(user: User): Promise<void> {
  const docId = `log_${Date.now()}`;
  const path = `users/${user.uid}/loginLogs/${docId}`;
  try {
    await setDoc(doc(db, 'users', user.uid, 'loginLogs', docId), {
      userId: user.uid,
      email: clampString(user.email || 'user@example.com', 200, 'user@example.com'),
      userAgent: clampString(
        typeof navigator !== 'undefined' ? navigator.userAgent : 'Browser',
        300,
        'Browser'
      ),
      provider: clampString(user.providerData?.[0]?.providerId || 'google.com', 60, 'google.com'),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
