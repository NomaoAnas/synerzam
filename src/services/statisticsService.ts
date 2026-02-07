import { doc, getDoc, setDoc, updateDoc, increment, arrayUnion, arrayRemove } from 'firebase/firestore';
import { db } from './firebase';
import { CourseStatistics, ExerciseStatistics, TestStatistics } from '@/types';

/**
 * Service pour gérer les statistiques séparées des contenus
 * Cette séparation améliore la sécurité en permettant à tous les utilisateurs
 * de mettre à jour les statistiques sans pouvoir modifier le contenu principal
 */
class StatisticsService {
  
  // ===========================
  // COURSE STATISTICS
  // ===========================
  
  /**
   * Créer les statistiques initiales pour un cours
   */
  async initializeCourseStatistics(courseId: string): Promise<void> {
    const statsRef = doc(db, 'courseStatistics', courseId);
    const initialStats: CourseStatistics = {
      id: courseId,
      courseId,
      viewsCount: 0,
      uniqueViewsCount: 0,
      downloadCount: 0,
      likeCount: 0,
      likedBy: [],
      updatedAt: new Date().toISOString(),
    };
    
    await setDoc(statsRef, initialStats);
  }
  
  /**
   * Récupérer les statistiques d'un cours
   */
  async getCourseStatistics(courseId: string): Promise<CourseStatistics | null> {
    try {
      const statsRef = doc(db, 'courseStatistics', courseId);
      const statsDoc = await getDoc(statsRef);
      
      if (!statsDoc.exists()) {
        // Créer les statistiques si elles n'existent pas
        await this.initializeCourseStatistics(courseId);
        return this.getCourseStatistics(courseId);
      }
      
      return statsDoc.data() as CourseStatistics;
    } catch (error) {
      console.error('Error fetching course statistics:', error);
      return null;
    }
  }
  
  /**
   * Incrémenter le nombre de vues d'un cours
   */
  async incrementCourseViews(courseId: string, isUniqueView: boolean = false): Promise<void> {
    try {
      const statsRef = doc(db, 'courseStatistics', courseId);
      
      // Vérifier si les stats existent
      const statsDoc = await getDoc(statsRef);
      if (!statsDoc.exists()) {
        await this.initializeCourseStatistics(courseId);
      }
      
      const updates: any = {
        viewsCount: increment(1),
        updatedAt: new Date().toISOString(),
      };
      
      if (isUniqueView) {
        updates.uniqueViewsCount = increment(1);
      }
      
      await updateDoc(statsRef, updates);
    } catch (error) {
      console.error('Error incrementing course views:', error);
      throw error;
    }
  }
  
