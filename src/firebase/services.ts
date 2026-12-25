import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type DocumentData,
  type Timestamp,
} from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytes,
} from 'firebase/storage';
import { FIELD_LIMITS } from '../data/seedData';
import type {
  CampusBuilding,
  ClaimRequest,
  DropoffDesk,
  ItemCategory,
  ItemStatus,
  ItemType,
  LostFoundItem,
  StudentUser,
} from '../types/campus';
import { db, storage } from './config';
import { handleFirestoreError, OperationType } from './errors';

function toIsoString(value: unknown): string {
  if (value && typeof value === 'object' && 'toDate' in value) {
    const ts = value as Timestamp;
    return ts.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function mapItemDoc(id: string, data: DocumentData): LostFoundItem {
  const locationStr = String(data.location ?? '');
  const buildingVal = (data.building ?? 'Science Library') as CampusBuilding;
  const locationDetailVal =
    typeof data.locationDetail === 'string' && data.locationDetail.length > 0
      ? data.locationDetail
      : locationStr;
  const descriptionStr = String(data.description ?? '');

  return {
    itemId: String(data.itemId ?? id),
    userId: String(data.userId ?? ''),
    itemName: String(data.itemName ?? ''),
    category: data.category as ItemCategory,
    description: descriptionStr,
    location: locationStr,
    reportDate: String(data.reportDate ?? new Date().toISOString().slice(0, 10)),
    itemType: (data.itemType === 'found' ? 'found' : 'lost') as ItemType,
    imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : '',
    status: (['active', 'claimed', 'returned'].includes(String(data.status))
      ? data.status
      : 'active') as ItemStatus,
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt ?? data.createdAt),
    caseCode: String(data.caseCode ?? `CC-${id.slice(-4)}`),
    reporterName: String(data.reporterName ?? 'Campus Student'),
    building: buildingVal,
    locationDetail: locationDetailVal,
    summary:
      typeof data.summary === 'string' && data.summary.length > 0
        ? data.summary
        : descriptionStr.slice(0, FIELD_LIMITS.summaryMax),
    imageStoragePath:
      typeof data.imageStoragePath === 'string'
        ? data.imageStoragePath
        : undefined,
    dropoffDesk:
      typeof data.dropoffDesk === 'string'
        ? (data.dropoffDesk as DropoffDesk)
        : undefined,
    verificationQuestion: String(
      data.verificationQuestion ??
        'Describe a unique mark, sticker, or detail visible on the item.',
    ),
    brandOrColor:
      typeof data.brandOrColor === 'string' ? data.brandOrColor : undefined,
  };
}

function mapClaimDoc(id: string, data: DocumentData): ClaimRequest {
  return {
    claimId: String(data.claimId ?? id),
    itemId: String(data.itemId ?? ''),
    ownerId: String(data.ownerId ?? ''),
    requesterId: String(data.requesterId ?? ''),
    message: String(data.message ?? ''),
    status: (data.status ?? 'pending') as ClaimRequest['status'],
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt ?? data.createdAt),
    itemCaseCode:
      typeof data.itemCaseCode === 'string' ? data.itemCaseCode : undefined,
    itemName: typeof data.itemName === 'string' ? data.itemName : undefined,
    requesterName:
      typeof data.requesterName === 'string' ? data.requesterName : undefined,
    requesterEmail:
      typeof data.requesterEmail === 'string' ? data.requesterEmail : undefined,
    studentId: typeof data.studentId === 'string' ? data.studentId : undefined,
    pickupWindow:
      typeof data.pickupWindow === 'string' ? data.pickupWindow : undefined,
    deskNote: typeof data.deskNote === 'string' ? data.deskNote : undefined,
  };
}

function sanitizeOptional(
  value: string | undefined,
  maxLen: number,
): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim().slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : undefined;
}

// ---- Firebase Storage Helpers ----
const IMAGE_MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

const SAFE_STORAGE_PATH_RE =
  /^items\/[a-zA-Z0-9_-]+\/[0-9]+_[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp|gif|JPG|JPEG|PNG|WEBP|GIF)$/;

