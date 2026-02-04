# 📚 Système de Publication de Contenu Éducatif - Documentation

## Vue d'ensemble

Ce système permet aux enseignants de publier et gérer des **cours**, **exercices** et **tests** (quiz) pour leurs étudiants. Les fichiers sont stockés sur Appwrite Storage et les métadonnées dans Firebase Firestore.

## ✨ Fonctionnalités principales

### Pour les enseignants

1. **Tableau de bord complet**
   - Statistiques en temps réel (vues, téléchargements, participants)
   - Vue d'ensemble de tous les contenus publiés
   - Accès rapide aux fonctions de publication

2. **Publication de cours**
   - Upload de fichiers multimédias (vidéo, PDF, documents, images, audio)
   - Image de couverture optionnelle
   - Visibilité publique ou privée (avec code d'invitation)
   - Autorisation de téléchargement configurable
   - Métadonnées : discipline, type de fichier, description

3. **Publication d'exercices**
   - Upload de fichiers pour l'exercice
   - Option d'ajouter une correction (avec ses propres fichiers)
   - Correction avec visibilité indépendante
   - Mêmes options que les cours

4. **Publication de tests/quiz**
   - Questions à choix multiple ou réponse unique
   - Points personnalisables par question
   - Durée configurable
   - Suivi des participants et des tentatives
   - Statistiques détaillées (score moyen, meilleur score, etc.)

### Suivi et statistiques

Pour chaque contenu :
- **viewsCount** : Nombre total de vues
- **uniqueViewsCount** : Nombre de vues uniques
- **downloadCount** : Nombre de téléchargements
- **reportCount** : Nombre de signalements
- **participantCount** : Nombre de participants (pour les tests)
- **retakeCount** : Nombre de reprises (pour les tests)

## 🏗️ Architecture technique

### Stack technologique

- **Frontend** : React + TypeScript + Vite
- **UI** : Shadcn/ui + Tailwind CSS
- **State Management** : Zustand
- **Storage** : Appwrite Storage (fichiers)
- **Database** : Firebase Firestore (métadonnées)
- **Forms** : React Hook Form + Zod
- **Routing** : React Router v6

### Structure des dossiers

```
src/
├── services/
│   ├── appwrite.ts           # Service de gestion des fichiers
│   ├── courseService.ts      # CRUD cours
│   ├── exerciseService.ts    # CRUD exercices
│   └── testService.ts        # CRUD tests/quiz
├── store/
│   ├── courseStore.ts        # State management cours
│   ├── exerciseStore.ts      # State management exercices
│   └── testStore.ts          # State management tests
├── pages/
│   ├── Dashboard.tsx         # Tableau de bord principal
│   ├── PublishCourse.tsx     # Page de publication de cours
│   ├── PublishExercise.tsx   # Page de publication d'exercices
│   └── PublishTest.tsx       # Page de publication de tests
└── types/
    └── index.ts              # Types TypeScript
```

## 📊 Modèles de données

### Course (Cours)

```typescript
interface Course {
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
  mediaUrls: string[];           // URLs Appwrite
  isDownloadable: boolean;
  downloadCount: number;
  reportCount: number;
  mainImageUrl?: string;         // URL Appwrite
  teacherId: string;
  teacherName: string;
  teacherAvatar?: string;
  createdAt: string;
  updatedAt?: string;
}
```

### Exercise (Exercice)

```typescript
interface Exercise {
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

### ExerciseCorrection (Correction)

```typescript
interface ExerciseCorrection {
  id: string;
  exerciseId: string;
  title: string;
  description: string;
  visibility: 'public' | 'private';
  viewsCount: number;
  uniqueViewsCount: number;
  publishedAt: string;
  discipline: Discipline;
  typeFile: FileType;
  mediaUrls: string[];
  isDownloadable: boolean;
  downloadCount: number;
  reportCount: number;
  teacherId: string;
  createdAt: string;
  updatedAt?: string;
}
```

### Test (Quiz)

```typescript
interface Test {
  id: string;
  title: string;
  description: string;
  visibility: 'public' | 'private';
  invitationCode?: string;
  questions: TestQuestion[];
  duration: number;              // en minutes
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

interface TestQuestion {
  id: string;
  question: string;
  type: 'multiple-choice' | 'single-answer';
  options: string[];
  correctAnswers: number[];      // indices des bonnes réponses
  points: number;
}
```

### TestAttempt (Tentative de test)

```typescript
interface TestAttempt {
  id: string;
  testId: string;
  userId: string;
  userName: string;
  answers: { [questionId: string]: number[] };
  score: number;
  totalPoints: number;
  completedAt: string;
  duration: number;              // temps réel pris en minutes
}
```

## 🔧 Configuration requise

### 1. Appwrite Storage

Voir [APPWRITE_CONFIG.md](./APPWRITE_CONFIG.md) pour les instructions détaillées.

**Variables d'environnement nécessaires :**
```env
VITE_APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
VITE_APPWRITE_PROJECT_ID=your_project_id
VITE_APPWRITE_BUCKET_ID=your_bucket_id
```

### 2. Firebase Firestore

Voir [FIREBASE_INDEXES.md](./FIREBASE_INDEXES.md) pour créer les index requis.

**Collections Firebase :**
- `courses` - Métadonnées des cours
- `exercises` - Métadonnées des exercices
- `exercise_corrections` - Corrections des exercices
- `tests` - Métadonnées des tests
- `test_results` - Résultats/tentatives des tests

### 3. Index Firebase requis

**IMPORTANT** : Créez ces index composés dans Firebase Console :

1. **courses** : `teacherId` (ASC) + `createdAt` (DESC)
2. **exercises** : `teacherId` (ASC) + `createdAt` (DESC)
3. **tests** : `teacherId` (ASC) + `createdAt` (DESC)
4. **test_results** : `testId` (ASC) + `userId` (ASC) + `completedAt` (DESC)
5. **test_results** : `testId` (ASC) + `completedAt` (DESC)

Les liens de création automatique sont fournis dans les logs d'erreur.

## 🚀 Utilisation

### Accès au tableau de bord

1. L'utilisateur doit être connecté
2. Naviguer vers `/dashboard`
3. Le tableau de bord affiche :
   - Statistiques globales
   - Liste des cours, exercices et tests
   - Boutons d'accès rapide pour publier du contenu

### Publier un cours

1. Cliquez sur "Publier un cours"
2. Remplissez le formulaire :
   - Titre et description
   - Discipline et type de fichier
   - Uploadez les fichiers média
   - (Optionnel) Image de couverture
   - Choisissez la visibilité
   - Si privé, générez un code d'invitation
3. Cliquez sur "Publier le cours"

### Publier un exercice

1. Cliquez sur "Publier un exercice"
2. Remplissez les informations de l'exercice
3. Uploadez les fichiers
4. (Optionnel) Activez "Ajouter une correction"
   - Uploadez les fichiers de correction
   - Configurez la visibilité de la correction
5. Cliquez sur "Publier l'exercice"

### Publier un test

1. Cliquez sur "Publier un test"
2. Remplissez les informations générales
3. Ajoutez des questions :
   - Cliquez sur "Ajouter une question"
   - Entrez le texte de la question
   - Choisissez le type (réponse unique ou choix multiples)
   - Ajoutez les options de réponse
   - Sélectionnez les bonnes réponses
   - Définissez les points
4. Répétez pour chaque question
5. Cliquez sur "Publier le test"

## 📝 Flux de données

### Upload de fichiers

1. **Frontend** : Sélection des fichiers par l'utilisateur
2. **Appwrite Service** : Upload vers Appwrite Storage
3. **Progress Tracking** : Barre de progression en temps réel
4. **URL Generation** : Récupération des URLs Appwrite
5. **Firebase Service** : Sauvegarde des métadonnées avec les URLs
6. **Store Update** : Mise à jour du state local

### Récupération de contenu

1. **Store Action** : Déclenchement de la requête
2. **Firebase Service** : Requête Firestore avec filtres
3. **Data Processing** : Traitement et formatage des données
4. **Store Update** : Mise à jour du state
5. **Component Render** : Affichage dans l'UI

### Soumission de test

1. **Frontend** : Collecte des réponses de l'utilisateur
2. **Validation** : Vérification des réponses obligatoires
3. **Scoring** : Calcul du score automatique
4. **Firebase Service** : Sauvegarde de la tentative
5. **Statistics Update** : Mise à jour des stats du test
6. **Result Display** : Affichage du résultat à l'utilisateur

## 🔒 Sécurité

### Contenus privés

- Accessible uniquement via code d'invitation
- Code généré aléatoirement (8 caractères alphanumériques)
- Stocké dans Firebase avec le contenu
- Vérifié avant l'accès

### Permissions Appwrite

- **Read** : `role:all` pour les fichiers publics
- **Write/Delete** : `role:member` (utilisateurs connectés)
- Vérification des permissions côté serveur

### Règles Firebase

Définissez des règles appropriées dans Firestore :

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Courses
    match /courses/{courseId} {
      allow read: if resource.data.visibility == 'public' || 
                     request.auth != null;
      allow create: if request.auth != null;
      allow update, delete: if request.auth.uid == resource.data.teacherId;
    }
    
    // Similar rules for exercises, tests, etc.
  }
}
```

## 🐛 Troubleshooting

### Erreur : "The query requires an index"

**Solution** : Cliquez sur le lien fourni dans l'erreur pour créer l'index automatiquement.
Voir [FIREBASE_INDEXES.md](./FIREBASE_INDEXES.md)

### Erreur : "Unsupported field value: undefined"

**Solution** : Déjà corrigé ! Les champs undefined sont maintenant filtrés avant l'enregistrement.

### Erreur : "File upload failed"

**Causes possibles** :
- Fichier trop volumineux (> 50 MB par défaut)
- Type de fichier non autorisé
- Problème de connexion réseau
- Configuration Appwrite incorrecte

**Solutions** :
1. Vérifiez la taille du fichier
2. Vérifiez les variables d'environnement
3. Consultez la console Appwrite pour plus de détails

### Les contenus ne s'affichent pas

**Vérifications** :
1. L'utilisateur est-il connecté ?
2. Les index Firebase sont-ils créés ?
3. Y a-t-il des erreurs dans la console ?
4. Les règles Firebase autorisent-elles la lecture ?

## 📈 Prochaines améliorations possibles

- [ ] Système de recherche avancé
- [ ] Filtres par discipline et type
- [ ] Pagination des listes
- [ ] Édition de contenu existant
- [ ] Système de commentaires
- [ ] Statistiques détaillées par contenu
- [ ] Export des résultats de tests
- [ ] Notifications pour les nouveaux contenus
- [ ] Système de favoris
- [ ] Recommandations personnalisées

## 📞 Support

Pour toute question ou problème :
1. Consultez cette documentation
2. Vérifiez les fichiers de configuration
3. Consultez les logs de la console
4. Vérifiez les consoles Firebase et Appwrite

## 📄 Licence

Ce projet fait partie de l'application Studnet.
