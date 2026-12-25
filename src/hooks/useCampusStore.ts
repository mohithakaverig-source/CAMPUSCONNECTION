import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { getSmartMatches } from '../data/seedData';
import { auth, googleProvider } from '../firebase/config';
import { formatFirebaseUserMessage } from '../firebase/errors';
import {
  createClaimDoc,
  createItemDoc,
  decideClaimDoc,
  deleteItemDoc,
  deleteItemPhoto,
  fetchAllItems,
  fetchClaimsForUser,
  getUserProfile,
  updateItemDoc,
  updateItemStatusDoc,
  uploadItemPhoto,
  upsertUserProfile,
  withdrawClaimDoc,
} from '../firebase/services';
import type {
  CampusBuilding,
  ClaimRequest,
  DropoffDesk,
  ItemCategory,
  ItemStatus,
  ItemType,
  LostFoundItem,
  StudentUser,
  ToastMessage,
} from '../types/campus';

export interface ReportFormPayload {
  itemName: string;
  category: ItemCategory;
  itemType: ItemType;
  status: ItemStatus;
  building: CampusBuilding;
  locationDetail: string;
  summary: string;
  description: string;
  reportDate: string;
  dropoffDesk?: DropoffDesk;
  verificationQuestion: string;
  brandOrColor?: string;
  photoFile?: File | null;
  existingImageUrl?: string;
  existingImageStoragePath?: string;
}

export interface NewClaimPayload {
  itemId: string;
  requesterName: string;
  requesterEmail: string;
  studentId: string;
  message: string;
  pickupWindow: string;
}

function buildFallbackStudentUser(user: User): StudentUser {
  return {
    uid: user.uid,
    name: user.displayName || user.email?.split('@')[0] || 'Campus Student',
    email: user.email || '',
    emailVerified: user.emailVerified,
    studentId: '',
    department: '',
    year: '',
  };
}

