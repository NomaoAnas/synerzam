import { create } from 'zustand';
import { Test, TestQuestion, Discipline } from '../types';
import { testService, CreateTestData, TestAttempt } from '../services/testService';
import { collection, query, where, orderBy, onSnapshot, limit as fbLimit } from 'firebase/firestore';
import { db } from '../services/firebase';

interface TestStore {
  tests: Test[];
  currentTest: Test | null;
  currentAttempts: TestAttempt[];
  loading: boolean;
  error: string | null;
  unsubscribe: (() => void) | null;

  // Actions
  createTest: (testData: CreateTestData, teacherId: string, teacherName: string, teacherAvatar?: string) => Promise<string>;
  fetchTest: (testId: string) => Promise<void>;
  fetchPublicTests: (disciplineFilter?: Discipline, limitCount?: number) => Promise<void>;
  fetchTeacherTests: (teacherId: string) => Promise<void>;
  fetchTestByInvitationCode: (code: string) => Promise<void>;
  subscribeToPublicTests: (disciplineFilter?: Discipline, limitCount?: number) => () => void;
  subscribeToTeacherTests: (teacherId: string) => () => void;
  updateTest: (testId: string, updates: Partial<Test>) => Promise<void>;
  deleteTest: (testId: string) => Promise<void>;
  submitTestAttempt: (testId: string, userId: string, userName: string, answers: { [questionId: string]: number[] }, duration: number) => Promise<string>;
  fetchUserTestAttempts: (testId: string, userId: string) => Promise<void>;
  fetchTestAttempts: (testId: string) => Promise<void>;
  getTestStatistics: (testId: string) => Promise<any>;
  incrementViewCount: (testId: string, isUniqueView?: boolean) => Promise<void>;
  incrementParticipantCount: (testId: string) => Promise<void>;
  incrementRestartCount: (testId: string) => Promise<void>;
  clearError: () => void;
  setCurrentTest: (test: Test | null) => void;
}

export const useTestStore = create<TestStore>((set, get) => ({
  tests: [],
  currentTest: null,
  currentAttempts: [],
  loading: false,
  error: null,
  unsubscribe: null,

  createTest: async (testData, teacherId, teacherName, teacherAvatar) => {
    set({ loading: true, error: null });
    try {
      const testId = await testService.createTest(testData, teacherId, teacherName, teacherAvatar);
      set({ loading: false });
      return testId;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create test';
      set({ loading: false, error: errorMessage });
      throw error;
    }
  },

  fetchTest: async (testId) => {
    set({ loading: true, error: null });
    try {
      const test = await testService.getTest(testId);
      set({ currentTest: test, loading: false });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch test';
      set({ loading: false, error: errorMessage });
    }
  },

  fetchPublicTests: async (disciplineFilter, limitCount) => {
    // Ne recharger que si le cache est vide
    const { tests } = get();
    if (tests.length > 0 && !disciplineFilter && !limitCount) {
      return;
    }
    
    set({ loading: true, error: null });
    try {
      const tests = await testService.getPublicTests(disciplineFilter, limitCount);
      set({ tests, loading: false });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch tests';
      set({ loading: false, error: errorMessage });
    }
  },

  subscribeToPublicTests: (disciplineFilter, limitCount) => {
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

    const q = query(collection(db, 'tests'), ...constraints);
    
    const unsub = onSnapshot(q, (snapshot) => {
      const tests = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Test[];
      set({ tests, loading: false });
    }, (error) => {
      console.error('Error in tests subscription:', error);
      set({ error: error.message, loading: false });
    });

    set({ unsubscribe: unsub });
    return unsub;
  },

  subscribeToTeacherTests: (teacherId) => {
    const { unsubscribe } = get();
    if (unsubscribe) unsubscribe();

    const q = query(
      collection(db, 'tests'),
      where('teacherId', '==', teacherId),
      orderBy('publishedAt', 'desc')
    );
    
    const unsub = onSnapshot(q, (snapshot) => {
      const tests = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Test[];
      set({ tests, loading: false });
    }, (error) => {
      console.error('Error in teacher tests subscription:', error);
      set({ error: error.message, loading: false });
    });

    set({ unsubscribe: unsub });
    return unsub;
  },

  fetchTeacherTests: async (teacherId) => {
    set({ loading: true, error: null });
    try {
      const tests = await testService.getTestsByTeacher(teacherId);
      set({ tests, loading: false });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch teacher tests';
      set({ loading: false, error: errorMessage });
    }
  },

  fetchTestByInvitationCode: async (code) => {
    set({ loading: true, error: null });
    try {
      const test = await testService.getTestByInvitationCode(code);
      set({ currentTest: test, loading: false });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch test';
      set({ loading: false, error: errorMessage });
    }
  },

  updateTest: async (testId, updates) => {
    set({ loading: true, error: null });
    try {
      await testService.updateTest(testId, updates);
      
      // Update local state
      const { tests, currentTest } = get();
      if (currentTest?.id === testId) {
        set({ currentTest: { ...currentTest, ...updates }, loading: false });
      }
      
      const updatedTests = tests.map(test =>
        test.id === testId ? { ...test, ...updates } : test
      );
      set({ tests: updatedTests, loading: false });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update test';
      set({ loading: false, error: errorMessage });
      throw error;
    }
  },

  deleteTest: async (testId) => {
    set({ loading: true, error: null });
    try {
      await testService.deleteTest(testId);
      
      // Update local state
      const { tests } = get();
      const updatedTests = tests.filter(test => test.id !== testId);
      set({ tests: updatedTests, currentTest: null, loading: false });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to delete test';
      set({ loading: false, error: errorMessage });
      throw error;
    }
  },

  submitTestAttempt: async (testId, userId, userName, answers, duration) => {
    set({ loading: true, error: null });
    try {
      const attemptId = await testService.submitTestAttempt(testId, userId, userName, answers, duration);
      set({ loading: false });
      return attemptId;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to submit test';
      set({ loading: false, error: errorMessage });
      throw error;
    }
  },

  fetchUserTestAttempts: async (testId, userId) => {
    set({ loading: true, error: null });
    try {
      const attempts = await testService.getUserTestAttempts(testId, userId);
      set({ currentAttempts: attempts, loading: false });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch attempts';
      set({ loading: false, error: errorMessage });
    }
  },

  fetchTestAttempts: async (testId) => {
    set({ loading: true, error: null });
    try {
      const attempts = await testService.getTestAttempts(testId);
      set({ currentAttempts: attempts, loading: false });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch attempts';
      set({ loading: false, error: errorMessage });
    }
  },

  getTestStatistics: async (testId) => {
    try {
      return await testService.getTestStatistics(testId);
    } catch (error) {
      console.error('Failed to get test statistics:', error);
      return null;
    }
  },

  incrementViewCount: async (testId, isUniqueView) => {
    try {
      await testService.incrementViewCount(testId, isUniqueView);
    } catch (error) {
      console.error('Failed to increment view count:', error);
    }
  },

  incrementParticipantCount: async (testId) => {
    try {
      await testService.incrementParticipantCount(testId);
    } catch (error) {
      console.error('Failed to increment participant count:', error);
    }
  },

  incrementRestartCount: async (testId) => {
    try {
      await testService.incrementRestartCount(testId);
    } catch (error) {
      console.error('Failed to increment restart count:', error);
    }
  },

  clearError: () => set({ error: null }),
  setCurrentTest: (test) => set({ currentTest: test }),
}));
