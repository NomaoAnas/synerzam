import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";

import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/layout/Layout";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useAuthStore } from "@/store/authStore";
import { viewSyncService } from "@/services/viewSyncService";

import Index from "./pages/Index";
import Courses from "./pages/Courses";
import CourseDetail from "./pages/CourseDetail";
import Exercises from "./pages/Exercises";
import ExerciseDetail from "./pages/ExerciseDetail";
import Exams from "./pages/Exams";
import Books from "./pages/Books";
import Explore from "./pages/Explore";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";
import Dashboard from "./pages/Dashboard";
import Settings from "./pages/Settings";
import SearchResults from "./pages/SearchResults";
import Contact from "./pages/Contact";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import AndroidApp from "./pages/AndroidApp";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 60_000, refetchOnWindowFocus: false },
  },
});

/** L'ancienne adresse du tableau de bord mène au studio, paramètres compris. */
const LegacyDashboard = () => {
  const { search } = useLocation();
  return <Navigate to={`/studio${search}`} replace />;
};

const App = () => {
  const initialized = useAuthStore((state) => state.initialized);

  useEffect(() => {
    useAuthStore.getState().initAuth();
    viewSyncService.start();
    return () => viewSyncService.stop();
  }, []);

  return (
    <ErrorBoundary>
      <ThemeProvider
        attribute="class"
        defaultTheme="light"
        enableSystem
        disableTransitionOnChange
      >
        <QueryClientProvider client={queryClient}>
          <TooltipProvider delayDuration={200}>
            <Toaster />
            <Sonner />
            {!initialized ? (
              <div
                className="grid min-h-screen place-items-center bg-background"
                role="status"
                aria-live="polite"
              >
                <div className="flex flex-col items-center gap-3">
                  <div className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-primary" />
                  <span className="text-sm text-muted-foreground">
                    Chargement…
                  </span>
                </div>
              </div>
            ) : (
              <BrowserRouter>
                <Layout>
                  <Routes>
                    <Route path="/" element={<Index />} />
                    <Route path="/courses" element={<Courses />} />
                    <Route path="/courses/:id" element={<CourseDetail />} />
                    <Route path="/exercises" element={<Exercises />} />
                    <Route path="/exercises/:id" element={<ExerciseDetail />} />
                    <Route path="/exams" element={<Exams />} />
                    <Route path="/exams/:id" element={<ExerciseDetail />} />
                    <Route path="/ouvrages" element={<Books />} />
                    <Route path="/ouvrages/:id" element={<CourseDetail />} />
                    <Route path="/explore" element={<Explore />} />
                    <Route path="/search" element={<SearchResults />} />
                    <Route path="/profile/:id" element={<Profile />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/contact" element={<Contact />} />
                    <Route path="/privacy" element={<Privacy />} />
                    <Route path="/terms" element={<Terms />} />
                    <Route path="/application" element={<AndroidApp />} />

                    {/* Routes nécessitant une connexion */}
                    <Route element={<ProtectedRoute />}>
                      <Route path="/studio" element={<Dashboard />} />
                      <Route path="/dashboard" element={<LegacyDashboard />} />
                      <Route path="/ma-bibliotheque" element={<Navigate to="/studio?section=library" replace />} />
                      <Route path="/settings" element={<Settings />} />
                    </Route>

                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </Layout>
              </BrowserRouter>
            )}
          </TooltipProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
};

export default App;
