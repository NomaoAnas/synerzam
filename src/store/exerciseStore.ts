import { create } from 'zustand';
import { Exercise, ExerciseCorrection, Discipline } from '../types';
import { exerciseService, CreateExerciseData, CreateCorrectionData } from '../services/exerciseService';
import { collection, query, where, orderBy, onSnapshot, limit as fbLimit, type QueryConstraint } from 'firebase/firestore';
import { db } from '../services/firebase';
import { SHARED_VISIBILITIES } from '../lib/visibility';

interface ExerciseStore {
  /** Exercices publics : accueil, listes, recherche, profils. */
  exercises: Exercise[];
  /** Exercices de l'enseignant connecté, personnels compris : Studio, paramètres. */
  teacherExercises: Exercise[];
  /** Horodatage du dernier chargement de la liste publique. */
  publicLoadedAt: number;
  currentExercise: Exercise | null;
  currentCorrection: ExerciseCorrection | null;
  loading: boolean;
  error: string | null;
  unsubscribe: (() => void) | null;

  // Actions
  createExercise: (exerciseData: CreateExerciseData, teacherId: string, teacherName: string, teacherAvatar?: string) => Promise<string>;
  createCorrection: (exerciseId: string, correctionData: CreateCorrectionData, teacherId: string) => Promise<string>;
  fetchExercise: (exerciseId: string) => Promise<void>;
  fetchCorrection: (correctionId: string) => Promise<void>;
  /** `ownerId` : l'auteur, pour la correction d'un exercice personnel. */
  fetchCorrectionByExerciseId: (exerciseId: string, ownerId?: string) => Promise<void>;
  fetchPublicExercises: (disciplineFilter?: Discipline, limitCount?: number) => Promise<void>;
  fetchTeacherExercises: (teacherId: string) => Promise<void>;
  fetchExerciseByInvitationCode: (code: string) => Promise<void>;
  subscribeToPublicExercises: (disciplineFilter?: Discipline, limitCount?: number) => () => void;
  subscribeToTeacherExercises: (teacherId: string) => () => void;
  updateExercise: (exerciseId: string, updates: Partial<Exercise>) => Promise<void>;
  updateCorrection: (correctionId: string, updates: Partial<ExerciseCorrection>) => Promise<void>;
  deleteExercise: (exerciseId: string) => Promise<void>;
  deleteCorrection: (correctionId: string, exerciseId: string) => Promise<void>;
  incrementViewCount: (exerciseId: string, isUniqueView?: boolean) => Promise<void>;
  incrementCorrectionViewCount: (correctionId: string, isUniqueView?: boolean) => Promise<void>;
  incrementDownloadCount: (exerciseId: string) => Promise<void>;
  incrementReportCount: (exerciseId: string) => Promise<void>;
  clearError: () => void;
  setCurrentExercise: (exercise: Exercise | null) => void;
}

