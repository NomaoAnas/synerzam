import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { GraduationCap, Home } from "lucide-react";

const NotFound = () => {
  return (
    <PageWrapper>
      <div className="min-h-[calc(100vh-12rem)] flex items-center justify-center p-4">
      <div className="text-center max-w-md">
        <div className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-muted mb-6">
          <GraduationCap className="h-10 w-10 text-muted-foreground" />
        </div>
        <h1 className="text-6xl font-bold font-display text-primary mb-4">404</h1>
        <h2 className="text-2xl font-semibold mb-2">Page non trouvée</h2>
        <p className="text-muted-foreground mb-8">
          La page que vous recherchez n'existe pas.
        </p>
        <Button asChild className="gradient-primary">
          <Link to="/" className="flex items-center gap-2">
            <Home className="h-4 w-4" />
            Retour à l'accueil
          </Link>
        </Button>
      </div>
      </div>
    </PageWrapper>
  );
};

export default NotFound;
