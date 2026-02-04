import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  limit,
  increment,
  Timestamp,
  QueryConstraint
} from 'firebase/firestore';
import { db } from './firebase';
import { Test, TestQuestion, Discipline } from '../types';

const TESTS_COLLECTION = 'tests';
const TEST_RESULTS_COLLECTION = 'test_results';

export interface CreateTestData {
  title: string;
  description: string;
  visibility: 'public' | 'private';
  discipline: Discipline;
  questions: TestQuestion[];
  duration: number;
  invitationCode?: string;
}

export interface TestAttempt {
  id: string;
  testId: string;
  userId: string;
  userName: string;
  answers: { [questionId: string]: number[] }; // Question ID -> selected answer indices
  score: number;
  totalPoints: number;
  completedAt: string;
  duration: number; // actual time taken in minutes
}

class TestService {
  /**
   * Create a new test
   */
  async createTest(
    testData: CreateTestData,
    teacherId: string,
    teacherName: string,
    teacherAvatar?: string
  ): Promise<string> {
    try {
      const testRef = doc(collection(db, TESTS_COLLECTION));
      const now = Timestamp.now().toDate().toISOString();

      const test: Test = {
        id: testRef.id,
        ...testData,
        viewsCount: 0,
        uniqueViewsCount: 0,
        participantCount: 0,
        retakeCount: 0,
        likeCount: 0,
        likedBy: [],
        publishedAt: now,
        teacherId,
        teacherName,
        teacherAvatar,
        createdAt: now,
      };

      // Remove undefined fields to avoid Firestore errors
      const testToSave = Object.fromEntries(
        Object.entries(test).filter(([_, v]) => v !== undefined)
      );

      await setDoc(testRef, testToSave);
      return testRef.id;
    } catch (error) {
      console.error('Error creating test:', error);
      throw new Error('Failed to create test');
    }
  }

  /**
   * Get a test by ID
   */
  async getTest(testId: string): Promise<Test | null> {
    try {
      const testRef = doc(db, TESTS_COLLECTION, testId);
      const testDoc = await getDoc(testRef);

      if (!testDoc.exists()) {
        return null;
      }

      return testDoc.data() as Test;
    } catch (error) {
      console.error('Error getting test:', error);
      throw new Error('Failed to get test');
    }
  }

  /**
   * Get all public tests
   */
  async getPublicTests(
    disciplineFilter?: Discipline,
    limitCount: number = 50
  ): Promise<Test[]> {
    try {
      const constraints: QueryConstraint[] = [
        where('visibility', '==', 'public'),
        orderBy('publishedAt', 'desc'),
        limit(limitCount)
      ];

      if (disciplineFilter) {
        constraints.splice(1, 0, where('discipline', '==', disciplineFilter));
      }

      const q = query(collection(db, TESTS_COLLECTION), ...constraints);
      const snapshot = await getDocs(q);

      return snapshot.docs.map((doc) => doc.data() as Test);
    } catch (error) {
      console.error('Error getting public tests:', error);
      throw new Error('Failed to get public tests');
    }
  }

