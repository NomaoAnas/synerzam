import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

export function ProtectedRoute() {
  const { user, loading, emailVerified } = useAuthStore();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Compte créé par email, adresse pas encore confirmée : pas de publication.
  if (!emailVerified) {
    return <Navigate to="/verifier-email" replace />;
  }

  return <Outlet />;
}
