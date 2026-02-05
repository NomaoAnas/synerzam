import { PageWrapper } from '@/components/layout/PageWrapper';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, UserCheck, AlertTriangle, BookOpen, Shield, Scale } from 'lucide-react';

const Terms = () => {
  return (
    <PageWrapper>
      <div className="page-container py-12 animate-fade-in">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-r from-violet-600 to-purple-600 mb-6">
              <Scale className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-violet-600 to-purple-600 bg-clip-text text-transparent">
              Conditions d'Utilisation
            </h1>
            <p className="text-lg text-muted-foreground">
              Dernière mise à jour : {new Date().toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>

          {/* Introduction */}
          <Card className="mb-6 border-violet-200 shadow-lg">
            <CardContent className="pt-6">
              <p className="text-muted-foreground leading-relaxed">
                Bienvenue sur Studnet ! En utilisant notre plateforme, vous acceptez les présentes conditions d'utilisation. 
                Veuillez les lire attentivement avant de créer un compte ou d'utiliser nos services.
              </p>
            </CardContent>
          </Card>

          {/* Sections */}
          <div className="space-y-6">
            <Card className="border-violet-200 hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-violet-600" />
                  1. Acceptation des conditions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  En accédant à Studnet et en utilisant nos services, vous acceptez d'être lié par ces conditions d'utilisation, 
                  notre politique de confidentialité et toutes les lois et réglementations applicables. Si vous n'acceptez pas 
                  ces conditions, vous ne devez pas utiliser notre plateforme.
                </p>
              </CardContent>
            </Card>

            <Card className="border-violet-200 hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <UserCheck className="h-5 w-5 text-violet-600" />
                  2. Inscription et compte utilisateur
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-semibold mb-2">Création de compte</h4>
                  <ul className="list-disc list-inside text-muted-foreground space-y-1">
                    <li>Vous devez fournir des informations exactes et complètes lors de l'inscription</li>
                    <li>Vous êtes responsable de la confidentialité de votre mot de passe</li>
                    <li>Vous devez nous informer immédiatement de toute utilisation non autorisée de votre compte</li>
                    <li>Un seul compte par personne est autorisé</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold mb-2">Conditions d'éligibilité</h4>
                  <p className="text-muted-foreground">
                    Vous devez avoir au moins 13 ans pour utiliser Studnet. Les utilisateurs de moins de 18 ans doivent 
                    obtenir le consentement de leurs parents ou tuteurs légaux.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-violet-200 hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <BookOpen className="h-5 w-5 text-violet-600" />
                  3. Utilisation de la plateforme
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  Vous vous engagez à utiliser Studnet uniquement à des fins éducatives légitimes. Vous acceptez de :
                </p>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li>Ne pas publier de contenu illégal, offensant, diffamatoire ou inapproprié</li>
                  <li>Respecter les droits de propriété intellectuelle d'autrui</li>
                  <li>Ne pas utiliser la plateforme pour du spam ou des activités commerciales non autorisées</li>
                  <li>Ne pas tenter d'accéder illégalement à d'autres comptes ou à nos systèmes</li>
                  <li>Ne pas copier, distribuer ou modifier le contenu sans autorisation</li>
                  <li>Respecter les autres utilisateurs et maintenir un environnement d'apprentissage positif</li>
                </ul>
              </CardContent>
            </Card>

            <Card className="border-violet-200 hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <Shield className="h-5 w-5 text-violet-600" />
                  4. Propriété intellectuelle
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-semibold mb-2">Contenu de Studnet</h4>
                  <p className="text-muted-foreground">
                    Tous les éléments de la plateforme Studnet (design, code, logos, etc.) sont protégés par les lois 
                    sur la propriété intellectuelle et restent la propriété de Studnet.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold mb-2">Contenu des utilisateurs</h4>
                  <p className="text-muted-foreground">
                    Lorsque vous publiez du contenu (cours, exercices, tests), vous conservez la propriété de ce contenu 
                    mais accordez à Studnet une licence mondiale, non exclusive et gratuite pour l'héberger, l'afficher 
                    et le distribuer sur la plateforme.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-violet-200 hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <AlertTriangle className="h-5 w-5 text-violet-600" />
                  5. Contenu inapproprié et modération
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  Studnet se réserve le droit de :
                </p>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li>Supprimer tout contenu qui viole ces conditions d'utilisation</li>
                  <li>Suspendre ou résilier les comptes d'utilisateurs en cas de violations répétées</li>
                  <li>Modifier ou supprimer du contenu signalé comme inapproprié</li>
                  <li>Coopérer avec les autorités en cas d'activités illégales</li>
                </ul>
                <p className="text-muted-foreground mt-4">
                  Les utilisateurs peuvent signaler du contenu inapproprié via le bouton de signalement disponible 
                  sur chaque cours, exercice et test.
                </p>
              </CardContent>
            </Card>

            <Card className="border-violet-200 hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle>6. Limitation de responsabilité</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  Studnet est fourni "tel quel" sans garantie d'aucune sorte. Nous ne garantissons pas :
                </p>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li>L'exactitude, la complétude ou la qualité du contenu publié par les utilisateurs</li>
                  <li>L'absence d'interruptions ou d'erreurs dans le service</li>
                  <li>La sécurité absolue contre les accès non autorisés</li>
                  <li>Les résultats académiques spécifiques</li>
                </ul>
                <p className="text-muted-foreground mt-4">
                  Dans toute la mesure permise par la loi, Studnet ne sera pas responsable des dommages indirects, 
                  accessoires, spéciaux ou consécutifs résultant de votre utilisation de la plateforme.
                </p>
              </CardContent>
            </Card>

            <Card className="border-violet-200 hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle>7. Suspension et résiliation</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  Nous pouvons suspendre ou résilier votre compte dans les cas suivants :
                </p>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li>Violation des présentes conditions d'utilisation</li>
                  <li>Activités frauduleuses ou illégales</li>
                  <li>Publication de contenu inapproprié ou offensant</li>
                  <li>Harcèlement d'autres utilisateurs</li>
                  <li>Tentatives de piratage ou d'accès non autorisé</li>
                </ul>
                <p className="text-muted-foreground mt-4">
                  Vous pouvez également supprimer votre compte à tout moment depuis les paramètres de votre profil.
                </p>
              </CardContent>
            </Card>

            <Card className="border-violet-200 hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle>8. Modifications des conditions</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Nous nous réservons le droit de modifier ces conditions d'utilisation à tout moment. Les modifications 
                  entreront en vigueur dès leur publication sur la plateforme. Votre utilisation continue de Studnet après 
                  la publication des modifications constitue votre acceptation des nouvelles conditions.
                </p>
              </CardContent>
            </Card>

            <Card className="border-violet-200 hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle>9. Droit applicable</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Ces conditions d'utilisation sont régies par le droit français. Tout litige relatif à l'utilisation 
                  de Studnet sera soumis à la juridiction exclusive des tribunaux français.
                </p>
              </CardContent>
            </Card>

            <Card className="border-violet-200 hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle>10. Contact</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  Pour toute question concernant ces conditions d'utilisation, vous pouvez nous contacter :
                </p>
                <ul className="space-y-2 text-muted-foreground">
                  <li><strong>Email :</strong> legal@studnet.com</li>
                  <li><strong>Adresse :</strong> 123 Rue de l'Éducation, 75001 Paris, France</li>
                  <li><strong>Téléphone :</strong> +33 1 23 45 67 89</li>
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* Footer note */}
          <Card className="mt-8 bg-gradient-to-r from-violet-50 to-purple-50 border-violet-200">
            <CardContent className="pt-6">
              <p className="text-sm text-center text-muted-foreground">
                En utilisant Studnet, vous reconnaissez avoir lu, compris et accepté ces conditions d'utilisation.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageWrapper>
  );
};

export default Terms;
