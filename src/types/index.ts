// Types for the educational platform

export type UserStatus = 'enseignant' | 'eleve' | 'etudiant';

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  gender: string;
  dateOfBirth: string;
  studyLevel: string;
  status: UserStatus;
  avatar?: string;
  bannerImage?: string;
  isOnline?: boolean;
  lastSeen?: string;
  createdAt: string;
}

export type ContentVisibility = 'public' | 'private';
export type FileType = 'video' | 'pdf' | 'document' | 'image' | 'audio' | 'link';
export type MediaSourceType = 'upload' | 'external_link' | 'youtube';
export type Discipline = 'mathematique' | 'chimie' | 'physique' | 'biologie' | 'histoire' | 'geographie' | 'francais' | 'anglais' | 'philosophie' | 'informatique' | 'autre';

// Media Item
export interface MediaItem {
  id: string;
  sourceType: MediaSourceType; // 'upload', 'external_link', 'youtube'
  url: string; // Appwrite URL, external link, or YouTube embed URL
  name: string;
  type?: FileType;
}

// Updated Course interface with new properties
export interface Course {
  id: string;
  title: string;
  description?: string; // Optional
  visibility: ContentVisibility;
  invitationCode?: string;
  viewsCount: number;
  uniqueViewsCount: number;
  publishedAt: string;
  discipline: Discipline;
  typeFile: FileType;
  mediaUrls: string[]; // Array of Appwrite Storage URLs (legacy)
  mediaItems?: MediaItem[]; // New: Array of media items with source type
  externalLinks?: string[]; // Array of external links
  youtubeLinks?: string[]; // Array of YouTube video links
  isDownloadable: boolean;
  downloadCount: number;
  reportCount: number;
  likeCount: number;
  likedBy: string[]; // Array of user IDs who liked
  mainImageUrl?: string;
  teacherId: string;
  teacherName: string;
  teacherAvatar?: string;
  createdAt: string;
  updatedAt?: string;
}

// Correction for Exercise
export interface ExerciseCorrection {
  id: string;
  exerciseId: string;
  title: string;
  description?: string; // Optional
  visibility: ContentVisibility;
  viewsCount: number;
  uniqueViewsCount: number;
  publishedAt: string;
  discipline: Discipline;
  typeFile: FileType;
  mediaUrls: string[];
  mediaItems?: MediaItem[];
  externalLinks?: string[];
  youtubeLinks?: string[];
  isDownloadable: boolean;
  downloadCount: number;
  reportCount: number;
  teacherId: string;
  createdAt: string;
  updatedAt?: string;
}

// Updated Exercise interface
export interface Exercise {
  id: string;
  title: string;
  description?: string; // Optional
  visibility: ContentVisibility;
  invitationCode?: string;
  viewsCount: number;
  uniqueViewsCount: number;
  publishedAt: string;
  discipline: Discipline;
  typeFile: FileType;
  mediaUrls: string[];
  mediaItems?: MediaItem[];
  externalLinks?: string[];
  youtubeLinks?: string[];
  isDownloadable: boolean;
  downloadCount: number;
  reportCount: number;
  likeCount: number;
  likedBy: string[]; // Array of user IDs who liked
  hasCorrection: boolean;
  correctionIncluded: boolean; // True if correction is in same file, false if separate
  correctionId?: string;
  teacherId: string;
  teacherName: string;
  teacherAvatar?: string;
  createdAt: string;
  updatedAt?: string;
}

// Test Question Types
export type QuestionType = 'multiple-choice' | 'single-answer';

export interface TestQuestion {
  id: string;
  question: string;
  type: QuestionType;
  options: string[]; // For multiple choice
  correctAnswers: number[]; // Array of correct answer indices
  points: number;
}

// Updated Test interface
export interface Test {
  id: string;
  title: string;
  description: string;
  visibility: ContentVisibility;
  invitationCode?: string;
  questions: TestQuestion[];
  duration: number; // in minutes
  discipline: Discipline;
  participantCount: number;
  retakeCount: number;
  likeCount: number;
  likedBy: string[]; // Array of user IDs who liked
  viewsCount: number;
  uniqueViewsCount: number;
  publishedAt: string;
  teacherId: string;
  teacherName: string;
  teacherAvatar?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  receiverId: string;
  content: string;
  fileUrl?: string;
  fileType?: string;
  fileName?: string;
  createdAt: string;
  read: boolean;
}

export interface Conversation {
  id: string;
  participants: string[];
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: Record<string, number>;
  createdAt: string;
}

export interface TestResult {
  id: string;
  testId: string;
  studentId: string;
  score: number;
  totalPoints: number;
  answers: number[];
  completedAt: string;
}

// View tracking
export interface ViewSession {
  id: string;
  contentId: string;
  contentType: 'course' | 'exercise' | 'test';
  sessionId: string;
  userId?: string;
  ipAddress: string;
  country?: string;
  region?: string;
  city?: string;
  timestamp: string;
}

// Test tracking
export interface TestPassed {
  id: string;
  testId: string;
  userId?: string;
  sessionId: string;
  score: number;
  totalPoints: number;
  answers: number[];
  ipAddress: string;
  country?: string;
  region?: string;
  city?: string;
  location?: string;
  browser?: string;
  device?: string;
  os?: string;
  completedAt: string;
  isRestart: boolean;
}

// Comments
export interface Comment {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  contentType: 'course' | 'exercise' | 'test';
  contentId: string;
  text: string;
  createdAt: string;
  updatedAt?: string;
}

// Subscriptions
export interface Subscription {
  id: string;
  subscriberId: string; // User who is subscribing
  subscribedToId: string; // User being subscribed to
  subscribedAt: string;
}

// Notifications
export type NotificationType = 'new_course' | 'new_exercise' | 'new_test' | 'new_comment' | 'new_subscriber';

export interface Notification {
  id: string;
  userId: string; // User who receives the notification
  type: NotificationType;
  title: string;
  message: string;
  contentType?: 'course' | 'exercise' | 'test';
  contentId?: string;
  fromUserId?: string;
  fromUserName?: string;
  fromUserAvatar?: string;
  read: boolean;
  createdAt: string;
}
