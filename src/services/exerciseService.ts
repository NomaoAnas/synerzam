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
import { Exercise, ExerciseCorrection, Discipline, FileType } from '../types';

const EXERCISES_COLLECTION = 'exercises';
const CORRECTIONS_COLLECTION = 'exercise_corrections';

export interface CreateExerciseData {
  title: string;
  description: string;
  visibility: 'public' | 'private';
  discipline: Discipline;
  typeFile: FileType;
  mediaUrls: string[];
  isDownloadable: boolean;
  invitationCode?: string;
}

export interface CreateCorrectionData {
  title: string;
  description: string;
  visibility: 'public' | 'private';
  discipline: Discipline;
  typeFile: FileType;
  mediaUrls: string[];
  isDownloadable: boolean;
}

class ExerciseService {
  /**
   * Create a new exercise
   */
  async createExercise(
    exerciseData: CreateExerciseData,
    teacherId: string,
    teacherName: string,
    teacherAvatar?: string
  ): Promise<string> {
    try {
      const exerciseRef = doc(collection(db, EXERCISES_COLLECTION));
      const now = Timestamp.now().toDate().toISOString();

      const exercise: Exercise = {
        id: exerciseRef.id,
        ...exerciseData,
        viewsCount: 0,
        uniqueViewsCount: 0,
        downloadCount: 0,
        reportCount: 0,
        likeCount: 0,
        likedBy: [],
        publishedAt: now,
        hasCorrection: false,
        correctionIncluded: false,
        teacherId,
        teacherName,
        teacherAvatar,
        createdAt: now,
      };

      // Remove undefined fields to avoid Firestore errors
      const exerciseToSave = Object.fromEntries(
        Object.entries(exercise).filter(([_, v]) => v !== undefined)
      );

      await setDoc(exerciseRef, exerciseToSave);
      return exerciseRef.id;
    } catch (error) {
      console.error('Error creating exercise:', error);
      throw new Error('Failed to create exercise');
    }
  }

  /**
   * Create a correction for an exercise
   */
  async createCorrection(
    exerciseId: string,
    correctionData: CreateCorrectionData,
    teacherId: string
  ): Promise<string> {
    try {
      const correctionRef = doc(collection(db, CORRECTIONS_COLLECTION));
      const now = Timestamp.now().toDate().toISOString();

      const correction: ExerciseCorrection = {
        id: correctionRef.id,
        exerciseId,
        ...correctionData,
        viewsCount: 0,
        uniqueViewsCount: 0,
        downloadCount: 0,
        reportCount: 0,
        publishedAt: now,
        teacherId,
        createdAt: now,
      };

      // Remove undefined fields to avoid Firestore errors
      const correctionToSave = Object.fromEntries(
        Object.entries(correction).filter(([_, v]) => v !== undefined)
      );

      await setDoc(correctionRef, correctionToSave);

      // Update exercise to indicate it has a correction
      const exerciseRef = doc(db, EXERCISES_COLLECTION, exerciseId);
      await updateDoc(exerciseRef, {
        hasCorrection: true,
        correctionId: correctionRef.id,
        updatedAt: now,
      });

      return correctionRef.id;
    } catch (error) {
      console.error('Error creating correction:', error);
      throw new Error('Failed to create correction');
    }
  }

  /**
   * Get an exercise by ID
   */
  async getExercise(exerciseId: string): Promise<Exercise | null> {
    try {
      const exerciseRef = doc(db, EXERCISES_COLLECTION, exerciseId);
      const exerciseDoc = await getDoc(exerciseRef);

      if (!exerciseDoc.exists()) {
        return null;
      }

      return exerciseDoc.data() as Exercise;
    } catch (error) {
      console.error('Error getting exercise:', error);
      throw new Error('Failed to get exercise');
    }
  }

  /**
   * Get a correction by ID
   */
  async getCorrection(correctionId: string): Promise<ExerciseCorrection | null> {
    try {
      const correctionRef = doc(db, CORRECTIONS_COLLECTION, correctionId);
      const correctionDoc = await getDoc(correctionRef);

      if (!correctionDoc.exists()) {
        return null;
      }

      return correctionDoc.data() as ExerciseCorrection;
    } catch (error) {
      console.error('Error getting correction:', error);
      throw new Error('Failed to get correction');
    }
  }

  /**
   * Get correction for an exercise
   */
  async getCorrectionByExerciseId(exerciseId: string): Promise<ExerciseCorrection | null> {
    try {
      const q = query(
        collection(db, CORRECTIONS_COLLECTION),
        where('exerciseId', '==', exerciseId),
        limit(1)
      );

      const snapshot = await getDocs(q);
      if (snapshot.empty) {
        return null;
      }

      return snapshot.docs[0].data() as ExerciseCorrection;
    } catch (error) {
      console.error('Error getting correction by exercise ID:', error);
      throw new Error('Failed to get correction');
    }
  }

  /**
   * Get all public exercises
   */
  async getPublicExercises(
    disciplineFilter?: Discipline,
    limitCount: number = 50
  ): Promise<Exercise[]> {
    try {
      const constraints: QueryConstraint[] = [
        where('visibility', '==', 'public'),
        orderBy('publishedAt', 'desc'),
        limit(limitCount)
      ];

      if (disciplineFilter) {
        constraints.splice(1, 0, where('discipline', '==', disciplineFilter));
      }

      const q = query(collection(db, EXERCISES_COLLECTION), ...constraints);
      const snapshot = await getDocs(q);

      return snapshot.docs.map((doc) => doc.data() as Exercise);
    } catch (error) {
      console.error('Error getting public exercises:', error);
      throw new Error('Failed to get public exercises');
    }
  }

