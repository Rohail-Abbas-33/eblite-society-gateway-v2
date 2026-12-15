import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  deleteUser,
  onAuthStateChanged,
  reauthenticateWithPopup,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  generatePassCode,
  isValidCnic,
  localVault,
  parseSessionFromRollNumber,
} from '../lib/localStore';
import {
  DEFAULT_CAMPUS_HELPLINE,
  DIRECTORY_SLOTS,
  OFFICIAL_PDF_EVENTS,
} from '../data/societyData';
import type {
  AdminRecord,
  AdminRole,
  AnonymousFeedback,
  BudgetAuditStatus,
  CnicVerification,
  Department,
  DirectoryAppointment,
  DirectorySlot,
  EventBannerRecord,
  EventCategory,
  EventRegistration,
  EventStatus,
  ExecutiveBudget,
  HelplineConfig,
  MemoryPost,
  SocietyEvent,
  SocietyNotification,
  SocietyPoll,
  StudyMaterial,
  UserProfile,
  UserRole,
} from '../types';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'error';
}

interface GatewayContextValue {
  user: User | null;
  authReady: boolean;
  authLoading: boolean;
  profile: UserProfile | null;
  cachedProfile: UserProfile | null;
  cnicVerification: CnicVerification | null;
  userRole: UserRole;
  isAdmin: boolean;
  isPresidentOrVP: boolean;
  isSupervisor: boolean;
  isCnicVerifiedExec: boolean;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;

  events: SocietyEvent[];
  eventBanners: Record<string, string>;
  eventCounts: Record<string, number>;
  executiveBudgets: Record<string, ExecutiveBudget>;
  helpline: HelplineConfig;
  myRegistrations: EventRegistration[];
  allRegistrations: EventRegistration[];
  polls: SocietyPoll[];
  votedPolls: Record<string, number>;
  memories: MemoryPost[];
  likedMemoryIds: string[];
  studyMaterials: StudyMaterial[];
  offlineNoteIds: string[];
  notifications: SocietyNotification[];
  unreadNotifCount: number;
  feedbackList: AnonymousFeedback[];
  adminRoster: AdminRecord[];
  directoryAppointments: Record<string, DirectoryAppointment>;
  registeredUsers: UserProfile[];

  saveStudentId: (input: {
    studentName: string;
    rollNumber: string;
    department: Department;
  }) => Promise<void>;
  submitCnicVerification: (input: {
    cnic: string;
    requestedRole: AdminRole;
  }) => Promise<void>;
  fetchUserCnicAdmin: (targetUid: string) => Promise<CnicVerification | null>;
  approveUserCnicAdmin: (targetUser: UserProfile) => Promise<void>;
  appointDirectorySlot: (slot: DirectorySlot, targetUser: UserProfile) => Promise<void>;
  vacateDirectorySlot: (slot: DirectorySlot) => Promise<void>;
  deleteAccountPermanently: () => Promise<boolean>;

  signDeclarationPledge: () => Promise<void>;

  registerForEvent: (event: SocietyEvent) => Promise<EventRegistration | null>;
  validateAndCheckInPass: (passCode: string) => Promise<{
    ok: boolean;
    message: string;
    registration?: EventRegistration;
  }>;

  saveEventAdmin: (eventInput: {
    id?: string;
    title: string;
    category: EventCategory;
    description: string;
    status: EventStatus;
    chiefGuest: string;
    venue: string;
    startTime: string;
    endTime: string;
    bannerUrl?: string;
    bannerBlobId?: string;
    uploadedBannerDataUrl?: string | null;
    clearUploadedBanner?: boolean;
  }) => Promise<void>;
  toggleEventStatusAdmin: (event: SocietyEvent, nextStatus: EventStatus) => Promise<void>;
  deleteEventAdmin: (eventId: string) => Promise<void>;

  saveExecutiveBudgetAdmin: (input: {
    eventId: string;
    eventTitle: string;
    allocatedAmount: number;
    actualExpenditure: number;
    breakdownNotes: string;
  }) => Promise<void>;
  submitSupervisorAuditAdmin: (input: {
    eventId: string;
    eventTitle: string;
    auditStatus: Extract<BudgetAuditStatus, 'approved' | 'revision_requested'>;
    supervisorComment: string;
  }) => Promise<void>;

  saveHelplineAdmin: (input: {
    campusSecurity: string;
    medicalCenter: string;
    departmentDesk: string;
    additionalHelplineLabel: string;
    additionalHelplineNumber: string;
  }) => Promise<void>;

  createPollAdmin: (input: {
    question: string;
    description: string;
    options: string[];
  }) => Promise<void>;
  togglePollStatusAdmin: (poll: SocietyPoll) => Promise<void>;
  voteOnPoll: (poll: SocietyPoll, optionIndex: number) => Promise<void>;

  createMemoryPost: (input: {
    eventId: string;
    eventTitle: string;
    caption: string;
    mediaType: 'photo' | 'video';
    mediaUrl: string;
    localBlobId: string;
  }) => Promise<void>;
  toggleLikeMemory: (memory: MemoryPost) => Promise<void>;

  uploadStudyMaterial: (input: {
    title: string;
    courseCode: string;
    department: 'EE' | 'BMET' | 'Common';
    semester: string;
    uploaderRole: string;
    summary: string;
    fileName: string;
    fileType: 'PDF' | 'Notes' | 'Slides' | 'Past Paper' | 'Lab Manual';
    fileSizeLabel: string;
    resourceUrl: string;
    localBlobId: string;
  }) => Promise<void>;
  recordMaterialDownload: (material: StudyMaterial) => Promise<void>;

  publishNotificationAdmin: (input: {
    title: string;
    body: string;
    category: 'Event Alert' | 'Announcement' | 'Poll' | 'Academic' | 'Urgent';
    eventId?: string;
  }) => Promise<void>;
  markAllNotificationsRead: () => void;

  submitAnonymousFeedback: (input: {
    category: 'Suggestion' | 'Academic' | 'Event Idea' | 'Facility' | 'Grievance';
    subject: string;
    message: string;
    department: 'EE' | 'BMET' | 'General';
  }) => Promise<void>;
  updateFeedbackAdmin: (
    feedbackId: string,
    status: 'new' | 'reviewed' | 'resolved',
    adminNote: string
  ) => Promise<void>;

