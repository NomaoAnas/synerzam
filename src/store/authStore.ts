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

interface AuthState {
  user: User | null;
  firebaseUser: FirebaseUser | null;
  isAuthenticated: boolean;
  loading: boolean;
  initialized: boolean;
  error: string | null;
  
  // Actions
  loginWithEmail: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<{ user: FirebaseUser; isNewUser: boolean }>;
  completeGoogleProfile: (userData: Partial<User>) => Promise<void>;
  register: (email: string, password: string, userData: Partial<User>) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: User | null) => void;
  initAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  firebaseUser: null,
  isAuthenticated: false,
  loading: true,
  initialized: false,
  error: null,

  // Initialiser l'écoute de l'authentification
  initAuth: () => {
    onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        // Récupérer les données utilisateur depuis Firestore
        const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
        
        if (userDoc.exists()) {
          const userData = userDoc.data() as User;
          
          // Mettre à jour le statut en ligne
          await setDoc(doc(db, 'users', firebaseUser.uid), {
            isOnline: true,
            lastSeen: new Date().toISOString()
          }, { merge: true });
          
          set({ 
            firebaseUser, 
            user: { ...userData, isOnline: true }, 
            isAuthenticated: true, 
            loading: false,
            initialized: true
          });
        } else {
          // Si pas de document Firestore, créer un utilisateur basique
          const user: User = {
            id: firebaseUser.uid,
            email: firebaseUser.email || '',
            firstName: firebaseUser.displayName?.split(' ')[0] || '',
            lastName: firebaseUser.displayName?.split(' ')[1] || '',
            gender: '',
            dateOfBirth: '',
            studyLevel: '',
            status: 'etudiant',
            createdAt: firebaseUser.metadata.creationTime || new Date().toISOString(),
          };
          
          set({ 
            firebaseUser, 
            user, 
            isAuthenticated: true, 
            loading: false,
            initialized: true
          });
        }
      } else {
        set({ 
          firebaseUser: null, 
          user: null, 
          isAuthenticated: false, 
          loading: false,
          initialized: true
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
      
      let user: User;
      if (userDoc.exists()) {
        user = userDoc.data() as User;
      } else {
        user = {
          id: userCredential.user.uid,
          email: userCredential.user.email || '',
          firstName: userCredential.user.displayName?.split(' ')[0] || '',
          lastName: userCredential.user.displayName?.split(' ')[1] || '',
          gender: '',
          dateOfBirth: '',
          studyLevel: '',
          status: 'etudiant',
          createdAt: userCredential.user.metadata.creationTime || new Date().toISOString(),
        };
      }
      
      set({ 
        firebaseUser: userCredential.user, 
        user, 
        isAuthenticated: true, 
        loading: false 
      });
    } catch (error: any) {
      set({ error: error.message, loading: false });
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
          loading: false 
        });
        return { user: result.user, isNewUser: false };
      } else {
        // Nouvel utilisateur - ne pas enregistrer encore, retourner les infos
        set({ 
          firebaseUser: result.user,
          user: null,
          isAuthenticated: false,
          loading: false 
        });
        return { user: result.user, isNewUser: true };
      }
    } catch (error: any) {
      set({ error: error.message, loading: false });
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
        status: userData.status || 'etudiant',
        createdAt: new Date().toISOString(),
      };
      
      // Enregistrer dans Firestore
      await setDoc(doc(db, 'users', currentUser.uid), user);
      
      set({ 
        firebaseUser: currentUser, 
        user, 
        isAuthenticated: true, 
        loading: false 
      });
    } catch (error: any) {
      set({ error: error.message, loading: false });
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
        status: userData.status || 'etudiant',
        createdAt: new Date().toISOString(),
      };
      
      // Enregistrer dans Firestore
      await setDoc(doc(db, 'users', userCredential.user.uid), user);
      
      set({ 
        firebaseUser: userCredential.user, 
        user, 
        isAuthenticated: true, 
        loading: false 
      });
    } catch (error: any) {
      set({ error: error.message, loading: false });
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
        loading: false 
      });
    } catch (error: any) {
      set({ error: error.message });
      throw error;
    }
  },

  // Définir l'utilisateur manuellement
  setUser: (user: User | null) => {
    set({ user, isAuthenticated: !!user });
  },
}));
