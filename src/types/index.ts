// Types for the educational platform

export type UserRole = 'teacher' | 'student' | 'pupil';

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  gender: string;
  dateOfBirth: string;
  studyLevel: string;
  role: UserRole;
  avatar?: string;
  bannerImage?: string;
  isOnline?: boolean;
  lastSeen?: string;
  createdAt: string;
  
  // Nouveaux champs de paramètres
  language?: string; // 'fr', 'en', 'es', etc.
  country?: string;
  city?: string;
  interests?: string[]; // Array of Discipline values
  
  // Préférences de visibilité du profil
  showEmail?: boolean;
  showCountry?: boolean;
  showCity?: boolean;
  showInterests?: boolean;
  showDateOfBirth?: boolean;
}

/** `personal` : bibliothèque personnelle, visible par l'auteur seul (voir lib/visibility). */
export type ContentVisibility = 'public' | 'private' | 'personal';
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

/** Ouvrages : livres, dictionnaires, œuvres, mémoires, modèles… (voir lib/books). */
export type BookType = 'livre' | 'dictionnaire' | 'oeuvre' | 'memoire' | 'modele' | 'autre';

export interface BookInfo {
  type: BookType;
  /** Auteur de l'ouvrage, distinct de la personne qui le dépose. */
  author?: string;
  publisher?: string;
  year?: number;
}

// Updated Course interface (SANS statistiques - séparées dans CourseStatistics)
// Un ouvrage est rangé dans la même collection, distingué par docType: 'book'.
export interface Course {
  id: string;
  title: string;
  description?: string; // Optional
  visibility: ContentVisibility;
  invitationCode?: string;
  publishedAt: string;
  discipline: Discipline;
  typeFile: FileType;
  mediaUrls: string[]; // Array of Appwrite Storage URLs (legacy)
  mediaItems?: MediaItem[]; // New: Array of media items with source type
  externalLinks?: string[]; // Array of external links
  youtubeLinks?: string[]; // Array of YouTube video links
  isDownloadable: boolean;
  reportCount: number;
  mainImageUrl?: string;
  /** « book » pour un ouvrage ; absent ou « course » pour un cours. */
  docType?: 'course' | 'book';
  /** Ouvrages : type, auteur, éditeur, année. */
  book?: BookInfo;
  /** Ouvrages : la personne qui le dépose a déclaré avoir le droit de le partager. */
  rightsConfirmed?: boolean;
  teacherId: string;
  teacherName: string;
  teacherAvatar?: string;
  createdAt: string;
  updatedAt?: string;
}

// Statistiques de cours (collection séparée)
export interface CourseStatistics {
  id: string; // Même ID que le cours
  courseId: string;
  viewsCount: number;
  uniqueViewsCount: number;
  downloadCount: number;
  likeCount: number;
  likedBy: string[]; // Array of user IDs who liked
  updatedAt: string;
}

// Correction for Exercise (SANS statistiques)
export interface ExerciseCorrection {
  id: string;
  exerciseId: string;
  title: string;
  description?: string; // Optional
  visibility: ContentVisibility;
  publishedAt: string;
  discipline: Discipline;
  typeFile: FileType;
  mediaUrls: string[];
  mediaItems?: MediaItem[];
  externalLinks?: string[];
  youtubeLinks?: string[];
  isDownloadable: boolean;
  reportCount: number;
  teacherId: string;
  createdAt: string;
  updatedAt?: string;
}

// Updated Exercise interface (SANS statistiques)
export interface Exercise {
  id: string;
  title: string;
  description?: string; // Optional
  visibility: ContentVisibility;
  invitationCode?: string;
  publishedAt: string;
  discipline: Discipline;
  typeFile: FileType;
  mediaUrls: string[];
  mediaItems?: MediaItem[];
  externalLinks?: string[];
  youtubeLinks?: string[];
  isDownloadable: boolean;
  reportCount: number;
  hasCorrection: boolean;
  correctionIncluded: boolean; // True if correction is in same file, false if separate
  correctionId?: string;
  /** Vignette : première page du document, générée au dépôt. */
  mainImageUrl?: string;
  /** « exam » pour un sujet d'examen ; absent ou « exercise » pour un exercice. */
  docType?: DocumentKind;
  /** Sujets d'examen : épreuve, année, session. */
  exam?: ExamInfo;
  teacherId: string;
  teacherName: string;
  teacherAvatar?: string;
  createdAt: string;
  updatedAt?: string;
}

// Statistiques d'exercice (collection séparée)
export interface ExerciseStatistics {
  id: string; // Même ID que l'exercice
  exerciseId: string;
  viewsCount: number;
  uniqueViewsCount: number;
  downloadCount: number;
  likeCount: number;
  likedBy: string[]; // Array of user IDs who liked
  updatedAt: string;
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

// Updated Test interface (SANS statistiques)
export interface Test {
  id: string;
  title: string;
  description: string;
  visibility: ContentVisibility;
  invitationCode?: string;
  questions: TestQuestion[];
  duration: number; // in minutes
  discipline: Discipline;
  publishedAt: string;
  teacherId: string;
  teacherName: string;
  teacherAvatar?: string;
  createdAt: string;
  updatedAt?: string;
}

// Statistiques de test (collection séparée)
export interface TestStatistics {
  id: string; // Même ID que le test
  testId: string;
  viewsCount: number;
  uniqueViewsCount: number;
  participantCount: number;
  retakeCount: number;
  likeCount: number;
  likedBy: string[]; // Array of user IDs who liked
  updatedAt: string;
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

// Test Attempts - Pour suivre les multiples essais d'un test
export interface TestAttempt {
  id: string;
  testId: string;
  testTitle: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  score: number;
  totalPoints: number;
  percentage: number;
  answers: number[][];
  attemptNumber: number;
  completedAt: string;
  duration?: number; // temps passé en minutes
}

// User Test Summary - Résumé des tests passés par un utilisateur
export interface UserTestSummary {
  id: string; // userId + testId
  testId: string;
  testTitle: string;
  userId: string;
  totalAttempts: number;
  bestScore: number;
  latestScore: number;
  bestPercentage: number;
  latestPercentage: number;
  totalPoints: number;
  firstAttemptDate: string;
  lastAttemptDate: string;
  attempts: TestAttempt[];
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

// Feedbacks
export interface Feedback {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  contentType: 'course' | 'exercise' | 'test';
  contentId: string;
  rating: number; // 1-5 stars
  comment: string;
  createdAt: string;
  updatedAt?: string;
}

// View Synchronization Queue (local storage / IndexedDB)
export interface ViewSyncQueue {
  contentId: string;
  contentType: 'course' | 'exercise' | 'test';
  sessionId: string;
  userId?: string;
  timestamp: number;
  synced: boolean;
}

// Sujets d'examen : rangés avec les exercices, distingués par docType
export type DocumentKind = 'exercise' | 'exam';
export type ExamType = 'bac' | 'brevet' | 'concours' | 'examen' | 'devoir' | 'interrogation';

export interface ExamInfo {
  type: ExamType;
  year: number;
  /** « Session principale », « Session de contrôle »… */
  session?: string;
  /** Section ou série : « Sciences expérimentales »… */
  track?: string;
}
