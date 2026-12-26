import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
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
  clearOfflineMediaDb,
  generatePassCode,
  isValidCnic,
  localVault,
  maskCnic,
  parseSessionFromRollNumber,
} from '../lib/localStore';
import {
  DEFAULT_CAMPUS_HELPLINE,
  DIRECTORY_SLOTS,
  OFFICIAL_PDF_EVENTS,
} from '../data/societyData';
import { showDeviceNotification } from '../lib/notifications';
import { formatRequestedRole, toAdminRole } from '../lib/roleHelpers';
import type {
  AdminRecord,
  AdminRole,
  AnonymousFeedback,
  AuditLogEntry,
  BudgetAuditStatus,
  CnicVerification,
  Department,
  DirectoryAppointment,
  DirectoryGroup,
  DirectoryRoleRecord,
  DirectorySlot,
  EventBannerRecord,
  EventCategory,
  EventRegistration,
  EventStatus,
  ExecutiveBudget,
  ExecutiveSignaturesConfig,
  HelplineConfig,
  MemberAvatarRecord,
  MemoryPost,
  RequestedExecRole,
  RoleApprovalRequest,
  SocietyEvent,
  SocietyNotification,
  SocietyPoll,
  StudyMaterial,
  UserProfile,
  UserRole,
  WorkspaceItem,
  WorkspaceItemStatus,
  WorkspaceItemType,
  WorkspaceWing,
} from '../types';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'error';
}

export interface UserActiveRole {
  slotId: string | null;
  roleTitle: string;
  group: DirectoryGroup;
  executiveAdminRole?: AdminRole;
  appointment?: DirectoryAppointment;
  adminRecord?: AdminRecord;
}

interface GatewayContextValue {
  user: User | null;
  authReady: boolean;
  authLoading: boolean;
  profile: UserProfile | null;
  cachedProfile: UserProfile | null;
  cnicVerification: CnicVerification | null;
  myRoleRequest: RoleApprovalRequest | null;
  roleApprovalRequests: RoleApprovalRequest[];
  pendingRoleRequestsCount: number;
  userRole: UserRole;
  isSuperAdmin: boolean;
  isPresident: boolean;
  isVicePresident: boolean;
  isAdmin: boolean;
  isMentor: boolean;
  isAdminOrMentor: boolean;
  isPresidentOrVP: boolean;
  isSupervisor: boolean;
  isFinanceMember: boolean;
  isFinanceApprover: boolean;
  canAccessBudget: boolean;
  myDirectoryRole: DirectoryRoleRecord | null;
  myActiveWing: WorkspaceWing | null;
  isCnicVerifiedExec: boolean;
  canManageRoleSlot: (target: {
    slotId?: string | null;
    group: DirectoryGroup;
    executiveAdminRole?: AdminRole;
  }) => boolean;
  getUserActiveRole: (targetUid: string) => UserActiveRole | null;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  largeText: boolean;
  toggleLargeText: () => void;
  authModalOpen: boolean;
  authModalTab: 'signin' | 'signup';
  openAuthModal: (tab?: 'signin' | 'signup') => void;
  closeAuthModal: () => void;
  needsEmailVerification: boolean;
  signInWithGoogle: () => Promise<boolean>;
  signInWithEmail: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signUpWithEmail: (
    fullName: string,
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  sendPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string }>;
  resendVerificationEmail: () => Promise<{ ok: boolean; error?: string }>;
  refreshEmailVerification: () => Promise<boolean>;
  signOutUser: () => Promise<void>;

  events: SocietyEvent[];
  eventBanners: Record<string, string>;
  eventCounts: Record<string, number>;
  executiveBudgets: Record<string, ExecutiveBudget>;
  helpline: HelplineConfig;
  executiveSignatures: ExecutiveSignaturesConfig;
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
  auditLogs: AuditLogEntry[];
  workspaceItems: WorkspaceItem[];
  adminRoster: AdminRecord[];
  directoryAppointments: Record<string, DirectoryAppointment>;
  memberAvatars: Record<string, string>;
  registeredUsers: UserProfile[];
  resolveMemberAvatar: (targetUid?: string | null, fallbackPhotoURL?: string | null) => string;
  uploadMemberAvatar: (
    targetUid: string,
    imageData: string,
    targetLabel?: string
  ) => Promise<boolean>;
  removeMemberAvatar: (targetUid: string, targetLabel?: string) => Promise<boolean>;

  saveStudentId: (input: {
    studentName: string;
    rollNumber: string;
    department: Department;
  }) => Promise<void>;
  submitCnicVerification: (input: {
    cnic: string;
    requestedRole: RequestedExecRole;
  }) => Promise<void>;
  approveRoleRequestSuperAdmin: (
    request: RoleApprovalRequest,
    options?: { replaceExisting?: boolean }
  ) => Promise<{
    ok: boolean;
    conflict?: { uid: string; name: string; roleLabel: string };
  }>;
  rejectRoleRequestSuperAdmin: (request: RoleApprovalRequest) => Promise<void>;
  fetchUserCnicAdmin: (targetUid: string) => Promise<CnicVerification | null>;
  approveUserCnicAdmin: (targetUser: UserProfile) => Promise<void>;
  appointDirectorySlot: (slot: DirectorySlot, targetUser: UserProfile) => Promise<void>;
  vacateDirectorySlot: (slot: DirectorySlot) => Promise<void>;
  revokeUserRole: (targetUser: UserProfile) => Promise<void>;
  deleteAccountPermanently: (currentPassword?: string) => Promise<boolean>;
  deleteUserAccountBySuperAdmin: (targetUser: UserProfile) => Promise<boolean>;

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
    receiptUrl?: string;
    receiptName?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  submitSupervisorAuditAdmin: (input: {
    eventId: string;
    eventTitle: string;
    auditStatus: Extract<BudgetAuditStatus, 'approved' | 'revision_requested'>;
    supervisorComment: string;
  }) => Promise<{ ok: boolean; error?: string }>;

  saveHelplineAdmin: (input: {
    campusSecurity: string;
    medicalCenter: string;
    departmentDesk: string;
    additionalHelplineLabel: string;
    additionalHelplineNumber: string;
  }) => Promise<void>;
  saveExecutiveSignaturesAdmin: (input: {
    presidentName: string;
    presidentSignature: string;
    supervisorName: string;
    supervisorSignature: string;
  }) => Promise<void>;

  createPollAdmin: (input: {
    question: string;
    description: string;
    options: string[];
  }) => Promise<void>;
  togglePollStatusAdmin: (poll: SocietyPoll) => Promise<void>;
  deletePollAdmin: (poll: SocietyPoll) => Promise<void>;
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
  recordMentorReview: (roleTitle: string, details: string) => Promise<void>;
  createWorkspaceItem: (input: {
    wing: WorkspaceWing;
    itemType: WorkspaceItemType;
    title: string;
    description: string;
    linkUrl?: string;
    amount?: number;
    receiptName?: string;
    status?: WorkspaceItemStatus;
    assignedSlotId?: string;
    visibility?: 'public' | 'executive';
  }) => Promise<{ ok: boolean; error?: string }>;
  updateWorkspaceItem: (
    item: WorkspaceItem,
    patch: Partial<{
      title: string;
      description: string;
      linkUrl: string;
      amount: number;
      receiptName: string;
      status: WorkspaceItemStatus;
      assignedSlotId: string;
      reviewerNote: string;
      visibility: 'public' | 'executive';
    }>
  ) => Promise<{ ok: boolean; error?: string }>;
  deleteWorkspaceItem: (item: WorkspaceItem) => Promise<{ ok: boolean; error?: string }>;

  toast: ToastMessage | null;
  showToast: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

function mapFirebaseAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
      return 'Incorrect email or password. Please check your credentials or use Forgot Password.';
    case 'auth/user-not-found':
      return 'No account found with this email address. Please create an account first.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please sign in instead.';
    case 'auth/weak-password':
      return 'Password is too weak. Please choose at least 6 characters.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few moments and try again.';
    case 'auth/operation-not-allowed':
      return 'Email & Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method → Email/Password).';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection and retry.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact the EBLITE Society administration.';
    default:
      return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  }
}

const GatewayContext = createContext<GatewayContextValue | null>(null);

