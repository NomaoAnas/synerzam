import { PageWrapper } from '@/components/layout/PageWrapper';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, UserCheck, AlertTriangle, BookOpen, Shield, Scale } from 'lucide-react';

import { locale, t } from '@/i18n';
const Terms = () => {
  return (
    <PageWrapper>
      <div className="page-container py-12 animate-fade-in">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <header className="mb-12 border-b border-border pb-8">
            <div className="mb-3 flex items-center gap-3">
              <span className="rule-accent" aria-hidden />
              <span className="eyebrow">{t('Mentions légales')}</span>
            </div>
            <h1>{t('Conditions d\'utilisation')}</h1>
            <p className="mt-3 text-sm text-muted-foreground">
              {t('Dernière mise à jour :')}{' '}{new Date().toLocaleDateString(locale(), { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </header>

          {/* Introduction */}
          <Card className="mb-6 border-border shadow-lg">
            <CardContent className="pt-6">
              <p className="text-muted-foreground leading-relaxed">
                {t('Bienvenue sur Studnet ! En utilisant notre plateforme, vous acceptez les présentes conditions d\'utilisation. Veuillez les lire attentivement avant de créer un compte ou d\'utiliser nos services.')}
              </p>
            </CardContent>
          </Card>

          {/* Sections */}
          <div className="space-y-6">
            <Card className="border-border hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-primary" />
                  {t('1. Acceptation des conditions')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  {t('En accédant à Studnet et en utilisant nos services, vous acceptez d\'être lié par ces conditions d\'utilisation, notre politique de confidentialité et toutes les lois et réglementations applicables. Si vous n\'acceptez pas ces conditions, vous ne devez pas utiliser notre plateforme.')}
                </p>
              </CardContent>
            </Card>

            <Card className="border-border hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <UserCheck className="h-5 w-5 text-primary" />
                  {t('2. Inscription et compte utilisateur')}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-semibold mb-2">{t('Création de compte')}</h4>
                  <ul className="list-disc list-inside text-muted-foreground space-y-1">
                    <li>{t('Vous devez fournir des informations exactes et complètes lors de l\'inscription')}</li>
                    <li>{t('Vous êtes responsable de la confidentialité de votre mot de passe')}</li>
                    <li>{t('Vous devez nous informer immédiatement de toute utilisation non autorisée de votre compte')}</li>
                    <li>{t('Un seul compte par personne est autorisé')}</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold mb-2">{t('Conditions d\'éligibilité')}</h4>
                  <p className="text-muted-foreground">
                    {t('Vous devez avoir au moins 13 ans pour utiliser Studnet. Les utilisateurs de moins de 18 ans doivent obtenir le consentement de leurs parents ou tuteurs légaux.')}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <BookOpen className="h-5 w-5 text-primary" />
                  {t('3. Utilisation de la plateforme')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  {t('Vous vous engagez à utiliser Studnet uniquement à des fins éducatives légitimes. Vous acceptez de :')}
                </p>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li>{t('Ne pas publier de contenu illégal, offensant, diffamatoire ou inapproprié')}</li>
                  <li>{t('Respecter les droits de propriété intellectuelle d\'autrui')}</li>
                  <li>{t('Ne pas utiliser la plateforme pour du spam ou des activités commerciales non autorisées')}</li>
                  <li>{t('Ne pas tenter d\'accéder illégalement à d\'autres comptes ou à nos systèmes')}</li>
                  <li>{t('Ne pas copier, distribuer ou modifier le contenu sans autorisation')}</li>
                  <li>{t('Respecter les autres utilisateurs et maintenir un environnement d\'apprentissage positif')}</li>
                </ul>
              </CardContent>
            </Card>

            <Card className="border-border hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <Shield className="h-5 w-5 text-primary" />
                  {t('4. Propriété intellectuelle')}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-semibold mb-2">{t('Contenu de Studnet')}</h4>
                  <p className="text-muted-foreground">
                    {t('Tous les éléments de la plateforme Studnet (design, code, logos, etc.) sont protégés par les lois sur la propriété intellectuelle et restent la propriété de Studnet.')}
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold mb-2">{t('Contenu des utilisateurs')}</h4>
                  <p className="text-muted-foreground">
                    {t('Lorsque vous publiez du contenu (cours, exercices, tests), vous conservez la propriété de ce contenu mais accordez à Studnet une licence mondiale, non exclusive et gratuite pour l\'héberger, l\'afficher et le distribuer sur la plateforme.')}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <AlertTriangle className="h-5 w-5 text-primary" />
                  {t('5. Contenu inapproprié et modération')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  {t('Studnet se réserve le droit de :')}
                </p>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li>{t('Supprimer tout contenu qui viole ces conditions d\'utilisation')}</li>
                  <li>{t('Suspendre ou résilier les comptes d\'utilisateurs en cas de violations répétées')}</li>
                  <li>{t('Modifier ou supprimer du contenu signalé comme inapproprié')}</li>
                  <li>{t('Coopérer avec les autorités en cas d\'activités illégales')}</li>
                </ul>
                <p className="text-muted-foreground mt-4">
                  {t('Les utilisateurs peuvent signaler du contenu inapproprié via le bouton de signalement disponible sur chaque cours, exercice et test.')}
                </p>
              </CardContent>
            </Card>

            <Card className="border-border hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle>{t('6. Limitation de responsabilité')}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  {t('Studnet est fourni "tel quel" sans garantie d\'aucune sorte. Nous ne garantissons pas :')}
                </p>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li>{t('L\'exactitude, la complétude ou la qualité du contenu publié par les utilisateurs')}</li>
                  <li>{t('L\'absence d\'interruptions ou d\'erreurs dans le service')}</li>
                  <li>{t('La sécurité absolue contre les accès non autorisés')}</li>
                  <li>{t('Les résultats académiques spécifiques')}</li>
                </ul>
                <p className="text-muted-foreground mt-4">
                  {t('Dans toute la mesure permise par la loi, Studnet ne sera pas responsable des dommages indirects, accessoires, spéciaux ou consécutifs résultant de votre utilisation de la plateforme.')}
                </p>
              </CardContent>
            </Card>

            <Card className="border-border hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle>{t('7. Suspension et résiliation')}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  {t('Nous pouvons suspendre ou résilier votre compte dans les cas suivants :')}
                </p>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li>{t('Violation des présentes conditions d\'utilisation')}</li>
                  <li>{t('Activités frauduleuses ou illégales')}</li>
                  <li>{t('Publication de contenu inapproprié ou offensant')}</li>
                  <li>{t('Harcèlement d\'autres utilisateurs')}</li>
                  <li>{t('Tentatives de piratage ou d\'accès non autorisé')}</li>
                </ul>
                <p className="text-muted-foreground mt-4">
                  {t('Vous pouvez également supprimer votre compte à tout moment depuis les paramètres de votre profil.')}
                </p>
              </CardContent>
            </Card>

            <Card className="border-border hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle>{t('8. Modifications des conditions')}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  {t('Nous nous réservons le droit de modifier ces conditions d\'utilisation à tout moment. Les modifications entreront en vigueur dès leur publication sur la plateforme. Votre utilisation continue de Studnet après la publication des modifications constitue votre acceptation des nouvelles conditions.')}
                </p>
              </CardContent>
            </Card>

            <Card className="border-border hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle>{t('9. Droit applicable')}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  {t('Ces conditions d\'utilisation sont régies par le droit français. Tout litige relatif à l\'utilisation de Studnet sera soumis à la juridiction exclusive des tribunaux français.')}
                </p>
              </CardContent>
            </Card>

            <Card className="border-border hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle>{t('10. Contact')}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  {t('Pour toute question concernant ces conditions d\'utilisation, vous pouvez nous contacter :')}
                </p>
                <ul className="space-y-2 text-muted-foreground">
                  <li><strong>{t('Email :')}</strong>{' '}{t('legal@studnet.com')}</li>
                  <li><strong>{t('Adresse :')}</strong>{' '}{t('123 Rue de l\'Éducation, 75001 Paris, France')}</li>
                  <li><strong>{t('Téléphone :')}</strong> +33 1 23 45 67 89</li>
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* Footer note */}
          <Card className="mt-8 bg-accent border-border">
            <CardContent className="pt-6">
              <p className="text-sm text-center text-muted-foreground">
                {t('En utilisant Studnet, vous reconnaissez avoir lu, compris et accepté ces conditions d\'utilisation.')}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageWrapper>
  );
};

export default Terms;
