import { create } from 'zustand';
import { Course, Discipline } from '../types';
import { courseService, CreateCourseData } from '../services/courseService';
import { collection, query, where, orderBy, onSnapshot, limit as fbLimit, type QueryConstraint } from 'firebase/firestore';
import { db } from '../services/firebase';
import { SHARED_VISIBILITIES } from '../lib/visibility';
import { isBook } from '../lib/books';

/** Cours et ouvrages partagent la collection `courses` : on les sépare ici. */
const split = (items: Course[]) => ({
  courses: items.filter((item) => !isBook(item)),
  books: items.filter(isBook),
});

interface CourseStore {
  /** Cours publics : accueil, listes, recherche, profils. */
  courses: Course[];
  /** Ouvrages publics : livres, dictionnaires, œuvres, mémoires, modèles. */
  books: Course[];
  /** Cours de l'enseignant connecté, personnels compris : Studio, paramètres. */
  teacherCourses: Course[];
  /** Ouvrages de l'enseignant connecté, personnels compris. */
  teacherBooks: Course[];
  /** Horodatage du dernier chargement de la liste publique. */
  publicLoadedAt: number;
  currentCourse: Course | null;
  loading: boolean;
  error: string | null;
  unsubscribe: (() => void) | null;

  // Actions
  createCourse: (courseData: CreateCourseData, teacherId: string, teacherName: string, teacherAvatar?: string) => Promise<string>;
  fetchCourse: (courseId: string) => Promise<void>;
  fetchPublicCourses: (disciplineFilter?: Discipline, limitCount?: number) => Promise<void>;
  fetchTeacherCourses: (teacherId: string) => Promise<void>;
  fetchCourseByInvitationCode: (code: string) => Promise<void>;
  subscribeToPublicCourses: (disciplineFilter?: Discipline, limitCount?: number) => () => void;
  subscribeToTeacherCourses: (teacherId: string) => () => void;
  updateCourse: (courseId: string, teacherId: string, updates: Partial<Course>) => Promise<void>;
  deleteCourse: (courseId: string, teacherId: string) => Promise<void>;
  incrementViewCount: (courseId: string, isUniqueView?: boolean) => Promise<void>;
  incrementDownloadCount: (courseId: string) => Promise<void>;
  incrementReportCount: (courseId: string) => Promise<void>;
  toggleLike: (courseId: string, userId: string) => Promise<{ liked: boolean; likeCount: number }>;
  clearError: () => void;
  setCurrentCourse: (course: Course | null) => void;
}

