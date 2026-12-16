# Dashboard Analytics - Documentation

## 🎯 Vue d'ensemble

Le Dashboard a été enrichi avec une nouvelle section **Analytics** qui fournit une analyse détaillée et visuelle des performances de votre contenu éducatif. Cette section utilise les données de vues et de participation pour offrir des insights précieux.

## 📊 Fonctionnalités Analytics

### 1. **Vue d'ensemble (Overview Cards)**
Quatre indicateurs clés affichés en haut de la page :
- **Vues totales** (violet) - Nombre total de vues sur votre contenu
- **Visiteurs uniques** (rose) - Nombre de sessions uniques
- **Participants** (vert) - Nombre de participants aux tests
- **Contenu publié** (orange) - Total de cours, exercices et tests

### 2. **Évolution temporelle**
- Graphique linéaire montrant l'évolution des vues et participants sur 30 jours
- Deux lignes de couleurs différentes (violet pour les vues, vert pour les participants)
- Permet d'identifier les tendances et pics d'activité

### 3. **Distribution géographique**
- **Top 10 des pays** - Graphique en barres horizontales
- Affiche les pays avec le plus de vues
- Pourcentage de vues par pays
- Couleurs variées (bleu) pour une meilleure lisibilité

### 4. **Navigateurs utilisés**
- Graphique circulaire (pie chart) avec répartition par navigateur
- Pourcentages affichés directement sur le graphique
- Palette de couleurs variée pour distinguer chaque navigateur

### 5. **Villes principales**
- Liste classée des 10 villes avec le plus de vues
- Affichage avec badge numéroté et gradient vert
- Informations sur le pays associé

### 6. **Types d'appareils**
- Graphique en anneau (donut chart) montrant la répartition :
  - Ordinateur
  - Mobile
  - Tablette
- Couleurs orange pour une cohérence visuelle
- Pourcentages de répartition

### 7. **Contenu le plus performant**
- Graphique en barres du top 10 des contenus
- Différenciation par couleur selon le type :
  - Violet pour les cours
  - Rose pour les exercices
  - Vert pour les tests
- Affichage du nombre de participants pour les tests

## 🎨 Palette de couleurs

Le dashboard utilise une palette variée pour éviter la monotonie :

### Couleurs principales
- **Violet** `#8b5cf6` - Vues, cours
- **Rose** `#ec4899` - Visiteurs uniques, exercices (anciennement)
- **Vert (Emerald)** `#10b981` - Participants, exercices
- **Orange** `#f59e0b` - Contenu publié, tests
- **Bleu** `#3b82f6` - Vues totales, données géographiques

### Variantes de couleurs
Chaque section utilise des variantes pour créer de la profondeur :
- Primary: `['#8b5cf6', '#7c3aed', '#6d28d9', '#5b21b6', '#4c1d95']`
- Success: `['#10b981', '#059669', '#047857', '#065f46', '#064e3b']`
- Warning: `['#f59e0b', '#d97706', '#b45309', '#92400e', '#78350f']`
- Info: `['#3b82f6', '#2563eb', '#1d4ed8', '#1e40af', '#1e3a8a']`

## 🔧 Services utilisés

### analyticsService.ts
Service centralisé qui récupère les données de :
- Collection `views` (Firebase) - Données de vues
- Collection `participantsTest` (Firebase) - Participants aux tests

**Fonctions principales :**
```typescript
getAnalyticsOverview(userId) // Vue d'ensemble
getGeographicData() // Données par pays
getCityData() // Données par ville
getBrowserData() // Données par navigateur
getDeviceData() // Données par appareil
getTimelineData(days) // Évolution temporelle
getContentPerformance() // Top contenus
```

## 📱 Responsive Design

- **Mobile** : Graphiques ajustés pour écrans étroits
- **Tablet** : Layout en grille 2 colonnes
- **Desktop** : Grilles 2-4 colonnes selon la section

## 🚀 Comment accéder

1. Connectez-vous au Dashboard
2. Cliquez sur **"Analytics"** dans la sidebar
3. Les données sont chargées automatiquement

## 📈 Tracking des données

Les vues sont automatiquement trackées via `viewService.ts` qui enregistre :
- Type de contenu (course/exercise/test)
- Informations géographiques (IP → pays/ville)
- Navigateur et version
- Système d'exploitation
- Type d'appareil
- Session unique

## 🎯 Cas d'usage

### Pour les enseignants
- **Identifier le contenu populaire** : Voir quels cours/exercices ont le plus de succès
- **Comprendre votre audience** : Pays, villes, appareils utilisés
- **Optimiser votre contenu** : Adapter selon les pics d'activité
- **Suivre l'engagement** : Nombre de participants aux tests

### Pour l'analyse
- **Tendances temporelles** : Identifier les périodes de forte activité
- **Segmentation géographique** : Adapter le contenu aux régions principales
- **Compatibilité technique** : Assurer que le contenu fonctionne sur les navigateurs/appareils populaires

## 🔄 Mise à jour des données

- Les données sont chargées au montage du composant
- Rechargement : Quitter et revenir sur la section Analytics
- Les vues sont enregistrées en temps réel lors des consultations

## 🎨 Personnalisation

Pour modifier les couleurs, éditez les constantes dans `AnalyticsSection.tsx` :
```typescript
const CHART_COLORS = {
  primary: ['#8b5cf6', ...],
  secondary: ['#ec4899', ...],
  // etc.
};
```

## 🐛 Dépannage

**Pas de données affichées ?**
- Vérifiez que du contenu a été publié
- Assurez-vous que des vues ont été enregistrées
- Vérifiez la console pour les erreurs Firebase

**Erreurs de chargement ?**
- Vérifiez la connexion Firebase
- Assurez-vous que les collections `views` et `participantsTest` existent

## 📝 Notes techniques

- Utilise **Recharts** pour les visualisations
- Données récupérées via **Firebase Firestore**
- Requêtes optimisées avec `Promise.all()` pour chargement parallèle
- Gestion d'état local avec React hooks (`useState`, `useEffect`)
