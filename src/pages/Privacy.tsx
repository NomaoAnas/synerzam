import { PageWrapper } from '@/components/layout/PageWrapper';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Shield, Lock, Eye, Database, UserCheck, AlertCircle } from 'lucide-react';

import { locale, t } from '@/i18n';
const Privacy = () => {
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
            <h1>{t('Politique de confidentialité')}</h1>
            <p className="mt-3 text-sm text-muted-foreground">
              {t('Dernière mise à jour :')}{' '}{new Date().toLocaleDateString(locale(), { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </header>

          {/* Introduction */}
          <Card className="mb-6 border-border">
            <CardContent className="pt-6">
              <p className="text-muted-foreground leading-relaxed">
                {t('Chez SynerZam, nous prenons la protection de vos données personnelles très au sérieux. Cette politique de confidentialité explique comment nous collectons, utilisons, partageons et protégeons vos informations personnelles lorsque vous utilisez notre plateforme éducative.')}
              </p>
            </CardContent>
          </Card>

          {/* Sections */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <Database className="h-5 w-5 text-primary" />
                  {t('1. Données que nous collectons')}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-semibold mb-2">{t('Informations d\'inscription')}</h4>
                  <ul className="list-disc list-inside text-muted-foreground space-y-1">
                    <li>{t('Nom et prénom')}</li>
                    <li>{t('Adresse e-mail')}</li>
                    <li>{t('Date de naissance')}</li>
                    <li>{t('Niveau d\'études')}</li>
                    <li>{t('Statut (enseignant, étudiant, élève)')}</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold mb-2">{t('Données d\'utilisation')}</h4>
                  <ul className="list-disc list-inside text-muted-foreground space-y-1">
                    <li>{t('Adresse IP et localisation géographique')}</li>
                    <li>{t('Type d\'appareil et navigateur')}</li>
                    <li>{t('Résultats des tests et exercices')}</li>
                    <li>{t('Interactions avec le contenu')}</li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <Eye className="h-5 w-5 text-primary" />
                  {t('2. Utilisation de vos données')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  {t('Nous utilisons vos données personnelles pour :')}
                </p>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li>{t('Créer et gérer votre compte utilisateur')}</li>
                  <li>{t('Personnaliser votre expérience d\'apprentissage')}</li>
                  <li>{t('Fournir un accès aux cours, exercices et tests')}</li>
                  <li>{t('Analyser et améliorer nos services')}</li>
                  <li>{t('Communiquer avec vous concernant votre compte')}</li>
                  <li>{t('Assurer la sécurité de la plateforme')}</li>
                  <li>{t('Générer des statistiques anonymisées pour les créateurs de contenu')}</li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <Lock className="h-5 w-5 text-primary" />
                  {t('3. Protection de vos données')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  {t('Nous mettons en œuvre des mesures de sécurité techniques et organisationnelles pour protéger vos données :')}
                </p>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li>{t('Chiffrement des données sensibles (SSL/TLS)')}</li>
                  <li>{t('Authentification sécurisée avec Firebase')}</li>
                  <li>{t('Accès restreint aux données personnelles')}</li>
                  <li>{t('Sauvegardes régulières')}</li>
                  <li>{t('Surveillance continue de la sécurité')}</li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <UserCheck className="h-5 w-5 text-primary" />
                  {t('4. Vos droits')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  {t('Conformément au RGPD, vous disposez des droits suivants :')}
                </p>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li><strong>{t('Droit d\'accès :')}</strong>{' '}{t('Obtenir une copie de vos données personnelles')}</li>
                  <li><strong>{t('Droit de rectification :')}</strong>{' '}{t('Corriger vos données inexactes')}</li>
                  <li><strong>{t('Droit à l\'effacement :')}</strong>{' '}{t('Supprimer votre compte et vos données')}</li>
                  <li><strong>{t('Droit d\'opposition :')}</strong>{' '}{t('S\'opposer au traitement de vos données')}</li>
                  <li><strong>{t('Droit à la portabilité :')}</strong>{' '}{t('Recevoir vos données dans un format structuré')}</li>
                </ul>
                <p className="text-muted-foreground mt-4">
                  {t('Pour exercer ces droits, contactez-nous à :')}{' '}<strong>{t('synerzam@gmail.com')}</strong>
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <AlertCircle className="h-5 w-5 text-primary" />
                  {t('5. Cookies et technologies similaires')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  {t('Nous utilisons des cookies et des technologies similaires pour :')}
                </p>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li>{t('Maintenir votre session de connexion')}</li>
                  <li>{t('Mémoriser vos préférences')}</li>
                  <li>{t('Analyser l\'utilisation de la plateforme')}</li>
                  <li>{t('Améliorer l\'expérience utilisateur')}</li>
                </ul>
                <p className="text-muted-foreground mt-4">
                  {t('Vous pouvez gérer vos préférences de cookies dans les paramètres de votre navigateur.')}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <Shield className="h-5 w-5 text-primary" />
                  {t('6. Partage de données')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  {t('Nous ne vendons jamais vos données personnelles. Nous pouvons partager vos informations uniquement avec :')}
                </p>
                <ul className="list-disc list-inside text-muted-foreground space-y-2">
                  <li>{t('Les créateurs de contenu (statistiques anonymisées uniquement)')}</li>
                  <li>{t('Nos prestataires de services techniques (Firebase, hébergement)')}</li>
                  <li>{t('Les autorités légales si requis par la loi')}</li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <AlertCircle className="h-5 w-5 text-primary" />
                  {t('7. Conservation des données')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  {t('Nous conservons vos données personnelles aussi longtemps que votre compte est actif ou que nécessaire pour vous fournir nos services. Lorsque vous supprimez votre compte, vos données sont définitivement effacées instantanément.')}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t('8. Contact')}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  {t('Pour toute question concernant cette politique de confidentialité ou vos données personnelles, vous pouvez nous contacter :')}
                </p>
                <ul className="space-y-2 text-muted-foreground">
                  <li><strong>{t('Email :')}</strong>{' '}{t('synerzam@gmail.com')}</li>
                  <li><strong>{t('Adresse :')}</strong>{' '}{t('Monastir, Tunisie')}</li>
                  <li><strong>{t('Téléphone :')}</strong> +216 52098223</li>
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* Footer note */}
          <Card className="mt-8 bg-accent border-border">
            <CardContent className="pt-6">
              <p className="text-sm text-center text-muted-foreground">
                {t('Cette politique de confidentialité peut être mise à jour périodiquement.')} 
               
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageWrapper>
  );
};

export default Privacy;
