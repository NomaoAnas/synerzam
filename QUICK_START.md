# 🚀 Guide de démarrage rapide - Système de publication

## ✅ Ce qui a été créé

### 1. **Types TypeScript** (`src/types/index.ts`)
- Types mis à jour pour Course, Exercise, Test
- Nouveaux types : ExerciseCorrection, TestQuestion, TestAttempt
- Énumérations : Discipline, FileType, QuestionType

### 2. **Services**
- ✅ `appwrite.ts` - Gestion des uploads de fichiers
- ✅ `courseService.ts` - CRUD complet pour les cours
- ✅ `exerciseService.ts` - CRUD pour exercices + corrections
- ✅ `testService.ts` - CRUD pour tests + gestion des tentatives

### 3. **Stores Zustand**
- ✅ `courseStore.ts` - State management des cours
- ✅ `exerciseStore.ts` - State management des exercices
- ✅ `testStore.ts` - State management des tests

### 4. **Pages React**
- ✅ `Dashboard.tsx` - Tableau de bord avec statistiques
- ✅ `PublishCourse.tsx` - Publication de cours
- ✅ `PublishExercise.tsx` - Publication d'exercices avec correction
- ✅ `PublishTest.tsx` - Création de tests/quiz

### 5. **Documentation**
- ✅ `FIREBASE_INDEXES.md` - Guide des index Firebase requis
- ✅ `APPWRITE_CONFIG.md` - Configuration Appwrite
- ✅ `PUBLICATION_SYSTEM.md` - Documentation complète du système

## 🔧 Configuration requise (IMPORTANT !)

### Étape 1 : Configurer Appwrite

1. **Créer un compte** sur [https://cloud.appwrite.io](https://cloud.appwrite.io)

2. **Créer un projet**
   - Nom : "Studnet" (ou votre choix)
   - Notez le PROJECT ID

3. **Créer un bucket Storage**
   - Allez dans Storage > Create bucket
   - Nom : "studnet-files"
   - Notez le BUCKET ID
   - Permissions :
     - Read: `role:all`
     - Write: `role:member`

4. **Créer le fichier `.env`**
```env
# Appwrite
VITE_APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
VITE_APPWRITE_PROJECT_ID=votre_project_id_ici
VITE_APPWRITE_BUCKET_ID=votre_bucket_id_ici

# Firebase (déjà configuré normalement)
VITE_FIREBASE_API_KEY=...
# etc.
```

### Étape 2 : Créer les index Firebase

**TRÈS IMPORTANT** : Sans ces index, les requêtes échoueront !

Lorsque vous verrez des erreurs du type "The query requires an index", cliquez simplement sur les liens fournis dans l'erreur. Firebase créera automatiquement les bons index.

**Ou créez-les manuellement :**

1. Allez sur [Firebase Console](https://console.firebase.google.com)
2. Sélectionnez votre projet
3. Firestore Database > Indexes > Create Index

**Index requis :**

| Collection | Champ 1 | Champ 2 | Direction |
|-----------|---------|---------|-----------|
| courses | teacherId (ASC) | createdAt (DESC) | Créer |
| exercises | teacherId (ASC) | createdAt (DESC) | Créer |
| tests | teacherId (ASC) | createdAt (DESC) | Créer |
| test_results | testId (ASC) | userId (ASC), completedAt (DESC) | Créer |

### Étape 3 : Ajouter les routes

Si ce n'est pas déjà fait, ajoutez ces routes à votre routeur :

```typescript
import Dashboard from './pages/Dashboard';
import PublishCourse from './pages/PublishCourse';
import PublishExercise from './pages/PublishExercise';
import PublishTest from './pages/PublishTest';

// Dans vos routes
<Route path="/dashboard" element={<Dashboard />} />
<Route path="/dashboard/publish-course" element={<PublishCourse />} />
<Route path="/dashboard/publish-exercise" element={<PublishExercise />} />
<Route path="/dashboard/publish-test" element={<PublishTest />} />
```

## 🎯 Comment tester

### 1. Démarrer l'application
```bash
npm run dev
```

### 2. Se connecter avec un compte enseignant
- L'utilisateur doit avoir le rôle "teacher"

### 3. Accéder au tableau de bord
- Naviguer vers `/dashboard`
- Vous devriez voir les statistiques et les onglets

### 4. Publier un cours
- Cliquez sur "Publier un cours"
- Remplissez le formulaire
- Uploadez un fichier de test
- Publiez !

### 5. Vérifier dans Firebase et Appwrite
- **Firebase** : Vérifiez que le document est créé dans `courses`
- **Appwrite** : Vérifiez que le fichier est dans le bucket

## ❗ Problèmes courants et solutions

### ❌ Erreur : "The query requires an index"
**Solution** : Cliquez sur le lien dans l'erreur ou créez les index manuellement (voir Étape 2)

### ❌ Erreur : "Project not found" (Appwrite)
**Solution** : Vérifiez votre `.env`, le PROJECT_ID doit être correct

### ❌ Erreur : "Bucket not found" (Appwrite)
**Solution** : Vérifiez votre `.env`, le BUCKET_ID doit être correct

### ❌ Erreur : "Unauthorized" (Appwrite)
**Solution** : Vérifiez les permissions du bucket (Read: role:all, Write: role:member)

### ❌ Les fichiers ne s'uploadent pas
**Solutions** :
1. Vérifiez la taille du fichier (max 50 MB par défaut)
2. Vérifiez votre connexion internet
3. Ouvrez la console du navigateur pour voir les détails de l'erreur

### ❌ Le tableau de bord est vide
**Causes possibles** :
1. Vous n'avez pas encore publié de contenu
2. Les index Firebase ne sont pas encore créés
3. Erreur de connexion à Firebase

## 📊 Fonctionnalités disponibles

### ✅ Cours
- Upload de fichiers multimédias
- Image de couverture
- Visibilité public/privé
- Code d'invitation pour contenu privé
- Téléchargement activable/désactivable
- Statistiques (vues, téléchargements)

### ✅ Exercices
- Upload de fichiers
- Ajout optionnel de correction
- Correction avec visibilité indépendante
- Mêmes fonctionnalités que les cours

### ✅ Tests/Quiz
- Questions à choix multiple
- Questions à réponse unique
- Points personnalisables
- Durée configurable
- Correction automatique
- Statistiques des participants

### ✅ Tableau de bord
- Vue d'ensemble de tous les contenus
- Statistiques globales
- Accès rapide aux publications
- Filtres par type de contenu

## 🎨 Prochaines étapes

1. ✅ Configuration Appwrite et Firebase
2. ✅ Test de publication d'un cours
3. ✅ Test de publication d'un exercice
4. ✅ Test de publication d'un test
5. 🔜 Ajouter les pages de visualisation pour les étudiants
6. 🔜 Système de soumission de tests pour les étudiants
7. 🔜 Affichage des résultats et corrections

## 📚 Documentation complète

- **[PUBLICATION_SYSTEM.md](./PUBLICATION_SYSTEM.md)** - Documentation technique complète
- **[FIREBASE_INDEXES.md](./FIREBASE_INDEXES.md)** - Guide des index Firebase
- **[APPWRITE_CONFIG.md](./APPWRITE_CONFIG.md)** - Configuration Appwrite

## ✨ C'est fait !

Votre système de publication est maintenant prêt. Suivez les étapes de configuration et vous pourrez commencer à publier du contenu !

**Bon développement ! 🚀**
