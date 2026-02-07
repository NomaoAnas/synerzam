import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useAuthStore } from "@/store/authStore";
import { useEffect } from "react";
import { Layout } from "@/components/layout/Layout";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { doc, setDoc } from "firebase/firestore";
import { db } from "@/services/firebase";
import { viewSyncService } from "@/services/viewSyncService";

// Pages
import Index from "./pages/Index";
import Courses from "./pages/Courses";
import CourseDetail from "./pages/CourseDetail";
import Exercises from "./pages/Exercises";
import ExerciseDetail from "./pages/ExerciseDetail";
import Tests from "./pages/Tests";
import TestDetail from "./pages/TestDetail";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";
import Dashboard from "./pages/Dashboard";
import PublishTest from "./pages/PublishTest";
import Messages from "./pages/Messages";
import Settings from "./pages/Settings";
import SearchResults from "./pages/SearchResults";
import Contact from "./pages/Contact";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => {
  const initialized = useAuthStore((state) => state.initialized);
  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    // Initialiser l'écoute de l'authentification au démarrage
    useAuthStore.getState().initAuth();
    
    // Démarrer le service de synchronisation des vues
    viewSyncService.start();
    
    // Nettoyer au démontage
    return () => {
      viewSyncService.stop();
    };
  }, []);

  useEffect(() => {
    // Gérer le statut en ligne quand l'utilisateur est connecté
    if (user) {
      // Marquer comme en ligne quand l'appli est active
      const updateOnlineStatus = async () => {
        await setDoc(
          doc(db, 'users', user.id),
          {
            isOnline: true,
            lastSeen: new Date().toISOString()
          },
          { merge: true }
        );
      };

      updateOnlineStatus();

      // Marquer comme hors ligne quand l'utilisateur ferme/quitte
      const handleBeforeUnload = async () => {
        await setDoc(
          doc(db, 'users', user.id),
          {
            isOnline: false,
            lastSeen: new Date().toISOString()
          },
          { merge: true }
        );
      };

      // Utiliser sendBeacon pour garantir l'envoi même si la page se ferme
      const handleVisibilityChange = () => {
        if (document.visibilityState === 'hidden') {
          navigator.sendBeacon(
            `https://firestore.googleapis.com/v1/projects/${import.meta.env.VITE_FIREBASE_PROJECT_ID}/databases/(default)/documents/users/${user.id}`,
            JSON.stringify({
              fields: {
                isOnline: { booleanValue: false },
                lastSeen: { timestampValue: new Date().toISOString() }
              }
            })
          );
        }
      };

      window.addEventListener('beforeunload', handleBeforeUnload);
      document.addEventListener('visibilitychange', handleVisibilityChange);

      return () => {
        window.removeEventListener('beforeunload', handleBeforeUnload);
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      };
    }
  }, [user]);

  // Don't render routes until auth is initialized
  if (!initialized) {
    return (
      <QueryClientProvider client={queryClient}>
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-violet-600"></div>
        </div>
      </QueryClientProvider>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Layout>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/courses" element={<Courses />} />
              <Route path="/courses/:id" element={<CourseDetail />} />
              <Route path="/exercises" element={<Exercises />} />
              <Route path="/exercises/:id" element={<ExerciseDetail />} />
              <Route path="/tests" element={<Tests />} />
              <Route path="/tests/:id" element={<TestDetail />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/profile/:id" element={<Profile />} />
              <Route path="/search" element={<SearchResults />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/terms" element={<Terms />} />
              
              {/* Protected Routes - Require Authentication */}
              <Route element={<ProtectedRoute />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/dashboard/publish-test" element={<PublishTest />} />
                <Route path="/messages" element={<Messages />} />
                <Route path="/settings" element={<Settings />} />
              </Route>
              
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Layout>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
