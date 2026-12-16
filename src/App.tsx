import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useSearchParams } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";

import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/layout/Layout";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { BootScreen } from "@/components/common/BootScreen";
import { libraryPath, type DocumentKind } from "@/lib/library";
import { useAuthStore } from "@/store/authStore";
import { viewSyncService } from "@/services/viewSyncService";
import { useLang } from "@/i18n";

import Index from "./pages/Index";
import Library from "./pages/Library";
import CourseDetail from "./pages/CourseDetail";
import ExerciseDetail from "./pages/ExerciseDetail";
import Explore from "./pages/Explore";
import Login from "./pages/Login";
import Register from "./pages/Register";
import VerifyEmail from "./pages/VerifyEmail";
import Profile from "./pages/Profile";
import Dashboard from "./pages/Dashboard";
import Settings from "./pages/Settings";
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

/**
 * Les anciennes listes — une page par famille de documents — mènent à la
 * bibliothèque, leur filtre déjà coché : les liens partagés ouvrent encore ce
 * qu'ils annonçaient.
 */
const LegacyList = ({ kind }: { kind: DocumentKind }) => {
  const [params] = useSearchParams();
  return (
    <Navigate
      to={libraryPath({
        kinds: [kind],
        search: params.get("q") ?? undefined,
        disciplines: params.get("discipline") ?? undefined,
        examTypes: params.get("examen") ?? undefined,
        // Sur « /ouvrages », l'ancien paramètre « type » désignait le type d'ouvrage.
        bookTypes: kind === "book" ? params.get("type") ?? undefined : undefined,
      })}
      replace
    />
  );
};

/** L'ancienne page de recherche : la bibliothèque cherche dans tout le fonds. */
const LegacySearch = () => {
  const [params] = useSearchParams();
  return <Navigate to={libraryPath({ search: params.get("q") ?? undefined })} replace />;
};

/** L'ancienne adresse du tableau de bord mène au studio, paramètres compris. */
const LegacyDashboard = () => {
  const { search } = useLocation();
  return <Navigate to={`/studio${search}`} replace />;
};

const App = () => {
  const initialized = useAuthStore((state) => state.initialized);
  // Changer de langue remonte les pages : chaque texte est recalculé.
  const lang = useLang();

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
              <BootScreen />
            ) : (
              <BrowserRouter key={lang}>
                <Layout>
                  <Routes>
                    <Route path="/" element={<Index />} />
                    <Route path="/bibliotheque" element={<Library />} />
                    <Route path="/explore" element={<Explore />} />

                    {/* Fiches : chaque document garde son adresse */}
                    <Route path="/courses/:id" element={<CourseDetail />} />
                    <Route path="/exercises/:id" element={<ExerciseDetail />} />
                    <Route path="/exams/:id" element={<ExerciseDetail />} />
                    <Route path="/ouvrages/:id" element={<CourseDetail />} />

                    {/* Anciennes listes : vers la bibliothèque, filtre coché */}
                    <Route path="/courses" element={<LegacyList kind="course" />} />
                    <Route path="/exercises" element={<LegacyList kind="exercise" />} />
                    <Route path="/exams" element={<LegacyList kind="exam" />} />
                    <Route path="/ouvrages" element={<LegacyList kind="book" />} />
                    <Route path="/search" element={<LegacySearch />} />
                    <Route path="/profile/:id" element={<Profile />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/verifier-email" element={<VerifyEmail />} />
                    <Route path="/contact" element={<Contact />} />
                    <Route path="/privacy" element={<Privacy />} />
                    <Route path="/terms" element={<Terms />} />
                    <Route path="/application" element={<AndroidApp />} />

                    {/* Routes nécessitant une connexion */}
                    <Route element={<ProtectedRoute />}>
                      <Route path="/studio" element={<Dashboard />} />
                      <Route path="/dashboard" element={<LegacyDashboard />} />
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
