import { PageWrapper } from '@/components/layout/PageWrapper';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Shield, Lock, Eye, Database, UserCheck, AlertCircle } from 'lucide-react';

const Privacy = () => {
  return (
    <PageWrapper>
      <div className="page-container py-12 animate-fade-in">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-r from-violet-600 to-purple-600 mb-6">
              <Shield className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-violet-600 to-purple-600 bg-clip-text text-transparent">
              Politique de Confidentialité
            </h1>
            <p className="text-lg text-muted-foreground">
              Dernière mise à jour : {new Date().toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>

          {/* Introduction */}
          <Card className="mb-6 border-violet-200 shadow-lg">
            <CardContent className="pt-6">
              <p className="text-muted-foreground leading-relaxed">
                Chez Studnet, nous prenons la protection de vos données personnelles très au sérieux. 
                Cette politique de confidentialité explique comment nous collectons, utilisons, partageons 
                et protégeons vos informations personnelles lorsque vous utilisez notre plateforme éducative.
              </p>
            </CardContent>
          </Card>

          {/* Sections */}
          <div className="space-y-6">
            <Card className="border-violet-200 hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <Database className="h-5 w-5 text-violet-600" />
                  1. Données que nous collectons
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-semibold mb-2">Informations d'inscription</h4>
                  <ul className="list-disc list-inside text-muted-foreground space-y-1">
                    <li>Nom et prénom</li>
                    <li>Adresse e-mail</li>
                    <li>Date de naissance</li>
                    <li>Niveau d'études</li>
                    <li>Statut (enseignant, étudiant, élève)</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold mb-2">Données d'utilisation</h4>
                  <ul className="list-disc list-inside text-muted-foreground space-y-1">
                    <li>Adresse IP et localisation géographique</li>
                    <li>Type d'appareil et navigateur</li>
                    <li>Pages consultées et temps passé</li>
                    <li>Résultats des tests et exercices</li>
                    <li>Interactions avec le contenu</li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            <Card className="border-violet-200 hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <Eye className="h-5 w-5 text-violet-600" />
                  2. Utilisation de vos données
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  Nous utilisons vos données personnelles pour :
                </p>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li>Créer et gérer votre compte utilisateur</li>
                  <li>Personnaliser votre expérience d'apprentissage</li>
                  <li>Fournir un accès aux cours, exercices et tests</li>
                  <li>Analyser et améliorer nos services</li>
                  <li>Communiquer avec vous concernant votre compte</li>
                  <li>Assurer la sécurité de la plateforme</li>
                  <li>Générer des statistiques anonymisées pour les créateurs de contenu</li>
                </ul>
              </CardContent>
            </Card>

            <Card className="border-violet-200 hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <Lock className="h-5 w-5 text-violet-600" />
                  3. Protection de vos données
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  Nous mettons en œuvre des mesures de sécurité techniques et organisationnelles pour protéger vos données :
                </p>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li>Chiffrement des données sensibles (SSL/TLS)</li>
                  <li>Authentification sécurisée avec Firebase</li>
                  <li>Accès restreint aux données personnelles</li>
                  <li>Sauvegardes régulières</li>
                  <li>Surveillance continue de la sécurité</li>
                </ul>
              </CardContent>
            </Card>

            <Card className="border-violet-200 hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <UserCheck className="h-5 w-5 text-violet-600" />
                  4. Vos droits
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  Conformément au RGPD, vous disposez des droits suivants :
                </p>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li><strong>Droit d'accès :</strong> Obtenir une copie de vos données personnelles</li>
                  <li><strong>Droit de rectification :</strong> Corriger vos données inexactes</li>
                  <li><strong>Droit à l'effacement :</strong> Supprimer votre compte et vos données</li>
                  <li><strong>Droit d'opposition :</strong> S'opposer au traitement de vos données</li>
                  <li><strong>Droit à la portabilité :</strong> Recevoir vos données dans un format structuré</li>
                </ul>
                <p className="text-muted-foreground mt-4">
                  Pour exercer ces droits, contactez-nous à : <strong>privacy@studnet.com</strong>
                </p>
              </CardContent>
            </Card>

            <Card className="border-violet-200 hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <AlertCircle className="h-5 w-5 text-violet-600" />
                  5. Cookies et technologies similaires
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  Nous utilisons des cookies et des technologies similaires pour :
                </p>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li>Maintenir votre session de connexion</li>
                  <li>Mémoriser vos préférences</li>
                  <li>Analyser l'utilisation de la plateforme</li>
                  <li>Améliorer l'expérience utilisateur</li>
                </ul>
                <p className="text-muted-foreground mt-4">
                  Vous pouvez gérer vos préférences de cookies dans les paramètres de votre navigateur.
                </p>
              </CardContent>
            </Card>

            <Card className="border-violet-200 hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <Shield className="h-5 w-5 text-violet-600" />
                  6. Partage de données
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  Nous ne vendons jamais vos données personnelles. Nous pouvons partager vos informations uniquement avec :
                </p>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li>Les créateurs de contenu (statistiques anonymisées uniquement)</li>
                  <li>Nos prestataires de services techniques (Firebase, hébergement)</li>
                  <li>Les autorités légales si requis par la loi</li>
                </ul>
              </CardContent>
            </Card>

            <Card className="border-violet-200 hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <AlertCircle className="h-5 w-5 text-violet-600" />
                  7. Conservation des données
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Nous conservons vos données personnelles aussi longtemps que votre compte est actif ou que nécessaire 
                  pour vous fournir nos services. Lorsque vous supprimez votre compte, vos données sont définitivement 
                  effacées dans un délai de 30 jours, sauf obligation légale de conservation.
                </p>
              </CardContent>
            </Card>

            <Card className="border-violet-200 hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle>8. Contact</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  Pour toute question concernant cette politique de confidentialité ou vos données personnelles, 
                  vous pouvez nous contacter :
                </p>
                <ul className="space-y-2 text-muted-foreground">
                  <li><strong>Email :</strong> privacy@studnet.com</li>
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
                Cette politique de confidentialité peut être mise à jour périodiquement. 
                Nous vous informerons de tout changement important par e-mail ou via notre plateforme.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageWrapper>
  );
};

export default Privacy;
