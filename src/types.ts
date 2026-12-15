export type Department = 'EE' | 'BMET';
export type AdminRole = 'President' | 'Vice President' | 'Supervisor';
export type UserRole = AdminRole | 'Member';
export type EventCategory = 'Academic' | 'Technical' | 'Sports' | 'Cultural' | 'Social' | 'Operations';
export type EventStatus = 'live' | 'pending' | 'completed';
export type DirectoryGroup = 'Executive' | 'Finance' | 'Secretariat' | 'JuniorCore' | 'Production';
export type BudgetAuditStatus = 'pending_review' | 'approved' | 'revision_requested';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  studentName: string;
  rollNumber: string;
  department: Department | '';
  sessionSpan: string;
  pledgeSigned: boolean;
  pledgeSignedAt: string;
  cnicVerified: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CnicVerification {
  uid: string;
  cnic: string;
  requestedRole: AdminRole;
  status: 'pending' | 'verified';
  verifiedAt: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type RoleApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface RoleApprovalRequest {
  uid: string;
  requestedRole: AdminRole;
  maskedCnic: string;
  studentName: string;
  email: string;
  rollNumber: string;
  department: 'EE' | 'BMET' | 'Faculty' | '';
  status: RoleApprovalStatus;
  reviewedBy: string;
  reviewedAt: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DirectorySlot {
  slotId: string;
  roleTitle: string;
  group: DirectoryGroup;
  sessionTarget: string;
  focus: string;
  executiveAdminRole?: AdminRole;
}

export interface DirectoryAppointment {
  slotId: string;
  roleTitle: string;
  group: DirectoryGroup;
  userId: string;
  studentName: string;
  rollNumber: string;
  department: 'EE' | 'BMET' | 'Faculty' | '';
  sessionSpan: string;
  contactEmail: string;
  photoURL?: string;
  appointedBy: string;
  visibility: 'public';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MemberAvatarRecord {
  uid: string;
  imageData: string;
  updatedBy: string;
  visibility: 'public';
  updatedAt?: unknown;
}

export interface AdminRecord {
  uid: string;
  email: string;
  name: string;
  role: AdminRole;
  assignedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SocietyEvent {
  id: string;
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
  visibility: 'public';
  createdBy: string;
  isOfficialPdf?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EventBannerRecord {
  eventId: string;
  imageData: string;
  updatedBy: string;
  visibility: 'public';
  updatedAt?: unknown;
}

export interface ExecutiveBudget {
  eventId: string;
  eventTitle: string;
  allocatedAmount: number;
  actualExpenditure: number;
  breakdownNotes: string;
  auditStatus: BudgetAuditStatus;
  supervisorComment: string;
  auditedBy: string;
  auditedByName: string;
  auditedAt: string;
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HelplineConfig {
  campusSecurity: string;
  medicalCenter: string;
  departmentDesk: string;
  additionalHelplineLabel: string;
  additionalHelplineNumber: string;
  visibility: 'public';
  updatedBy?: string;
  updatedByRole?: AdminRole;
  updatedAt?: unknown;
}

export interface ExecutiveSignaturesConfig {
  presidentName: string;
  presidentSignature: string;
  supervisorName: string;
  supervisorSignature: string;
  visibility: 'public';
  updatedBy?: string;
  updatedByRole?: AdminRole;
  updatedAt?: unknown;
}

export interface EventRegistration {
  id: string;
  eventId: string;
  eventTitle: string;
  userId: string;
  studentName: string;
  rollNumber: string;
  department: Department;
  sessionSpan: string;
  passCode: string;
  checkedIn: boolean;
  checkedInBy: string;
  checkedInAt: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SocietyPoll {
  id: string;
  question: string;
  description: string;
  options: string[];
  voteCounts: number[];
  totalVotes: number;
  status: 'open' | 'closed';
  visibility: 'public';
  createdBy: string;
  createdByName: string;
  createdByRole: AdminRole;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MemoryPost {
  id: string;
  eventId: string;
  eventTitle: string;
  caption: string;
  mediaType: 'photo' | 'video';
  mediaUrl: string;
  localBlobId: string;
  authorId: string;
  authorName: string;
  authorRoll: string;
  likesCount: number;
  visibility: 'public';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudyMaterial {
  id: string;
  title: string;
  courseCode: string;
  department: 'EE' | 'BMET' | 'Common';
  semester: string;
  uploaderId: string;
  uploaderName: string;
  uploaderRole: string;
  summary: string;
  fileName: string;
  fileType: 'PDF' | 'Notes' | 'Slides' | 'Past Paper' | 'Lab Manual';
  fileSizeLabel: string;
  resourceUrl: string;
  localBlobId: string;
  downloadsCount: number;
  visibility: 'public';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SocietyNotification {
  id: string;
  title: string;
  body: string;
  category: 'Event Alert' | 'Announcement' | 'Poll' | 'Academic' | 'Urgent';
  eventId: string;
  createdBy: string;
  createdByRole: string;
  visibility: 'public';
  createdAt?: unknown;
}

export interface AnonymousFeedback {
  id: string;
  category: 'Suggestion' | 'Academic' | 'Event Idea' | 'Facility' | 'Grievance';
  subject: string;
  message: string;
  department: 'EE' | 'BMET' | 'General';
  status: 'new' | 'reviewed' | 'resolved';
  adminNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ActiveTab = 'home' | 'events' | 'id' | 'hub' | 'directory' | 'budget' | 'superadmin';
