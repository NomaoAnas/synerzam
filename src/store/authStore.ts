import { create } from 'zustand';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/services/firebase';
import { User } from '@/types';
import { authErrorMessage } from '@/lib/authErrors';

interface AuthState {
  user: User | null;
  firebaseUser: FirebaseUser | null;
  isAuthenticated: boolean;
  loading: boolean;
  initialized: boolean;
  error: string | null;
  /**
   * Compte d'authentification sans profil SynerZam (connexion Google toute
   * neuve, ou inscription interrompue) : le profil reste à compléter avant
   * d'être considéré comme connecté.
   */
  profileRequired: boolean;
  
  // Actions
  loginWithEmail: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<{ user: FirebaseUser; isNewUser: boolean }>;
  completeGoogleProfile: (userData: Partial<User>) => Promise<void>;
  register: (email: string, password: string, userData: Partial<User>) => Promise<void>;
  logout: () => Promise<void>;
  /** Abandonne un profil à compléter : déconnecte le compte Google relié. */
  cancelProfile: () => Promise<void>;
  setUser: (user: User | null) => void;
  initAuth: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  firebaseUser: null,
  isAuthenticated: false,
  loading: true,
  initialized: false,
  error: null,
  profileRequired: false,

  // Initialiser l'écoute de l'authentification
  initAuth: () => {
    onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        set({
          firebaseUser: null,
          user: null,
          isAuthenticated: false,
          profileRequired: false,
          loading: false,
          initialized: true,
        });
        return;
      }