export function useCampusStore() {
  const [items, setItems] = useState<LostFoundItem[]>([]);
  const [claims, setClaims] = useState<ClaimRequest[]>([]);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [currentUser, setCurrentUser] = useState<StudentUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loadingItems, setLoadingItems] = useState(true);
  const [loadingClaims, setLoadingClaims] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback(
    (
      title: string,
      description?: string,
      tone: ToastMessage['tone'] = 'success',
    ) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToast({ id, title, description, tone });
    },
    [],
  );

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const loadItems = useCallback(async () => {
    setLoadingItems(true);
    setDataError(null);
    try {
      const list = await fetchAllItems(60);
      setItems(list);
    } catch (error) {
      setDataError(formatFirebaseUserMessage(error));
    } finally {
      setLoadingItems(false);
    }
  }, []);

  const loadClaims = useCallback(
    async (uid: string) => {
      setLoadingClaims(true);
      try {
        const list = await fetchClaimsForUser(uid);
        setClaims(list);
      } catch (error) {
        showToast(
          'Could not load claims',
          formatFirebaseUserMessage(error),
          'warning',
        );
      } finally {
        setLoadingClaims(false);
      }
    },
    [showToast],
  );

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setCurrentUser(null);
        setClaims([]);
        setAuthReady(true);
        return;
      }

      const base = buildFallbackStudentUser(user);
      setCurrentUser(base);
      setAuthReady(true);

      try {
        const storedProfile = await getUserProfile(user.uid);
        if (storedProfile) {
          setCurrentUser({
            ...storedProfile,
            emailVerified: user.emailVerified,
          });
        } else if (user.emailVerified) {
          await upsertUserProfile({
            uid: user.uid,
            name: base.name,
            email: base.email,
          });
        }
      } catch {
        // Non-blocking profile sync
      }

      void loadClaims(user.uid);
    });

    return unsubscribe;
  }, [loadClaims]);

  const signInWithGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    const user = cred.user;
    if (user.emailVerified) {
      await upsertUserProfile({
        uid: user.uid,
        name: user.displayName || user.email?.split('@')[0] || 'Campus Student',
        email: user.email || '',
      });
    }
    showToast(
      `Welcome, ${user.displayName?.split(' ')[0] || 'student'}`,
      `Signed in with ${user.email}`,
    );
  }, [showToast]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      const cred = await signInWithEmailAndPassword(
        auth,
        email.trim().toLowerCase(),
        password,
      );
      showToast(
        `Signed in as ${cred.user.displayName || cred.user.email}`,
        cred.user.emailVerified
          ? 'Your verified campus account is active.'
          : 'Verify your email to submit or edit reports.',
        cred.user.emailVerified ? 'success' : 'info',
      );
    },
    [showToast],
  );

  const registerWithEmail = useCallback(
    async (params: {
      name: string;
      email: string;
      password: string;
      studentId: string;
      department: string;
      year: string;
    }) => {
      const cred = await createUserWithEmailAndPassword(
        auth,
        params.email.trim().toLowerCase(),
        params.password,
      );
      await updateProfile(cred.user, { displayName: params.name.trim() });
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // User can resend verification from UI
      }
      setCurrentUser({
        uid: cred.user.uid,
        name: params.name.trim(),
        email: params.email.trim().toLowerCase(),
        emailVerified: cred.user.emailVerified,
        studentId: params.studentId.trim(),
        department: params.department.trim(),
        year: params.year.trim(),
      });
      if (cred.user.emailVerified) {
        await upsertUserProfile({
          uid: cred.user.uid,
          name: params.name.trim(),
          email: params.email.trim().toLowerCase(),
          studentId: params.studentId.trim(),
          department: params.department.trim(),
          year: params.year.trim(),
        });
      }
      showToast(
        'Account created',
        'Check your inbox to verify your email address before posting reports.',
        'info',
      );
    },
    [showToast],
  );

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
    showToast(
      'Verification email sent',
      `Sent a fresh link to ${auth.currentUser.email}.`,
    );
  }, [showToast]);

  const refreshVerificationStatus = useCallback(async () => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    const refreshed = auth.currentUser;
    if (refreshed.emailVerified) {
      await refreshed.getIdToken(true);
    }
    setFirebaseUser(refreshed);
    setCurrentUser((prev) =>
      prev ? { ...prev, emailVerified: refreshed.emailVerified } : null,
    );
    if (refreshed.emailVerified) {
      await upsertUserProfile({
        uid: refreshed.uid,
        name: refreshed.displayName || currentUser?.name || 'Campus Student',
        email: refreshed.email || '',
        studentId: currentUser?.studentId,
        department: currentUser?.department,
        year: currentUser?.year,
      });
      showToast('Email verified', 'You can now submit reports and claims.');
    } else {
      showToast(
        'Still waiting for verification',
        'Click the link in your inbox, then refresh again.',
        'info',
      );
    }
    return refreshed.emailVerified;
  }, [currentUser, showToast]);

  const signOutUser = useCallback(async () => {
    await firebaseSignOut(auth);
    setCurrentUser(null);
    setClaims([]);
    showToast('Signed out', 'You have securely logged out of CampusConnect.', 'info');
  }, [showToast]);

  const createItem = useCallback(
    async (payload: ReportFormPayload): Promise<LostFoundItem> => {
      if (!auth.currentUser) {
        throw new Error('Please sign in to submit a report.');
      }
      if (!auth.currentUser.emailVerified) {
        throw new Error(
          'Please verify your email address before publishing a report.',
        );
      }

      let imageUrl = payload.existingImageUrl ?? '';
      let imageStoragePath = payload.existingImageStoragePath;
      if (payload.photoFile) {
        const uploaded = await uploadItemPhoto(
          auth.currentUser.uid,
          payload.photoFile,
        );
        imageUrl = uploaded.imageUrl;
        imageStoragePath = uploaded.imageStoragePath;
      }

      const created = await createItemDoc({
        userId: auth.currentUser.uid,
        reporterName:
          currentUser?.name ||
          auth.currentUser.displayName ||
          'Campus Student',
        itemName: payload.itemName,
        category: payload.category,
        description: payload.description,
        building: payload.building,
        locationDetail: payload.locationDetail,
        reportDate: payload.reportDate,
        itemType: payload.itemType,
        summary: payload.summary,
        dropoffDesk: payload.dropoffDesk,
        verificationQuestion: payload.verificationQuestion,
        brandOrColor: payload.brandOrColor,
        imageUrl,
        imageStoragePath,
      });

      setItems((prev) => [created, ...prev]);
      showToast(
        `${created.itemType === 'lost' ? 'Lost' : 'Found'} report published`,
        `Case ${created.caseCode} saved to Cloud Firestore.`,
      );
      return created;
    },
    [currentUser, showToast],
  );

  const editItem = useCallback(
    async (
      itemId: string,
      payload: ReportFormPayload,
    ): Promise<LostFoundItem> => {
      if (!auth.currentUser) {
        throw new Error('Please sign in to edit a report.');
      }
      if (!auth.currentUser.emailVerified) {
        throw new Error('Please verify your email before editing a report.');
      }

      const previousItem = items.find((i) => i.itemId === itemId);
      const oldStoragePath = previousItem?.imageStoragePath;

      let imageUrl = payload.existingImageUrl ?? '';
      let imageStoragePath = payload.existingImageStoragePath;
      if (payload.photoFile) {
        const uploaded = await uploadItemPhoto(
          auth.currentUser.uid,
          payload.photoFile,
        );
        imageUrl = uploaded.imageUrl;
        imageStoragePath = uploaded.imageStoragePath;
      } else if (!imageUrl && oldStoragePath) {
        imageStoragePath = '';
      }

      await updateItemDoc(itemId, {
        itemName: payload.itemName,
        category: payload.category,
        description: payload.description,
        building: payload.building,
        locationDetail: payload.locationDetail,
        reportDate: payload.reportDate,
        itemType: payload.itemType,
        status: payload.status,
        summary: payload.summary,
        dropoffDesk: payload.dropoffDesk,
        verificationQuestion: payload.verificationQuestion,
        brandOrColor: payload.brandOrColor,
        imageUrl,
        imageStoragePath,
      });

      if (oldStoragePath && oldStoragePath !== imageStoragePath) {
        void deleteItemPhoto(oldStoragePath);
      }

      const updatedIso = new Date().toISOString();
      const updatedRecord: LostFoundItem = {
        itemId,
        userId: previousItem?.userId ?? auth.currentUser.uid,
        caseCode: previousItem?.caseCode ?? 'CC-0000',
        reporterName:
          previousItem?.reporterName ??
          currentUser?.name ??
          'Campus Student',
        createdAt: previousItem?.createdAt ?? updatedIso,
        itemName: payload.itemName,
        category: payload.category,
        description: payload.description,
        building: payload.building,
        locationDetail: payload.locationDetail,
        location: `${payload.building} · ${payload.locationDetail}`,
        reportDate: payload.reportDate,
        itemType: payload.itemType,
        status: payload.status,
        summary: payload.summary,
        dropoffDesk: payload.dropoffDesk,
        verificationQuestion: payload.verificationQuestion,
        brandOrColor: payload.brandOrColor,
        imageUrl,
        imageStoragePath: imageStoragePath || undefined,
        updatedAt: updatedIso,
      };

      setItems((prev) =>
        prev.map((item) => (item.itemId === itemId ? updatedRecord : item)),
      );

      showToast('Report updated', 'Changes saved to Cloud Firestore.');
      return updatedRecord;
    },
    [currentUser, items, showToast],
  );

  const updateItemStatus = useCallback(
    async (itemId: string, status: ItemStatus) => {
      if (status !== 'claimed' && status !== 'returned') return;
      await updateItemStatusDoc(itemId, status);
      setItems((prev) =>
        prev.map((item) =>
          item.itemId === itemId
            ? { ...item, status, updatedAt: new Date().toISOString() }
            : item,
        ),
      );
      showToast('Status updated', `Item marked as ${status}.`, 'info');
    },
    [showToast],
  );

  const deleteItem = useCallback(
    async (itemId: string) => {
      const target = items.find((i) => i.itemId === itemId);
      await deleteItemDoc(itemId, target?.imageStoragePath);
      setItems((prev) => prev.filter((item) => item.itemId !== itemId));
      setClaims((prev) => prev.filter((c) => c.itemId !== itemId));
      showToast(
        'Report deleted',
        'Removed permanently from Cloud Firestore.',
        'info',
      );
    },
    [items, showToast],
  );

  const submitClaim = useCallback(
    async (payload: NewClaimPayload): Promise<ClaimRequest> => {
      if (!auth.currentUser) {
        throw new Error('Please sign in to submit a claim request.');
      }
      if (!auth.currentUser.emailVerified) {
        throw new Error(
          'Please verify your email address before submitting a claim.',
        );
      }
      const target = items.find((i) => i.itemId === payload.itemId);
      if (!target) {
        throw new Error('Item not found.');
      }
      const created = await createClaimDoc({
        item: target,
        requesterId: auth.currentUser.uid,
        requesterName: payload.requesterName,
        requesterEmail: payload.requesterEmail,
        studentId: payload.studentId,
        message: payload.message,
        pickupWindow: payload.pickupWindow,
      });
      setClaims((prev) => [created, ...prev]);
      showToast(
        'Claim submitted',
        `Ownership verification sent for case ${target.caseCode}.`,
      );
      return created;
    },
    [items, showToast],
  );

  const decideClaim = useCallback(
    async (claimId: string, decision: 'approved' | 'declined') => {
      const claim = claims.find((c) => c.claimId === claimId);
      await decideClaimDoc(claimId, decision);
      setClaims((prev) =>
        prev.map((c) =>
          c.claimId === claimId
            ? {
                ...c,
                status: decision,
                deskNote:
                  decision === 'approved'
                    ? 'Ownership confirmed. Ready for campus desk pickup with student ID.'
                    : 'Proof did not match item details. Requester notified.',
                updatedAt: new Date().toISOString(),
              }
            : c,
        ),
      );
      if (decision === 'approved' && claim) {
        try {
          await updateItemStatusDoc(claim.itemId, 'claimed');
          setItems((prev) =>
            prev.map((item) =>
              item.itemId === claim.itemId
                ? { ...item, status: 'claimed' }
                : item,
            ),
          );
        } catch {
          // Item may already be claimed/returned
        }
      }
      showToast(
        decision === 'approved' ? 'Claim approved' : 'Claim declined',
        claim ? `Case ${claim.itemCaseCode ?? claim.itemId} updated.` : undefined,
        decision === 'approved' ? 'success' : 'warning',
      );
    },
    [claims, showToast],
  );

  const withdrawClaim = useCallback(
    async (claimId: string) => {
      await withdrawClaimDoc(claimId);
      setClaims((prev) => prev.filter((c) => c.claimId !== claimId));
      showToast('Claim withdrawn', 'Pending claim request deleted.', 'info');
    },
    [showToast],
  );

  const userAlerts = useMemo(() => {
    if (!currentUser) return [];
    const myLostItems = items.filter(
      (i) =>
        i.itemType === 'lost' &&
        i.status === 'active' &&
        i.userId === currentUser.uid,
    );
    return myLostItems.flatMap((lostItem) =>
      getSmartMatches(lostItem, items).map((match) => ({
        lostItem,
        match,
      })),
    );
  }, [currentUser, items]);

  const stats = useMemo(() => {
    const activeFound = items.filter(
      (i) => i.itemType === 'found' && i.status === 'active',
    ).length;
    const activeLost = items.filter(
      (i) => i.itemType === 'lost' && i.status === 'active',
    ).length;
    const returned = items.filter((i) => i.status === 'returned').length;
    const claimed = items.filter((i) => i.status === 'claimed').length;
    const total = items.length;
    const recoveryRate =
      total > 0 ? `${Math.round(((returned + claimed) / total) * 100)}%` : '0%';
    return {
      recoveryRate,
      itemsReturned: returned.toLocaleString(),
      activeFound: activeFound.toLocaleString(),
      activeLost: activeLost.toLocaleString(),
      totalReports: total.toLocaleString(),
    };
  }, [items]);

  return {
    items,
    claims,
    firebaseUser,
    currentUser,
    authReady,
    loadingItems,
    loadingClaims,
    dataError,
    toast,
    stats,
    userAlerts,
    loadItems,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    resendVerificationEmail,
    refreshVerificationStatus,
    signOutUser,
    createItem,
    editItem,
    updateItemStatus,
    deleteItem,
    submitClaim,
    decideClaim,
    withdrawClaim,
    showToast,
    dismissToast,
  };
}