  /**
   * Incrémenter le nombre de téléchargements d'un cours
   */
  async incrementCourseDownloads(courseId: string): Promise<void> {
    try {
      const statsRef = doc(db, 'courseStatistics', courseId);
      await updateDoc(statsRef, {
        downloadCount: increment(1),
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error incrementing course downloads:', error);
      throw error;
    }
  }
  
  /**
   * Liker/Unliker un cours
   */
  async toggleCourseLike(courseId: string, userId: string): Promise<boolean> {
    try {
      const statsRef = doc(db, 'courseStatistics', courseId);
      const statsDoc = await getDoc(statsRef);
      
      if (!statsDoc.exists()) {
        await this.initializeCourseStatistics(courseId);
      }
      
      const stats = statsDoc.data() as CourseStatistics;
      const isLiked = stats?.likedBy?.includes(userId);
      
      if (isLiked) {
        // Unlike
        await updateDoc(statsRef, {
          likeCount: increment(-1),
          likedBy: arrayRemove(userId),
          updatedAt: new Date().toISOString(),
        });
        return false;
      } else {
        // Like
        await updateDoc(statsRef, {
          likeCount: increment(1),
          likedBy: arrayUnion(userId),
          updatedAt: new Date().toISOString(),
        });
        return true;
      }
    } catch (error) {
      console.error('Error toggling course like:', error);
      throw error;
    }
  }
  
  // ===========================
  // EXERCISE STATISTICS
  // ===========================
  
  /**
   * Créer les statistiques initiales pour un exercice
   */
  async initializeExerciseStatistics(exerciseId: string): Promise<void> {
    const statsRef = doc(db, 'exerciseStatistics', exerciseId);
    const initialStats: ExerciseStatistics = {
      id: exerciseId,
      exerciseId,
      viewsCount: 0,
      uniqueViewsCount: 0,
      downloadCount: 0,
      likeCount: 0,
      likedBy: [],
      updatedAt: new Date().toISOString(),
    };
    
    await setDoc(statsRef, initialStats);
  }
  
  /**
   * Récupérer les statistiques d'un exercice
   */
  async getExerciseStatistics(exerciseId: string): Promise<ExerciseStatistics | null> {
    try {
      const statsRef = doc(db, 'exerciseStatistics', exerciseId);
      const statsDoc = await getDoc(statsRef);
      
      if (!statsDoc.exists()) {
        await this.initializeExerciseStatistics(exerciseId);
        return this.getExerciseStatistics(exerciseId);
      }
      
      return statsDoc.data() as ExerciseStatistics;
    } catch (error) {
      console.error('Error fetching exercise statistics:', error);
      return null;
    }
  }
  
  /**
   * Incrémenter le nombre de vues d'un exercice
   */
  async incrementExerciseViews(exerciseId: string, isUniqueView: boolean = false): Promise<void> {
    try {
      const statsRef = doc(db, 'exerciseStatistics', exerciseId);
      
      const statsDoc = await getDoc(statsRef);
      if (!statsDoc.exists()) {
        await this.initializeExerciseStatistics(exerciseId);
      }
      
      const updates: any = {
        viewsCount: increment(1),
        updatedAt: new Date().toISOString(),
      };
      
      if (isUniqueView) {
        updates.uniqueViewsCount = increment(1);
      }
      
      await updateDoc(statsRef, updates);
    } catch (error) {
      console.error('Error incrementing exercise views:', error);
      throw error;
    }
  }
  
  /**
   * Incrémenter le nombre de téléchargements d'un exercice
   */
  async incrementExerciseDownloads(exerciseId: string): Promise<void> {
    try {
      const statsRef = doc(db, 'exerciseStatistics', exerciseId);
      await updateDoc(statsRef, {
        downloadCount: increment(1),
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error incrementing exercise downloads:', error);
      throw error;
    }
  }
  
  /**
   * Liker/Unliker un exercice
   */
  async toggleExerciseLike(exerciseId: string, userId: string): Promise<boolean> {
    try {
      const statsRef = doc(db, 'exerciseStatistics', exerciseId);
      const statsDoc = await getDoc(statsRef);
      
      if (!statsDoc.exists()) {
        await this.initializeExerciseStatistics(exerciseId);
      }
      
      const stats = statsDoc.data() as ExerciseStatistics;
      const isLiked = stats?.likedBy?.includes(userId);
      
      if (isLiked) {
        await updateDoc(statsRef, {
          likeCount: increment(-1),
          likedBy: arrayRemove(userId),
          updatedAt: new Date().toISOString(),
        });
        return false;
      } else {
        await updateDoc(statsRef, {
          likeCount: increment(1),
          likedBy: arrayUnion(userId),
          updatedAt: new Date().toISOString(),
        });
        return true;
      }
    } catch (error) {
      console.error('Error toggling exercise like:', error);
      throw error;
    }
  }
  
  // ===========================
  // TEST STATISTICS
  // ===========================
  
  /**
   * Créer les statistiques initiales pour un test
   */
  async initializeTestStatistics(testId: string): Promise<void> {
    const statsRef = doc(db, 'testStatistics', testId);
    const initialStats: TestStatistics = {
      id: testId,
      testId,
      viewsCount: 0,
      uniqueViewsCount: 0,
      participantCount: 0,
      retakeCount: 0,
      likeCount: 0,
      likedBy: [],
      updatedAt: new Date().toISOString(),
    };
    
    await setDoc(statsRef, initialStats);
  }
  
  /**
   * Récupérer les statistiques d'un test
   */
  async getTestStatistics(testId: string): Promise<TestStatistics | null> {
    try {
      const statsRef = doc(db, 'testStatistics', testId);
      const statsDoc = await getDoc(statsRef);
      
      if (!statsDoc.exists()) {
        await this.initializeTestStatistics(testId);
        return this.getTestStatistics(testId);
      }
      
      return statsDoc.data() as TestStatistics;
    } catch (error) {
      console.error('Error fetching test statistics:', error);
      return null;
    }
  }
  
  /**
   * Incrémenter le nombre de vues d'un test
   */
  async incrementTestViews(testId: string, isUniqueView: boolean = false): Promise<void> {
    try {
      const statsRef = doc(db, 'testStatistics', testId);
      
      const statsDoc = await getDoc(statsRef);
      if (!statsDoc.exists()) {
        await this.initializeTestStatistics(testId);
      }
      
      const updates: any = {
        viewsCount: increment(1),
        updatedAt: new Date().toISOString(),
      };
      
      if (isUniqueView) {
        updates.uniqueViewsCount = increment(1);
      }
      
      await updateDoc(statsRef, updates);
    } catch (error) {
      console.error('Error incrementing test views:', error);
      throw error;
    }
  }
  
  /**
   * Incrémenter le nombre de participants d'un test
   */
  async incrementTestParticipants(testId: string): Promise<void> {
    try {
      const statsRef = doc(db, 'testStatistics', testId);
      await updateDoc(statsRef, {
        participantCount: increment(1),
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error incrementing test participants:', error);
      throw error;
    }
  }
  
  /**
   * Incrémenter le nombre de retakes d'un test
   */
  async incrementTestRetakes(testId: string): Promise<void> {
    try {
      const statsRef = doc(db, 'testStatistics', testId);
      await updateDoc(statsRef, {
        retakeCount: increment(1),
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error incrementing test retakes:', error);
      throw error;
    }
  }
  
  /**
   * Liker/Unliker un test
   */
  async toggleTestLike(testId: string, userId: string): Promise<boolean> {
    try {
      const statsRef = doc(db, 'testStatistics', testId);
      const statsDoc = await getDoc(statsRef);
      
      if (!statsDoc.exists()) {
        await this.initializeTestStatistics(testId);
      }
      
      const stats = statsDoc.data() as TestStatistics;
      const isLiked = stats?.likedBy?.includes(userId);
      
      if (isLiked) {
        await updateDoc(statsRef, {
          likeCount: increment(-1),
          likedBy: arrayRemove(userId),
          updatedAt: new Date().toISOString(),
        });
        return false;
      } else {
        await updateDoc(statsRef, {
          likeCount: increment(1),
          likedBy: arrayUnion(userId),
          updatedAt: new Date().toISOString(),
        });
        return true;
      }
    } catch (error) {
      console.error('Error toggling test like:', error);
      throw error;
    }
  }
}

export const statisticsService = new StatisticsService();