export async function uploadItemPhoto(
  uid: string,
  file: File,
): Promise<{ imageUrl: string; imageStoragePath: string }> {
  const safeExt = IMAGE_MIME_EXTENSIONS[file.type];
  if (!safeExt) {
    throw new Error('Please upload a JPG, PNG, WebP, or GIF image.');
  }
  if (file.size <= 0 || file.size > FIELD_LIMITS.maxImageBytes) {
    throw new Error('Image must be smaller than 4 MB.');
  }

  const baseName = file.name
    .replace(/\.[^/.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 40) || 'photo';
  const path = `items/${uid}/${Date.now()}_${baseName}.${safeExt}`;
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, file, { contentType: file.type });
  const imageUrl = await getDownloadURL(storageRef);
  return { imageUrl, imageStoragePath: path };
}

export async function deleteItemPhoto(
  storagePath: string | undefined,
): Promise<void> {
  if (!storagePath || !SAFE_STORAGE_PATH_RE.test(storagePath)) return;
  try {
    await deleteObject(ref(storage, storagePath));
  } catch {
    // Photo may already be removed
  }
}

// ---- Users Service (/users/{uid}: uid, name, email, createdAt) ----
export async function getUserProfile(uid: string): Promise<StudentUser | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: String(data.uid ?? uid),
      name: String(data.name ?? ''),
      email: String(data.email ?? ''),
      createdAt: toIsoString(data.createdAt),
      emailVerified: true,
      studentId: String(data.studentId ?? ''),
      department: String(data.department ?? ''),
      year: String(data.year ?? ''),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function upsertUserProfile(profile: {
  uid: string;
  name: string;
  email: string;
  studentId?: string;
  department?: string;
  year?: string;
}): Promise<void> {
  const path = `users/${profile.uid}`;
  const docRef = doc(db, 'users', profile.uid);
  try {
    const existing = await getDoc(docRef);
    const name =
      profile.name.trim().slice(0, FIELD_LIMITS.nameMax) || 'Campus Student';
    const email = profile.email
      .trim()
      .toLowerCase()
      .slice(0, FIELD_LIMITS.emailMax);
    const studentId = sanitizeOptional(
      profile.studentId,
      FIELD_LIMITS.studentIdMax,
    );
    const department = sanitizeOptional(
      profile.department,
      FIELD_LIMITS.departmentMax,
    );
    const year = sanitizeOptional(profile.year, FIELD_LIMITS.yearMax);

    if (existing.exists()) {
      const updateData: Record<string, unknown> = {
        name,
        email,
        updatedAt: serverTimestamp(),
      };
      if (studentId !== undefined) updateData.studentId = studentId;
      if (department !== undefined) updateData.department = department;
      if (year !== undefined) updateData.year = year;
      await updateDoc(docRef, updateData);
    } else {
      const createData: Record<string, unknown> = {
        uid: profile.uid,
        name,
        email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (studentId !== undefined) createData.studentId = studentId;
      if (department !== undefined) createData.department = department;
      if (year !== undefined) createData.year = year;
      await setDoc(docRef, createData);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---- Items Service (/items/{itemId}) ----
export async function fetchAllItems(maxResults = 60): Promise<LostFoundItem[]> {
  const path = 'items';
  try {
    const q = query(
      collection(db, path),
      where('itemType', 'in', ['lost', 'found']),
      limit(maxResults),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((d) => mapItemDoc(d.id, d.data()))
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface CreateItemInput {
  userId: string;
  reporterName: string;
  itemName: string;
  category: ItemCategory;
  description: string;
  building: CampusBuilding;
  locationDetail: string;
  reportDate: string;
  itemType: ItemType;
  imageUrl?: string;
  imageStoragePath?: string;
  summary?: string;
  dropoffDesk?: DropoffDesk;
  verificationQuestion?: string;
  brandOrColor?: string;
}

export async function createItemDoc(
  input: CreateItemInput,
): Promise<LostFoundItem> {
  const caseNumber = Math.floor(1000 + Math.random() * 899999);
  const caseCode = `CC-${caseNumber}`;
  const itemId = `item-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  const path = `items/${itemId}`;

  const location = `${input.building} · ${input.locationDetail.trim()}`.slice(
    0,
    FIELD_LIMITS.locationMax,
  );
  const itemName = input.itemName.trim().slice(0, FIELD_LIMITS.itemNameMax);
  const description = input.description
    .trim()
    .slice(0, FIELD_LIMITS.descriptionMax);
  const summary = (input.summary?.trim() || description).slice(
    0,
    FIELD_LIMITS.summaryMax,
  );
  const imageUrl = (input.imageUrl ?? '').trim().slice(0, 1000);
  const verificationQuestion = (
    input.verificationQuestion?.trim() ||
    'Describe a unique mark, sticker, or detail visible on the item.'
  ).slice(0, FIELD_LIMITS.verificationQuestionMax);

  const payload: Record<string, unknown> = {
    itemId,
    userId: input.userId,
    itemName,
    category: input.category,
    description,
    location,
    reportDate: input.reportDate,
    itemType: input.itemType,
    imageUrl,
    status: 'active',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    caseCode,
    reporterName:
      input.reporterName.trim().slice(0, FIELD_LIMITS.nameMax) ||
      'Campus Student',
    building: input.building,
    locationDetail: input.locationDetail
      .trim()
      .slice(0, FIELD_LIMITS.locationDetailMax),
    summary,
    verificationQuestion,
  };

  const dropoffDesk = sanitizeOptional(input.dropoffDesk, 120);
  const brandOrColor = sanitizeOptional(
    input.brandOrColor,
    FIELD_LIMITS.brandOrColorMax,
  );
  const imageStoragePath = sanitizeOptional(input.imageStoragePath, 300);

  if (dropoffDesk) payload.dropoffDesk = dropoffDesk;
  if (brandOrColor) payload.brandOrColor = brandOrColor;
  if (imageStoragePath) payload.imageStoragePath = imageStoragePath;

  try {
    await setDoc(doc(db, 'items', itemId), payload);
    const nowIso = new Date().toISOString();
    return {
      itemId,
      userId: input.userId,
      itemName,
      category: input.category,
      description,
      location,
      reportDate: input.reportDate,
      itemType: input.itemType,
      imageUrl,
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
      caseCode,
      reporterName: payload.reporterName as string,
      building: input.building,
      locationDetail: payload.locationDetail as string,
      summary,
      dropoffDesk: dropoffDesk as DropoffDesk | undefined,
      verificationQuestion,
      brandOrColor,
      imageStoragePath,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export interface UpdateItemInput {
  itemName: string;
  category: ItemCategory;
  description: string;
  building: CampusBuilding;
  locationDetail: string;
  reportDate: string;
  itemType: ItemType;
  status: ItemStatus;
  imageUrl?: string;
  imageStoragePath?: string;
  summary?: string;
  dropoffDesk?: DropoffDesk;
  verificationQuestion?: string;
  brandOrColor?: string;
}

export async function updateItemDoc(
  itemId: string,
  input: UpdateItemInput,
): Promise<void> {
  const path = `items/${itemId}`;
  const location = `${input.building} · ${input.locationDetail.trim()}`.slice(
    0,
    FIELD_LIMITS.locationMax,
  );
  const description = input.description
    .trim()
    .slice(0, FIELD_LIMITS.descriptionMax);
  const payload: Record<string, unknown> = {
    itemName: input.itemName.trim().slice(0, FIELD_LIMITS.itemNameMax),
    category: input.category,
    description,
    location,
    reportDate: input.reportDate,
    itemType: input.itemType,
    status: input.status,
    building: input.building,
    locationDetail: input.locationDetail
      .trim()
      .slice(0, FIELD_LIMITS.locationDetailMax),
    summary: (input.summary?.trim() || description).slice(
      0,
      FIELD_LIMITS.summaryMax,
    ),
    imageUrl: (input.imageUrl ?? '').trim().slice(0, 1000),
    verificationQuestion: (
      input.verificationQuestion?.trim() ||
      'Describe a unique mark, sticker, or detail visible on the item.'
    ).slice(0, FIELD_LIMITS.verificationQuestionMax),
    updatedAt: serverTimestamp(),
  };

  if (input.dropoffDesk) {
    payload.dropoffDesk = sanitizeOptional(input.dropoffDesk, 120);
  }
  if (input.brandOrColor !== undefined) {
    payload.brandOrColor = input.brandOrColor
      .trim()
      .slice(0, FIELD_LIMITS.brandOrColorMax);
  }
  if (input.imageStoragePath !== undefined) {
    payload.imageStoragePath = input.imageStoragePath.trim().slice(0, 300);
  }

  try {
    await updateDoc(doc(db, 'items', itemId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateItemStatusDoc(
  itemId: string,
  status: 'claimed' | 'returned',
): Promise<void> {
  const path = `items/${itemId}`;
  try {
    await updateDoc(doc(db, 'items', itemId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteItemDoc(
  itemId: string,
  imageStoragePath?: string,
): Promise<void> {
  const path = `items/${itemId}`;
  try {
    await deleteDoc(doc(db, 'items', itemId));
    if (imageStoragePath) {
      await deleteItemPhoto(imageStoragePath);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Claims Service (/claims/{claimId}: claimId, itemId, ownerId, requesterId, message, status, createdAt) ----
export async function fetchClaimsForUser(uid: string): Promise<ClaimRequest[]> {
  const path = 'claims';
  try {
    const [submittedSnap, incomingSnap] = await Promise.all([
      getDocs(
        query(collection(db, path), where('requesterId', '==', uid), limit(50)),
      ),
      getDocs(
        query(collection(db, path), where('ownerId', '==', uid), limit(50)),
      ),
    ]);

    const merged = new Map<string, ClaimRequest>();
    for (const d of submittedSnap.docs) {
      merged.set(d.id, mapClaimDoc(d.id, d.data()));
    }
    for (const d of incomingSnap.docs) {
      merged.set(d.id, mapClaimDoc(d.id, d.data()));
    }

    return Array.from(merged.values()).sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface CreateClaimInput {
  item: LostFoundItem;
  requesterId: string;
  requesterName: string;
  requesterEmail: string;
  studentId?: string;
  message: string;
  pickupWindow: string;
}

export async function createClaimDoc(
  input: CreateClaimInput,
): Promise<ClaimRequest> {
  const claimId = `claim-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  const path = `claims/${claimId}`;

  const message = input.message.trim().slice(0, FIELD_LIMITS.messageMax);
  const deskNote = input.item.dropoffDesk
    ? `Verification sent to ${input.item.dropoffDesk}.`
    : 'Awaiting item reporter verification.';

  const payload: Record<string, unknown> = {
    claimId,
    itemId: input.item.itemId,
    ownerId: input.item.userId,
    requesterId: input.requesterId,
    message,
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    itemName: input.item.itemName.slice(0, FIELD_LIMITS.itemNameMax),
    requesterName: input.requesterName.trim().slice(0, FIELD_LIMITS.nameMax),
    requesterEmail: input.requesterEmail
      .trim()
      .toLowerCase()
      .slice(0, FIELD_LIMITS.emailMax),
    pickupWindow: input.pickupWindow
      .trim()
      .slice(0, FIELD_LIMITS.pickupWindowMax),
    deskNote,
  };

  if (/^CC-[0-9]{4,8}$/.test(input.item.caseCode)) {
    payload.itemCaseCode = input.item.caseCode;
  }

  const studentId = sanitizeOptional(input.studentId, FIELD_LIMITS.studentIdMax);
  if (studentId) payload.studentId = studentId;

  try {
    await setDoc(doc(db, 'claims', claimId), payload);
    const nowIso = new Date().toISOString();
    return {
      claimId,
      itemId: input.item.itemId,
      ownerId: input.item.userId,
      requesterId: input.requesterId,
      message,
      status: 'pending',
      createdAt: nowIso,
      updatedAt: nowIso,
      itemCaseCode: input.item.caseCode,
      itemName: payload.itemName as string,
      requesterName: payload.requesterName as string,
      requesterEmail: payload.requesterEmail as string,
      studentId,
      pickupWindow: payload.pickupWindow as string,
      deskNote,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function decideClaimDoc(
  claimId: string,
  decision: 'approved' | 'declined',
): Promise<void> {
  const path = `claims/${claimId}`;
  try {
    await updateDoc(doc(db, 'claims', claimId), {
      status: decision,
      deskNote:
        decision === 'approved'
          ? 'Ownership confirmed. Ready for campus desk pickup with student ID.'
          : 'Proof did not match item details. Requester notified.',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function withdrawClaimDoc(claimId: string): Promise<void> {
  const path = `claims/${claimId}`;
  try {
    await deleteDoc(doc(db, 'claims', claimId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
