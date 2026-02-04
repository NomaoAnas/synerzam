# Documentation du Système de Publication de Contenu Éducatif

## Vue d'ensemble

Un système complet de gestion et publication de contenu éducatif a été ajouté à la plateforme Studnet. Les enseignants peuvent maintenant publier des cours, des exercices et des tests, avec stockage des fichiers sur Appwrite et des métadonnées sur Firebase.

## Fonctionnalités Principales

### 1. Tableau de Bord (Dashboard)
- **Route** : `/dashboard`
- **Accès** : Utilisateurs connectés uniquement
- **Fonctionnalités** :
  - Vue d'ensemble des statistiques (vues, téléchargements, participants)
  - Liste de tous les contenus publiés (cours, exercices, tests)
  - Accès rapide aux pages de publication
  - Gestion simplifiée du contenu

### 2. Publication de Cours
- **Route** : `/dashboard/publish-course`
- **Fonctionnalités** :
  - Upload de fichiers multiples (vidéos, PDFs, documents, images)
  - Image de couverture (optionnelle)
  - Sélection de la discipline
  - Visibilité publique ou privée (avec code d'invitation)
  - Option de téléchargement
  - Suivi des vues, téléchargements et signalements

### 3. Publication d'Exercices
- **Route** : `/dashboard/publish-exercise`
- **Fonctionnalités** :
  - Upload de fichiers pour l'exercice
  - Ajout optionnel d'une correction
  - Correction avec ses propres fichiers et paramètres
  - Visibilité indépendante pour l'exercice et la correction
  - Suivi des statistiques

### 4. Publication de Tests/Quiz
- **Route** : `/dashboard/publish-test`
- **Fonctionnalités** :
  - Création de questions à choix multiples ou réponse unique
  - Configuration du nombre de points par question
  - Ajout/suppression dynamique de questions et d'options
  - Durée configurable
  - Code d'invitation pour tests privés
  - Suivi des participants et des tentatives

## Architecture Technique

### Services

#### 1. Appwrite Storage Service (`src/services/appwrite.ts`)
```typescript
- uploadFile() : Upload un fichier
- uploadMultipleFiles() : Upload plusieurs fichiers
- deleteFile() : Supprimer un fichier
- getFileUrl() : Obtenir l'URL d'un fichier
- getFileDownloadUrl() : Obtenir l'URL de téléchargement
- getFilePreviewUrl() : Obtenir l'URL de prévisualisation
```

#### 2. Course Service (`src/services/courseService.ts`)
```typescript
- createCourse() : Créer un cours
- getCourse() : Récupérer un cours
- getPublicCourses() : Récupérer les cours publics
- getCoursesByTeacher() : Récupérer les cours d'un enseignant
- getCourseByInvitationCode() : Accéder via code
- updateCourse() : Mettre à jour un cours
- deleteCourse() : Supprimer un cours
- incrementViewCount() : Incrémenter les vues
- incrementDownloadCount() : Incrémenter les téléchargements
```

#### 3. Exercise Service (`src/services/exerciseService.ts`)
```typescript
- createExercise() : Créer un exercice
- createCorrection() : Créer une correction
- getExercise() : Récupérer un exercice
- getCorrection() : Récupérer une correction
- getCorrectionByExerciseId() : Récupérer la correction d'un exercice
- getPublicExercises() : Récupérer les exercices publics
- getExercisesByTeacher() : Récupérer les exercices d'un enseignant
- updateExercise() : Mettre à jour un exercice
- deleteExercise() : Supprimer un exercice (et sa correction)
```

#### 4. Test Service (`src/services/testService.ts`)
```typescript
- createTest() : Créer un test
- getTest() : Récupérer un test
- getPublicTests() : Récupérer les tests publics
- getTestsByTeacher() : Récupérer les tests d'un enseignant
- submitTestAttempt() : Soumettre une tentative
- getUserTestAttempts() : Récupérer les tentatives d'un utilisateur
- getTestStatistics() : Obtenir les statistiques d'un test
```

### Stores Zustand

#### 1. Course Store (`src/store/courseStore.ts`)
Gestion de l'état global des cours avec actions CRUD complètes.

#### 2. Exercise Store (`src/store/exerciseStore.ts`)
Gestion de l'état global des exercices et corrections.

#### 3. Test Store (`src/store/testStore.ts`)
Gestion de l'état global des tests et tentatives.

### Types TypeScript

Fichier : `src/types/index.ts`

```typescript
// Types principaux
- Discipline : Matières disponibles
- FileType : Types de fichiers supportés
- Course : Structure d'un cours
- Exercise : Structure d'un exercice
- ExerciseCorrection : Structure d'une correction
- Test : Structure d'un test
- TestQuestion : Structure d'une question
- QuestionType : Type de question (single-answer | multiple-choice)
```

## Structure des Données

### Course (Cours)
```typescript
{
  id: string;
  title: string;
  description: string;
  visibility: 'public' | 'private';
  invitationCode?: string;
  viewsCount: number;
  uniqueViewsCount: number;
  publishedAt: string;
  discipline: Discipline;
  typeFile: FileType;
  mediaUrls: string[]; // URLs Appwrite
  isDownloadable: boolean;
  downloadCount: number;
  reportCount: number;
  mainImageUrl?: string;
  teacherId: string;
  teacherName: string;
  teacherAvatar?: string;
  createdAt: string;
  updatedAt?: string;
}
```

### Exercise (Exercice)
```typescript
{
  id: string;
  title: string;
  description: string;
  visibility: 'public' | 'private';
  invitationCode?: string;
  viewsCount: number;
  uniqueViewsCount: number;
  publishedAt: string;
  discipline: Discipline;
  typeFile: FileType;
  mediaUrls: string[];
  isDownloadable: boolean;
  downloadCount: number;
  reportCount: number;
  hasCorrection: boolean;
  correctionId?: string;
  teacherId: string;
  teacherName: string;
  teacherAvatar?: string;
  createdAt: string;
  updatedAt?: string;
}
```

### Test
```typescript
{
  id: string;
  title: string;
  description: string;
  visibility: 'public' | 'private';
  invitationCode?: string;
  questions: TestQuestion[];
  duration: number; // en minutes
  discipline: Discipline;
  participantCount: number;
  retakeCount: number;
  viewsCount: number;
  uniqueViewsCount: number;
  publishedAt: string;
  teacherId: string;
  teacherName: string;
  teacherAvatar?: string;
  createdAt: string;
  updatedAt?: string;
}
```

## Configuration Requise

### Variables d'Environnement (.env)
```env
# Appwrite
VITE_APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
VITE_APPWRITE_PROJECT_ID=votre_project_id
VITE_APPWRITE_BUCKET_ID=votre_bucket_id

# Firebase (déjà configuré)
```

### Collections Firebase Firestore
- `courses` : Métadonnées des cours
- `exercises` : Métadonnées des exercices
- `exercise_corrections` : Corrections des exercices
- `tests` : Métadonnées des tests
- `test_results` : Résultats des tentatives de tests

## Routes de l'Application

### Routes Publiques
- `/` : Page d'accueil
- `/courses` : Liste des cours
- `/exercises` : Liste des exercices
- `/tests` : Liste des tests
- `/login` : Connexion
- `/register` : Inscription

### Routes Protégées (Authentification requise)
- `/dashboard` : Tableau de bord
- `/dashboard/publish-course` : Publier un cours
- `/dashboard/publish-exercise` : Publier un exercice
- `/dashboard/publish-test` : Publier un test

## Fonctionnalités de Sécurité

1. **Routes protégées** : Composant `ProtectedRoute` pour restreindre l'accès
2. **Codes d'invitation** : Générés aléatoirement (8 caractères alphanumériques)
3. **Validation** : Zod pour la validation des formulaires
4. **Permissions Firebase** : Règles de sécurité Firestore
5. **Storage sécurisé** : Appwrite avec permissions configurables

## Navigation

### Dans la Navbar
- Les enseignants connectés ont accès au "Tableau de bord" via le menu déroulant du profil
- Lien disponible sur desktop et mobile

### Dans le Dashboard
- Onglets pour naviguer entre Cours, Exercices et Tests
- Boutons d'action rapide pour publier du contenu
- Statistiques en temps réel

## Workflow de Publication

### Cours
1. Accéder à `/dashboard/publish-course`
2. Remplir le formulaire (titre, description, discipline, type)
3. Upload des fichiers média
4. Optionnellement ajouter une image de couverture
5. Configurer la visibilité et les options
6. Publier

### Exercice
1. Accéder à `/dashboard/publish-exercise`
2. Remplir les informations de l'exercice
3. Upload des fichiers de l'exercice
4. Optionnellement activer la correction
5. Upload des fichiers de correction
6. Configurer les paramètres
7. Publier

### Test
1. Accéder à `/dashboard/publish-test`
2. Remplir les informations générales
3. Ajouter des questions
4. Pour chaque question :
   - Entrer le texte
   - Choisir le type (réponse unique ou choix multiples)
   - Ajouter les options
   - Marquer les bonnes réponses
   - Définir les points
5. Configurer la durée et la visibilité
6. Publier

## Packages Installés
- `appwrite` : SDK pour Appwrite Storage

## Fichiers Créés/Modifiés

### Nouveaux Fichiers
- `src/services/appwrite.ts`
- `src/services/courseService.ts`
- `src/services/exerciseService.ts`
- `src/services/testService.ts`
- `src/store/courseStore.ts`
- `src/store/exerciseStore.ts`
- `src/store/testStore.ts`
- `src/pages/Dashboard.tsx`
- `src/pages/PublishCourse.tsx`
- `src/pages/PublishExercise.tsx`
- `src/pages/PublishTest.tsx`
- `src/components/ProtectedRoute.tsx`
- `.env.example`
- `APPWRITE_SETUP.md`

### Fichiers Modifiés
- `src/types/index.ts` : Types mis à jour
- `src/App.tsx` : Routes ajoutées
- `src/components/layout/Navbar.tsx` : Lien tableau de bord ajouté

## Prochaines Étapes Recommandées

1. **Configuration Appwrite** :
   - Créer un compte Appwrite
   - Créer un projet
   - Créer un bucket de storage
   - Configurer les permissions
   - Mettre à jour le fichier `.env`

2. **Règles de Sécurité Firebase** :
   - Configurer les règles Firestore pour les nouvelles collections

3. **Tests** :
   - Tester l'upload de fichiers
   - Tester la création de contenu
   - Vérifier les permissions

4. **Améliorations futures** :
   - Système de notation des contenus
   - Commentaires sur les cours/exercices
   - Statistiques avancées
   - Export des résultats de tests
   - Notifications pour les nouveaux contenus

## Support et Documentation

- Guide de configuration Appwrite : `APPWRITE_SETUP.md`
- Documentation Appwrite : https://appwrite.io/docs
- Documentation Firebase : https://firebase.google.com/docs

## Résumé

Le système est maintenant prêt pour :
✅ Publication de cours avec fichiers multimédias
✅ Publication d'exercices avec corrections optionnelles
✅ Création de tests/quiz interactifs
✅ Gestion centralisée via un tableau de bord
✅ Statistiques et analytics
✅ Accès privé via codes d'invitation
✅ Support de multiples disciplines
✅ Upload et gestion de fichiers via Appwrite
✅ Métadonnées stockées dans Firebase

Il ne reste qu'à configurer Appwrite et déployer !
