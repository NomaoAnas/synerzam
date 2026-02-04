import { useAuthStore } from '@/store/authStore';

// Hook personnalisé pour initialiser l'authentification
export const useInitAuth = () => {
  const initAuth = useAuthStore((state) => state.initAuth);
  
  // Appeler cette fonction une seule fois au démarrage de l'app
  return initAuth;
};