  /**
   * Get tests by teacher ID
   */
  async getTestsByTeacher(teacherId: string): Promise<Test[]> {
    try {
      console.log('TestService - Fetching tests for teacherId:', teacherId);
      const q = query(
        collection(db, TESTS_COLLECTION),
        where('teacherId', '==', teacherId)
      );
      
      const snapshot = await getDocs(q);
      console.log('TestService - Snapshot size:', snapshot.size);
      const tests = snapshot.docs.map((doc) => doc.data() as Test);
      // Sort manually
      tests.sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt) : new Date(0);
        const dateB = b.createdAt ? new Date(b.createdAt) : new Date(0);
        return dateB.getTime() - dateA.getTime();
      });
      return tests;
    } catch (error) {
      console.error('Error getting teacher tests:', error);
      throw new Error('Failed to get teacher tests');
    }
  }

  /**
   * Get private test by invitation code
   */
  async getTestByInvitationCode(code: string): Promise<Test | null> {
    try {
      const q = query(
        collection(db, TESTS_COLLECTION),
        where('invitationCode', '==', code),
        where('visibility', '==', 'private'),
        limit(1)
      );

      const snapshot = await getDocs(q);
      if (snapshot.empty) {
        return null;
      }

      return snapshot.docs[0].data() as Test;
    } catch (error) {
      console.error('Error getting test by invitation code:', error);
      throw new Error('Failed to get test by invitation code');
    }
  }

  /**
   * Update test
   */
  async updateTest(
    testId: string,
    updates: Partial<Test>
  ): Promise<void> {
    try {
      const testRef = doc(db, TESTS_COLLECTION, testId);
      await updateDoc(testRef, {
        ...updates,
        updatedAt: Timestamp.now().toDate().toISOString(),
      });
    } catch (error) {
      console.error('Error updating test:', error);
      throw new Error('Failed to update test');
    }
  }

  /**
   * Delete test
   */
  async deleteTest(testId: string): Promise<void> {
    try {
      const testRef = doc(db, TESTS_COLLECTION, testId);
      await deleteDoc(testRef);
    } catch (error) {
      console.error('Error deleting test:', error);
      throw new Error('Failed to delete test');
    }
  }

  /**
   * Submit test attempt
   */
  async submitTestAttempt(
    testId: string,
    userId: string,
    userName: string,
    answers: { [questionId: string]: number[] },
    duration: number
  ): Promise<string> {
    try {
      const test = await this.getTest(testId);
      if (!test) {
        throw new Error('Test not found');
      }

      // Calculate score
      let score = 0;
      let totalPoints = 0;

      test.questions.forEach((question) => {
        totalPoints += question.points;
        const userAnswers = answers[question.id] || [];
        
        // Check if answers match
        const correctAnswers = question.correctAnswers.sort();
        const sortedUserAnswers = userAnswers.sort();
        
        if (
          correctAnswers.length === sortedUserAnswers.length &&
          correctAnswers.every((val, index) => val === sortedUserAnswers[index])
        ) {
          score += question.points;
        }
      });

      // Save attempt
      const attemptRef = doc(collection(db, TEST_RESULTS_COLLECTION));
      const now = Timestamp.now().toDate().toISOString();

      const attempt: TestAttempt = {
        id: attemptRef.id,
        testId,
        userId,
        userName,
        answers,
        score,
        totalPoints,
        completedAt: now,
        duration,
      };

      await setDoc(attemptRef, attempt);

      // Check if it's a retake by this user
      const previousAttempts = await this.getUserTestAttempts(testId, userId);
      const isRetake = previousAttempts.length > 0;

      // Update test statistics
      const testRef = doc(db, TESTS_COLLECTION, testId);
      const updates: any = {
        viewsCount: increment(1),
      };

      if (isRetake) {
        updates.retakeCount = increment(1);
      } else {
        updates.participantCount = increment(1);
        updates.uniqueViewsCount = increment(1);
      }

      await updateDoc(testRef, updates);

      return attemptRef.id;
    } catch (error) {
      console.error('Error submitting test attempt:', error);
      throw new Error('Failed to submit test attempt');
    }
  }

  /**
   * Get user's test attempts
   */
  async getUserTestAttempts(testId: string, userId: string): Promise<TestAttempt[]> {
    try {
      const q = query(
        collection(db, TEST_RESULTS_COLLECTION),
        where('testId', '==', testId),
        where('userId', '==', userId),
        orderBy('completedAt', 'desc')
      );

      const snapshot = await getDocs(q);
      return snapshot.docs.map((doc) => doc.data() as TestAttempt);
    } catch (error) {
      console.error('Error getting user test attempts:', error);
      throw new Error('Failed to get user test attempts');
    }
  }

  /**
   * Get all attempts for a test
   */
  async getTestAttempts(testId: string): Promise<TestAttempt[]> {
    try {
      const q = query(
        collection(db, TEST_RESULTS_COLLECTION),
        where('testId', '==', testId),
        orderBy('completedAt', 'desc')
      );

      const snapshot = await getDocs(q);
      return snapshot.docs.map((doc) => doc.data() as TestAttempt);
    } catch (error) {
      console.error('Error getting test attempts:', error);
      throw new Error('Failed to get test attempts');
    }
  }

  /**
   * Get test statistics
   */
  async getTestStatistics(testId: string): Promise<{
    totalAttempts: number;
    uniqueParticipants: number;
    averageScore: number;
    highestScore: number;
    lowestScore: number;
  }> {
    try {
      const attempts = await this.getTestAttempts(testId);
      
      if (attempts.length === 0) {
        return {
          totalAttempts: 0,
          uniqueParticipants: 0,
          averageScore: 0,
          highestScore: 0,
          lowestScore: 0,
        };
      }

      const uniqueUsers = new Set(attempts.map(a => a.userId));
      const scores = attempts.map(a => (a.score / a.totalPoints) * 100);

      return {
        totalAttempts: attempts.length,
        uniqueParticipants: uniqueUsers.size,
        averageScore: scores.reduce((a, b) => a + b, 0) / scores.length,
        highestScore: Math.max(...scores),
        lowestScore: Math.min(...scores),
      };
    } catch (error) {
      console.error('Error getting test statistics:', error);
      throw new Error('Failed to get test statistics');
    }
  }

  /**
   * Increment view count
   */
  async incrementViewCount(testId: string, isUniqueView: boolean = false): Promise<void> {
    try {
      const testRef = doc(db, TESTS_COLLECTION, testId);
      const updates: any = {
        viewsCount: increment(1),
      };

      if (isUniqueView) {
        updates.uniqueViewsCount = increment(1);
      }

      await updateDoc(testRef, updates);
    } catch (error) {
      console.error('Error incrementing view count:', error);
      throw new Error('Failed to increment view count');
    }
  }

  /**
   * Increment participant count when a user first takes the test
   */
  async incrementParticipantCount(testId: string): Promise<void> {
    try {
      const testRef = doc(db, TESTS_COLLECTION, testId);
      await updateDoc(testRef, {
        participantCount: increment(1),
      });
    } catch (error) {
      console.error('Error incrementing participant count:', error);
      throw new Error('Failed to increment participant count');
    }
  }

  /**
   * Increment restart count when a user retakes the test
   */
  async incrementRestartCount(testId: string): Promise<void> {
    try {
      const testRef = doc(db, TESTS_COLLECTION, testId);
      await updateDoc(testRef, {
        retakeCount: increment(1),
      });
    } catch (error) {
      console.error('Error incrementing restart count:', error);
      throw new Error('Failed to increment restart count');
    }
  }

  /**
   * Generate a unique invitation code
   */
  generateInvitationCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  /**
   * Generate a unique question ID
   */
  generateQuestionId(): string {
    return `q_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

export const testService = new TestService();