export const GatewayProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'signin' | 'signup'>('signin');
  const [emailVerifiedTick, setEmailVerifiedTick] = useState(0);

  const [theme, setTheme] = useState<'dark' | 'light'>(() => localVault.getTheme());
  const [largeText, setLargeText] = useState<boolean>(() => localVault.getLargeText());
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [cachedProfile, setCachedProfile] = useState<UserProfile | null>(() =>
    localVault.getAnyCachedProfile()
  );
  const [cnicVerification, setCnicVerification] = useState<CnicVerification | null>(null);
  const [myRoleRequest, setMyRoleRequest] = useState<RoleApprovalRequest | null>(null);
  const [roleApprovalRequests, setRoleApprovalRequests] = useState<RoleApprovalRequest[]>([]);
  const [userRole, setUserRole] = useState<UserRole>('Member');

  const [cloudEvents, setCloudEvents] = useState<Record<string, SocietyEvent>>({});
  const [eventBanners, setEventBanners] = useState<Record<string, string>>({});
  const [eventCounts, setEventCounts] = useState<Record<string, number>>(() =>
    localVault.getEventCounts()
  );
  const [executiveBudgets, setExecutiveBudgets] = useState<Record<string, ExecutiveBudget>>({});
  const [helpline, setHelpline] = useState<HelplineConfig>(DEFAULT_CAMPUS_HELPLINE);
  const [executiveSignatures, setExecutiveSignatures] = useState<ExecutiveSignaturesConfig>({
    presidentName: '',
    presidentSignature: '',
    supervisorName: '',
    supervisorSignature: '',
    visibility: 'public',
  });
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
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [workspaceItems, setWorkspaceItems] = useState<WorkspaceItem[]>([]);
  const [myDirectoryRole, setMyDirectoryRole] = useState<DirectoryRoleRecord | null>(null);
  const [adminRoster, setAdminRoster] = useState<AdminRecord[]>([]);
  const [directoryAppointments, setDirectoryAppointments] = useState<
    Record<string, DirectoryAppointment>
  >({});
  const [memberAvatars, setMemberAvatars] = useState<Record<string, string>>({});
  const [directoryLoaded, setDirectoryLoaded] = useState(false);
  const [registeredUsers, setRegisteredUsers] = useState<UserProfile[]>([]);
  const syncedExecCardRef = useRef<string | null>(null);
  const deletingAccountRef = useRef(false);
  const initialNotifLoadedRef = useRef(false);
  const seenNotifIdsRef = useRef<Set<string>>(new Set());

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

  useEffect(() => {
    const root = document.documentElement;
    if (largeText) {
      root.classList.add('large-text');
    } else {
      root.classList.remove('large-text');
    }
    localVault.setLargeText(largeText);
  }, [largeText]);

  const toggleLargeText = useCallback(() => {
    setLargeText((prev) => !prev);
  }, []);

  const openAuthModal = useCallback((tab: 'signin' | 'signup' = 'signin') => {
    setAuthModalTab(tab);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const needsEmailVerification = Boolean(user && !user.emailVerified);

  const isSuperAdmin = Boolean(
    user?.email &&
      user.emailVerified &&
      user.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
  );
  const isPresident = userRole === 'President';
  const isVicePresident = userRole === 'Vice President';
  const isPresidentOrVP = isSuperAdmin || isPresident || isVicePresident;
  const isSupervisor = userRole === 'Supervisor';
  const isMentor = userRole === 'Mentor';
  const isAdmin = isPresidentOrVP || isSupervisor;
  const isAdminOrMentor = isAdmin || isMentor;
  const myActiveWing: WorkspaceWing | null = useMemo(() => {
    const g = myDirectoryRole?.group;
    if (g === 'Finance' || g === 'Secretariat' || g === 'JuniorCore' || g === 'Production') {
      return g;
    }
    return null;
  }, [myDirectoryRole]);
  const isFinanceMember = myActiveWing === 'Finance';
  const isFinanceApprover = isSuperAdmin || isPresident || isSupervisor;
  const canAccessBudget = isAdmin || isFinanceMember;
  const isCnicVerifiedExec =
    isSuperAdmin ||
    (isPresidentOrVP && Boolean(cnicVerification?.status === 'verified' || profile?.cnicVerified));

  const canManageRoleSlot = useCallback(
    (target: { slotId?: string | null; group: DirectoryGroup; executiveAdminRole?: AdminRole }) => {
      if (!user || !isPresidentOrVP) return false;
      if (isSuperAdmin) return true;
      const isProtected =
        target.slotId === 'exec-president' ||
        target.slotId === 'exec-supervisor' ||
        target.slotId === 'exec-mentor' ||
        target.group === 'Mentor' ||
        target.executiveAdminRole === 'President' ||
        target.executiveAdminRole === 'Supervisor' ||
        target.executiveAdminRole === 'Mentor';
      if (isProtected) return false;
      if (target.group === 'Executive') {
        return (
          isPresident &&
          (target.slotId === 'exec-vp' || target.executiveAdminRole === 'Vice President')
        );
      }
      return isPresidentOrVP;
    },
    [user, isSuperAdmin, isPresident, isPresidentOrVP]
  );

  const getUserActiveRole = useCallback(
    (targetUid: string): UserActiveRole | null => {
      for (const slot of DIRECTORY_SLOTS) {
        const appt = directoryAppointments[slot.slotId];
        if (appt && appt.userId === targetUid) {
          const adminRec = adminRoster.find((a) => a.uid === targetUid);
          return {
            slotId: slot.slotId,
            roleTitle: appt.roleTitle || slot.roleTitle,
            group: slot.group,
            executiveAdminRole: slot.executiveAdminRole,
            appointment: appt,
            adminRecord: adminRec,
          };
        }
      }
      const adminRec = adminRoster.find((a) => a.uid === targetUid);
      if (adminRec) {
        const matchingSlot = DIRECTORY_SLOTS.find((s) => s.executiveAdminRole === adminRec.role);
        return {
          slotId: matchingSlot?.slotId ?? null,
          roleTitle: matchingSlot?.roleTitle ?? adminRec.role,
          group: 'Executive',
          executiveAdminRole: adminRec.role,
          adminRecord: adminRec,
        };
      }
      return null;
    },
    [directoryAppointments, adminRoster]
  );

  const hydrateVerifiedUser = useCallback(async (firebaseUser: User) => {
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

    // Resolve Role strictly from Firestore admins/{uid} (President starts Vacant — NO hardcoded fallback!)
    let resolvedRole: UserRole = 'Member';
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
        setCnicVerification({ ...v, cnic: maskCnic(v.cnic) });
        verifiedCnic = v.status === 'verified';
      } else {
        setCnicVerification(null);
      }
    } catch {
      setCnicVerification(null);
    }

    // Hydrate or bootstrap cloud UserProfile (ONLY for email-verified accounts)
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
  }, []);

  // Auth Listener & Profile Hydration
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setProfile(null);
        setCnicVerification(null);
        setMyRoleRequest(null);
        setRoleApprovalRequests([]);
        setUserRole('Member');
        setExecutiveBudgets({});
        setEventBanners({});
        setAllRegistrations([]);
        setFeedbackList([]);
        setAuditLogs([]);
        setAdminRoster([]);
        setMemberAvatars({});
        setRegisteredUsers([]);
        setDirectoryLoaded(false);
        syncedExecCardRef.current = null;
        initialNotifLoadedRef.current = false;
        seenNotifIdsRef.current = new Set();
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

      // Gate unverified Email/Password accounts — DO NOT write Firestore profile until email_verified == true
      if (!firebaseUser.emailVerified) {
        setProfile(null);
        setCnicVerification(null);
        setMyRoleRequest(null);
        setRoleApprovalRequests([]);
        setUserRole('Member');
        setAuthReady(true);
        return;
      }

      await hydrateVerifiedUser(firebaseUser);
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, [hydrateVerifiedUser]);

  // Real-time Firestore Subscriptions (Strictly gated on authReady && user && user.emailVerified)
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;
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

    const unsubMyAdmin = onSnapshot(
      doc(db, 'admins', uid),
      (snap) => {
        if (snap.exists()) {
          const rec = snap.data() as AdminRecord;
          setUserRole(rec.role);
        } else {
          // Strict Vacant President Lock: never auto-assign President in client state
          setUserRole('Member');
        }
      },
      () => {
        // Ignore transient permission errors during sign-out/deletion
      }
    );

    const unsubMyRoleRequest = onSnapshot(
      doc(db, 'roleApprovalRequests', uid),
      (snap) => {
        if (snap.exists()) {
          setMyRoleRequest(snap.data() as RoleApprovalRequest);
        } else {
          setMyRoleRequest(null);
        }
      },
      () => {
        // Ignore transient errors during sign-out/deletion
      }
    );

    const unsubMyCnicVer = onSnapshot(
      doc(db, 'users', uid, 'private', 'verification'),
      (snap) => {
        if (snap.exists()) {
          const v = snap.data() as CnicVerification;
          setCnicVerification({ ...v, cnic: maskCnic(v.cnic) });
          if (v.status === 'verified') {
            setProfile((prev) => (prev ? { ...prev, cnicVerified: true } : prev));
          }
        } else {
          setCnicVerification(null);
        }
      },
      () => {
        // Ignore transient errors during sign-out/deletion
      }
    );

    const unsubDirectory = onSnapshot(
      query(collection(db, 'directoryAppointments'), where('visibility', '==', 'public'), limit(40)),
      (snap) => {
        const map: Record<string, DirectoryAppointment> = {};
        snap.forEach((d) => {
          map[d.id] = d.data() as DirectoryAppointment;
        });
        setDirectoryAppointments(map);
        setDirectoryLoaded(true);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'directoryAppointments')
    );

    const unsubAvatars = onSnapshot(
      query(collection(db, 'memberAvatars'), where('visibility', '==', 'public'), limit(120)),
      (snap) => {
        const mapped: Record<string, string> = {};
        snap.forEach((d) => {
          const data = d.data() as Partial<MemberAvatarRecord>;
          if (data.imageData) mapped[d.id] = data.imageData;
        });
        setMemberAvatars(mapped);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'memberAvatars')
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
        const sigMatch = snap.docs.find((d) => d.id === 'signatures');
        if (sigMatch) {
          const rawSig = sigMatch.data() as Partial<ExecutiveSignaturesConfig>;
          setExecutiveSignatures({
            presidentName: rawSig.presidentName || '',
            presidentSignature: rawSig.presidentSignature || '',
            supervisorName: rawSig.supervisorName || '',
            supervisorSignature: rawSig.supervisorSignature || '',
            visibility: 'public',
            updatedBy: rawSig.updatedBy,
            updatedByRole: rawSig.updatedByRole,
            updatedAt: rawSig.updatedAt,
          });
        } else {
          setExecutiveSignatures({
            presidentName: '',
            presidentSignature: '',
            supervisorName: '',
            supervisorSignature: '',
            visibility: 'public',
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
        const nextList: SocietyNotification[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SocietyNotification, 'id'>),
        }));
        setNotifications(nextList);

        // Trigger real mobile/browser notification only for NEW alerts after initial hydration
        if (!initialNotifLoadedRef.current) {
          initialNotifLoadedRef.current = true;
          seenNotifIdsRef.current = new Set(nextList.map((n) => n.id));
        } else {
          const fresh = nextList.filter((n) => !seenNotifIdsRef.current.has(n.id));
          fresh.forEach((n) => {
            seenNotifIdsRef.current.add(n.id);
            void showDeviceNotification(`EBLITE ${n.category}: ${n.title}`, n.body, {
              tag: n.id,
              url: '/',
            });
          });
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
    );

    return () => {
      unsubEvents();
      unsubBanners();
      unsubHelpline();
      unsubCounts();
      unsubMyRegs();
      unsubMyAdmin();
      unsubMyRoleRequest();
      unsubMyCnicVer();
      unsubDirectory();
      unsubAvatars();
      unsubPolls();
      unsubMemories();
      unsubMaterials();
      unsubNotifications();
    };
  }, [authReady, user, emailVerifiedTick]);

  // Automatically sync active Executive (President, Vice President, Supervisor) to Direct Executive Contact Cards
  useEffect(() => {
    if (deletingAccountRef.current) return;
    if (!authReady || !directoryLoaded || !user || !profile) return;
    if (userRole !== 'President' && userRole !== 'Vice President' && userRole !== 'Supervisor') {
      return;
    }
    const execSlot = DIRECTORY_SLOTS.find((s) => s.executiveAdminRole === userRole);
    if (!execSlot) return;
    if (directoryAppointments[execSlot.slotId]) return;
    if (adminRoster.some((a) => a.role === userRole && a.uid !== user.uid)) return;

    const syncKey = `${user.uid}:${execSlot.slotId}`;
    if (syncedExecCardRef.current === syncKey) return;
    syncedExecCardRef.current = syncKey;

    const syncOwnExecutiveSlot = async () => {
      try {
        const slotRef = doc(db, 'directoryAppointments', execSlot.slotId);
        const existingSlotSnap = await getDoc(slotRef);
        if (existingSlotSnap.exists()) return;

        // Strict Lock: only sync if the user ACTUALLY holds this executive role in Firestore admins/{uid}
        const adminSnap = await getDoc(doc(db, 'admins', user.uid));
        if (!adminSnap.exists() || (adminSnap.data() as AdminRecord).role !== userRole) {
          return;
        }

        const displayName = (profile.studentName || user.displayName || execSlot.roleTitle).slice(
          0,
          100
        );
        await setDoc(slotRef, {
          slotId: execSlot.slotId,
          roleTitle: execSlot.roleTitle.slice(0, 100),
          group: 'Executive',
          userId: user.uid,
          studentName: displayName,
          rollNumber: (profile.rollNumber || '').slice(0, 32),
          department: (profile.department || '') as 'EE' | 'BMET' | 'Faculty' | '',
          sessionSpan: (profile.sessionSpan || '').slice(0, 40),
          contactEmail: (user.email || '').slice(0, 200),
          photoURL: (profile.photoURL || user.photoURL || '').slice(0, 500),
          appointedBy: user.uid,
          visibility: 'public',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking background sync — UI fallback still renders the active executive
      }
    };

    void syncOwnExecutiveSlot();
  }, [
    authReady,
    directoryLoaded,
    user,
    profile,
    userRole,
    isSuperAdmin,
    directoryAppointments,
    adminRoster,
  ]);

  // Current User O(1) Directory Wing Role Lookup
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setMyDirectoryRole(null);
      return;
    }

    const unsubRole = onSnapshot(
      doc(db, 'directoryRoles', user.uid),
      (snap) => {
        if (snap.exists()) {
          setMyDirectoryRole(snap.data() as DirectoryRoleRecord);
        } else {
          setMyDirectoryRole(null);
        }
      },
      () => {
        setMyDirectoryRole(null);
      }
    );

    return () => unsubRole();
  }, [authReady, user]);

  // Role-Based Action Workspaces Subscription (Admin/Mentor see all wings; organizers see their own wing)
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified || (!isAdminOrMentor && !myActiveWing)) {
      setWorkspaceItems([]);
      return;
    }

    const wsQuery = isAdminOrMentor
      ? query(collection(db, 'workspaceItems'), limit(150))
      : query(collection(db, 'workspaceItems'), where('wing', '==', myActiveWing), limit(100));

    const unsubWs = onSnapshot(
      wsQuery,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<WorkspaceItem, 'id'>),
        }));
        list.sort((a, b) => {
          const at =
            (a.updatedAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
          const bt =
            (b.updatedAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
          return bt - at;
        });
        setWorkspaceItems(list);
      },
      () => {
        setWorkspaceItems([]);
      }
    );

    return () => unsubWs();
  }, [authReady, user, isAdminOrMentor, myActiveWing]);

  // Executive & Finance Budgets Subscription (President, VP, Supervisor, Super Admin & Finance Team)
  useEffect(() => {
    if (!authReady || !user || !canAccessBudget) {
      setExecutiveBudgets({});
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

    return () => unsubBudgets();
  }, [authReady, user, canAccessBudget]);

  // Admin & Mentor Read-Only Performance Oversight Subscriptions (Registrations, Feedback, Roster, Audit Logs)
  useEffect(() => {
    if (!authReady || !user || !isAdminOrMentor) {
      setAllRegistrations([]);
      setFeedbackList([]);
      setAdminRoster([]);
      setAuditLogs([]);
      return;
    }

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

    const unsubAudit = onSnapshot(
      query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(80)),
      (snap) => {
        setAuditLogs(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLogEntry, 'id'>) }))
        );
      },
      () => {
        // Non-blocking if rules are deploying
      }
    );

    return () => {
      unsubAllRegs();
      unsubFeedback();
      unsubAdmins();
      unsubAudit();
    };
  }, [authReady, user, isAdminOrMentor]);

  // President, VP, Super Admin & Mentor Subscription: Browse Registered Users
  useEffect(() => {
    if (!authReady || !user || (!isPresidentOrVP && !isMentor)) {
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
  }, [authReady, user, isPresidentOrVP, isMentor]);

  // Super Admin ONLY Subscription: Live Pending & Historical Executive Role Approval Requests
  useEffect(() => {
    if (!authReady || !user || !isSuperAdmin) {
      setRoleApprovalRequests([]);
      return;
    }

    const unsubRequests = onSnapshot(
      query(collection(db, 'roleApprovalRequests'), limit(100)),
      (snap) => {
        const list: RoleApprovalRequest[] = snap.docs.map((d) => ({
          ...(d.data() as RoleApprovalRequest),
          uid: d.id,
        }));
        const statusOrder: Record<RoleApprovalRequest['status'], number> = {
          pending: 0,
          approved: 1,
          rejected: 2,
        };
        list.sort((a, b) => {
          const statusDiff = statusOrder[a.status] - statusOrder[b.status];
          if (statusDiff !== 0) return statusDiff;
          const aSec = (a.updatedAt as { seconds?: number } | undefined)?.seconds ?? 0;
          const bSec = (b.updatedAt as { seconds?: number } | undefined)?.seconds ?? 0;
          return bSec - aSec;
        });
        setRoleApprovalRequests(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'roleApprovalRequests')
    );

    return () => unsubRequests();
  }, [authReady, user, isSuperAdmin]);

  const pendingRoleRequestsCount = useMemo(
    () => (isSuperAdmin ? roleApprovalRequests.filter((r) => r.status === 'pending').length : 0),
    [isSuperAdmin, roleApprovalRequests]
  );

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

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in with Google. Your EBLITE Gateway profile is synced.', 'success');
      return true;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in cancelled';
      if (!msg.includes('popup-closed-by-user')) {
        showToast('Could not complete Google Sign-In. Please allow popups and retry.', 'error');
      }
      return false;
    } finally {
      setAuthLoading(false);
    }
  }, [showToast]);

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      setAuthLoading(true);
      try {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        if (cred.user.emailVerified) {
          showToast('Signed in successfully. Welcome back to EBLITE Society Gateway.', 'success');
        } else {
          showToast('Please verify your email address to activate your account.', 'info');
        }
        return { ok: true };
      } catch (err) {
        return { ok: false, error: mapFirebaseAuthError(err) };
      } finally {
        setAuthLoading(false);
      }
    },
    [showToast]
  );

  const signUpWithEmail = useCallback(
    async (
      fullName: string,
      email: string,
      password: string
    ): Promise<{ ok: boolean; error?: string }> => {
      setAuthLoading(true);
      try {
        const cleanName = fullName.trim().slice(0, 100);
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: cleanName });
        await sendEmailVerification(cred.user);
        showToast(
          'Account created! A verification link has been sent to your email.',
          'success'
        );
        return { ok: true };
      } catch (err) {
        return { ok: false, error: mapFirebaseAuthError(err) };
      } finally {
        setAuthLoading(false);
      }
    },
    [showToast]
  );

  const sendPasswordReset = useCallback(
    async (email: string): Promise<{ ok: boolean; error?: string }> => {
      setAuthLoading(true);
      try {
        await sendPasswordResetEmail(auth, email.trim());
        showToast('Password reset email sent. Please check your inbox.', 'success');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: mapFirebaseAuthError(err) };
      } finally {
        setAuthLoading(false);
      }
    },
    [showToast]
  );

  const resendVerificationEmail = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    if (!auth.currentUser) {
      return { ok: false, error: 'You are not signed in.' };
    }
    try {
      await sendEmailVerification(auth.currentUser);
      showToast('Verification email resent! Please check your inbox and Spam folder.', 'success');
      return { ok: true };
    } catch (err) {
      return { ok: false, error: mapFirebaseAuthError(err) };
    }
  }, [showToast]);

  const refreshEmailVerification = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    try {
      await auth.currentUser.reload();
      if (auth.currentUser.emailVerified) {
        await auth.currentUser.getIdToken(true);
        setUser(auth.currentUser);
        await hydrateVerifiedUser(auth.currentUser);
        setEmailVerifiedTick((n) => n + 1);
        showToast('Email verified! Welcome to EBLITE Society Gateway.', 'success');
        return true;
      }
      return false;
    } catch (err) {
      showToast(mapFirebaseAuthError(err), 'error');
      return false;
    }
  }, [hydrateVerifiedUser, showToast]);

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

  const resolveMemberAvatar = useCallback(
    (targetUid?: string | null, fallbackPhotoURL?: string | null): string => {
      if (targetUid && memberAvatars[targetUid]) {
        return memberAvatars[targetUid];
      }
      if (fallbackPhotoURL && fallbackPhotoURL.trim().length > 0) {
        return fallbackPhotoURL.trim();
      }
      if (targetUid) {
        const regMatch = registeredUsers.find((u) => u.uid === targetUid);
        if (regMatch?.photoURL) return regMatch.photoURL;
        if (user && targetUid === user.uid) {
          return profile?.photoURL || user.photoURL || cachedProfile?.photoURL || '';
        }
      }
      return '';
    },
    [memberAvatars, registeredUsers, user, profile, cachedProfile]
  );

  const uploadMemberAvatar = useCallback(
    async (targetUid: string, imageData: string, targetLabel?: string): Promise<boolean> => {
      if (!user || !user.emailVerified) {
        showToast('Sign in with a verified account to upload a profile picture.', 'error');
        return false;
      }
      if (!targetUid || !/^[a-zA-Z0-9_-]+$/.test(targetUid)) {
        showToast('Invalid member identifier for avatar upload.', 'error');
        return false;
      }
      if (user.uid !== targetUid && !isPresidentOrVP) {
        showToast(
          'Only the account owner, Super Admin, President, or Vice President can update this photo.',
          'error'
        );
        return false;
      }
      const validPrefix =
        imageData.startsWith('data:image/jpeg;base64,') ||
        imageData.startsWith('data:image/jpg;base64,') ||
        imageData.startsWith('data:image/png;base64,') ||
        imageData.startsWith('data:image/webp;base64,');
      if (!validPrefix || imageData.length < 24 || imageData.length > 155000) {
        showToast('Profile picture must be a valid image under 150KB.', 'error');
        return false;
      }

      const avatarRef = doc(db, 'memberAvatars', targetUid);
      try {
        const snap = await getDoc(avatarRef);
        if (snap.exists()) {
          await updateDoc(avatarRef, {
            imageData,
            updatedBy: user.uid,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(avatarRef, {
            uid: targetUid,
            imageData,
            updatedBy: user.uid,
            visibility: 'public',
            updatedAt: serverTimestamp(),
          });
        }
        showToast(
          targetUid === user.uid
            ? 'Profile picture updated and synced.'
            : `Updated profile picture for ${targetLabel || 'member'}.`,
          'success'
        );
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `memberAvatars/${targetUid}`);
        return false;
      }
    },
    [user, isPresidentOrVP, showToast]
  );

  const removeMemberAvatar = useCallback(
    async (targetUid: string, targetLabel?: string): Promise<boolean> => {
      if (!user || !user.emailVerified) {
        showToast('Sign in with a verified account to manage profile pictures.', 'error');
        return false;
      }
      if (!targetUid || !/^[a-zA-Z0-9_-]+$/.test(targetUid)) return false;
      if (user.uid !== targetUid && !isPresidentOrVP) {
        showToast(
          'Only the account owner, Super Admin, President, or Vice President can remove this photo.',
          'error'
        );
        return false;
      }

      try {
        await deleteDoc(doc(db, 'memberAvatars', targetUid));
        showToast(
          targetUid === user.uid
            ? 'Custom profile picture removed.'
            : `Removed custom profile picture for ${targetLabel || 'member'}.`,
          'info'
        );
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `memberAvatars/${targetUid}`);
        return false;
      }
    },
    [user, isPresidentOrVP, showToast]
  );

  // Executive & Society Mentor Role Request with Private CNIC (Zero Self-Service Activation — Strict Super Admin Approval Required)
  const submitCnicVerification = useCallback(
    async (input: { cnic: string; requestedRole: RequestedExecRole }) => {
      if (!user) {
        showToast('Sign in first to submit an executive role request.', 'error');
        return;
      }
      const cleanCnic = input.cnic.trim();
      if (!isValidCnic(cleanCnic)) {
        showToast('Enter a valid 13-digit CNIC (format: XXXXX-XXXXXXX-X).', 'error');
        return;
      }

      const masked = maskCnic(cleanCnic);
      const verRef = doc(db, 'users', user.uid, 'private', 'verification');
      const reqRef = doc(db, 'roleApprovalRequests', user.uid);

      const cleanName = (
        profile?.studentName ||
        cachedProfile?.studentName ||
        user.displayName ||
        'EBLITE Member'
      ).slice(0, 100);
      const cleanEmail = (user.email || profile?.email || '').slice(0, 200);
      const cleanRoll = (profile?.rollNumber || cachedProfile?.rollNumber || '').slice(0, 32);
      const cleanDept = (profile?.department || cachedProfile?.department || '') as
        | 'EE'
        | 'BMET'
        | 'Faculty'
        | '';

      try {
        const [existingVer, existingReq] = await Promise.all([getDoc(verRef), getDoc(reqRef)]);

        const batch = writeBatch(db);

        // 1. Save private CNIC strictly as 'pending' (never self-verified)
        if (existingVer.exists()) {
          batch.update(verRef, {
            cnic: cleanCnic,
            requestedRole: input.requestedRole,
            status: 'pending',
            verifiedAt: '',
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(verRef, {
            uid: user.uid,
            cnic: cleanCnic,
            requestedRole: input.requestedRole,
            status: 'pending',
            verifiedAt: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        // 2. Create or resubmit pending request in roleApprovalRequests/{uid} (DO NOT touch admins/{uid})
        if (existingReq.exists()) {
          batch.update(reqRef, {
            requestedRole: input.requestedRole,
            maskedCnic: masked,
            studentName: cleanName,
            email: cleanEmail,
            rollNumber: cleanRoll,
            department: cleanDept,
            status: 'pending',
            reviewedBy: '',
            reviewedAt: '',
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(reqRef, {
            uid: user.uid,
            requestedRole: input.requestedRole,
            maskedCnic: masked,
            studentName: cleanName,
            email: cleanEmail,
            rollNumber: cleanRoll,
            department: cleanDept,
            status: 'pending',
            reviewedBy: '',
            reviewedAt: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        await batch.commit();

        setCnicVerification({
          uid: user.uid,
          cnic: masked,
          requestedRole: input.requestedRole,
          status: 'pending',
          verifiedAt: '',
        });
        setMyRoleRequest({
          uid: user.uid,
          requestedRole: input.requestedRole,
          maskedCnic: masked,
          studentName: cleanName,
          email: cleanEmail,
          rollNumber: cleanRoll,
          department: cleanDept,
          status: 'pending',
          reviewedBy: '',
          reviewedAt: '',
        });

        showToast('Request Sent — Waiting for Super Admin approval.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `roleApprovalRequests/${user.uid}`);
      }
    },
    [user, profile, cachedProfile, showToast]
  );

  // Super Admin ONLY: Approve a Pending Executive or Society Mentor Role Request
  const approveRoleRequestSuperAdmin = useCallback(
    async (
      req: RoleApprovalRequest,
      options?: { replaceExisting?: boolean }
    ): Promise<{
      ok: boolean;
      conflict?: { uid: string; name: string; roleLabel: string };
    }> => {
      if (!user || !isSuperAdmin) {
        showToast('Only the Super Admin can approve executive or Society Mentor role requests.', 'error');
        return { ok: false };
      }

      const adminRole = toAdminRole(req.requestedRole);
      const roleLabel = formatRequestedRole(req.requestedRole);
      if (!adminRole) {
        showToast('Invalid requested role.', 'error');
        return { ok: false };
      }

      const execSlot = DIRECTORY_SLOTS.find((s) => s.executiveAdminRole === adminRole);
      if (!execSlot) {
        showToast('Invalid requested role slot.', 'error');
        return { ok: false };
      }

      // Enforce one-role-per-user across all wings
      const existingRoleForApplicant = getUserActiveRole(req.uid);
      if (
        existingRoleForApplicant &&
        existingRoleForApplicant.executiveAdminRole !== adminRole
      ) {
        showToast(
          `${req.studentName} already holds ${existingRoleForApplicant.roleTitle}. Remove their current role first before approving.`,
          'error'
        );
        return { ok: false };
      }

      // Enforce 1-slot cap with optional explicit Super Admin replace confirmation
      const currentSlotHolder = directoryAppointments[execSlot.slotId];
      const currentAdminHolder = adminRoster.find(
        (a) => a.role === adminRole && a.uid !== req.uid
      );
      const conflictUid =
        (currentSlotHolder && currentSlotHolder.userId !== req.uid ? currentSlotHolder.userId : '') ||
        currentAdminHolder?.uid ||
        '';
      const conflictName =
        (currentSlotHolder && currentSlotHolder.userId !== req.uid
          ? currentSlotHolder.studentName
          : '') ||
        currentAdminHolder?.name ||
        'Current Holder';

      if (conflictUid && !options?.replaceExisting) {
        showToast(
          `${roleLabel} is currently held by ${conflictName}. Confirm replacement or revoke their role first.`,
          'info'
        );
        return {
          ok: false,
          conflict: { uid: conflictUid, name: conflictName, roleLabel },
        };
      }

      const nowStr = new Date().toISOString().slice(0, 19).replace('T', ' ');
      const reqRef = doc(db, 'roleApprovalRequests', req.uid);
      const verRef = doc(db, 'users', req.uid, 'private', 'verification');
      const userRef = doc(db, 'users', req.uid);
      const adminRef = doc(db, 'admins', req.uid);
      const slotRef = doc(db, 'directoryAppointments', execSlot.slotId);

      const matchedUser = registeredUsers.find((u) => u.uid === req.uid);
      const cleanName = (
        matchedUser?.studentName ||
        matchedUser?.displayName ||
        req.studentName ||
        roleLabel
      ).slice(0, 100);
      const cleanEmail = (matchedUser?.email || req.email || '').slice(0, 200);
      const cleanRoll = (matchedUser?.rollNumber || req.rollNumber || '').slice(0, 32);
      const cleanDept = (matchedUser?.department || req.department || '') as
        | 'EE'
        | 'BMET'
        | 'Faculty'
        | '';
      const cleanSession = (matchedUser?.sessionSpan || '').slice(0, 40);

      try {
        const [verSnap, userSnap, adminSnap, slotSnap, prevAdminSnap, prevDirRoleSnap] =
          await Promise.all([
            getDoc(verRef),
            getDoc(userRef),
            getDoc(adminRef),
            getDoc(slotRef),
            conflictUid ? getDoc(doc(db, 'admins', conflictUid)).catch(() => null) : Promise.resolve(null),
            conflictUid ? getDoc(doc(db, 'directoryRoles', conflictUid)).catch(() => null) : Promise.resolve(null),
          ]);

        const batch = writeBatch(db);

        // 0. If Super Admin confirmed replacing the current 1-slot holder, revoke their access records atomically
        if (conflictUid && options?.replaceExisting) {
          if (prevAdminSnap?.exists()) {
            batch.delete(doc(db, 'admins', conflictUid));
          }
          if (prevDirRoleSnap?.exists()) {
            batch.delete(doc(db, 'directoryRoles', conflictUid));
          }
        }

        // 1. Mark roleApprovalRequests/{uid} approved
        batch.update(reqRef, {
          status: 'approved',
          reviewedBy: user.uid,
          reviewedAt: nowStr,
          updatedAt: serverTimestamp(),
        });

        // 2. Mark users/{uid}/private/verification verified
        if (verSnap.exists()) {
          batch.update(verRef, {
            status: 'verified',
            verifiedAt: nowStr,
            updatedAt: serverTimestamp(),
          });
        }

        // 3. Set users/{uid}.cnicVerified = true
        if (userSnap.exists()) {
          batch.update(userRef, {
            cnicVerified: true,
            updatedAt: serverTimestamp(),
          });
        }

        // 4. Create/update admins/{uid} with resolved AdminRole ('Mentor' for 'societyMentor')
        if (adminSnap.exists()) {
          batch.update(adminRef, {
            name: cleanName,
            email: cleanEmail,
            role: adminRole,
            assignedBy: user.uid,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(adminRef, {
            uid: req.uid,
            name: cleanName,
            email: cleanEmail,
            role: adminRole,
            assignedBy: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        // 5. Automatically sync the directory slot card using execSlot.group ('Mentor' or 'Executive')
        const cleanPhotoUrl = (matchedUser?.photoURL || '').slice(0, 500);
        if (slotSnap.exists()) {
          batch.update(slotRef, {
            roleTitle: execSlot.roleTitle.slice(0, 100),
            group: execSlot.group,
            userId: req.uid,
            studentName: cleanName,
            rollNumber: cleanRoll,
            department: cleanDept,
            sessionSpan: cleanSession,
            contactEmail: cleanEmail,
            photoURL: cleanPhotoUrl,
            appointedBy: user.uid,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(slotRef, {
            slotId: execSlot.slotId,
            roleTitle: execSlot.roleTitle.slice(0, 100),
            group: execSlot.group,
            userId: req.uid,
            studentName: cleanName,
            rollNumber: cleanRoll,
            department: cleanDept,
            sessionSpan: cleanSession,
            contactEmail: cleanEmail,
            photoURL: cleanPhotoUrl,
            appointedBy: user.uid,
            visibility: 'public',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        // 6. Sync O(1) directoryRoles lookup record
        batch.set(doc(db, 'directoryRoles', req.uid), {
          uid: req.uid,
          slotId: execSlot.slotId,
          group: execSlot.group,
          roleTitle: execSlot.roleTitle.slice(0, 100),
          updatedAt: serverTimestamp(),
        });

        await batch.commit();

        // Immutable Audit Log Entries
        try {
          if (conflictUid && options?.replaceExisting) {
            await setDoc(doc(db, 'auditLogs', `log-${Date.now().toString(36)}-rev-${Math.random().toString(36).slice(2, 5)}`), {
              action: 'revoke_role',
              actorUid: user.uid,
              actorEmail: (user.email || '').slice(0, 200),
              actorRole: 'Super Admin',
              targetUid: conflictUid,
              targetName: conflictName.slice(0, 120),
              slotId: execSlot.slotId,
              roleTitle: roleLabel,
              details: `Replaced ${conflictName} as ${roleLabel} with ${cleanName}`,
              createdAt: serverTimestamp(),
            });
          }
          await setDoc(doc(db, 'auditLogs', `log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`), {
            action: 'approve_exec',
            actorUid: user.uid,
            actorEmail: (user.email || '').slice(0, 200),
            actorRole: 'Super Admin',
            targetUid: req.uid,
            targetName: cleanName.slice(0, 120),
            slotId: execSlot.slotId,
            roleTitle: roleLabel,
            details: `${conflictUid && options?.replaceExisting ? 'Reassigned' : 'Approved'} ${roleLabel} request for ${cleanName}`,
            createdAt: serverTimestamp(),
          });
        } catch {
          // Non-blocking audit log write
        }

        showToast(
          conflictUid && options?.replaceExisting
            ? `Replaced ${conflictName} and approved ${cleanName} as ${roleLabel}.`
            : `Approved ${cleanName} as ${roleLabel}. Access and directory card synced.`,
          'success'
        );
        return { ok: true };
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `roleApprovalRequests/${req.uid}`);
        return { ok: false };
      }
    },
    [
      user,
      isSuperAdmin,
      getUserActiveRole,
      directoryAppointments,
      adminRoster,
      registeredUsers,
      showToast,
    ]
  );

  // Super Admin ONLY: Reject a Pending Executive or Society Mentor Role Request (admins/{uid} stays untouched)
  const rejectRoleRequestSuperAdmin = useCallback(
    async (req: RoleApprovalRequest) => {
      if (!user || !isSuperAdmin) {
        showToast('Only the Super Admin can reject executive or Society Mentor role requests.', 'error');
        return;
      }

      const roleLabel = formatRequestedRole(req.requestedRole);
      const nowStr = new Date().toISOString().slice(0, 19).replace('T', ' ');
      try {
        await updateDoc(doc(db, 'roleApprovalRequests', req.uid), {
          status: 'rejected',
          reviewedBy: user.uid,
          reviewedAt: nowStr,
          updatedAt: serverTimestamp(),
        });
        try {
          await setDoc(doc(db, 'auditLogs', `log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`), {
            action: 'reject_exec',
            actorUid: user.uid,
            actorEmail: (user.email || '').slice(0, 200),
            actorRole: 'Super Admin',
            targetUid: req.uid,
            targetName: (req.studentName || 'Applicant').slice(0, 120),
            slotId: req.requestedRole === 'societyMentor' ? 'exec-mentor' : '',
            roleTitle: roleLabel,
            details: `Rejected ${roleLabel} request from ${req.studentName || 'Applicant'}`,
            createdAt: serverTimestamp(),
          });
        } catch {
          // Non-blocking audit log write
        }
        showToast(
          `Rejected ${roleLabel} request from ${req.studentName}. They remain a regular member.`,
          'info'
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `roleApprovalRequests/${req.uid}`);
      }
    },
    [user, isSuperAdmin, showToast]
  );

  const fetchUserCnicAdmin = useCallback(
    async (targetUid: string): Promise<CnicVerification | null> => {
      if (!user || !isSuperAdmin) return null;
      try {
        const snap = await getDoc(doc(db, 'users', targetUid, 'private', 'verification'));
        if (!snap.exists()) return null;
        const data = snap.data() as CnicVerification;
        return { ...data, cnic: maskCnic(data.cnic) };
      } catch {
        return null;
      }
    },
    [user, isSuperAdmin]
  );

  const approveUserCnicAdmin = useCallback(
    async (targetUser: UserProfile) => {
      if (!user || !isSuperAdmin) return;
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
    [user, isSuperAdmin, showToast]
  );

  const appointDirectorySlot = useCallback(
    async (slot: DirectorySlot, targetUser: UserProfile) => {
      if (!user || !isPresidentOrVP) {
        showToast(
          'Only the Super Admin, President, or Vice President can appoint Society Directory roles.',
          'error'
        );
        return;
      }

      // 1. Strict Role Assignment Hierarchy Check
      if (!canManageRoleSlot(slot)) {
        const msg =
          slot.executiveAdminRole === 'Mentor' || slot.group === 'Mentor' || slot.slotId === 'exec-mentor'
            ? 'Only the Super Admin can appoint, reassign, or remove Society Mentor.'
            : slot.executiveAdminRole === 'President' || slot.executiveAdminRole === 'Supervisor'
              ? 'Only the Super Admin can appoint or modify the President or Supervisor role.'
              : 'Only the Super Admin or President can appoint the Vice President role.';
        showToast(msg, 'error');
        return;
      }

      // 2. Strict One-Role-Per-User Lock (Revoke-First Flow)
      const existingRole = getUserActiveRole(targetUser.uid);
      if (existingRole) {
        showToast(
          'This user already holds a role. Remove their current role first before assigning a new one.',
          'error'
        );
        return;
      }

      // 3. Prevent Silent Overwrite of an Already Occupied Slot
      const existingSlotHolder = directoryAppointments[slot.slotId];
      if (existingSlotHolder) {
        showToast(
          `${slot.roleTitle} is currently held by ${existingSlotHolder.studentName}. Remove their current role first.`,
          'error'
        );
        return;
      }
      if (slot.executiveAdminRole) {
        const existingExecAdmin = adminRoster.find((a) => a.role === slot.executiveAdminRole);
        if (existingExecAdmin) {
          showToast(
            `${slot.roleTitle} is currently held by ${existingExecAdmin.name}. Remove their current role first.`,
            'error'
          );
          return;
        }
      }

      const displayName = (targetUser.studentName || targetUser.displayName || 'EBLITE Member').slice(
        0,
        100
      );
      const slotRef = doc(db, 'directoryAppointments', slot.slotId);
      const existingSnap = await getDoc(slotRef);
      if (existingSnap.exists()) {
        showToast(
          `${slot.roleTitle} is already occupied. Vacate this position first before appointing a new holder.`,
          'error'
        );
        return;
      }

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
          photoURL: (targetUser.photoURL || '').slice(0, 500),
          appointedBy: user.uid,
          visibility: 'public' as const,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        batch.set(slotRef, apptData);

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

        // Sync O(1) directoryRoles lookup record for Firestore security rules
        batch.set(doc(db, 'directoryRoles', targetUser.uid), {
          uid: targetUser.uid,
          slotId: slot.slotId,
          group: slot.group,
          roleTitle: slot.roleTitle.slice(0, 100),
          updatedAt: serverTimestamp(),
        });

        await batch.commit();
        try {
          await setDoc(doc(db, 'auditLogs', `log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`), {
            action: 'assign_role',
            actorUid: user.uid,
            actorEmail: (user.email || '').slice(0, 200),
            actorRole: isSuperAdmin ? 'Super Admin' : userRole,
            targetUid: targetUser.uid,
            targetName: displayName.slice(0, 120),
            slotId: slot.slotId,
            roleTitle: slot.roleTitle,
            details: `Assigned ${displayName} to ${slot.roleTitle} (${slot.group})`,
            createdAt: serverTimestamp(),
          });
        } catch {
          // Non-blocking audit log write
        }
        showToast(`Appointed ${displayName} as ${slot.roleTitle}.`, 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `directoryAppointments/${slot.slotId}`);
      }
    },
    [
      user,
      isPresidentOrVP,
      canManageRoleSlot,
      getUserActiveRole,
      directoryAppointments,
      adminRoster,
      showToast,
    ]
  );

  const vacateDirectorySlot = useCallback(
    async (slot: DirectorySlot) => {
      if (!user || !isPresidentOrVP) {
        showToast(
          'Only the Super Admin, President, or Vice President can modify appointments.',
          'error'
        );
        return;
      }

      if (!canManageRoleSlot(slot)) {
        const msg =
          slot.executiveAdminRole === 'Mentor' || slot.group === 'Mentor' || slot.slotId === 'exec-mentor'
            ? 'Only the Super Admin has authority to remove Society Mentor.'
            : slot.executiveAdminRole === 'President' || slot.executiveAdminRole === 'Supervisor'
              ? 'Only the Super Admin has authority to remove the President or Supervisor role.'
              : 'Only the Super Admin or President can remove the Vice President role.';
        showToast(msg, 'error');
        return;
      }

      const existingAppt = directoryAppointments[slot.slotId];
      const matchingAdmin = slot.executiveAdminRole
        ? adminRoster.find((a) => a.role === slot.executiveAdminRole)
        : undefined;
      const targetUid = existingAppt?.userId || matchingAdmin?.uid;
      if (!existingAppt && !matchingAdmin) return;

      try {
        const batch = writeBatch(db);
        if (existingAppt) {
          batch.delete(doc(db, 'directoryAppointments', slot.slotId));
        }

        if (slot.executiveAdminRole && targetUid) {
          const adminRef = doc(db, 'admins', targetUid);
          const adminSnap = await getDoc(adminRef);
          if (adminSnap.exists()) {
            batch.delete(adminRef);
          }
        }

        if (targetUid) {
          const dirRoleRef = doc(db, 'directoryRoles', targetUid);
          const dirRoleSnap = await getDoc(dirRoleRef).catch(() => null);
          if (dirRoleSnap?.exists()) {
            batch.delete(dirRoleRef);
          }
        }

        await batch.commit();
        try {
          await setDoc(doc(db, 'auditLogs', `log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`), {
            action: 'revoke_role',
            actorUid: user.uid,
            actorEmail: (user.email || '').slice(0, 200),
            actorRole: isSuperAdmin ? 'Super Admin' : userRole,
            targetUid: targetUid || '',
            targetName: (existingAppt?.studentName || matchingAdmin?.name || 'Member').slice(0, 120),
            slotId: slot.slotId,
            roleTitle: slot.roleTitle,
            details: `Vacated ${slot.roleTitle} (${slot.group})`,
            createdAt: serverTimestamp(),
          });
        } catch {
          // Non-blocking audit log write
        }
        showToast(`Removed ${slot.roleTitle} role and vacated position.`, 'info');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `directoryAppointments/${slot.slotId}`);
      }
    },
    [user, isPresidentOrVP, canManageRoleSlot, directoryAppointments, adminRoster, showToast]
  );

  const revokeUserRole = useCallback(
    async (targetUser: UserProfile) => {
      if (!user || !isPresidentOrVP) {
        showToast(
          'Only the Super Admin, President, or Vice President can remove roles.',
          'error'
        );
        return;
      }

      const activeRole = getUserActiveRole(targetUser.uid);
      if (!activeRole) {
        showToast('This user does not currently hold an active role.', 'info');
        return;
      }

      if (!canManageRoleSlot(activeRole)) {
        const msg =
          activeRole.executiveAdminRole === 'Mentor' ||
          activeRole.group === 'Mentor' ||
          activeRole.slotId === 'exec-mentor'
            ? 'Only the Super Admin has authority to remove Society Mentor.'
            : activeRole.executiveAdminRole === 'President' ||
                activeRole.executiveAdminRole === 'Supervisor'
              ? 'Only the Super Admin has authority to remove the President or Supervisor role.'
              : 'Only the Super Admin or President can remove the Vice President role.';
        showToast(msg, 'error');
        return;
      }

      try {
        const batch = writeBatch(db);
        const deletedSlotPaths = new Set<string>();

        const apptsSnap = await getDocs(
          query(collection(db, 'directoryAppointments'), where('visibility', '==', 'public'), limit(100))
        ).catch(() => null);

        if (apptsSnap) {
          apptsSnap.docs.forEach((d) => {
            const appt = d.data() as DirectoryAppointment;
            if (appt.userId === targetUser.uid) {
              const slotDef = DIRECTORY_SLOTS.find((s) => s.slotId === d.id);
              const allowed = slotDef
                ? canManageRoleSlot(slotDef)
                : canManageRoleSlot({ slotId: d.id, group: appt.group });
              if (allowed) {
                batch.delete(d.ref);
                deletedSlotPaths.add(d.id);
              }
            }
          });
        }

        for (const slot of DIRECTORY_SLOTS) {
          const appt = directoryAppointments[slot.slotId];
          if (appt && appt.userId === targetUser.uid && !deletedSlotPaths.has(slot.slotId)) {
            if (canManageRoleSlot(slot)) {
              batch.delete(doc(db, 'directoryAppointments', slot.slotId));
            }
          }
        }

        if (activeRole.group === 'Executive' || activeRole.executiveAdminRole) {
          const adminRef = doc(db, 'admins', targetUser.uid);
          const adminSnap = await getDoc(adminRef);
          if (adminSnap.exists()) {
            batch.delete(adminRef);
          }
        }

        const dirRoleRef = doc(db, 'directoryRoles', targetUser.uid);
        const dirRoleSnap = await getDoc(dirRoleRef).catch(() => null);
        if (dirRoleSnap?.exists()) {
          batch.delete(dirRoleRef);
        }

        await batch.commit();
        const displayName = targetUser.studentName || targetUser.displayName || 'Member';
        try {
          await setDoc(doc(db, 'auditLogs', `log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`), {
            action: 'revoke_role',
            actorUid: user.uid,
            actorEmail: (user.email || '').slice(0, 200),
            actorRole: isSuperAdmin ? 'Super Admin' : userRole,
            targetUid: targetUser.uid,
            targetName: displayName.slice(0, 120),
            slotId: activeRole.slotId || '',
            roleTitle: activeRole.roleTitle,
            details: `Removed ${activeRole.roleTitle} from ${displayName}`,
            createdAt: serverTimestamp(),
          });
        } catch {
          // Non-blocking audit log write
        }
        showToast(
          `Removed ${activeRole.roleTitle} role from ${displayName}. You can now assign them a new role.`,
          'success'
        );
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.DELETE,
          activeRole.slotId ? `directoryAppointments/${activeRole.slotId}` : `admins/${targetUser.uid}`
        );
      }
    },
    [user, isPresidentOrVP, getUserActiveRole, canManageRoleSlot, directoryAppointments, showToast]
  );

  // Full Cascade Permanent Account Deletion (Firestore + Directory Roles + Registrations + Local/IndexedDB + Firebase Auth)
  const deleteAccountPermanently = useCallback(
    async (currentPassword?: string): Promise<boolean> => {
      const currentUser = auth.currentUser ?? user;
      if (!currentUser) return false;
      const uid = currentUser.uid;
      const hasPasswordProvider = currentUser.providerData.some((p) => p.providerId === 'password');
      const hasGoogleProvider = currentUser.providerData.some((p) => p.providerId === 'google.com');

      try {
        // 0. Pre-flight re-authentication so Firebase Auth deleteUser never fails after Firestore is wiped
        if (hasPasswordProvider && currentUser.email) {
          if (!currentPassword?.trim()) {
            showToast('Please enter your current password to confirm permanent deletion.', 'error');
            return false;
          }
          try {
            const cred = EmailAuthProvider.credential(currentUser.email, currentPassword);
            await reauthenticateWithCredential(currentUser, cred);
          } catch (reauthErr) {
            const code = (reauthErr as { code?: string })?.code ?? '';
            if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
              showToast('Incorrect password. Account deletion was cancelled.', 'error');
            } else {
              showToast('Could not verify your password. Please try again.', 'error');
            }
            return false;
          }
        } else if (hasGoogleProvider) {
          const lastSignInMs = currentUser.metadata.lastSignInTime
            ? Date.parse(currentUser.metadata.lastSignInTime)
            : 0;
          const needsFreshGoogleAuth = !lastSignInMs || Date.now() - lastSignInMs > 4 * 60 * 1000;
          if (needsFreshGoogleAuth) {
            try {
              await reauthenticateWithPopup(currentUser, googleProvider);
            } catch (reauthErr) {
              const code = (reauthErr as { code?: string })?.code ?? '';
              if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
                showToast('Google verification cancelled. Your account was not deleted.', 'info');
              } else {
                showToast(
                  'Please re-authenticate with Google to confirm permanent account deletion.',
                  'error'
                );
              }
              return false;
            }
          }
        }

        deletingAccountRef.current = true;

        if (currentUser.emailVerified) {
          // 1. Delete all of the user's event registrations and safely decrement public event counters
          const regsSnap = await getDocs(
            query(collection(db, 'registrations'), where('userId', '==', uid), limit(100))
          );

          for (const regDoc of regsSnap.docs) {
            const reg = regDoc.data() as EventRegistration;
            const counterRef = doc(db, 'eventCounts', reg.eventId);
            const counterSnap = await getDoc(counterRef).catch(() => null);
            const expectedDocId = `${reg.eventId}_${uid}`;
            const canDecrementCounter =
              Boolean(counterSnap?.exists()) &&
              ((counterSnap?.data() as { count?: number } | undefined)?.count ?? 0) > 0 &&
              (isAdmin || regDoc.id === expectedDocId);

            try {
              const regBatch = writeBatch(db);
              regBatch.delete(regDoc.ref);
              if (canDecrementCounter && counterSnap?.exists()) {
                const cur = (counterSnap.data() as { count?: number }).count ?? 0;
                regBatch.update(counterRef, {
                  count: Math.max(0, cur - 1),
                  updatedAt: serverTimestamp(),
                });
              }
              await regBatch.commit();
            } catch {
              // Fallback: guarantee registration is deleted even if counter changed concurrently
              await deleteDoc(regDoc.ref).catch(() => {});
            }
          }

          // 2-5. Find ALL directoryAppointments held by uid directly in Firestore + atomically wipe profile, CNIC, role request, avatar, admin role & slots
          try {
            const [apptsSnap, verSnap, reqSnap, adminSnap, avatarSnap] = await Promise.all([
              getDocs(
                query(
                  collection(db, 'directoryAppointments'),
                  where('visibility', '==', 'public'),
                  limit(100)
                )
              ).catch(() => null),
              getDoc(doc(db, 'users', uid, 'private', 'verification')).catch(() => null),
              getDoc(doc(db, 'roleApprovalRequests', uid)).catch(() => null),
              getDoc(doc(db, 'admins', uid)).catch(() => null),
              getDoc(doc(db, 'memberAvatars', uid)).catch(() => null),
            ]);

            const cleanupBatch = writeBatch(db);
            const queuedSlotIds = new Set<string>();

            if (apptsSnap) {
              apptsSnap.docs.forEach((d) => {
                const appt = d.data() as DirectoryAppointment;
                if (appt.userId === uid) {
                  cleanupBatch.delete(d.ref);
                  queuedSlotIds.add(d.id);
                }
              });
            }

            for (const slot of DIRECTORY_SLOTS) {
              const appt = directoryAppointments[slot.slotId];
              if (appt && appt.userId === uid && !queuedSlotIds.has(slot.slotId)) {
                cleanupBatch.delete(doc(db, 'directoryAppointments', slot.slotId));
                queuedSlotIds.add(slot.slotId);
              }
            }

            if (verSnap?.exists()) {
              cleanupBatch.delete(doc(db, 'users', uid, 'private', 'verification'));
            }
            if (reqSnap?.exists()) {
              cleanupBatch.delete(doc(db, 'roleApprovalRequests', uid));
            }
            if (adminSnap?.exists()) {
              cleanupBatch.delete(doc(db, 'admins', uid));
            }
            const dirRoleSnap = await getDoc(doc(db, 'directoryRoles', uid)).catch(() => null);
            if (dirRoleSnap?.exists()) {
              cleanupBatch.delete(doc(db, 'directoryRoles', uid));
            }
            if (avatarSnap?.exists()) {
              cleanupBatch.delete(doc(db, 'memberAvatars', uid));
            }
            cleanupBatch.delete(doc(db, 'users', uid));

            await cleanupBatch.commit();
          } catch (err) {
            handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
          }
        }

        // 6. Permanently clear localStorage, IndexedDB blobs, and in-memory session state
        localVault.purgeUser(uid);
        await clearOfflineMediaDb();
        syncedExecCardRef.current = null;
        setProfile(null);
        setCachedProfile(null);
        setCnicVerification(null);
        setUserRole('Member');
        setMyRegistrations([]);
        setVotedPolls({});
        setLikedMemoryIds([]);
        setOfflineNoteIds([]);

        // 7. Permanently delete Firebase Auth account (with clean auth/requires-recent-login handling)
        const activeAuthUser = auth.currentUser ?? currentUser;
        try {
          await deleteUser(activeAuthUser);
        } catch (authErr) {
          const code = (authErr as { code?: string })?.code ?? '';
          if (code === 'auth/requires-recent-login') {
            let deletedAfterReauth = false;
            if (hasGoogleProvider) {
              try {
                const cred = await reauthenticateWithPopup(activeAuthUser, googleProvider);
                await deleteUser(cred.user);
                deletedAfterReauth = true;
              } catch {
                // Fall through to signOut + user notice
              }
            } else if (hasPasswordProvider && activeAuthUser.email && currentPassword) {
              try {
                const cred = EmailAuthProvider.credential(activeAuthUser.email, currentPassword);
                const refreshed = await reauthenticateWithCredential(activeAuthUser, cred);
                await deleteUser(refreshed.user);
                deletedAfterReauth = true;
              } catch {
                // Fall through to signOut + user notice
              }
            }
            if (!deletedAfterReauth) {
              await signOut(auth);
              showToast(
                'All profile data and roles were wiped. Please sign in once more to finish deleting your login credential.',
                'info'
              );
              return true;
            }
          } else {
            await signOut(auth);
          }
        }

        showToast(
          'Your account, roles, 3D Digital ID, CNIC record, registrations, and offline data have been permanently deleted.',
          'info'
        );
        return true;
      } catch (err) {
        showToast('Could not complete permanent account deletion. Please try again.', 'error');
        console.error('Permanent deletion error:', err);
        return false;
      } finally {
        deletingAccountRef.current = false;
      }
    },
    [user, isAdmin, directoryAppointments, showToast]
  );

  // Super Admin Exclusive: Permanently wipe any user's Firestore profile, CNIC, admin role, directory slots & registrations
  const deleteUserAccountBySuperAdmin = useCallback(
    async (targetUser: UserProfile): Promise<boolean> => {
      if (!user || !isSuperAdmin) {
        showToast('Only the Super Admin can permanently remove another user account.', 'error');
        return false;
      }
      if (targetUser.uid === user.uid) {
        showToast(
          'To delete your own account, use 3D ID & Profile Settings → Delete Account Permanently.',
          'info'
        );
        return false;
      }

      const targetUid = targetUser.uid;
      const displayName = targetUser.studentName || targetUser.displayName || targetUser.email || 'User';

      try {
        // 1. Delete all of the user's event registrations and safely decrement eventCounts
        const regsSnap = await getDocs(
          query(collection(db, 'registrations'), where('userId', '==', targetUid), limit(100))
        ).catch(() => null);

        if (regsSnap) {
          for (const regDoc of regsSnap.docs) {
            const reg = regDoc.data() as EventRegistration;
            const counterRef = doc(db, 'eventCounts', reg.eventId);
            const counterSnap = await getDoc(counterRef).catch(() => null);
            try {
              const regBatch = writeBatch(db);
              regBatch.delete(regDoc.ref);
              if (counterSnap?.exists()) {
                const cur = (counterSnap.data() as { count?: number }).count ?? 0;
                if (cur > 0) {
                  regBatch.update(counterRef, {
                    count: Math.max(0, cur - 1),
                    updatedAt: serverTimestamp(),
                  });
                }
              }
              await regBatch.commit();
            } catch {
              await deleteDoc(regDoc.ref).catch(() => {});
            }
          }
        }

        // 2-5. Atomically delete all directoryAppointments slots, private CNIC record, role request, avatar, admins record, and users profile
        const [apptsSnap, verSnap, reqSnap, adminSnap, avatarSnap] = await Promise.all([
          getDocs(
            query(
              collection(db, 'directoryAppointments'),
              where('visibility', '==', 'public'),
              limit(100)
            )
          ).catch(() => null),
          getDoc(doc(db, 'users', targetUid, 'private', 'verification')).catch(() => null),
          getDoc(doc(db, 'roleApprovalRequests', targetUid)).catch(() => null),
          getDoc(doc(db, 'admins', targetUid)).catch(() => null),
          getDoc(doc(db, 'memberAvatars', targetUid)).catch(() => null),
        ]);

        const batch = writeBatch(db);
        const queuedSlotIds = new Set<string>();

        if (apptsSnap) {
          apptsSnap.docs.forEach((d) => {
            const appt = d.data() as DirectoryAppointment;
            if (appt.userId === targetUid) {
              batch.delete(d.ref);
              queuedSlotIds.add(d.id);
            }
          });
        }

        for (const slot of DIRECTORY_SLOTS) {
          const appt = directoryAppointments[slot.slotId];
          if (appt && appt.userId === targetUid && !queuedSlotIds.has(slot.slotId)) {
            batch.delete(doc(db, 'directoryAppointments', slot.slotId));
            queuedSlotIds.add(slot.slotId);
          }
        }

        if (verSnap?.exists()) {
          batch.delete(doc(db, 'users', targetUid, 'private', 'verification'));
        }
        if (reqSnap?.exists()) {
          batch.delete(doc(db, 'roleApprovalRequests', targetUid));
        }
        if (adminSnap?.exists()) {
          batch.delete(doc(db, 'admins', targetUid));
        }
        const dirRoleSnap = await getDoc(doc(db, 'directoryRoles', targetUid)).catch(() => null);
        if (dirRoleSnap?.exists()) {
          batch.delete(doc(db, 'directoryRoles', targetUid));
        }
        if (avatarSnap?.exists()) {
          batch.delete(doc(db, 'memberAvatars', targetUid));
        }
        batch.delete(doc(db, 'users', targetUid));

        await batch.commit();
        showToast(
          `Permanently deleted ${displayName}'s profile, private CNIC record, and all assigned roles.`,
          'success'
        );
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${targetUid}`);
        return false;
      }
    },
    [user, isSuperAdmin, directoryAppointments, showToast]
  );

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
      if (!user || !isAdminOrMentor) {
        showToast('Only Super Admin, President, VP, Supervisor, or Mentor can delete events.', 'error');
        return;
      }
      const existingEvt = events.find((e) => e.id === eventId);
      try {
        await deleteDoc(doc(db, 'events', eventId));
        try {
          await deleteDoc(doc(db, 'eventBanners', eventId));
        } catch {
          // Ignore if no banner exists
        }
        try {
          await setDoc(doc(db, 'auditLogs', `log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`), {
            action: 'delete_event',
            actorUid: user.uid,
            actorEmail: (user.email || '').slice(0, 200),
            actorRole: isSuperAdmin ? 'Super Admin' : userRole,
            targetUid: '',
            targetName: (existingEvt?.title || eventId).slice(0, 120),
            slotId: '',
            roleTitle: 'Event Schedule',
            details: `Deleted event "${(existingEvt?.title || eventId).slice(0, 120)}"`,
            createdAt: serverTimestamp(),
          });
        } catch {
          // Non-blocking audit log write
        }
        showToast('Event removed from cloud schedule.', 'info');
      } catch (err) {
        showToast('Could not delete event. Please verify your permissions and try again.', 'error');
        handleFirestoreError(err, OperationType.DELETE, `events/${eventId}`);
      }
    },
    [user, isAdminOrMentor, isSuperAdmin, userRole, events, showToast]
  );

  // Executive & Finance Team Budget Ledger (President, VP, Super Admin & Finance Team manage figures & receipts)
  const saveExecutiveBudgetAdmin = useCallback(
    async (input: {
      eventId: string;
      eventTitle: string;
      allocatedAmount: number;
      actualExpenditure: number;
      breakdownNotes: string;
      receiptUrl?: string;
      receiptName?: string;
    }): Promise<{ ok: boolean; error?: string }> => {
      if (!user || (!isPresidentOrVP && !isFinanceMember)) {
        const msg = 'Only the President, Vice President, Super Admin, or Finance Team can update financial ledgers.';
        showToast(msg, 'error');
        return { ok: false, error: msg };
      }
      const ref = doc(db, 'executiveBudgets', input.eventId);
      try {
        const snap = await getDoc(ref);
        const allocated = Math.max(0, Number(input.allocatedAmount) || 0);
        const spent = Math.max(0, Number(input.actualExpenditure) || 0);
        const notes = input.breakdownNotes.trim().slice(0, 1500);
        const title = input.eventTitle.trim().slice(0, 140);
        const receiptUrl = (input.receiptUrl ?? '').trim().slice(0, 1000);
        const receiptName = (input.receiptName ?? '').trim().slice(0, 140);

        if (snap.exists()) {
          await updateDoc(ref, {
            eventTitle: title,
            allocatedAmount: allocated,
            actualExpenditure: spent,
            breakdownNotes: notes,
            receiptUrl,
            receiptName,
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
            receiptUrl,
            receiptName,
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
        try {
          await setDoc(doc(db, 'auditLogs', `log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`), {
            action: 'finance_update',
            actorUid: user.uid,
            actorEmail: (user.email || '').slice(0, 200),
            actorRole: isSuperAdmin ? 'Super Admin' : isFinanceMember ? myDirectoryRole?.roleTitle || 'Finance Team' : userRole,
            targetUid: '',
            targetName: title.slice(0, 120),
            slotId: myDirectoryRole?.slotId || '',
            roleTitle: 'Finance Ledger',
            details: `Updated ledger for "${title.slice(0, 80)}" (Alloc PKR ${allocated.toLocaleString()}, Spent PKR ${spent.toLocaleString()})${receiptName ? ` • Receipt: ${receiptName}` : ''}`.slice(0, 600),
            createdAt: serverTimestamp(),
          });
        } catch {
          // Non-blocking audit log write
        }
        showToast(`Financial ledger updated for "${title}" and queued for executive approval.`, 'success');
        return { ok: true };
      } catch (err) {
        const msg = 'Could not save ledger. Confirm your role permissions and deployed Firestore rules.';
        showToast(msg, 'error');
        handleFirestoreError(err, OperationType.WRITE, `executiveBudgets/${input.eventId}`);
        return { ok: false, error: msg };
      }
    },
    [user, isPresidentOrVP, isFinanceMember, isSuperAdmin, userRole, myDirectoryRole, showToast]
  );

  // Executive Finance Approval & Revision Portal (President, Faculty Supervisor & Super Admin)
  const submitSupervisorAuditAdmin = useCallback(
    async (input: {
      eventId: string;
      eventTitle: string;
      auditStatus: Extract<BudgetAuditStatus, 'approved' | 'revision_requested'>;
      supervisorComment: string;
    }): Promise<{ ok: boolean; error?: string }> => {
      if (!user || !isFinanceApprover) {
        const msg = 'Only the President, Faculty Supervisor, or Super Admin can approve or reject financial budgets.';
        showToast(msg, 'error');
        return { ok: false, error: msg };
      }
      const ref = doc(db, 'executiveBudgets', input.eventId);
      const auditedAt = new Date().toISOString().slice(0, 19).replace('T', ' ');
      const roleLabel = isSuperAdmin ? 'Super Admin' : userRole;
      const auditorName = (profile?.studentName || user.displayName || roleLabel).slice(0, 100);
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
            receiptUrl: '',
            receiptName: '',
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
        try {
          await setDoc(doc(db, 'auditLogs', `log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`), {
            action: input.auditStatus === 'approved' ? 'finance_approve' : 'finance_reject',
            actorUid: user.uid,
            actorEmail: (user.email || '').slice(0, 200),
            actorRole: roleLabel,
            targetUid: '',
            targetName: input.eventTitle.slice(0, 120),
            slotId: '',
            roleTitle: 'Finance Approval',
            details: `${input.auditStatus === 'approved' ? 'Approved' : 'Requested revision on'} budget for "${input.eventTitle.slice(0, 80)}"${comment ? `: ${comment.slice(0, 300)}` : ''}`.slice(0, 600),
            createdAt: serverTimestamp(),
          });
        } catch {
          // Non-blocking audit log write
        }
        showToast(
          input.auditStatus === 'approved'
            ? `Budget officially approved by ${roleLabel} for "${input.eventTitle}".`
            : `Revision requested with ${roleLabel} remarks for "${input.eventTitle}".`,
          'success'
        );
        return { ok: true };
      } catch (err) {
        const msg = 'Could not record budget decision. Please verify your permissions and try again.';
        showToast(msg, 'error');
        handleFirestoreError(err, OperationType.WRITE, `executiveBudgets/${input.eventId}`);
        return { ok: false, error: msg };
      }
    },
    [user, isFinanceApprover, isSuperAdmin, userRole, profile, showToast]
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

  // Executive Signatures for Official E-Certificates (President, Vice President, Supervisor & Super Admin ONLY)
  const saveExecutiveSignaturesAdmin = useCallback(
    async (input: {
      presidentName: string;
      presidentSignature: string;
      supervisorName: string;
      supervisorSignature: string;
    }) => {
      if (!user || !isAdmin) {
        showToast(
          'Only President, Vice President, and Supervisor can manage Executive Signatures.',
          'error'
        );
        return;
      }
      const effectiveRole: AdminRole =
        userRole === 'President' || userRole === 'Vice President' || userRole === 'Supervisor'
          ? userRole
          : 'President';

      const ref = doc(db, 'societyConfig', 'signatures');
      const payload = {
        presidentName: input.presidentName.trim().slice(0, 100),
        presidentSignature: input.presidentSignature.trim(),
        supervisorName: input.supervisorName.trim().slice(0, 100),
        supervisorSignature: input.supervisorSignature.trim(),
        visibility: 'public' as const,
        updatedBy: user.uid,
        updatedByRole: effectiveRole,
        updatedAt: serverTimestamp(),
      };
      try {
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await updateDoc(ref, {
            presidentName: payload.presidentName,
            presidentSignature: payload.presidentSignature,
            supervisorName: payload.supervisorName,
            supervisorSignature: payload.supervisorSignature,
            updatedBy: payload.updatedBy,
            updatedByRole: payload.updatedByRole,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, payload);
        }
        showToast(
          'Executive signatures saved and synced for all verified E-Certificates.',
          'success'
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'societyConfig/signatures');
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

  const deletePollAdmin = useCallback(
    async (poll: SocietyPoll) => {
      if (!user || !isAdminOrMentor) {
        showToast('Only Super Admin, President, VP, Supervisor, or Mentor can delete polls.', 'error');
        return;
      }
      try {
        await deleteDoc(doc(db, 'polls', poll.id));
        try {
          await setDoc(doc(db, 'auditLogs', `log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`), {
            action: 'delete_poll',
            actorUid: user.uid,
            actorEmail: (user.email || '').slice(0, 200),
            actorRole: isSuperAdmin ? 'Super Admin' : userRole,
            targetUid: '',
            targetName: poll.question.slice(0, 120),
            slotId: '',
            roleTitle: 'Society Poll',
            details: `Deleted poll "${poll.question.slice(0, 120)}"`,
            createdAt: serverTimestamp(),
          });
        } catch {
          // Non-blocking audit log write
        }
        showToast('Poll permanently deleted.', 'info');
      } catch (err) {
        showToast('Could not delete poll. Please verify your permissions and try again.', 'error');
        handleFirestoreError(err, OperationType.DELETE, `polls/${poll.id}`);
      }
    },
    [user, isAdminOrMentor, isSuperAdmin, userRole, showToast]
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

  const createWorkspaceItem = useCallback(
    async (input: {
      wing: WorkspaceWing;
      itemType: WorkspaceItemType;
      title: string;
      description: string;
      linkUrl?: string;
      amount?: number;
      receiptName?: string;
      status?: WorkspaceItemStatus;
      assignedSlotId?: string;
      visibility?: 'public' | 'executive';
    }): Promise<{ ok: boolean; error?: string }> => {
      if (!user || (!isAdmin && myActiveWing !== input.wing)) {
        const msg = `You must hold an active ${input.wing} or Executive role to add items here.`;
        showToast(msg, 'error');
        return { ok: false, error: msg };
      }
      const cleanTitle = input.title.trim().slice(0, 160);
      if (cleanTitle.length < 2) {
        const msg = 'Please enter a descriptive title (at least 2 characters).';
        showToast(msg, 'error');
        return { ok: false, error: msg };
      }
      const itemId = `ws-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const authorName = (profile?.studentName || user.displayName || 'Organizer').slice(0, 100);
      const authorRole = (
        isSuperAdmin ? 'Super Admin' : isAdmin ? userRole : myDirectoryRole?.roleTitle || input.wing
      ).slice(0, 100);
      const defaultStatus: WorkspaceItemStatus =
        input.wing === 'Production' ? 'todo' : 'draft';
      const payload: Record<string, unknown> = {
        wing: input.wing,
        itemType: input.itemType,
        title: cleanTitle,
        description: input.description.trim().slice(0, 1500),
        linkUrl: (input.linkUrl ?? '').trim().slice(0, 1000),
        status: input.status ?? defaultStatus,
        assignedSlotId: (input.assignedSlotId ?? myDirectoryRole?.slotId ?? '').slice(0, 64),
        authorUid: user.uid,
        authorName,
        authorRole,
        reviewerNote: '',
        visibility: input.visibility ?? (input.wing === 'Finance' ? 'executive' : 'public'),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (typeof input.amount === 'number' && !Number.isNaN(input.amount)) {
        payload.amount = Math.max(0, input.amount);
      }
      if (input.receiptName !== undefined && input.receiptName.trim().length > 0) {
        payload.receiptName = input.receiptName.trim().slice(0, 140);
      }
      try {
        await setDoc(doc(db, 'workspaceItems', itemId), payload);
        try {
          await setDoc(doc(db, 'auditLogs', `log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`), {
            action: 'workspace_action',
            actorUid: user.uid,
            actorEmail: (user.email || '').slice(0, 200),
            actorRole: authorRole.slice(0, 60),
            targetUid: '',
            targetName: cleanTitle.slice(0, 120),
            slotId: myDirectoryRole?.slotId || '',
            roleTitle: input.wing,
            details: `Created ${input.itemType.replace('_', ' ')}: "${cleanTitle.slice(0, 90)}"`,
            createdAt: serverTimestamp(),
          });
        } catch {
          // Non-blocking audit log write
        }
        showToast(`Saved "${cleanTitle}" to ${input.wing} workspace.`, 'success');
        return { ok: true };
      } catch (err) {
        const msg = 'Could not save workspace item. Check your role assignment and try again.';
        showToast(msg, 'error');
        handleFirestoreError(err, OperationType.CREATE, `workspaceItems/${itemId}`);
        return { ok: false, error: msg };
      }
    },
    [user, isAdmin, isSuperAdmin, userRole, myActiveWing, myDirectoryRole, profile, showToast]
  );

  const updateWorkspaceItem = useCallback(
    async (
      item: WorkspaceItem,
      patch: Partial<{
        title: string;
        description: string;
        linkUrl: string;
        amount: number;
        receiptName: string;
        status: WorkspaceItemStatus;
        assignedSlotId: string;
        reviewerNote: string;
        visibility: 'public' | 'executive';
      }>
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!user) return { ok: false, error: 'Sign in required.' };
      const updateData: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      if (patch.title !== undefined) updateData.title = patch.title.trim().slice(0, 160);
      if (patch.description !== undefined)
        updateData.description = patch.description.trim().slice(0, 1500);
      if (patch.linkUrl !== undefined) updateData.linkUrl = patch.linkUrl.trim().slice(0, 1000);
      if (patch.amount !== undefined) updateData.amount = Math.max(0, Number(patch.amount) || 0);
      if (patch.receiptName !== undefined)
        updateData.receiptName = patch.receiptName.trim().slice(0, 140);
      if (patch.status !== undefined) updateData.status = patch.status;
      if (patch.assignedSlotId !== undefined)
        updateData.assignedSlotId = patch.assignedSlotId.slice(0, 64);
      if (patch.reviewerNote !== undefined)
        updateData.reviewerNote = patch.reviewerNote.trim().slice(0, 600);
      if (patch.visibility !== undefined) updateData.visibility = patch.visibility;

      try {
        await updateDoc(doc(db, 'workspaceItems', item.id), updateData);
        try {
          await setDoc(doc(db, 'auditLogs', `log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`), {
            action: 'workspace_action',
            actorUid: user.uid,
            actorEmail: (user.email || '').slice(0, 200),
            actorRole: (
              isSuperAdmin ? 'Super Admin' : isAdmin ? userRole : myDirectoryRole?.roleTitle || item.wing
            ).slice(0, 60),
            targetUid: item.authorUid,
            targetName: (patch.title || item.title).slice(0, 120),
            slotId: myDirectoryRole?.slotId || '',
            roleTitle: item.wing,
            details: `Updated "${item.title.slice(0, 80)}"${patch.status ? ` → ${patch.status}` : ''}`.slice(0, 600),
            createdAt: serverTimestamp(),
          });
        } catch {
          // Non-blocking audit log write
        }
        showToast(`Updated "${patch.title || item.title}".`, 'success');
        return { ok: true };
      } catch (err) {
        const msg = 'Could not update item. Verify you have authority for this action.';
        showToast(msg, 'error');
        handleFirestoreError(err, OperationType.UPDATE, `workspaceItems/${item.id}`);
        return { ok: false, error: msg };
      }
    },
    [user, isAdmin, isSuperAdmin, userRole, myDirectoryRole, showToast]
  );

  const deleteWorkspaceItem = useCallback(
    async (item: WorkspaceItem): Promise<{ ok: boolean; error?: string }> => {
      if (!user || (!isAdmin && item.authorUid !== user.uid)) {
        const msg = 'Only Executives or the item author can delete this entry.';
        showToast(msg, 'error');
        return { ok: false, error: msg };
      }
      try {
        await deleteDoc(doc(db, 'workspaceItems', item.id));
        showToast(`Removed "${item.title}".`, 'info');
        return { ok: true };
      } catch (err) {
        const msg = 'Could not delete item. Please try again.';
        showToast(msg, 'error');
        handleFirestoreError(err, OperationType.DELETE, `workspaceItems/${item.id}`);
        return { ok: false, error: msg };
      }
    },
    [user, isAdmin, showToast]
  );

  const recordMentorReview = useCallback(
    async (roleTitle: string, details: string) => {
      if (!user || !isAdminOrMentor) {
        showToast('Only Mentors and Executive Admins can log performance reviews.', 'error');
        return;
      }
      const cleanDetails = details.trim().slice(0, 600);
      if (cleanDetails.length < 4) {
        showToast('Please enter a brief performance review note.', 'error');
        return;
      }
      const logId = `log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      try {
        await setDoc(doc(db, 'auditLogs', logId), {
          action: 'mentor_review',
          actorUid: user.uid,
          actorEmail: (user.email || '').slice(0, 200),
          actorRole: isSuperAdmin ? 'Super Admin' : userRole,
          targetUid: '',
          targetName: roleTitle.slice(0, 120),
          slotId: '',
          roleTitle: roleTitle.slice(0, 100),
          details: cleanDetails,
          createdAt: serverTimestamp(),
        });
        showToast('Performance review logged to audit trail.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `auditLogs/${logId}`);
      }
    },
    [user, isAdminOrMentor, isSuperAdmin, userRole, showToast]
  );

  const value: GatewayContextValue = {
    user,
    authReady,
    authLoading,
    profile,
    cachedProfile,
    cnicVerification,
    myRoleRequest,
    roleApprovalRequests,
    pendingRoleRequestsCount,
    userRole,
    isSuperAdmin,
    isPresident,
    isVicePresident,
    isAdmin,
    isMentor,
    isAdminOrMentor,
    isPresidentOrVP,
    isSupervisor,
    isFinanceMember,
    isFinanceApprover,
    canAccessBudget,
    myDirectoryRole,
    myActiveWing,
    isCnicVerifiedExec,
    canManageRoleSlot,
    getUserActiveRole,
    theme,
    toggleTheme,
    largeText,
    toggleLargeText,
    authModalOpen,
    authModalTab,
    openAuthModal,
    closeAuthModal,
    needsEmailVerification,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    sendPasswordReset,
    resendVerificationEmail,
    refreshEmailVerification,
    signOutUser,
    events,
    eventBanners,
    eventCounts,
    executiveBudgets,
    helpline,
    executiveSignatures,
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
    auditLogs,
    workspaceItems,
    adminRoster,
    directoryAppointments,
    memberAvatars,
    registeredUsers,
    resolveMemberAvatar,
    uploadMemberAvatar,
    removeMemberAvatar,
    saveStudentId,
    submitCnicVerification,
    approveRoleRequestSuperAdmin,
    rejectRoleRequestSuperAdmin,
    fetchUserCnicAdmin,
    approveUserCnicAdmin,
    appointDirectorySlot,
    vacateDirectorySlot,
    revokeUserRole,
    deleteAccountPermanently,
    deleteUserAccountBySuperAdmin,
    signDeclarationPledge,
    registerForEvent,
    validateAndCheckInPass,
    saveEventAdmin,
    toggleEventStatusAdmin,
    deleteEventAdmin,
    saveExecutiveBudgetAdmin,
    submitSupervisorAuditAdmin,
    saveHelplineAdmin,
    saveExecutiveSignaturesAdmin,
    createPollAdmin,
    togglePollStatusAdmin,
    deletePollAdmin,
    voteOnPoll,
    createMemoryPost,
    toggleLikeMemory,
    uploadStudyMaterial,
    recordMaterialDownload,
    publishNotificationAdmin,
    markAllNotificationsRead,
    submitAnonymousFeedback,
    updateFeedbackAdmin,
    recordMentorReview,
    createWorkspaceItem,
    updateWorkspaceItem,
    deleteWorkspaceItem,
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