      try {
        // Récupérer les données utilisateur depuis Firestore
        const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));

        if (userDoc.exists()) {
          const userData = userDoc.data() as User;

          // Mettre à jour le statut en ligne ; un échec n'empêche pas la connexion.
          setDoc(doc(db, 'users', firebaseUser.uid), { isOnline: true, lastSeen: new Date().toISOString() }, { merge: true }).catch(
            () => undefined,
          );

          set({
            firebaseUser,
            user: { ...userData, isOnline: true },
            isAuthenticated: true,
            profileRequired: false,
            loading: false,
            initialized: true,
          });
        } else if (get().user?.id !== firebaseUser.uid) {
          // Pas de profil SynerZam : il reste à compléter. (Sauf si une
          // inscription vient de l'écrire pendant cette lecture.)
          set({
            firebaseUser,
            user: null,
            isAuthenticated: false,
            profileRequired: true,
            loading: false,
            initialized: true,
          });
        }
      } catch {
        // Base injoignable : la session reste ouverte avec ce que l'on sait.
        set({
          firebaseUser,
          user: basicUser(firebaseUser),
          isAuthenticated: true,
          profileRequired: false,
          loading: false,
          initialized: true,
        });
      }
    });
  },
  // Connexion avec email
  loginWithEmail: async (email: string, password: string) => {
    try {
      set({ loading: true, error: null });
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      
      // Récupérer les données depuis Firestore
      const userDoc = await getDoc(doc(db, 'users', userCredential.user.uid));
      
      if (!userDoc.exists()) {
        // Inscription interrompue avant l'enregistrement du profil : on le complète.
        set({ firebaseUser: userCredential.user, user: null, isAuthenticated: false, profileRequired: true, loading: false });
        return;
      }

      set({
        firebaseUser: userCredential.user,
        user: userDoc.data() as User,
        isAuthenticated: true,
        profileRequired: false,
        loading: false,
      });
    } catch (error) {
      set({ error: authErrorMessage(error, 'Une erreur est survenue. Réessayez.'), loading: false });
      throw error;
    }
  },



  // Connexion avec Google
  loginWithGoogle: async () => {
    try {
      set({ loading: true, error: null });
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({
        prompt: 'select_account'
      });
      
      const result = await signInWithPopup(auth, provider);
      
      // Vérifier si l'utilisateur existe déjà dans Firestore
      const userDoc = await getDoc(doc(db, 'users', result.user.uid));
      
      if (userDoc.exists()) {
        // Utilisateur existant - se connecter normalement
        const user = userDoc.data() as User;
        set({
          firebaseUser: result.user,
          user,
          isAuthenticated: true,
          profileRequired: false,
          loading: false,
        });
        return { user: result.user, isNewUser: false };
      } else {
        // Nouvel utilisateur - ne pas enregistrer encore, retourner les infos
        set({
          firebaseUser: result.user,
          user: null,
          isAuthenticated: false,
          profileRequired: true,
          loading: false,
        });
        return { user: result.user, isNewUser: true };
      }
    } catch (error) {
      set({ error: authErrorMessage(error, 'Une erreur est survenue. Réessayez.'), loading: false });
      throw error;
    }
  },

  // Compléter le profil Google avec les informations manquantes
  completeGoogleProfile: async (userData: Partial<User>) => {
    try {
      set({ loading: true, error: null });
      
      const currentUser = auth.currentUser;
      if (!currentUser) {
        throw new Error("Aucun utilisateur connecté");
      }

      const user: User = {
        id: currentUser.uid,
        email: currentUser.email || '',
        firstName: userData.firstName || '',
        lastName: userData.lastName || '',
        gender: userData.gender || '',
        dateOfBirth: userData.dateOfBirth || '',
        studyLevel: userData.studyLevel || '',
        role: userData.role || 'student',
        createdAt: new Date().toISOString(),
      };
      
      // Enregistrer dans Firestore
      await setDoc(doc(db, 'users', currentUser.uid), user);
      
      set({
        firebaseUser: currentUser,
        user,
        isAuthenticated: true,
        profileRequired: false,
        loading: false,
      });
    } catch (error) {
      set({ error: authErrorMessage(error, 'Une erreur est survenue. Réessayez.'), loading: false });
      throw error;
    }
  },

  // Inscription avec email
  register: async (email: string, password: string, userData: Partial<User>) => {
    try {
      set({ loading: true, error: null });
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      
      const user: User = {
        id: userCredential.user.uid,
        email: userCredential.user.email || '',
        firstName: userData.firstName || '',
        lastName: userData.lastName || '',
        gender: userData.gender || '',
        dateOfBirth: userData.dateOfBirth || '',
        studyLevel: userData.studyLevel || '',
        role: userData.role || 'student',
        createdAt: new Date().toISOString(),
      };
      
      // Le compte existe déjà : si le profil ne s'enregistre pas, il restera à
      // compléter à la prochaine visite plutôt que d'être perdu.
      set({ user });
      try {
        await setDoc(doc(db, 'users', userCredential.user.uid), user);
      } catch (error) {
        set({ user: null, firebaseUser: userCredential.user, profileRequired: true });
        throw error;
      }

      set({
        firebaseUser: userCredential.user,
        user,
        isAuthenticated: true,
        profileRequired: false,
        loading: false,
      });
    } catch (error) {
      set({ error: authErrorMessage(error, 'Une erreur est survenue. Réessayez.'), loading: false });
      throw error;
    }
  },



  // Déconnexion
  logout: async () => {
    try {
      const { user } = useAuthStore.getState();
      
      // Mettre à jour le statut offline avant de se déconnecter
      if (user?.id) {
        await setDoc(doc(db, 'users', user.id), {
          isOnline: false,
          lastSeen: new Date().toISOString()
        }, { merge: true });
      }
      
      await signOut(auth);
      set({
        firebaseUser: null,
        user: null,
        isAuthenticated: false,
        profileRequired: false,
        loading: false,
      });
    } catch (error) {
      set({ error: authErrorMessage(error, 'Une erreur est survenue. Réessayez.') });
      throw error;
    }
  },

  cancelProfile: async () => {
    await signOut(auth);
    set({ firebaseUser: null, user: null, isAuthenticated: false, profileRequired: false, loading: false });
  },

  // Définir l'utilisateur manuellement
  setUser: (user: User | null) => {
    set({ user, isAuthenticated: !!user });
  },
}));

/** Profil minimal tiré du compte d'authentification, quand la base ne répond pas. */
const basicUser = (firebaseUser: FirebaseUser): User => ({
  id: firebaseUser.uid,
  email: firebaseUser.email || '',
  firstName: firebaseUser.displayName?.split(' ')[0] || '',
  lastName: firebaseUser.displayName?.split(' ').slice(1).join(' ') || '',
  gender: '',
  dateOfBirth: '',
  studyLevel: '',
  role: 'student',
  createdAt: firebaseUser.metadata.creationTime || new Date().toISOString(),
});