  toast: ToastMessage | null;
  showToast: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

const GatewayContext = createContext<GatewayContextValue | null>(null);

export const GatewayProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);

  const [theme, setTheme] = useState<'dark' | 'light'>(() => localVault.getTheme());
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [cachedProfile, setCachedProfile] = useState<UserProfile | null>(() =>
    localVault.getAnyCachedProfile()
  );
  const [cnicVerification, setCnicVerification] = useState<CnicVerification | null>(null);
  const [userRole, setUserRole] = useState<UserRole>('Member');

  const [cloudEvents, setCloudEvents] = useState<Record<string, SocietyEvent>>({});
  const [eventBanners, setEventBanners] = useState<Record<string, string>>({});
  const [eventCounts, setEventCounts] = useState<Record<string, number>>(() =>
    localVault.getEventCounts()
  );
  const [executiveBudgets, setExecutiveBudgets] = useState<Record<string, ExecutiveBudget>>({});
  const [helpline, setHelpline] = useState<HelplineConfig>(DEFAULT_CAMPUS_HELPLINE);
  const [myRegistrations, setMyRegistrations] = useState<EventRegistration[]>(() => {
    const last = localVault.getLastUser();
    return last?.uid ? localVault.getRegistrations(last.uid) : [];
  });
  const [allRegistrations, setAllRegistrations] = useState<EventRegistration[]>([]);
  const [polls, setPolls] = useState<SocietyPoll[]>([]);
  const [votedPolls, setVotedPolls] = useState<Record<string, number>>({});
  const [memories, setMemories] = useState<MemoryPost[]>([]);
  const [likedMemoryIds, setLikedMemoryIds] = useState<string[]>([]);
  const [studyMaterials, setStudyMaterials] = useState<StudyMaterial[]>([]);
  const [offlineNoteIds, setOfflineNoteIds] = useState<string[]>(() =>
    localVault.getOfflineNoteIds()
  );
  const [notifications, setNotifications] = useState<SocietyNotification[]>([]);
  const [readNotifIds, setReadNotifIds] = useState<string[]>(() =>
    localVault.getReadNotificationIds()
  );
  const [feedbackList, setFeedbackList] = useState<AnonymousFeedback[]>([]);
  const [adminRoster, setAdminRoster] = useState<AdminRecord[]>([]);
  const [directoryAppointments, setDirectoryAppointments] = useState<
    Record<string, DirectoryAppointment>
  >({});
  const [registeredUsers, setRegisteredUsers] = useState<UserProfile[]>([]);

  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((text: string, tone: 'info' | 'success' | 'error' = 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3800);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localVault.setTheme(theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const isPresidentOrVP = userRole === 'President' || userRole === 'Vice President';
  const isSupervisor = userRole === 'Supervisor';
  const isAdmin = isPresidentOrVP || isSupervisor;
  const isCnicVerifiedExec =
    isPresidentOrVP &&
    Boolean(cnicVerification?.status === 'verified' || profile?.cnicVerified);

  // Auth Listener & Profile Hydration
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setProfile(null);
        setCnicVerification(null);
        setUserRole('Member');
        setExecutiveBudgets({});
        setEventBanners({});
        setAllRegistrations([]);
        setFeedbackList([]);
        setAdminRoster([]);
        setRegisteredUsers([]);
        setPolls([]);
        setMemories([]);
        setStudyMaterials([]);
        setNotifications([]);
        const cached = localVault.getAnyCachedProfile();
        setCachedProfile(cached);
        setMyRegistrations(cached?.uid ? localVault.getRegistrations(cached.uid) : []);
        setAuthReady(true);
        return;
      }

      localVault.saveLastUser({
        uid: firebaseUser.uid,
        email: firebaseUser.email ?? '',
        displayName: firebaseUser.displayName ?? 'EBLITE Student',
        photoURL: firebaseUser.photoURL ?? '',
      });

      const localProf = localVault.getProfile(firebaseUser.uid);
      if (localProf) {
        setProfile(localProf);
        setCachedProfile(localProf);
      }
      setMyRegistrations(localVault.getRegistrations(firebaseUser.uid));
      setVotedPolls(localVault.getVotedPolls(firebaseUser.uid));
      setLikedMemoryIds(localVault.getLikedMemories(firebaseUser.uid));

      // Resolve Executive Role
      let resolvedRole: UserRole = 'Member';
      if (
        firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() &&
        firebaseUser.emailVerified
      ) {
        resolvedRole = 'President';
      }
      try {
        const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
        if (adminSnap.exists()) {
          const rec = adminSnap.data() as AdminRecord;
          resolvedRole = rec.role;
        }
      } catch {
        // Non-admin or offline
      }
      setUserRole(resolvedRole);

      // Load private CNIC verification doc for current user
      let verifiedCnic = false;
      try {
        const verSnap = await getDoc(doc(db, 'users', firebaseUser.uid, 'private', 'verification'));
        if (verSnap.exists()) {
          const v = verSnap.data() as CnicVerification;
          setCnicVerification(v);
          verifiedCnic = v.status === 'verified';
        } else {
          setCnicVerification(null);
        }
      } catch {
        setCnicVerification(null);
      }

      // Hydrate or bootstrap cloud UserProfile (backfilling cnicVerified for legacy docs)
      const userRef = doc(db, 'users', firebaseUser.uid);
      try {
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          const raw = userSnap.data() as Partial<UserProfile>;
          const cloudProf: UserProfile = {
            uid: firebaseUser.uid,
            displayName: raw.displayName ?? firebaseUser.displayName ?? 'EBLITE Student',
            email: raw.email ?? firebaseUser.email ?? '',
            photoURL: raw.photoURL ?? firebaseUser.photoURL ?? '',
            studentName: raw.studentName ?? localProf?.studentName ?? '',
            rollNumber: raw.rollNumber ?? localProf?.rollNumber ?? '',
            department: raw.department ?? localProf?.department ?? '',
            sessionSpan: raw.sessionSpan ?? localProf?.sessionSpan ?? '',
            pledgeSigned: Boolean(raw.pledgeSigned ?? localProf?.pledgeSigned),
            pledgeSignedAt: raw.pledgeSignedAt ?? localProf?.pledgeSignedAt ?? '',
            cnicVerified: Boolean(raw.cnicVerified ?? verifiedCnic),
          };
          setProfile(cloudProf);
          setCachedProfile(cloudProf);
          localVault.saveProfile(firebaseUser.uid, cloudProf);
        } else {
          const initialProfile: UserProfile = {
            uid: firebaseUser.uid,
            displayName: (firebaseUser.displayName ?? 'EBLITE Student').slice(0, 120),
            email: (firebaseUser.email ?? '').slice(0, 200),
            photoURL: (firebaseUser.photoURL ?? '').slice(0, 500),
            studentName: localProf?.studentName ?? (firebaseUser.displayName ?? '').slice(0, 100),
            rollNumber: localProf?.rollNumber ?? '',
            department: localProf?.department ?? '',
            sessionSpan: localProf?.sessionSpan ?? '',
            pledgeSigned: localProf?.pledgeSigned ?? false,
            pledgeSignedAt: localProf?.pledgeSignedAt ?? '',
            cnicVerified: false,
          };
          await setDoc(userRef, {
            ...initialProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setProfile(initialProfile);
          setCachedProfile(initialProfile);
          localVault.saveProfile(firebaseUser.uid, initialProfile);
        }
      } catch (error) {
        if (localProf) {
          setProfile(localProf);
        } else {
          console.error('Profile sync warning:', error);
        }
      }

      setAuthReady(true);
    });

    return () => unsubscribe();
  }, []);

  // Real-time Firestore Subscriptions (Strictly gated on authReady && user)
  useEffect(() => {
    if (!authReady || !user) return;
    const uid = user.uid;

    const unsubEvents = onSnapshot(
      query(collection(db, 'events'), where('visibility', '==', 'public'), limit(60)),
      (snap) => {
        const mapped: Record<string, SocietyEvent> = {};
        snap.forEach((d) => {
          mapped[d.id] = { id: d.id, ...(d.data() as Omit<SocietyEvent, 'id'>) };
        });
        setCloudEvents(mapped);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'events')
    );

    const unsubCounts = onSnapshot(
      query(collection(db, 'eventCounts'), where('visibility', '==', 'public'), limit(80)),
      (snap) => {
        const counts: Record<string, number> = {};
        snap.forEach((d) => {
          const data = d.data() as { count?: number };
          counts[d.id] = typeof data.count === 'number' ? data.count : 0;
        });
        setEventCounts(counts);
        localVault.saveEventCounts(counts);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'eventCounts')
    );

    const unsubMyRegs = onSnapshot(
      query(collection(db, 'registrations'), where('userId', '==', uid), limit(50)),
      (snap) => {
        const list: EventRegistration[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<EventRegistration, 'id'>),
        }));
        setMyRegistrations(list);
        localVault.saveRegistrations(uid, list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'registrations')
    );

    const unsubDirectory = onSnapshot(
      query(collection(db, 'directoryAppointments'), where('visibility', '==', 'public'), limit(40)),
      (snap) => {
        const map: Record<string, DirectoryAppointment> = {};
        snap.forEach((d) => {
          map[d.id] = d.data() as DirectoryAppointment;
        });
        setDirectoryAppointments(map);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'directoryAppointments')
    );

    const unsubPolls = onSnapshot(
      query(
        collection(db, 'polls'),
        where('visibility', '==', 'public'),
        orderBy('createdAt', 'desc'),
        limit(30)
      ),
      (snap) => {
        setPolls(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SocietyPoll, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'polls')
    );

    const unsubMemories = onSnapshot(
      query(
        collection(db, 'memories'),
        where('visibility', '==', 'public'),
        orderBy('createdAt', 'desc'),
        limit(40)
      ),
      (snap) => {
        setMemories(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MemoryPost, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'memories')
    );

    const unsubMaterials = onSnapshot(
      query(
        collection(db, 'studyMaterials'),
        where('visibility', '==', 'public'),
        orderBy('createdAt', 'desc'),
        limit(50)
      ),
      (snap) => {
        setStudyMaterials(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudyMaterial, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'studyMaterials')
    );

    const unsubBanners = onSnapshot(
      query(collection(db, 'eventBanners'), where('visibility', '==', 'public'), limit(60)),
      (snap) => {
        const mapped: Record<string, string> = {};
        snap.forEach((d) => {
          const data = d.data() as Partial<EventBannerRecord>;
          if (data.imageData) mapped[d.id] = data.imageData;
        });
        setEventBanners(mapped);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'eventBanners')
    );

    const unsubHelpline = onSnapshot(
      query(collection(db, 'societyConfig'), where('visibility', '==', 'public'), limit(5)),
      (snap) => {
        const docMatch = snap.docs.find((d) => d.id === 'helpline');
        if (docMatch) {
          const raw = docMatch.data() as Partial<HelplineConfig>;
          setHelpline({
            campusSecurity: raw.campusSecurity || DEFAULT_CAMPUS_HELPLINE.campusSecurity,
            medicalCenter: raw.medicalCenter || DEFAULT_CAMPUS_HELPLINE.medicalCenter,
            departmentDesk: raw.departmentDesk || DEFAULT_CAMPUS_HELPLINE.departmentDesk,
            additionalHelplineLabel: raw.additionalHelplineLabel || '',
            additionalHelplineNumber: raw.additionalHelplineNumber || '',
            visibility: 'public',
            updatedBy: raw.updatedBy,
            updatedByRole: raw.updatedByRole,
            updatedAt: raw.updatedAt,
          });
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'societyConfig')
    );

    const unsubNotifications = onSnapshot(
      query(
        collection(db, 'notifications'),
        where('visibility', '==', 'public'),
        orderBy('createdAt', 'desc'),
        limit(30)
      ),
      (snap) => {
        setNotifications(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<SocietyNotification, 'id'>),
          }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
    );

    return () => {
      unsubEvents();
      unsubBanners();
      unsubHelpline();
      unsubCounts();
      unsubMyRegs();
      unsubDirectory();
      unsubPolls();
      unsubMemories();
      unsubMaterials();
      unsubNotifications();
    };
  }, [authReady, user]);

  // Admin-Only Subscriptions (Strictly Restricted to President, VP & Supervisor ONLY)
  useEffect(() => {
    if (!authReady || !user || !isAdmin) {
      setExecutiveBudgets({});
      setAllRegistrations([]);
      setFeedbackList([]);
      setAdminRoster([]);
      return;
    }

    const unsubBudgets = onSnapshot(
      query(collection(db, 'executiveBudgets'), limit(100)),
      (snap) => {
        const mapped: Record<string, ExecutiveBudget> = {};
        snap.forEach((d) => {
          mapped[d.id] = d.data() as ExecutiveBudget;
        });
        setExecutiveBudgets(mapped);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'executiveBudgets')
    );

    const unsubAllRegs = onSnapshot(
      query(collection(db, 'registrations'), limit(200)),
      (snap) => {
        setAllRegistrations(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EventRegistration, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'registrations')
    );

    const unsubFeedback = onSnapshot(
      query(collection(db, 'feedback'), orderBy('createdAt', 'desc'), limit(60)),
      (snap) => {
        setFeedbackList(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AnonymousFeedback, 'id'>) }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'feedback')
    );

    const unsubAdmins = onSnapshot(
      query(collection(db, 'admins'), limit(30)),
      (snap) => {
        setAdminRoster(snap.docs.map((d) => d.data() as AdminRecord));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'admins')
    );

    return () => {
      unsubBudgets();
      unsubAllRegs();
      unsubFeedback();
      unsubAdmins();
    };
  }, [authReady, user, isAdmin]);

  // President & VP ONLY Subscription: Browse Real Registered Users for Directory Appointments
  useEffect(() => {
    if (!authReady || !user || !isPresidentOrVP) {
      setRegisteredUsers([]);
      return;
    }

    const unsubUsers = onSnapshot(
      query(collection(db, 'users'), limit(200)),
      (snap) => {
        const list: UserProfile[] = snap.docs.map((d) => {
          const data = d.data() as Partial<UserProfile>;
          return {
            uid: d.id,
            displayName: data.displayName ?? 'Registered Member',
            email: data.email ?? '',
            photoURL: data.photoURL ?? '',
            studentName: data.studentName ?? '',
            rollNumber: data.rollNumber ?? '',
            department: data.department ?? '',
            sessionSpan: data.sessionSpan ?? '',
            pledgeSigned: Boolean(data.pledgeSigned),
            pledgeSignedAt: data.pledgeSignedAt ?? '',
            cnicVerified: Boolean(data.cnicVerified),
          };
        });
        setRegisteredUsers(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'users')
    );

    return () => unsubUsers();
  }, [authReady, user, isPresidentOrVP]);

  // Merge Official PDF Events with Cloud Overrides & Newly Created Admin Events
  const events = useMemo(() => {
    const mergedMap = new Map<string, SocietyEvent>();
    for (const official of OFFICIAL_PDF_EVENTS) {
      const override = cloudEvents[official.id];
      mergedMap.set(
        official.id,
        override ? { ...official, ...override, isOfficialPdf: true } : official
      );
    }
    for (const [id, evt] of Object.entries(cloudEvents)) {
      if (!mergedMap.has(id)) {
        mergedMap.set(id, evt);
      }
    }
    return Array.from(mergedMap.values());
  }, [cloudEvents]);

  const unreadNotifCount = useMemo(() => {
    const readSet = new Set(readNotifIds);
    return notifications.filter((n) => !readSet.has(n.id)).length;
  }, [notifications, readNotifIds]);

  const signInWithGoogle = useCallback(async () => {
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in with Google. Your EBLITE Gateway profile is synced.', 'success');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in cancelled';
      if (!msg.includes('popup-closed-by-user')) {
        showToast('Could not complete Google Sign-In. Please allow popups and retry.', 'error');
      }
    } finally {
      setAuthLoading(false);
    }
  }, [showToast]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    showToast('Signed out. Your Digital ID and passes remain cached offline on this device.', 'info');
  }, [showToast]);

  const saveStudentId = useCallback(
    async (input: { studentName: string; rollNumber: string; department: Department }) => {
      const normalizedRoll = input.rollNumber.trim().toUpperCase();
      const parsed = parseSessionFromRollNumber(normalizedRoll);
      if (!parsed.isValid) {
        showToast('Enter a valid UAJK roll number (e.g., 24-EE-31 or 24-BMET-15).', 'error');
        return;
      }

      const cleanName = input.studentName.trim().slice(0, 100);
      if (cleanName.length < 2) {
        showToast('Please enter your full student name.', 'error');
        return;
      }

      const uid = user?.uid ?? cachedProfile?.uid ?? 'offline-local-student';
      const nextProfile: UserProfile = {
        uid,
        displayName: (user?.displayName ?? cleanName).slice(0, 120),
        email: (user?.email ?? cachedProfile?.email ?? 'student@ajku.edu.pk').slice(0, 200),
        photoURL: (user?.photoURL ?? cachedProfile?.photoURL ?? '').slice(0, 500),
        studentName: cleanName,
        rollNumber: normalizedRoll,
        department: input.department,
        sessionSpan: parsed.sessionSpan,
        pledgeSigned: profile?.pledgeSigned ?? cachedProfile?.pledgeSigned ?? false,
        pledgeSignedAt: profile?.pledgeSignedAt ?? cachedProfile?.pledgeSignedAt ?? '',
        cnicVerified: profile?.cnicVerified ?? cachedProfile?.cnicVerified ?? false,
      };

      localVault.saveProfile(uid, nextProfile);
      setProfile(nextProfile);
      setCachedProfile(nextProfile);

      if (user) {
        const userRef = doc(db, 'users', user.uid);
        try {
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            const existingData = snap.data() as Partial<UserProfile>;
            if (typeof existingData.cnicVerified !== 'boolean') {
              await setDoc(userRef, {
                ...nextProfile,
                cnicVerified: false,
                createdAt: existingData.createdAt ?? serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            } else {
              await updateDoc(userRef, {
                studentName: nextProfile.studentName,
                rollNumber: nextProfile.rollNumber,
                department: nextProfile.department,
                sessionSpan: nextProfile.sessionSpan,
                updatedAt: serverTimestamp(),
              });
            }
          } else {
            await setDoc(userRef, {
              ...nextProfile,
              cnicVerified: false,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
        }
      }

      showToast(`3D Digital Student ID verified for Session ${parsed.sessionSpan}.`, 'success');
    },
    [user, profile, cachedProfile, showToast]
  );

  // Self-Service Executive CNIC Verification (President, Vice President, or Supervisor / Teacher)
  const submitCnicVerification = useCallback(
    async (input: { cnic: string; requestedRole: AdminRole }) => {
      if (!user) {
        showToast('Sign in with Google first to complete executive CNIC verification.', 'error');
        return;
      }
      const cleanCnic = input.cnic.trim();
      if (!isValidCnic(cleanCnic)) {
        showToast('Enter a valid 13-digit CNIC (format: XXXXX-XXXXXXX-X).', 'error');
        return;
      }

      const nowStr = new Date().toISOString().slice(0, 19).replace('T', ' ');
      const verRef = doc(db, 'users', user.uid, 'private', 'verification');
      const userRef = doc(db, 'users', user.uid);
      const adminRef = doc(db, 'admins', user.uid);

      try {
        const [existingVer, existingAdmin] = await Promise.all([
          getDoc(verRef),
          getDoc(adminRef),
        ]);
        const batch = writeBatch(db);

        if (existingVer.exists()) {
          batch.update(verRef, {
            cnic: cleanCnic,
            requestedRole: input.requestedRole,
            status: 'verified',
            verifiedAt: nowStr,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(verRef, {
            uid: user.uid,
            cnic: cleanCnic,
            requestedRole: input.requestedRole,
            status: 'verified',
            verifiedAt: nowStr,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        batch.update(userRef, {
          cnicVerified: true,
          updatedAt: serverTimestamp(),
        });

        const cleanDisplayName = (
          profile?.studentName ||
          user.displayName ||
          input.requestedRole
        ).slice(0, 100);
        const cleanEmail = (user.email || '').slice(0, 200);

        if (existingAdmin.exists()) {
          batch.update(adminRef, {
            name: cleanDisplayName,
            email: cleanEmail,
            role: input.requestedRole,
            assignedBy: user.uid,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(adminRef, {
            uid: user.uid,
            name: cleanDisplayName,
            email: cleanEmail,
            role: input.requestedRole,
            assignedBy: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        await batch.commit();

        const nextVer: CnicVerification = {
          uid: user.uid,
          cnic: cleanCnic,
          requestedRole: input.requestedRole,
          status: 'verified',
          verifiedAt: nowStr,
        };
        setCnicVerification(nextVer);
        setUserRole(input.requestedRole);

        if (profile) {
          const updatedProf = { ...profile, cnicVerified: true };
          setProfile(updatedProf);
          setCachedProfile(updatedProf);
          localVault.saveProfile(user.uid, updatedProf);
        }

        showToast(
          `${input.requestedRole} role verified and activated privately. Executive tools are now unlocked.`,
          'success'
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/private/verification`);
      }
    },
    [user, profile, showToast]
  );

  const fetchUserCnicAdmin = useCallback(
    async (targetUid: string): Promise<CnicVerification | null> => {
      if (!user || !isPresidentOrVP) return null;
      try {
        const snap = await getDoc(doc(db, 'users', targetUid, 'private', 'verification'));
        return snap.exists() ? (snap.data() as CnicVerification) : null;
      } catch {
        return null;
      }
    },
    [user, isPresidentOrVP]
  );

  const approveUserCnicAdmin = useCallback(
    async (targetUser: UserProfile) => {
      if (!user || !isPresidentOrVP) return;
      const nowStr = new Date().toISOString().slice(0, 19).replace('T', ' ');
      const verRef = doc(db, 'users', targetUser.uid, 'private', 'verification');
      const userRef = doc(db, 'users', targetUser.uid);
      try {
        const verSnap = await getDoc(verRef);
        if (!verSnap.exists()) {
          showToast('This member has not submitted a CNIC yet.', 'error');
          return;
        }
        const batch = writeBatch(db);
        batch.update(verRef, {
          status: 'verified',
          verifiedAt: nowStr,
          updatedAt: serverTimestamp(),
        });
        batch.update(userRef, {
          cnicVerified: true,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        showToast(`Verified CNIC for ${targetUser.studentName || targetUser.displayName}.`, 'success');
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `users/${targetUser.uid}/private/verification`
        );
      }
    },
    [user, isPresidentOrVP, showToast]
  );

  const appointDirectorySlot = useCallback(
    async (slot: DirectorySlot, targetUser: UserProfile) => {
      if (!user || !isCnicVerifiedExec) {
        showToast(
          'Only CNIC-verified President and Vice President accounts can appoint Society Directory roles.',
          'error'
        );
        return;
      }

      const displayName = (targetUser.studentName || targetUser.displayName || 'EBLITE Member').slice(
        0,
        100
      );
      const slotRef = doc(db, 'directoryAppointments', slot.slotId);
      const existingSnap = await getDoc(slotRef);

      try {
        const batch = writeBatch(db);

        const apptData = {
          slotId: slot.slotId,
          roleTitle: slot.roleTitle.slice(0, 100),
          group: slot.group,
          userId: targetUser.uid,
          studentName: displayName,
          rollNumber: (targetUser.rollNumber || '').slice(0, 32),
          department: (targetUser.department || '') as 'EE' | 'BMET' | 'Faculty' | '',
          sessionSpan: (targetUser.sessionSpan || '').slice(0, 40),
          contactEmail: slot.group === 'Executive' ? (targetUser.email || '').slice(0, 200) : '',
          appointedBy: user.uid,
          visibility: 'public' as const,
          updatedAt: serverTimestamp(),
        };

        if (existingSnap.exists()) {
          batch.update(slotRef, apptData);
        } else {
          batch.set(slotRef, {
            ...apptData,
            createdAt: serverTimestamp(),
          });
        }

        // Automatically sync Executive Admin RBAC for President, Vice President, and Supervisor slots
        if (slot.executiveAdminRole) {
          const adminRef = doc(db, 'admins', targetUser.uid);
          const adminSnap = await getDoc(adminRef);
          if (adminSnap.exists()) {
            batch.update(adminRef, {
              name: displayName,
              email: (targetUser.email || '').slice(0, 200),
              role: slot.executiveAdminRole,
              assignedBy: user.uid,
              updatedAt: serverTimestamp(),
            });
          } else {
            batch.set(adminRef, {
              uid: targetUser.uid,
              name: displayName,
              email: (targetUser.email || '').slice(0, 200),
              role: slot.executiveAdminRole,
              assignedBy: user.uid,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        }

        await batch.commit();
        showToast(`Appointed ${displayName} as ${slot.roleTitle}.`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `directoryAppointments/${slot.slotId}`);
      }
    },
    [user, isCnicVerifiedExec, showToast]
  );

  const vacateDirectorySlot = useCallback(
    async (slot: DirectorySlot) => {
      if (!user || !isCnicVerifiedExec) {
        showToast(
          'Only CNIC-verified President and Vice President accounts can modify appointments.',
          'error'
        );
        return;
      }

      const existingAppt = directoryAppointments[slot.slotId];
      if (!existingAppt) return;

      try {
        const batch = writeBatch(db);
        batch.delete(doc(db, 'directoryAppointments', slot.slotId));

        if (slot.executiveAdminRole && existingAppt.userId !== user.uid) {
          const adminRef = doc(db, 'admins', existingAppt.userId);
          const adminSnap = await getDoc(adminRef);
          if (adminSnap.exists()) {
            batch.delete(adminRef);
          }
        }

        await batch.commit();
        showToast(`Vacated ${slot.roleTitle} position.`, 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `directoryAppointments/${slot.slotId}`);
      }
    },
    [user, isCnicVerifiedExec, directoryAppointments, showToast]
  );

  // Permanent Account Deletion (Firestore records + registrations + counters + localStorage + Firebase Auth)
  const deleteAccountPermanently = useCallback(async (): Promise<boolean> => {
    if (!user) return false;
    const uid = user.uid;

    try {
      // 1. Delete user's event registrations and atomically decrement public event counters
      const regsSnap = await getDocs(
        query(collection(db, 'registrations'), where('userId', '==', uid), limit(100))
      );

      for (const regDoc of regsSnap.docs) {
        const reg = regDoc.data() as EventRegistration;
        const counterRef = doc(db, 'eventCounts', reg.eventId);
        const counterSnap = await getDoc(counterRef);
        const batch = writeBatch(db);
        batch.delete(regDoc.ref);
        if (counterSnap.exists()) {
          const cur = (counterSnap.data() as { count?: number }).count ?? 0;
          if (cur > 0) {
            batch.update(counterRef, {
              count: cur - 1,
              updatedAt: serverTimestamp(),
            });
          }
        }
        await batch.commit();
      }

      // 2. Vacate any Society Directory appointments held by this user
      for (const slot of DIRECTORY_SLOTS) {
        const appt = directoryAppointments[slot.slotId];
        if (appt && appt.userId === uid) {
          try {
            await deleteDoc(doc(db, 'directoryAppointments', slot.slotId));
          } catch {
            // Ignore if already removed
          }
        }
      }

      // 3. Delete private CNIC verification doc if present
      try {
        await deleteDoc(doc(db, 'users', uid, 'private', 'verification'));
      } catch {
        // Ignore if not present
      }

      // 4. Delete admin role record if present
      try {
        const adminSnap = await getDoc(doc(db, 'admins', uid));
        if (adminSnap.exists()) {
          await deleteDoc(doc(db, 'admins', uid));
        }
      } catch {
        // Ignore if not present
      }

      // 5. Delete primary user profile document
      try {
        await deleteDoc(doc(db, 'users', uid));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
      }

      // 6. Permanently purge all localStorage session & ID caches
      localVault.purgeUser(uid);
      setProfile(null);
      setCachedProfile(null);
      setCnicVerification(null);
      setMyRegistrations([]);
      setVotedPolls({});
      setLikedMemoryIds([]);

      // 7. Delete Firebase Auth account cleanly (with reauth if required)
      try {
        await deleteUser(user);
      } catch (authErr) {
        const code = (authErr as { code?: string })?.code ?? '';
        if (code === 'auth/requires-recent-login') {
          try {
            const cred = await reauthenticateWithPopup(user, googleProvider);
            await deleteUser(cred.user);
          } catch {
            await signOut(auth);
          }
        } else {
          await signOut(auth);
        }
      }

      showToast(
        'Your account, 3D Digital ID, registrations, and local data have been permanently deleted.',
        'info'
      );
      return true;
    } catch (err) {
      showToast('Could not complete permanent account deletion. Please try again.', 'error');
      console.error('Permanent deletion error:', err);
      return false;
    }
  }, [user, directoryAppointments, showToast]);

  const signDeclarationPledge = useCallback(async () => {
    const signedAt = new Date().toISOString().slice(0, 19).replace('T', ' ');
    const base = profile ?? cachedProfile;
    const uid = user?.uid ?? base?.uid ?? 'offline-local-student';

    const updated: UserProfile = {
      uid,
      displayName: base?.displayName ?? user?.displayName ?? 'EBLITE Student',
      email: base?.email ?? user?.email ?? 'student@ajku.edu.pk',
      photoURL: base?.photoURL ?? user?.photoURL ?? '',
      studentName: base?.studentName ?? user?.displayName ?? '',
      rollNumber: base?.rollNumber ?? '',
      department: base?.department ?? '',
      sessionSpan: base?.sessionSpan ?? '',
      pledgeSigned: true,
      pledgeSignedAt: signedAt,
      cnicVerified: base?.cnicVerified ?? false,
    };

    localVault.saveProfile(uid, updated);
    setProfile(updated);
    setCachedProfile(updated);

    if (user) {
      const userRef = doc(db, 'users', user.uid);
      try {
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          await updateDoc(userRef, {
            pledgeSigned: true,
            pledgeSignedAt: signedAt,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(userRef, {
            ...updated,
            cnicVerified: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
      }
    }

    showToast('EBLITE Code of Conduct Student Pledge recorded.', 'success');
  }, [user, profile, cachedProfile, showToast]);

  const registerForEvent = useCallback(
    async (event: SocietyEvent): Promise<EventRegistration | null> => {
      if (!user) {
        showToast('Please tap Continue with Google to claim your official VIP QR Pass.', 'error');
        return null;
      }
      const activeProf = profile ?? cachedProfile;
      if (!activeProf?.rollNumber || !activeProf.department || !activeProf.studentName) {
        showToast('Generate your 3D Digital Student ID first before registering.', 'error');
        return null;
      }

      const existingReg = myRegistrations.find((r) => r.eventId === event.id);
      if (existingReg) {
        return existingReg;
      }

      const regId = `${event.id}_${user.uid}`;
      const regRef = doc(db, 'registrations', regId);
      const cleanStudentName = activeProf.studentName.trim().slice(0, 100);
      const cleanRoll = activeProf.rollNumber.trim().toUpperCase().slice(0, 32);
      if (cleanStudentName.length < 2 || !/^\d{2}-(EE|BMET)-\d{1,4}$/.test(cleanRoll)) {
        showToast('Verify your full name and roll number in Digital ID before registering.', 'error');
        return null;
      }

      const passCode = generatePassCode(event.id, cleanRoll);
      const regPayload = {
        eventId: event.id,
        eventTitle: event.title.trim().slice(0, 140),
        userId: user.uid,
        studentName: cleanStudentName,
        rollNumber: cleanRoll,
        department: activeProf.department,
        sessionSpan: activeProf.sessionSpan.trim().slice(0, 40),
        passCode,
        checkedIn: false,
        checkedInBy: '',
        checkedInAt: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      try {
        const existingSnap = await getDoc(regRef);
        if (existingSnap.exists()) {
          const existingRecord: EventRegistration = {
            id: existingSnap.id,
            ...(existingSnap.data() as Omit<EventRegistration, 'id'>),
          };
          showToast(`You already hold a VIP QR Pass for ${event.title}.`, 'info');
          return existingRecord;
        }

        const counterRef = doc(db, 'eventCounts', event.id);
        const counterSnap = await getDoc(counterRef);
        const batch = writeBatch(db);
        batch.set(regRef, regPayload);

        if (counterSnap.exists()) {
          const curCount = (counterSnap.data() as { count?: number }).count ?? 0;
          batch.update(counterRef, {
            count: curCount + 1,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(counterRef, {
            eventId: event.id,
            count: 1,
            visibility: 'public',
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();

        const created: EventRegistration = {
          id: regId,
          ...regPayload,
        };
        showToast(`VIP QR Pass issued for ${event.title}.`, 'success');
        return created;
      } catch (err) {
        showToast('Could not complete event registration. Please try again.', 'error');
        handleFirestoreError(err, OperationType.CREATE, `registrations/${regId}`);
      }
    },
    [user, profile, cachedProfile, myRegistrations, showToast]
  );

  const validateAndCheckInPass = useCallback(
    async (passCodeInput: string) => {
      if (!user || !isAdmin) {
        return {
          ok: false,
          message: 'Restricted: Only President, Vice President, and Supervisor may validate passes.',
        };
      }
      const code = passCodeInput.trim().toUpperCase();
      if (!code) {
        return { ok: false, message: 'Enter or scan a valid EBLITE QR pass code.' };
      }

      try {
        const q = query(collection(db, 'registrations'), where('passCode', '==', code), limit(1));
        const snap = await getDocs(q);
        if (snap.empty) {
          return { ok: false, message: `No valid registration found for pass code ${code}.` };
        }
        const regDoc = snap.docs[0];
        const reg = { id: regDoc.id, ...(regDoc.data() as Omit<EventRegistration, 'id'>) };

        if (reg.checkedIn) {
          return {
            ok: true,
            message: `Already checked in at ${reg.checkedInAt} by ${reg.checkedInBy}.`,
            registration: reg,
          };
        }

        const nowLabel = new Date()
          .toLocaleString('en-PK', {
            dateStyle: 'medium',
            timeStyle: 'short',
          })
          .slice(0, 40);
        const checkerLabel = `${userRole} (${user.displayName ?? user.email ?? 'Admin'})`.slice(
          0,
          128
        );

        await updateDoc(doc(db, 'registrations', regDoc.id), {
          checkedIn: true,
          checkedInBy: checkerLabel,
          checkedInAt: nowLabel,
          updatedAt: serverTimestamp(),
        });

        const updatedReg: EventRegistration = {
          ...reg,
          checkedIn: true,
          checkedInBy: checkerLabel,
          checkedInAt: nowLabel,
        };
        showToast(`Attendance verified: ${reg.studentName} (${reg.rollNumber})`, 'success');
        return {
          ok: true,
          message: `Verified & Checked In — ${reg.studentName} (${reg.rollNumber})`,
          registration: updatedReg,
        };
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, 'registrations');
      }
    },
    [user, isAdmin, userRole, showToast]
  );

  const saveEventAdmin = useCallback(
    async (input: {
      id?: string;
      title: string;
      category: EventCategory;
      description: string;
      status: EventStatus;
      chiefGuest: string;
      venue: string;
      startTime: string;
      endTime: string;
      bannerUrl?: string;
      bannerBlobId?: string;
      uploadedBannerDataUrl?: string | null;
      clearUploadedBanner?: boolean;
    }) => {
      if (!user || !isAdmin) {
        showToast('Only President, Vice President, and Supervisor can manage events.', 'error');
        return;
      }
      const cleanTitle = input.title.trim().slice(0, 140);
      if (cleanTitle.length < 2) {
        showToast('Event title must be at least 2 characters.', 'error');
        return;
      }

      const eventId =
        input.id && /^[a-zA-Z0-9_-]+$/.test(input.id)
          ? input.id
          : `evt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const ref = doc(db, 'events', eventId);
      const bannerRef = doc(db, 'eventBanners', eventId);

      const cleanBannerUrl = (input.bannerUrl ?? '').trim().slice(0, 2000);
      const nextBannerBlobId = input.uploadedBannerDataUrl
        ? eventId
        : input.clearUploadedBanner
          ? ''
          : (input.bannerBlobId ?? '').slice(0, 128);

      const commonFields = {
        title: cleanTitle,
        category: input.category,
        description: input.description.trim().slice(0, 1200),
        status: input.status,
        chiefGuest: input.chiefGuest.trim().slice(0, 140),
        venue: input.venue.trim().slice(0, 160),
        startTime: input.startTime.trim().slice(0, 40),
        endTime: input.endTime.trim().slice(0, 40),
        bannerUrl: cleanBannerUrl,
        bannerBlobId: nextBannerBlobId,
      };

      try {
        const [snap, bannerSnap] = await Promise.all([
          getDoc(ref),
          input.clearUploadedBanner ? getDoc(bannerRef) : Promise.resolve(null),
        ]);
        const batch = writeBatch(db);

        if (snap.exists()) {
          const prev = snap.data() as Record<string, unknown>;
          if (typeof prev.createdBy === 'string' && prev.createdAt) {
            const updatePayload: Record<string, unknown> = {
              ...commonFields,
              updatedAt: serverTimestamp(),
            };
            if ('budgetAllocated' in prev) {
              updatePayload.budgetAllocated = deleteField();
            }
            if ('actualExpenditure' in prev) {
              updatePayload.actualExpenditure = deleteField();
            }
            batch.update(ref, updatePayload);
          } else {
            batch.set(ref, {
              ...commonFields,
              visibility: 'public',
              createdBy: typeof prev.createdBy === 'string' ? prev.createdBy : user.uid,
              createdAt: prev.createdAt ?? serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } else {
          batch.set(ref, {
            ...commonFields,
            visibility: 'public',
            createdBy: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        if (input.uploadedBannerDataUrl) {
          batch.set(bannerRef, {
            eventId,
            imageData: input.uploadedBannerDataUrl,
            updatedBy: user.uid,
            visibility: 'public',
            updatedAt: serverTimestamp(),
          });
        } else if (input.clearUploadedBanner && bannerSnap?.exists()) {
          batch.delete(bannerRef);
        }

        await batch.commit();
        showToast(`Event "${cleanTitle}" saved and synced live.`, 'success');
      } catch (err) {
        showToast('Could not save event changes. Please verify permissions and retry.', 'error');
        handleFirestoreError(err, OperationType.WRITE, `events/${eventId}`);
      }
    },
    [user, isAdmin, showToast]
  );

  const toggleEventStatusAdmin = useCallback(
    async (event: SocietyEvent, nextStatus: EventStatus) => {
      await saveEventAdmin({
        id: event.id,
        title: event.title,
        category: event.category,
        description: event.description,
        status: nextStatus,
        chiefGuest: event.chiefGuest,
        venue: event.venue,
        startTime: event.startTime,
        endTime: event.endTime,
        bannerUrl: event.bannerUrl ?? '',
        bannerBlobId: event.bannerBlobId ?? '',
      });
    },
    [saveEventAdmin]
  );

  const deleteEventAdmin = useCallback(
    async (eventId: string) => {
      if (!user || !isAdmin) return;
      try {
        await deleteDoc(doc(db, 'events', eventId));
        try {
          await deleteDoc(doc(db, 'eventBanners', eventId));
        } catch {
          // Ignore if no banner exists
        }
        showToast('Event removed from cloud schedule.', 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `events/${eventId}`);
      }
    },
    [user, isAdmin, showToast]
  );

  // Strictly Isolated Executive Budget Ledger (President & Vice President manage financial figures)
  const saveExecutiveBudgetAdmin = useCallback(
    async (input: {
      eventId: string;
      eventTitle: string;
      allocatedAmount: number;
      actualExpenditure: number;
      breakdownNotes: string;
    }) => {
      if (!user || !isPresidentOrVP) {
        showToast('Only the President or Vice President can manage event financial ledgers.', 'error');
        return;
      }
      const ref = doc(db, 'executiveBudgets', input.eventId);
      try {
        const snap = await getDoc(ref);
        const allocated = Math.max(0, Number(input.allocatedAmount) || 0);
        const spent = Math.max(0, Number(input.actualExpenditure) || 0);
        const notes = input.breakdownNotes.trim().slice(0, 1500);
        const title = input.eventTitle.trim().slice(0, 140);

        if (snap.exists()) {
          await updateDoc(ref, {
            eventTitle: title,
            allocatedAmount: allocated,
            actualExpenditure: spent,
            breakdownNotes: notes,
            auditStatus: 'pending_review',
            updatedBy: user.uid,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            eventId: input.eventId,
            eventTitle: title,
            allocatedAmount: allocated,
            actualExpenditure: spent,
            breakdownNotes: notes,
            auditStatus: 'pending_review',
            supervisorComment: '',
            auditedBy: '',
            auditedByName: '',
            auditedAt: '',
            updatedBy: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        showToast(`Financial ledger updated for "${title}" and queued for Supervisor Audit.`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `executiveBudgets/${input.eventId}`);
      }
    },
    [user, isPresidentOrVP, showToast]
  );

  // Interactive Supervisor Audit & Approval Portal (Faculty Supervisor ONLY)
  const submitSupervisorAuditAdmin = useCallback(
    async (input: {
      eventId: string;
      eventTitle: string;
      auditStatus: Extract<BudgetAuditStatus, 'approved' | 'revision_requested'>;
      supervisorComment: string;
    }) => {
      if (!user || !isSupervisor) {
        showToast('Only the verified Faculty Supervisor can issue official budget audit approvals.', 'error');
        return;
      }
      const ref = doc(db, 'executiveBudgets', input.eventId);
      const auditedAt = new Date().toISOString().slice(0, 19).replace('T', ' ');
      const auditorName = (profile?.studentName || user.displayName || 'Faculty Supervisor').slice(0, 100);
      const comment = input.supervisorComment.trim().slice(0, 1000);

      try {
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await updateDoc(ref, {
            auditStatus: input.auditStatus,
            supervisorComment: comment,
            auditedBy: user.uid,
            auditedByName: auditorName,
            auditedAt,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            eventId: input.eventId,
            eventTitle: input.eventTitle.trim().slice(0, 140),
            allocatedAmount: 0,
            actualExpenditure: 0,
            breakdownNotes: '',
            auditStatus: input.auditStatus,
            supervisorComment: comment,
            auditedBy: user.uid,
            auditedByName: auditorName,
            auditedAt,
            updatedBy: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        showToast(
          input.auditStatus === 'approved'
            ? `Budget officially approved for "${input.eventTitle}".`
            : `Revision requested with Supervisor remarks for "${input.eventTitle}".`,
          'success'
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `executiveBudgets/${input.eventId}`);
      }
    },
    [user, isSupervisor, profile, showToast]
  );

  // Editable Emergency Campus Helpline (President, Vice President & Supervisor ONLY)
  const saveHelplineAdmin = useCallback(
    async (input: {
      campusSecurity: string;
      medicalCenter: string;
      departmentDesk: string;
      additionalHelplineLabel: string;
      additionalHelplineNumber: string;
    }) => {
      if (!user || !isAdmin) {
        showToast('Only President, Vice President, and Supervisor can edit the Campus Helpline.', 'error');
        return;
      }
      const ref = doc(db, 'societyConfig', 'helpline');
      const payload = {
        campusSecurity: input.campusSecurity.trim().slice(0, 40),
        medicalCenter: input.medicalCenter.trim().slice(0, 40),
        departmentDesk: input.departmentDesk.trim().slice(0, 140),
        additionalHelplineLabel: input.additionalHelplineLabel.trim().slice(0, 80),
        additionalHelplineNumber: input.additionalHelplineNumber.trim().slice(0, 40),
        visibility: 'public' as const,
        updatedBy: user.uid,
        updatedByRole: userRole as AdminRole,
        updatedAt: serverTimestamp(),
      };
      try {
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await updateDoc(ref, {
            campusSecurity: payload.campusSecurity,
            medicalCenter: payload.medicalCenter,
            departmentDesk: payload.departmentDesk,
            additionalHelplineLabel: payload.additionalHelplineLabel,
            additionalHelplineNumber: payload.additionalHelplineNumber,
            updatedBy: payload.updatedBy,
            updatedByRole: payload.updatedByRole,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, payload);
        }
        showToast('UAJK Emergency Campus Helpline updated live for all members.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'societyConfig/helpline');
      }
    },
    [user, isAdmin, userRole, showToast]
  );

  const createPollAdmin = useCallback(
    async (input: { question: string; description: string; options: string[] }) => {
      if (!user || !isAdmin) {
        showToast('Only President, Vice President, and Supervisor can publish polls.', 'error');
        return;
      }
      const cleanOpts = input.options
        .map((o) => o.trim().slice(0, 100))
        .filter((o) => o.length > 0)
        .slice(0, 6);
      if (cleanOpts.length < 2) {
        showToast('Provide at least 2 poll options.', 'error');
        return;
      }

      const pollId = `poll-${Date.now().toString(36)}`;
      try {
        await setDoc(doc(db, 'polls', pollId), {
          question: input.question.trim().slice(0, 240),
          description: input.description.trim().slice(0, 500),
          options: cleanOpts,
          voteCounts: cleanOpts.map(() => 0),
          totalVotes: 0,
          status: 'open',
          visibility: 'public',
          createdBy: user.uid,
          createdByName: (profile?.studentName || user.displayName || 'Executive Admin').slice(
            0,
            100
          ),
          createdByRole: userRole as AdminRole,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast('Live society poll published.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `polls/${pollId}`);
      }
    },
    [user, isAdmin, profile, userRole, showToast]
  );

  const togglePollStatusAdmin = useCallback(
    async (poll: SocietyPoll) => {
      if (!user || !isAdmin) return;
      const nextStatus = poll.status === 'open' ? 'closed' : 'open';
      try {
        await updateDoc(doc(db, 'polls', poll.id), {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
        showToast(`Poll marked as ${nextStatus}.`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `polls/${poll.id}`);
      }
    },
    [user, isAdmin, showToast]
  );

  const voteOnPoll = useCallback(
    async (poll: SocietyPoll, optionIndex: number) => {
      if (!user) {
        showToast('Sign in with Google to cast your verified vote.', 'error');
        return;
      }
      if (poll.status !== 'open') {
        showToast('This poll is closed for voting.', 'error');
        return;
      }
      if (votedPolls[poll.id] !== undefined) {
        showToast('You have already voted in this poll.', 'info');
        return;
      }

      const pollRef = doc(db, 'polls', poll.id);
      try {
        const snap = await getDoc(pollRef);
        if (!snap.exists()) return;

        const livePoll = snap.data() as SocietyPoll;
        const nextCounts = [...livePoll.voteCounts];
        nextCounts[optionIndex] = (nextCounts[optionIndex] ?? 0) + 1;

        const batch = writeBatch(db);
        batch.set(doc(db, 'polls', poll.id, 'votes', user.uid), {
          pollId: poll.id,
          userId: user.uid,
          optionIndex,
          createdAt: serverTimestamp(),
        });
        batch.update(pollRef, {
          voteCounts: nextCounts,
          totalVotes: (livePoll.totalVotes ?? 0) + 1,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();

        localVault.saveVotedPoll(user.uid, poll.id, optionIndex);
        setVotedPolls((prev) => ({ ...prev, [poll.id]: optionIndex }));
        showToast('Your vote has been tallied live.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `polls/${poll.id}/votes/${user.uid}`);
      }
    },
    [user, votedPolls, showToast]
  );

  const createMemoryPost = useCallback(
    async (input: {
      eventId: string;
      eventTitle: string;
      caption: string;
      mediaType: 'photo' | 'video';
      mediaUrl: string;
      localBlobId: string;
    }) => {
      if (!user) {
        showToast('Sign in with Google to share event memories.', 'error');
        return;
      }
      const memoryId = `mem-${Date.now().toString(36)}`;
      try {
        await setDoc(doc(db, 'memories', memoryId), {
          eventId: input.eventId.slice(0, 128),
          eventTitle: input.eventTitle.slice(0, 140),
          caption: input.caption.trim().slice(0, 400),
          mediaType: input.mediaType,
          mediaUrl: input.mediaUrl.trim().slice(0, 1000),
          localBlobId: input.localBlobId.slice(0, 128),
          authorId: user.uid,
          authorName: (profile?.studentName || user.displayName || 'EBLITE Member').slice(0, 100),
          authorRoll: (profile?.rollNumber || 'UAJK').slice(0, 32),
          likesCount: 0,
          visibility: 'public',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast('Memory published to the EBLITE Media Hub.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `memories/${memoryId}`);
      }
    },
    [user, profile, showToast]
  );

  const toggleLikeMemory = useCallback(
    async (memory: MemoryPost) => {
      if (!user) {
        showToast('Sign in with Google to like memories.', 'error');
        return;
      }
      const memRef = doc(db, 'memories', memory.id);

      try {
        const snap = await getDoc(memRef);
        if (!snap.exists()) return;

        const liveMem = snap.data() as MemoryPost;
        const likeRef = doc(db, 'memories', memory.id, 'likes', user.uid);
        const likeSnap = await getDoc(likeRef);
        const batch = writeBatch(db);

        if (likeSnap.exists()) {
          batch.delete(likeRef);
          batch.update(memRef, {
            likesCount: Math.max(0, (liveMem.likesCount ?? 1) - 1),
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
          const next = likedMemoryIds.filter((id) => id !== memory.id);
          setLikedMemoryIds(next);
          localVault.saveLikedMemories(user.uid, next);
        } else {
          batch.set(likeRef, {
            memoryId: memory.id,
            userId: user.uid,
            createdAt: serverTimestamp(),
          });
          batch.update(memRef, {
            likesCount: (liveMem.likesCount ?? 0) + 1,
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
          const next = Array.from(new Set([...likedMemoryIds, memory.id]));
          setLikedMemoryIds(next);
          localVault.saveLikedMemories(user.uid, next);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `memories/${memory.id}/likes/${user.uid}`);
      }
    },
    [user, likedMemoryIds, showToast]
  );

  const uploadStudyMaterial = useCallback(
    async (input: {
      title: string;
      courseCode: string;
      department: 'EE' | 'BMET' | 'Common';
      semester: string;
      uploaderRole: string;
      summary: string;
      fileName: string;
      fileType: 'PDF' | 'Notes' | 'Slides' | 'Past Paper' | 'Lab Manual';
      fileSizeLabel: string;
      resourceUrl: string;
      localBlobId: string;
    }) => {
      if (!user) {
        showToast('Sign in with Google to upload study resources.', 'error');
        return;
      }
      const matId = `mat-${Date.now().toString(36)}`;
      try {
        await setDoc(doc(db, 'studyMaterials', matId), {
          title: input.title.trim().slice(0, 160),
          courseCode: input.courseCode.trim().toUpperCase().slice(0, 32),
          department: input.department,
          semester: input.semester.trim().slice(0, 24),
          uploaderId: user.uid,
          uploaderName: (profile?.studentName || user.displayName || 'Member').slice(0, 100),
          uploaderRole: input.uploaderRole.trim().slice(0, 60),
          summary: input.summary.trim().slice(0, 1500),
          fileName: input.fileName.trim().slice(0, 160),
          fileType: input.fileType,
          fileSizeLabel: input.fileSizeLabel.trim().slice(0, 32),
          resourceUrl: input.resourceUrl.trim().slice(0, 1000),
          localBlobId: input.localBlobId.slice(0, 128),
          downloadsCount: 0,
          visibility: 'public',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast('Study resource published to the Academic Repository.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `studyMaterials/${matId}`);
      }
    },
    [user, profile, showToast]
  );

  const recordMaterialDownload = useCallback(
    async (material: StudyMaterial) => {
      localVault.markNoteOffline(material.id);
      setOfflineNoteIds(localVault.getOfflineNoteIds());

      if (!user) return;
      const ref = doc(db, 'studyMaterials', material.id);
      try {
        const snap = await getDoc(ref);
        if (snap.exists()) {
          const cur = (snap.data() as StudyMaterial).downloadsCount ?? 0;
          await updateDoc(ref, {
            downloadsCount: cur + 1,
            updatedAt: serverTimestamp(),
          });
        }
      } catch {
        // Non-blocking counter update
      }
    },
    [user]
  );

  const publishNotificationAdmin = useCallback(
    async (input: {
      title: string;
      body: string;
      category: 'Event Alert' | 'Announcement' | 'Poll' | 'Academic' | 'Urgent';
      eventId?: string;
    }) => {
      if (!user || !isAdmin) {
        showToast('Only Executive Admins can broadcast official alerts.', 'error');
        return;
      }
      const notifId = `notif-${Date.now().toString(36)}`;
      try {
        await setDoc(doc(db, 'notifications', notifId), {
          title: input.title.trim().slice(0, 140),
          body: input.body.trim().slice(0, 600),
          category: input.category,
          eventId: (input.eventId ?? '').slice(0, 128),
          createdBy: user.uid,
          createdByRole: userRole,
          visibility: 'public',
          createdAt: serverTimestamp(),
        });
        showToast('Announcement broadcasted to all members.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `notifications/${notifId}`);
      }
    },
    [user, isAdmin, userRole, showToast]
  );

  const markAllNotificationsRead = useCallback(() => {
    const ids = notifications.map((n) => n.id);
    localVault.markNotificationsRead(ids);
    setReadNotifIds(localVault.getReadNotificationIds());
  }, [notifications]);

  const submitAnonymousFeedback = useCallback(
    async (input: {
      category: 'Suggestion' | 'Academic' | 'Event Idea' | 'Facility' | 'Grievance';
      subject: string;
      message: string;
      department: 'EE' | 'BMET' | 'General';
    }) => {
      if (!user) {
        showToast('Sign in with Google to submit anonymous feedback.', 'error');
        return;
      }
      const fbId = `fb-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
      try {
        await setDoc(doc(db, 'feedback', fbId), {
          category: input.category,
          subject: input.subject.trim().slice(0, 140),
          message: input.message.trim().slice(0, 2000),
          department: input.department,
          status: 'new',
          adminNote: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast('Submitted anonymously. Zero identity metadata was stored.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `feedback/${fbId}`);
      }
    },
    [user, showToast]
  );

  const updateFeedbackAdmin = useCallback(
    async (feedbackId: string, status: 'new' | 'reviewed' | 'resolved', adminNote: string) => {
      if (!user || !isAdmin) return;
      try {
        await updateDoc(doc(db, 'feedback', feedbackId), {
          status,
          adminNote: adminNote.trim().slice(0, 600),
          updatedAt: serverTimestamp(),
        });
        showToast('Feedback status updated.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `feedback/${feedbackId}`);
      }
    },
    [user, isAdmin, showToast]
  );

  const value: GatewayContextValue = {
    user,
    authReady,
    authLoading,
    profile,
    cachedProfile,
    cnicVerification,
    userRole,
    isAdmin,
    isPresidentOrVP,
    isSupervisor,
    isCnicVerifiedExec,
    theme,
    toggleTheme,
    signInWithGoogle,
    signOutUser,
    events,
    eventBanners,
    eventCounts,
    executiveBudgets,
    helpline,
    myRegistrations,
    allRegistrations,
    polls,
    votedPolls,
    memories,
    likedMemoryIds,
    studyMaterials,
    offlineNoteIds,
    notifications,
    unreadNotifCount,
    feedbackList,
    adminRoster,
    directoryAppointments,
    registeredUsers,
    saveStudentId,
    submitCnicVerification,
    fetchUserCnicAdmin,
    approveUserCnicAdmin,
    appointDirectorySlot,
    vacateDirectorySlot,
    deleteAccountPermanently,
    signDeclarationPledge,
    registerForEvent,
    validateAndCheckInPass,
    saveEventAdmin,
    toggleEventStatusAdmin,
    deleteEventAdmin,
    saveExecutiveBudgetAdmin,
    submitSupervisorAuditAdmin,
    saveHelplineAdmin,
    createPollAdmin,
    togglePollStatusAdmin,
    voteOnPoll,
    createMemoryPost,
    toggleLikeMemory,
    uploadStudyMaterial,
    recordMaterialDownload,
    publishNotificationAdmin,
    markAllNotificationsRead,
    submitAnonymousFeedback,
    updateFeedbackAdmin,
    toast,
    showToast,
  };

  return <GatewayContext.Provider value={value}>{children}</GatewayContext.Provider>;
};

export function useGateway() {
  const ctx = useContext(GatewayContext);
  if (!ctx) throw new Error('useGateway must be used inside GatewayProvider');
  return ctx;
}