  /**
   * Get exercises by teacher ID
   */
  async getExercisesByTeacher(teacherId: string): Promise<Exercise[]> {
    try {
      console.log('ExerciseService - Fetching exercises for teacherId:', teacherId);
      const q = query(
        collection(db, EXERCISES_COLLECTION),
        where('teacherId', '==', teacherId)
      );
      
      const snapshot = await getDocs(q);
      console.log('ExerciseService - Snapshot size:', snapshot.size);
      const exercises = snapshot.docs.map((doc) => doc.data() as Exercise);
      // Sort manually
      exercises.sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt) : new Date(0);
        const dateB = b.createdAt ? new Date(b.createdAt) : new Date(0);
        return dateB.getTime() - dateA.getTime();
      });
      return exercises;
    } catch (error) {
      console.error('Error getting teacher exercises:', error);
      throw new Error('Failed to get teacher exercises');
    }
  }

  /**
   * Get private exercise by invitation code
   */
  async getExerciseByInvitationCode(code: string): Promise<Exercise | null> {
    try {
      const q = query(
        collection(db, EXERCISES_COLLECTION),
        where('invitationCode', '==', code),
        where('visibility', '==', 'private'),
        limit(1)
      );

      const snapshot = await getDocs(q);
      if (snapshot.empty) {
        return null;
      }

      return snapshot.docs[0].data() as Exercise;
    } catch (error) {
      console.error('Error getting exercise by invitation code:', error);
      throw new Error('Failed to get exercise by invitation code');
    }
  }

  /**
   * Update exercise
   */
  async updateExercise(
    exerciseId: string,
    updates: Partial<Exercise>
  ): Promise<void> {
    try {
      const exerciseRef = doc(db, EXERCISES_COLLECTION, exerciseId);
      await updateDoc(exerciseRef, {
        ...updates,
        updatedAt: Timestamp.now().toDate().toISOString(),
      });
    } catch (error) {
      console.error('Error updating exercise:', error);
      throw new Error('Failed to update exercise');
    }
  }

  /**
   * Update correction
   */
  async updateCorrection(
    correctionId: string,
    updates: Partial<ExerciseCorrection>
  ): Promise<void> {
    try {
      const correctionRef = doc(db, CORRECTIONS_COLLECTION, correctionId);
      await updateDoc(correctionRef, {
        ...updates,
        updatedAt: Timestamp.now().toDate().toISOString(),
      });
    } catch (error) {
      console.error('Error updating correction:', error);
      throw new Error('Failed to update correction');
    }
  }

  /**
   * Delete exercise and its correction
   */
  async deleteExercise(exerciseId: string): Promise<void> {
    try {
      // Delete correction if exists
      const correction = await this.getCorrectionByExerciseId(exerciseId);
      if (correction) {
        const correctionRef = doc(db, CORRECTIONS_COLLECTION, correction.id);
        await deleteDoc(correctionRef);
      }

      // Delete exercise
      const exerciseRef = doc(db, EXERCISES_COLLECTION, exerciseId);
      await deleteDoc(exerciseRef);
    } catch (error) {
      console.error('Error deleting exercise:', error);
      throw new Error('Failed to delete exercise');
    }
  }

  /**
   * Delete correction
   */
  async deleteCorrection(correctionId: string, exerciseId: string): Promise<void> {
    try {
      const correctionRef = doc(db, CORRECTIONS_COLLECTION, correctionId);
      await deleteDoc(correctionRef);

      // Update exercise to indicate no correction
      const exerciseRef = doc(db, EXERCISES_COLLECTION, exerciseId);
      await updateDoc(exerciseRef, {
        hasCorrection: false,
        correctionId: null,
        updatedAt: Timestamp.now().toDate().toISOString(),
      });
    } catch (error) {
      console.error('Error deleting correction:', error);
      throw new Error('Failed to delete correction');
    }
  }

  /**
   * Increment view count for exercise
   */
  async incrementViewCount(exerciseId: string, isUniqueView: boolean = false): Promise<void> {
    try {
      const exerciseRef = doc(db, EXERCISES_COLLECTION, exerciseId);
      const updates: any = {
        viewsCount: increment(1),
      };

      if (isUniqueView) {
        updates.uniqueViewsCount = increment(1);
      }

      await updateDoc(exerciseRef, updates);
    } catch (error) {
      console.error('Error incrementing view count:', error);
      throw new Error('Failed to increment view count');
    }
  }

  /**
   * Increment view count for correction
   */
  async incrementCorrectionViewCount(correctionId: string, isUniqueView: boolean = false): Promise<void> {
    try {
      const correctionRef = doc(db, CORRECTIONS_COLLECTION, correctionId);
      const updates: any = {
        viewsCount: increment(1),
      };

      if (isUniqueView) {
        updates.uniqueViewsCount = increment(1);
      }

      await updateDoc(correctionRef, updates);
    } catch (error) {
      console.error('Error incrementing correction view count:', error);
      throw new Error('Failed to increment correction view count');
    }
  }

  /**
   * Increment download count
   */
  async incrementDownloadCount(exerciseId: string): Promise<void> {
    try {
      const exerciseRef = doc(db, EXERCISES_COLLECTION, exerciseId);
      await updateDoc(exerciseRef, {
        downloadCount: increment(1),
      });
    } catch (error) {
      console.error('Error incrementing download count:', error);
      throw new Error('Failed to increment download count');
    }
  }

  /**
   * Increment report count
   */
  async incrementReportCount(exerciseId: string): Promise<void> {
    try {
      const exerciseRef = doc(db, EXERCISES_COLLECTION, exerciseId);
      await updateDoc(exerciseRef, {
        reportCount: increment(1),
      });
    } catch (error) {
      console.error('Error incrementing report count:', error);
      throw new Error('Failed to increment report count');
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
}

export const exerciseService = new ExerciseService();