export const useCourseStore = create<CourseStore>((set, get) => ({
  courses: [],
  books: [],
  teacherCourses: [],
  teacherBooks: [],
  publicLoadedAt: 0,
  currentCourse: null,
  loading: false,
  error: null,
  unsubscribe: null,

  createCourse: async (courseData, teacherId, teacherName, teacherAvatar) => {
    set({ loading: true, error: null });
    try {
      const courseId = await courseService.createCourse(courseData, teacherId, teacherName, teacherAvatar);
      set({ loading: false, publicLoadedAt: 0 });
      return courseId;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create course';
      set({ loading: false, error: errorMessage });
      throw error;
    }
  },

  fetchCourse: async (courseId) => {
    set({ loading: true, error: null });
    try {
      const course = await courseService.getCourse(courseId);
      set({ currentCourse: course, loading: false });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch course';
      set({ loading: false, error: errorMessage });
    }
  },

  fetchPublicCourses: async (disciplineFilter, limitCount) => {
    // Liste publique gardée une minute : au-delà, on la recharge pour faire
    // apparaître les nouveaux dépôts.
    const { courses, books, publicLoadedAt } = get();
    if (courses.length + books.length > 0 && !disciplineFilter && !limitCount && Date.now() - publicLoadedAt < 60_000) {
      return;
    }

    set({ loading: true, error: null });
    try {
      const items = await courseService.getAllCourses(disciplineFilter, limitCount);
      set({ ...split(items), loading: false, publicLoadedAt: disciplineFilter || limitCount ? 0 : Date.now() });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch courses';
      set({ loading: false, error: errorMessage });
    }
  },

  subscribeToPublicCourses: (disciplineFilter, limitCount) => {
    const { unsubscribe } = get();
    if (unsubscribe) unsubscribe();

    // Jamais les documents personnels : les règles refuseraient la requête.
    const constraints: QueryConstraint[] = [
      where('visibility', 'in', SHARED_VISIBILITIES),
      orderBy('publishedAt', 'desc')
    ];

    if (disciplineFilter) {
      constraints.unshift(where('discipline', '==', disciplineFilter));
    }

    if (limitCount) {
      constraints.push(fbLimit(limitCount));
    }

    const q = query(collection(db, 'courses'), ...constraints);

    const unsub = onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Course[];
      set({ ...split(items), loading: false });
    }, (error) => {
      console.error('Error in courses subscription:', error);
      set({ error: error.message, loading: false });
    });

    set({ unsubscribe: unsub });
    return unsub;
  },

  subscribeToTeacherCourses: (teacherId) => {
    const { unsubscribe } = get();
    if (unsubscribe) unsubscribe();

    const q = query(
      collection(db, 'courses'),
      where('teacherId', '==', teacherId),
      orderBy('publishedAt', 'desc')
    );

    const unsub = onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Course[];
      const { courses, books } = split(items);
      set({ teacherCourses: courses, teacherBooks: books, loading: false });
    }, (error) => {
      console.error('Error in teacher courses subscription:', error);
      set({ error: error.message, loading: false });
    });

    set({ unsubscribe: unsub });
    return unsub;
  },

  fetchTeacherCourses: async (teacherId) => {
    set({ loading: true, error: null });
    try {
      const { courses, books } = split(await courseService.getCoursesByTeacher(teacherId));
      set({ teacherCourses: courses, teacherBooks: books, loading: false });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch teacher courses';
      set({ loading: false, error: errorMessage });
    }
  },

  fetchCourseByInvitationCode: async (code) => {
    set({ loading: true, error: null });
    try {
      const course = await courseService.getCourseByInvitationCode(code);
      set({ currentCourse: course, loading: false });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch course';
      set({ loading: false, error: errorMessage });
    }
  },

  updateCourse: async (courseId, teacherId, updates) => {
    set({ loading: true, error: null });
    try {
      await courseService.updateCourse(courseId, teacherId, updates);

      // Update local state
      const { currentCourse } = get();
      if (currentCourse?.id === courseId) {
        set({ currentCourse: { ...currentCourse, ...updates }, loading: false });
      }

      // Un document devenu personnel quitte les listes publiques.
      const patch = (list: Course[]) =>
        list.map((course) => (course.id === courseId ? { ...course, ...updates } : course));
      const shared = (list: Course[]) => patch(list).filter((course) => course.visibility !== 'personal');
      set({
        courses: shared(get().courses),
        books: shared(get().books),
        teacherCourses: patch(get().teacherCourses),
        teacherBooks: patch(get().teacherBooks),
        publicLoadedAt: 0,
        loading: false,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update course';
      set({ loading: false, error: errorMessage });
      throw error;
    }
  },

  deleteCourse: async (courseId, teacherId) => {
    set({ loading: true, error: null });
    try {
      await courseService.deleteCourse(courseId, teacherId);

      // Update local state
      const without = (list: Course[]) => list.filter((course) => course.id !== courseId);
      const { courses, books, teacherCourses, teacherBooks } = get();
      set({
        courses: without(courses),
        books: without(books),
        teacherCourses: without(teacherCourses),
        teacherBooks: without(teacherBooks),
        currentCourse: null,
        loading: false,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to delete course';
      set({ loading: false, error: errorMessage });
      throw error;
    }
  },

  incrementViewCount: async (courseId, isUniqueView) => {
    try {
      await courseService.incrementViewCount(courseId, isUniqueView);
    } catch (error) {
      console.error('Failed to increment view count:', error);
    }
  },

  incrementDownloadCount: async (courseId) => {
    try {
      await courseService.incrementDownloadCount(courseId);
    } catch (error) {
      console.error('Failed to increment download count:', error);
    }
  },

  incrementReportCount: async (courseId) => {
    try {
      await courseService.incrementReportCount(courseId);
    } catch (error) {
      console.error('Failed to increment report count:', error);
    }
  },

  toggleLike: async (courseId, userId) => {
    try {
      const result = await courseService.toggleLike(courseId, userId);

      // Les statistiques sont maintenant séparées, pas besoin de mettre à jour le cours
      // Si nécessaire, on pourrait récupérer les statistiques séparément

      return result;
    } catch (error) {
      console.error('Failed to toggle like:', error);
      throw error;
    }
  },

  clearError: () => set({ error: null }),
  setCurrentCourse: (course) => set({ currentCourse: course }),
}));
