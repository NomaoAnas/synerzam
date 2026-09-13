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
  writeBatch,
  Timestamp,
  QueryConstraint
} from 'firebase/firestore';
import { db } from './firebase';
import { Exercise, ExerciseCorrection, Discipline, FileType, ExamInfo, ContentVisibility } from '../types';
import { SHARED_VISIBILITIES, correctionVisibilityFor } from '../lib/visibility';

const EXERCISES_COLLECTION = 'exercises';
const CORRECTIONS_COLLECTION = 'exercise_corrections';

export interface CreateExerciseData {
  mainImageUrl?: string;
  docType?: 'exercise' | 'exam';
  exam?: ExamInfo;
  title: string;
  description: string;
  visibility: ContentVisibility;
  discipline: Discipline;
  typeFile: FileType;
  mediaUrls: string[];
  isDownloadable: boolean;
  invitationCode?: string;
}

export interface CreateCorrectionData {
  title: string;
  description: string;
  visibility: ContentVisibility;
  discipline: Discipline;
  typeFile: FileType;
  mediaUrls: string[];
  isDownloadable: boolean;
}

/** Retire les champs `undefined`, que Firestore refuse. */
const defined = <T extends object>(value: T): Partial<T> =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined)) as Partial<T>;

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
        reportCount: 0,
        publishedAt: now,
        hasCorrection: false,
        correctionIncluded: false,
        teacherId,
        teacherName,
        teacherAvatar,
        createdAt: now,
      };

      await setDoc(exerciseRef, defined(exercise));
      return exerciseRef.id;
    } catch (error) {
      console.error('Error creating exercise:', error);
      throw new Error('Failed to create exercise');
    }
  }

  /**
   * Create a correction for an exercise.
   *
   * La correction suit la diffusion de son exercice : personnelle avec lui,
   * partagée sinon. Correction et marquage de l'exercice partent ensemble.
   */
  async createCorrection(
    exerciseId: string,
    correctionData: CreateCorrectionData,
    teacherId: string
  ): Promise<string> {
    try {
      const correctionRef = doc(collection(db, CORRECTIONS_COLLECTION));
      const exerciseRef = doc(db, EXERCISES_COLLECTION, exerciseId);
      const now = Timestamp.now().toDate().toISOString();

      const correction: ExerciseCorrection = {
        id: correctionRef.id,
        exerciseId,
        ...correctionData,
        visibility: correctionVisibilityFor(correctionData.visibility),
        reportCount: 0,
        publishedAt: now,
        teacherId,
        createdAt: now,
      };

      const batch = writeBatch(db);
      batch.set(correctionRef, defined(correction));
      batch.update(exerciseRef, {
        hasCorrection: true,
        correctionId: correctionRef.id,
        updatedAt: now,
      });
      await batch.commit();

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
   * Correction d'un exercice.
   *
   * `ownerId` : l'auteur, pour lire la correction d'un exercice personnel —
   * la seule requête que les règles acceptent dans ce cas. Sans lui, on lit
   * parmi les corrections partagées.
   */
  async getCorrectionByExerciseId(exerciseId: string, ownerId?: string): Promise<ExerciseCorrection | null> {
    try {
      const q = query(
        collection(db, CORRECTIONS_COLLECTION),
        where('exerciseId', '==', exerciseId),
        ownerId ? where('teacherId', '==', ownerId) : where('visibility', 'in', SHARED_VISIBILITIES),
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
   * Exercices et sujets partagés (publics et privés), jamais les personnels.
   */
  async getAllExercises(
    disciplineFilter?: Discipline,
    limitCount: number = 50
  ): Promise<Exercise[]> {
    try {
      const constraints: QueryConstraint[] = [
        where('visibility', 'in', SHARED_VISIBILITIES),
        orderBy('publishedAt', 'desc'),
        limit(limitCount)
      ];

      if (disciplineFilter) {
        constraints.unshift(where('discipline', '==', disciplineFilter));
      }

      const q = query(collection(db, EXERCISES_COLLECTION), ...constraints);
      const snapshot = await getDocs(q);

      return snapshot.docs.map((doc) => doc.data() as Exercise);
    } catch (error) {
      console.error('Error getting exercises:', error);
      throw new Error('Failed to get exercises');
    }
  }

  /**
   * Tous les exercices d'un auteur, personnels compris : réservé à l'auteur
   * lui-même (Studio, paramètres).
   */
  async getExercisesByTeacher(teacherId: string): Promise<Exercise[]> {
    try {
      const q = query(
        collection(db, EXERCISES_COLLECTION),
        where('teacherId', '==', teacherId)
      );

      const snapshot = await getDocs(q);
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
   * Update exercise.
   *
   * Quand la diffusion change, la correction suit : personnelle avec
   * l'exercice, partagée sinon. Les deux changent ensemble.
   */
  async updateExercise(
    exerciseId: string,
    updates: Partial<Exercise>
  ): Promise<void> {
    try {
      const exerciseRef = doc(db, EXERCISES_COLLECTION, exerciseId);
      const now = Timestamp.now().toDate().toISOString();
      const batch = writeBatch(db);
      batch.update(exerciseRef, defined({ ...updates, updatedAt: now }));

      if (updates.visibility) {
        const exercise = (await getDoc(exerciseRef)).data() as Exercise | undefined;
        if (exercise) {
          const corrections = await getDocs(query(
            collection(db, CORRECTIONS_COLLECTION),
            where('exerciseId', '==', exerciseId),
            where('teacherId', '==', exercise.teacherId)
          ));
          const visibility = correctionVisibilityFor(updates.visibility);
          corrections.docs.forEach((snapshot) => batch.update(snapshot.ref, { visibility, updatedAt: now }));
        }
      }

      await batch.commit();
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
      await updateDoc(correctionRef, defined({
        ...updates,
        updatedAt: Timestamp.now().toDate().toISOString(),
      }));
    } catch (error) {
      console.error('Error updating correction:', error);
      throw new Error('Failed to update correction');
    }
  }

  /**
   * Supprime un exercice et sa correction, en tant qu'auteur.
   */
  async deleteExercise(exerciseId: string): Promise<void> {
    try {
      const exerciseRef = doc(db, EXERCISES_COLLECTION, exerciseId);
      const exercise = (await getDoc(exerciseRef)).data() as Exercise | undefined;
      const batch = writeBatch(db);

      if (exercise) {
        const corrections = await getDocs(query(
          collection(db, CORRECTIONS_COLLECTION),
          where('exerciseId', '==', exerciseId),
          where('teacherId', '==', exercise.teacherId)
        ));
        corrections.docs.forEach((snapshot) => batch.delete(snapshot.ref));
      }

      batch.delete(exerciseRef);
      await batch.commit();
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
      const updates: Record<string, ReturnType<typeof increment>> = {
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
      const updates: Record<string, ReturnType<typeof increment>> = {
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
