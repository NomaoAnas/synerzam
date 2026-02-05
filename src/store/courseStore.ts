import { create } from 'zustand';
import { Course, Discipline } from '../types';
import { courseService, CreateCourseData } from '../services/courseService';
import { collection, query, where, orderBy, onSnapshot, limit as fbLimit } from 'firebase/firestore';
import { db } from '../services/firebase';

interface CourseStore {
  courses: Course[];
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
  toggleLike: (courseId: string, userId: string) => Promise<void>;
  clearError: () => void;
  setCurrentCourse: (course: Course | null) => void;
}

export const useCourseStore = create<CourseStore>((set, get) => ({
  courses: [],
  currentCourse: null,
  loading: false,
  error: null,
  unsubscribe: null,

  createCourse: async (courseData, teacherId, teacherName, teacherAvatar) => {
    set({ loading: true, error: null });
    try {
      const courseId = await courseService.createCourse(courseData, teacherId, teacherName, teacherAvatar);
      set({ loading: false });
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
    // Ne recharger que si le cache est vide
    const { courses } = get();
    if (courses.length > 0 && !disciplineFilter && !limitCount) {
      return;
    }
    
    set({ loading: true, error: null });
    try {
      const courses = await courseService.getPublicCourses(disciplineFilter, limitCount);
      set({ courses, loading: false });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch courses';
      set({ loading: false, error: errorMessage });
    }
  },

  subscribeToPublicCourses: (disciplineFilter, limitCount) => {
    const { unsubscribe } = get();
    if (unsubscribe) unsubscribe();

    const constraints: any[] = [
      where('visibility', '==', 'public'),
      orderBy('publishedAt', 'desc')
    ];

    if (disciplineFilter) {
      constraints.splice(1, 0, where('discipline', '==', disciplineFilter));
    }

    if (limitCount) {
      constraints.push(fbLimit(limitCount));
    }

    const q = query(collection(db, 'courses'), ...constraints);
    
    const unsub = onSnapshot(q, (snapshot) => {
      const courses = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Course[];
      set({ courses, loading: false });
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
      const courses = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Course[];
      set({ courses, loading: false });
    }, (error) => {
      console.error('Error in teacher courses subscription:', error);
      set({ error: error.message, loading: false });
    });

    set({ unsubscribe: unsub });
    return unsub;
  },

  fetchTeacherCourses: async (teacherId) => {
    set({ loading: true, error: null });
    console.log('CourseStore - Fetching courses for teacher:', teacherId);
    try {
      const courses = await courseService.getCoursesByTeacher(teacherId);
      console.log('CourseStore - Courses fetched:', courses);
      set({ courses, loading: false });
    } catch (error) {
      console.error('CourseStore - Error fetching courses:', error);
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
      const { courses, currentCourse } = get();
      if (currentCourse?.id === courseId) {
        set({ currentCourse: { ...currentCourse, ...updates }, loading: false });
      }
      
      const updatedCourses = courses.map(course =>
        course.id === courseId ? { ...course, ...updates } : course
      );
      set({ courses: updatedCourses, loading: false });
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
      const { courses } = get();
      const updatedCourses = courses.filter(course => course.id !== courseId);
      set({ courses: updatedCourses, currentCourse: null, loading: false });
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
      await courseService.toggleLike(courseId, userId);
      
      // Update local state
      const { currentCourse } = get();
      if (currentCourse?.id === courseId) {
        const isLiked = currentCourse.likedBy?.includes(userId);
        const newLikedBy = isLiked
          ? currentCourse.likedBy.filter(id => id !== userId)
          : [...(currentCourse.likedBy || []), userId];
        
        set({
          currentCourse: {
            ...currentCourse,
            likedBy: newLikedBy,
            likeCount: newLikedBy.length,
          }
        });
      }
    } catch (error) {
      console.error('Failed to toggle like:', error);
      throw error;
    }
  },

  clearError: () => set({ error: null }),
  setCurrentCourse: (course) => set({ currentCourse: course }),
}));
