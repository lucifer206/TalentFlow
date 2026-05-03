export enum UserRole {
  RECRUITER = 'Recruiter',
  HR_MANAGER = 'HR_Manager',
  HR_HEAD = 'HR_Head',
}

export enum ApplicationStage {
  NEW = 'New',
  SCREEN = 'Screen',
  INTERVIEW = 'Interview',
  OFFER = 'Offer',
  HIRED = 'Hired',
  REJECTED = 'Rejected',
}

export enum ApplicationStatus {
  ACTIVE = 'Active',
  SNOOZED = 'Snoozed',
  ARCHIVED = 'Archived',
}

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  displayName: string;
  photoURL?: string;
  createdAt: any;
}

export interface Candidate {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  currentTitle?: string;
  currentCompany?: string;
  linkedinUrl?: string;
  resumeUrl?: string;
  enrichmentData?: any;
  jobId?: string;
  recruiterId?: string;
  stage?: ApplicationStage;
  createdAt: any;
  updatedAt: any;
}

export interface Job {
  id: string;
  jobCode: string;
  title: string;
  department: string;
  team: string;
  description: string;
  skills: string[];
  essentialQualifications: string;
  preferredQualifications: string;
  keywords: string[];
  status: 'Open' | 'Closed';
  createdById: string;
  createdAt: any;
}

export interface Application {
  id: string;
  candidateId: string;
  jobId: string;
  stage: ApplicationStage;
  status: ApplicationStatus;
  recruiterId: string;
  snoozedUntil?: any;
  createdAt: any;
  updatedAt: any;
}

export interface TimelineEvent {
  id: string;
  applicationId: string;
  type: 'Call' | 'Meeting' | 'Note' | 'StageTransition' | 'FollowUp';
  date: any;
  description: string;
  createdBy: string;
  createdAt: any;
}

export enum ActivityType {
  CALL = 'Call',
  FOLLOWUP_CALL = 'Followup call',
  INTERVIEW = 'Interview',
}

export enum ActivityStatus {
  SCHEDULED = 'Scheduled',
  COMPLETED = 'Completed',
}

export interface Activity {
  id: string;
  type: ActivityType;
  status: ActivityStatus;
  candidateId: string;
  candidateName: string;
  candidateEmail: string;
  scheduledAt: any;
  createdBy: string;
  createdAt: any;
  updatedAt: any;
}
