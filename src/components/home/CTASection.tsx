import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { GraduationCap } from 'lucide-react';

export const CTASection = () => {
  return (
    <section className="py-20 bg-background">
      <div className="container mx-auto px-4">
        <div className="rounded-3xl gradient-primary p-8 md:p-12 text-center">
          <GraduationCap className="mx-auto h-16 w-16 text-primary-foreground mb-6" />
          <h2 className="font-display text-3xl md:text-4xl font-bold text-primary-foreground mb-4">
            Prêt à commencer ?
          </h2>
          <p className="text-primary-foreground/80 max-w-xl mx-auto mb-8">
            Rejoignez des milliers d'élèves et d'enseignants sur EduPlatform.
            Créez votre compte gratuitement et accédez à tout le contenu.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button asChild size="lg" className="bg-secondary text-secondary-foreground hover:bg-secondary/90">
              <Link to="/register">
                Créer un compte gratuit
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10">
              <Link to="/login">
                J'ai déjà un compte
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};