export const useExerciseStore = create<ExerciseStore>((set, get) => ({
  exercises: [],
  teacherExercises: [],
  publicLoadedAt: 0,
  currentExercise: null,
  currentCorrection: null,
  loading: false,
  error: null,
  unsubscribe: null,

  createExercise: async (exerciseData, teacherId, teacherName, teacherAvatar) => {
    set({ loading: true, error: null });
    try {
      const exerciseId = await exerciseService.createExercise(exerciseData, teacherId, teacherName, teacherAvatar);
      set({ loading: false, publicLoadedAt: 0 });
      return exerciseId;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create exercise';
      set({ loading: false, error: errorMessage });
      throw error;
    }
  },

  createCorrection: async (exerciseId, correctionData, teacherId) => {
    set({ loading: true, error: null });
    try {
      const correctionId = await exerciseService.createCorrection(exerciseId, correctionData, teacherId);
      set({ loading: false });
      return correctionId;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create correction';
      set({ loading: false, error: errorMessage });
      throw error;
    }
  },

  fetchExercise: async (exerciseId) => {
    set({ loading: true, error: null });
    try {
      const exercise = await exerciseService.getExercise(exerciseId);
      set({ currentExercise: exercise, loading: false });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch exercise';
      set({ loading: false, error: errorMessage });
    }
  },

  fetchCorrection: async (correctionId) => {
    set({ loading: true, error: null });
    try {
      const correction = await exerciseService.getCorrection(correctionId);
      set({ currentCorrection: correction, loading: false });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch correction';
      set({ loading: false, error: errorMessage });
    }
  },

  fetchCorrectionByExerciseId: async (exerciseId, ownerId) => {
    set({ loading: true, error: null });
    try {
      const correction = await exerciseService.getCorrectionByExerciseId(exerciseId, ownerId);
      set({ currentCorrection: correction, loading: false });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch correction';
      set({ loading: false, error: errorMessage });
    }
  },

  fetchPublicExercises: async (disciplineFilter, limitCount) => {
    // Liste publique gardée une minute : au-delà, on la recharge pour faire
    // apparaître les nouveaux dépôts.
    const { exercises, publicLoadedAt } = get();
    if (exercises.length > 0 && !disciplineFilter && !limitCount && Date.now() - publicLoadedAt < 60_000) {
      return;
    }

    set({ loading: true, error: null });
    try {
      const exercises = await exerciseService.getAllExercises(disciplineFilter, limitCount);
      set({ exercises, loading: false, publicLoadedAt: disciplineFilter || limitCount ? 0 : Date.now() });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch exercises';
      set({ loading: false, error: errorMessage });
    }
  },

  subscribeToPublicExercises: (disciplineFilter, limitCount) => {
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

    const q = query(collection(db, 'exercises'), ...constraints);

    const unsub = onSnapshot(q, (snapshot) => {
      const exercises = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Exercise[];
      set({ exercises, loading: false });
    }, (error) => {
      console.error('Error in exercises subscription:', error);
      set({ error: error.message, loading: false });
    });

    set({ unsubscribe: unsub });
    return unsub;
  },

  subscribeToTeacherExercises: (teacherId) => {
    const { unsubscribe } = get();
    if (unsubscribe) unsubscribe();

    const q = query(
      collection(db, 'exercises'),
      where('teacherId', '==', teacherId),
      orderBy('publishedAt', 'desc')
    );

    const unsub = onSnapshot(q, (snapshot) => {
      const exercises = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Exercise[];
      set({ teacherExercises: exercises, loading: false });
    }, (error) => {
      console.error('Error in teacher exercises subscription:', error);
      set({ error: error.message, loading: false });
    });

    set({ unsubscribe: unsub });
    return unsub;
  },

  fetchTeacherExercises: async (teacherId) => {
    set({ loading: true, error: null });
    try {
      const teacherExercises = await exerciseService.getExercisesByTeacher(teacherId);
      set({ teacherExercises, loading: false });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch teacher exercises';
      set({ loading: false, error: errorMessage });
    }
  },

  fetchExerciseByInvitationCode: async (code) => {
    set({ loading: true, error: null });
    try {
      const exercise = await exerciseService.getExerciseByInvitationCode(code);
      set({ currentExercise: exercise, loading: false });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch exercise';
      set({ loading: false, error: errorMessage });
    }
  },

  updateExercise: async (exerciseId, updates) => {
    set({ loading: true, error: null });
    try {
      await exerciseService.updateExercise(exerciseId, updates);

      // Update local state
      const { currentExercise } = get();
      if (currentExercise?.id === exerciseId) {
        set({ currentExercise: { ...currentExercise, ...updates }, loading: false });
      }

      // Un exercice devenu personnel quitte la liste publique.
      const patch = (list: Exercise[]) =>
        list.map((exercise) => (exercise.id === exerciseId ? { ...exercise, ...updates } : exercise));
      set({
        exercises: patch(get().exercises).filter((exercise) => exercise.visibility !== 'personal'),
        teacherExercises: patch(get().teacherExercises),
        publicLoadedAt: 0,
        loading: false,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update exercise';
      set({ loading: false, error: errorMessage });
      throw error;
    }
  },

  updateCorrection: async (correctionId, updates) => {
    set({ loading: true, error: null });
    try {
      await exerciseService.updateCorrection(correctionId, updates);

      // Update local state
      const { currentCorrection } = get();
      if (currentCorrection?.id === correctionId) {
        set({ currentCorrection: { ...currentCorrection, ...updates }, loading: false });
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update correction';
      set({ loading: false, error: errorMessage });
      throw error;
    }
  },

  deleteExercise: async (exerciseId) => {
    set({ loading: true, error: null });
    try {
      await exerciseService.deleteExercise(exerciseId);

      // Update local state
      const { exercises, teacherExercises } = get();
      set({
        exercises: exercises.filter((exercise) => exercise.id !== exerciseId),
        teacherExercises: teacherExercises.filter((exercise) => exercise.id !== exerciseId),
        currentExercise: null,
        loading: false,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to delete exercise';
      set({ loading: false, error: errorMessage });
      throw error;
    }
  },

  deleteCorrection: async (correctionId, exerciseId) => {
    set({ loading: true, error: null });
    try {
      await exerciseService.deleteCorrection(correctionId, exerciseId);
      set({ currentCorrection: null, loading: false });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to delete correction';
      set({ loading: false, error: errorMessage });
      throw error;
    }
  },

  incrementViewCount: async (exerciseId, isUniqueView) => {
    try {
      await exerciseService.incrementViewCount(exerciseId, isUniqueView);
    } catch (error) {
      console.error('Failed to increment view count:', error);
    }
  },

  incrementCorrectionViewCount: async (correctionId, isUniqueView) => {
    try {
      await exerciseService.incrementCorrectionViewCount(correctionId, isUniqueView);
    } catch (error) {
      console.error('Failed to increment correction view count:', error);
    }
  },

  incrementDownloadCount: async (exerciseId) => {
    try {
      await exerciseService.incrementDownloadCount(exerciseId);
    } catch (error) {
      console.error('Failed to increment download count:', error);
    }
  },

  incrementReportCount: async (exerciseId) => {
    try {
      await exerciseService.incrementReportCount(exerciseId);
    } catch (error) {
      console.error('Failed to increment report count:', error);
    }
  },

  clearError: () => set({ error: null }),
  setCurrentExercise: (exercise) => set({ currentExercise: exercise }),
}));
