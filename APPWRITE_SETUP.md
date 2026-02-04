# Configuration Appwrite Storage

Ce document explique comment configurer Appwrite Storage pour la plateforme éducative.

## Prérequis

1. Un compte Appwrite Cloud ou une instance Appwrite self-hosted
2. Un projet Appwrite créé

## Étapes de configuration

### 1. Créer un projet Appwrite

1. Connectez-vous à [Appwrite Cloud](https://cloud.appwrite.io) ou votre instance
2. Créez un nouveau projet
3. Notez l'**ID du projet** (Project ID)

### 2. Créer un bucket de storage

1. Dans votre projet, allez dans **Storage**
2. Cliquez sur **Create Bucket**
3. Configurez le bucket :
   - **Name**: `studnet-files` (ou un nom de votre choix)
   - **File Size Limit**: `100MB` (ou selon vos besoins)
   - **Allowed File Extensions**: Laissez vide pour autoriser tous les types
   - **Compression**: `gzip` (optionnel)
   - **Encryption**: Activé (recommandé)
   - **Antivirus**: Activé si disponible (recommandé)

4. Dans les **Permissions** du bucket :
   - Ajoutez `Role: Any` avec permission `create` pour permettre aux utilisateurs d'uploader
   - Ajoutez `Role: Any` avec permission `read` pour permettre la lecture publique
   - Ou configurez des permissions plus strictes selon vos besoins de sécurité

5. Notez l'**ID du bucket** (Bucket ID)

### 3. Configurer les variables d'environnement

1. Copiez le fichier `.env.example` vers `.env`:
   ```bash
   cp .env.example .env
   ```

2. Éditez le fichier `.env` et ajoutez vos identifiants :
   ```env
   VITE_APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
   VITE_APPWRITE_PROJECT_ID=votre_project_id
   VITE_APPWRITE_BUCKET_ID=votre_bucket_id
   ```

   - Pour Appwrite Cloud, l'endpoint est `https://cloud.appwrite.io/v1`
   - Pour une instance self-hosted, utilisez votre URL personnalisée

### 4. Configuration Firebase

Les métadonnées des fichiers (cours, exercices, tests) sont stockées dans Firebase Firestore.

Collections créées automatiquement :
- `courses` - Informations des cours
- `exercises` - Informations des exercices
- `exercise_corrections` - Corrections des exercices
- `tests` - Informations des tests
- `test_results` - Résultats des tentatives de tests

Assurez-vous que vos règles de sécurité Firestore permettent :
- Lecture publique pour les contenus publics
- Écriture uniquement pour les utilisateurs authentifiés
- Les professeurs peuvent uniquement modifier leur propre contenu

Exemple de règles Firestore :
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Courses
    match /courses/{courseId} {
      allow read: if resource.data.visibility == 'public' || request.auth != null;
      allow create: if request.auth != null;
      allow update, delete: if request.auth != null && request.auth.uid == resource.data.teacherId;
    }
    
    // Exercises
    match /exercises/{exerciseId} {
      allow read: if resource.data.visibility == 'public' || request.auth != null;
      allow create: if request.auth != null;
      allow update, delete: if request.auth != null && request.auth.uid == resource.data.teacherId;
    }
    
    // Exercise Corrections
    match /exercise_corrections/{correctionId} {
      allow read: if resource.data.visibility == 'public' || request.auth != null;
      allow create: if request.auth != null;
      allow update, delete: if request.auth != null && request.auth.uid == resource.data.teacherId;
    }
    
    // Tests
    match /tests/{testId} {
      allow read: if resource.data.visibility == 'public' || request.auth != null;
      allow create: if request.auth != null;
      allow update, delete: if request.auth != null && request.auth.uid == resource.data.teacherId;
    }
    
    // Test Results
    match /test_results/{resultId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null;
    }
  }
}
```

## Structure des données

### Cours (Course)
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
  mediaUrls: string[]; // URLs Appwrite Storage
  isDownloadable: boolean;
  downloadCount: number;
  reportCount: number;
  mainImageUrl?: string; // URL Appwrite Storage
  teacherId: string;
  teacherName: string;
  teacherAvatar?: string;
  createdAt: string;
  updatedAt?: string;
}
```

### Exercice (Exercise)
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
  mediaUrls: string[]; // URLs Appwrite Storage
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
  duration: number;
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

## Utilisation

### Publier du contenu

1. Accédez au tableau de bord : `/dashboard`
2. Choisissez le type de contenu à publier :
   - **Cours** : `/dashboard/publish-course`
   - **Exercice** : `/dashboard/publish-exercise`
   - **Test** : `/dashboard/publish-test`

### Accès privé

Les contenus privés nécessitent un code d'invitation généré automatiquement.
Les étudiants peuvent accéder à ce contenu en entrant le code partagé par le professeur.

## Sécurité

1. **Appwrite Storage** : Les fichiers sont stockés de manière sécurisée
2. **Firebase Firestore** : Les métadonnées sont protégées par des règles de sécurité
3. **Codes d'invitation** : Générés aléatoirement (8 caractères alphanumériques)
4. **Validation** : Tous les formulaires sont validés côté client et serveur

## Support

Pour toute question ou problème :
1. Vérifiez que vos variables d'environnement sont correctes
2. Assurez-vous que les permissions Appwrite sont bien configurées
3. Vérifiez les règles de sécurité Firebase

## Développement

Pour lancer le projet en développement :
```bash
npm install
npm run dev
```

Le projet sera accessible sur `http://localhost:5173`
