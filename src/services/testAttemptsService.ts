import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  orderBy,
  Timestamp,
  updateDoc,
  increment
} from 'firebase/firestore';
import { db } from './firebase';
import { TestAttempt, UserTestSummary } from '../types';

const TEST_ATTEMPTS_COLLECTION = 'test_attempts';
const USER_TEST_SUMMARIES_COLLECTION = 'user_test_summaries';

class TestAttemptsService {
  /**
   * Enregistrer un nouvel essai de test
   */
  async recordTestAttempt(
    testId: string,
    testTitle: string,
    userId: string,
    userName: string,
    score: number,
    totalPoints: number,
    answers: number[][],
    userAvatar?: string,
    duration?: number
  ): Promise<string> {
    try {
      const now = Timestamp.now().toDate().toISOString();
      const summaryId = `${userId}_${testId}`;
      
      // Récupérer le résumé existant ou créer un nouveau
      const summaryRef = doc(db, USER_TEST_SUMMARIES_COLLECTION, summaryId);
      const summaryDoc = await getDoc(summaryRef);
      
      let attemptNumber = 1;
      let existingAttempts: TestAttempt[] = [];
      
      if (summaryDoc.exists()) {
        const summary = summaryDoc.data() as UserTestSummary;
        attemptNumber = summary.totalAttempts + 1;
        existingAttempts = summary.attempts || [];
      }
      
      // Créer le nouvel essai
      const attemptRef = doc(collection(db, TEST_ATTEMPTS_COLLECTION));
      const percentage = Math.round((score / totalPoints) * 100);
      
      const attempt: TestAttempt = {
        id: attemptRef.id,
        testId,
        testTitle,
        userId,
        userName,
        userAvatar,
        score,
        totalPoints,
        percentage,
        answers,
        attemptNumber,
        completedAt: now,
        duration,
      };
      
      // Enregistrer l'essai
      await setDoc(attemptRef, attempt);
      
      // Mettre à jour le résumé
      const allAttempts = [...existingAttempts, attempt];
      const bestScore = Math.max(...allAttempts.map(a => a.score));
      const bestPercentage = Math.round((bestScore / totalPoints) * 100);
      
      const summary: UserTestSummary = {
        id: summaryId,
        testId,
        testTitle,
        userId,
        totalAttempts: attemptNumber,
        bestScore,
        latestScore: score,
        bestPercentage,
        latestPercentage: percentage,
        totalPoints,
        firstAttemptDate: summaryDoc.exists() 
          ? (summaryDoc.data() as UserTestSummary).firstAttemptDate 
          : now,
        lastAttemptDate: now,
        attempts: allAttempts,
      };
      
      await setDoc(summaryRef, summary);
      
      return attemptRef.id;
    } catch (error) {
      console.error('Error recording test attempt:', error);
      throw new Error('Failed to record test attempt');
    }
  }
  
  /**
   * Récupérer tous les résumés de tests pour un utilisateur
   */
  async getUserTestSummaries(userId: string): Promise<UserTestSummary[]> {
    try {
      const q = query(
        collection(db, USER_TEST_SUMMARIES_COLLECTION),
        where('userId', '==', userId),
        orderBy('lastAttemptDate', 'desc')
      );
      
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => doc.data() as UserTestSummary);
    } catch (error) {
      console.error('Error fetching user test summaries:', error);
      throw new Error('Failed to fetch user test summaries');
    }
  }
  
  /**
   * Récupérer un résumé de test spécifique pour un utilisateur
   */
  async getUserTestSummary(userId: string, testId: string): Promise<UserTestSummary | null> {
    try {
      const summaryId = `${userId}_${testId}`;
      const summaryRef = doc(db, USER_TEST_SUMMARIES_COLLECTION, summaryId);
      const summaryDoc = await getDoc(summaryRef);
      
      if (!summaryDoc.exists()) {
        return null;
      }
      
      return summaryDoc.data() as UserTestSummary;
    } catch (error) {
      console.error('Error fetching user test summary:', error);
      throw new Error('Failed to fetch user test summary');
    }
  }
  
  /**
   * Récupérer tous les essais d'un test pour un utilisateur
   */
  async getTestAttempts(userId: string, testId: string): Promise<TestAttempt[]> {
    try {
      const q = query(
        collection(db, TEST_ATTEMPTS_COLLECTION),
        where('userId', '==', userId),
        where('testId', '==', testId),
        orderBy('completedAt', 'desc')
      );
      
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => doc.data() as TestAttempt);
    } catch (error) {
      console.error('Error fetching test attempts:', error);
      throw new Error('Failed to fetch test attempts');
    }
  }
  
  /**
   * Récupérer le nombre total d'essais pour un test
   */
  async getTotalTestAttempts(testId: string): Promise<number> {
    try {
      const q = query(
        collection(db, TEST_ATTEMPTS_COLLECTION),
        where('testId', '==', testId)
      );
      
      const snapshot = await getDocs(q);
      return snapshot.docs.length;
    } catch (error) {
      console.error('Error fetching total test attempts:', error);
      return 0;
    }
  }
  
  /**
   * Récupérer la moyenne des scores pour un test
   */
  async getTestAverageScore(testId: string): Promise<{ average: number; totalAttempts: number }> {
    try {
      const q = query(
        collection(db, TEST_ATTEMPTS_COLLECTION),
        where('testId', '==', testId)
      );
      
      const snapshot = await getDocs(q);
      
      if (snapshot.empty) {
        return { average: 0, totalAttempts: 0 };
      }
      
      const attempts = snapshot.docs.map(doc => doc.data() as TestAttempt);
      const totalScore = attempts.reduce((sum, attempt) => sum + attempt.percentage, 0);
      const average = Math.round(totalScore / attempts.length);
      
      return { average, totalAttempts: attempts.length };
    } catch (error) {
      console.error('Error fetching test average score:', error);
      return { average: 0, totalAttempts: 0 };
    }
  }
}

export const testAttemptsService = new TestAttemptsService();
