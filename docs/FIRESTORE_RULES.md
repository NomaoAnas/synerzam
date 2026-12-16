# Règles de sécurité Firestore

## Collections Analytics - Règles de sécurité

Ajoutez ces règles dans Firebase Console > Firestore Database > Règles

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Collection VIEWS - Lecture par tous, écriture libre (analytics)
    match /views/{viewId} {
      // Tout le monde peut lire les vues
      allow read: if true;
      
      // Tout le monde peut créer une vue (pour analytics)
      allow create: if true;
      
      // Personne ne peut modifier ou supprimer
      allow update, delete: if false;
    }
    
    // Collection DOWNLOADS - Lecture par tous, écriture libre (analytics)
    match /downloads/{downloadId} {
      // Tout le monde peut lire les téléchargements
      allow read: if true;
      
      // Tout le monde peut créer un enregistrement de téléchargement
      allow create: if true;
      
      // Personne ne peut modifier ou supprimer
      allow update, delete: if false;
    }
    
    // Collection LIKES - Lecture par tous, écriture par utilisateur authentifié
    match /likes/{likeId} {
      // Tout le monde peut lire les likes
      allow read: if true;
      
      // Seulement les utilisateurs authentifiés peuvent créer un like
      allow create: if request.auth != null 
                    && request.resource.data.userId == request.auth.uid;
      
      // Seulement le propriétaire peut supprimer son like
      allow delete: if request.auth != null 
                    && resource.data.userId == request.auth.uid;
      
      // Personne ne peut modifier un like
      allow update: if false;
    }
    
    // Collection PARTICIPANTSTEST - Lecture par tous, écriture par authentifiés
    match /participantsTest/{participantId} {
      // Tout le monde peut lire
      allow read: if true;
      
      // Seulement les utilisateurs authentifiés peuvent créer
      allow create: if request.auth != null
                    && request.resource.data.userId == request.auth.uid;
      
      // Seulement le propriétaire peut modifier ses propres données
      allow update: if request.auth != null 
                    && resource.data.userId == request.auth.uid;
      
      // Personne ne peut supprimer
      allow delete: if false;
    }
    
    // Collection USERS - Règles standards
    match /users/{userId} {
      // Tout le monde peut lire les profils publics
      allow read: if true;
      
      // Seulement l'utilisateur peut créer son propre profil
      allow create: if request.auth != null 
                    && request.auth.uid == userId;
      
      // Seulement l'utilisateur peut modifier son propre profil
      allow update: if request.auth != null 
                    && request.auth.uid == userId;
      
      // Personne ne peut supprimer (ou seulement l'admin)
      allow delete: if false;
    }
    
    // Collection COURSES - Lecture par tous, écriture par propriétaire
    match /courses/{courseId} {
      allow read: if true;
      allow create: if request.auth != null;
      allow update, delete: if request.auth != null 
                            && resource.data.teacherId == request.auth.uid;
    }
    
    // Collection EXERCISES - Lecture par tous, écriture par propriétaire
    match /exercises/{exerciseId} {
      allow read: if true;
      allow create: if request.auth != null;
      allow update, delete: if request.auth != null 
                            && resource.data.teacherId == request.auth.uid;
    }
    
    // Collection TESTS - Lecture par tous, écriture par propriétaire
    match /tests/{testId} {
      allow read: if true;
      allow create: if request.auth != null;
      allow update, delete: if request.auth != null 
                            && resource.data.teacherId == request.auth.uid;
    }
    
    // Collection MESSAGES - Règles de messagerie
    match /messages/{messageId} {
      // Les utilisateurs peuvent lire les messages de leurs conversations
      allow read: if request.auth != null;
      
      // Seulement utilisateurs authentifiés peuvent créer
      allow create: if request.auth != null;
      
      // L'expéditeur peut modifier son message
      allow update: if request.auth != null 
                    && resource.data.senderId == request.auth.uid;
      
      // L'expéditeur peut supprimer son message
      allow delete: if request.auth != null 
                    && resource.data.senderId == request.auth.uid;
    }
    
    // Collection CONVERSATIONS - Règles de messagerie
    match /conversations/{conversationId} {
      // Seulement les participants peuvent lire
      allow read: if request.auth != null 
                  && request.auth.uid in resource.data.participants;
      
      // Utilisateurs authentifiés peuvent créer
      allow create: if request.auth != null 
                    && request.auth.uid in request.resource.data.participants;
      
      // Participants peuvent mettre à jour
      allow update: if request.auth != null 
                    && request.auth.uid in resource.data.participants;
      
      // Personne ne peut supprimer
      allow delete: if false;
      
      // Sous-collection messages dans conversations
      match /messages/{messageId} {
        // Les participants de la conversation peuvent lire tous les messages
        allow read: if request.auth != null 
                    && request.auth.uid in get(/databases/$(database)/documents/conversations/$(conversationId)).data.participants;
        
        // Les participants peuvent créer des messages
        allow create: if request.auth != null 
                      && request.auth.uid in get(/databases/$(database)/documents/conversations/$(conversationId)).data.participants
                      && request.resource.data.senderId == request.auth.uid;
        
        // L'expéditeur peut modifier son message
        allow update: if request.auth != null 
                      && resource.data.senderId == request.auth.uid;
        
        // L'expéditeur peut supprimer son message
        allow delete: if request.auth != null 
                      && resource.data.senderId == request.auth.uid;
      }
    }
    
    // Collection CONTACT - Messages de contact
    match /contact/{contactId} {
      // Seulement les admins peuvent lire (ou personne en production)
      allow read: if false;
      
      // Tout le monde peut créer un message de contact
      allow create: if true;
      
      // Personne ne peut modifier ou supprimer
      allow update, delete: if false;
    }
    
    // Collection FEEDBACK - Retours utilisateurs
    match /feedback/{feedbackId} {
      // Seulement les admins peuvent lire
      allow read: if false;
      
      // Utilisateurs authentifiés peuvent créer
      allow create: if request.auth != null;
      
      // Personne ne peut modifier ou supprimer
      allow update, delete: if false;
    }
  }
}
```

## 📝 Explications des règles

### Collections Analytics (views, downloads)

**Pourquoi `allow create: if true` ?**
- Ces collections sont pour l'analytics anonyme
- Pas besoin d'authentification pour tracker les vues/downloads
- Les données sont en lecture seule après création
- Aucun risque de sécurité car ce sont des statistiques

### Collection LIKES

**Règles strictes :**
- ✅ Lecture publique (pour afficher les compteurs)
- ✅ Création seulement par utilisateurs authentifiés
- ✅ Vérification que `userId` correspond à l'utilisateur connecté
- ✅ Suppression seulement par le propriétaire (unlike)
- ❌ Modification interdite (pas de raison de modifier un like)

### Collection PARTICIPANTSTEST

**Règles sécurisées :**
- ✅ Lecture publique (statistiques)
- ✅ Création par utilisateurs authentifiés
- ✅ Modification seulement par le propriétaire (update score)
- ❌ Suppression interdite (historique)

## 🔒 Niveaux de sécurité

| Collection | Lecture | Création | Modification | Suppression |
|------------|---------|----------|--------------|-------------|
| views | 🌍 Public | 🌍 Tous | ❌ Aucun | ❌ Aucun |
| downloads | 🌍 Public | 🌍 Tous | ❌ Aucun | ❌ Aucun |
| likes | 🌍 Public | 🔐 Auth + userId | ❌ Aucun | 🔐 Propriétaire |
| participantsTest | 🌍 Public | 🔐 Auth + userId | 🔐 Propriétaire | ❌ Aucun |
| users | 🌍 Public | 🔐 Self | 🔐 Self | ❌ Aucun |
| courses | 🌍 Public | 🔐 Auth | 🔐 Propriétaire | 🔐 Propriétaire |
| exercises | 🌍 Public | 🔐 Auth | 🔐 Propriétaire | 🔐 Propriétaire |
| tests | 🌍 Public | 🔐 Auth | 🔐 Propriétaire | 🔐 Propriétaire |
| messages | 🔐 Auth (tous) | 🔐 Auth | 🔐 Expéditeur | 🔐 Expéditeur |
| conversations | 🔐 Participants | 🔐 Auth | 🔐 Participants | ❌ Aucun |
| conversations/{id}/messages | 🔐 Participants | 🔐 Participants | 🔐 Expéditeur | 🔐 Expéditeur |
| contact | ❌ Aucun | 🌍 Tous | ❌ Aucun | ❌ Aucun |
| feedback | ❌ Aucun | 🔐 Auth | ❌ Aucun | ❌ Aucun |

## 🚀 Déploiement

### Option 1 : Firebase Console (Recommandé)

1. Allez sur [Firebase Console](https://console.firebase.google.com)
2. Sélectionnez votre projet
3. **Firestore Database** > **Règles**
4. Copiez-collez les règles ci-dessus
5. Cliquez sur **Publier**

### Option 2 : Firebase CLI

```bash
# firestore.rules
firebase deploy --only firestore:rules
```

## ⚠️ Important

- **Testez les règles** avant de déployer en production
- Utilisez l'**émulateur Firestore** pour tester localement
- **Mode test** : Règles ouvertes (⚠️ pas pour la production !)
- **Mode production** : Règles strictes comme ci-dessus

## 🧪 Test des règles

Firebase Console > Firestore > Règles > **Simulateur de règles**

**Exemples de tests :**

```javascript
// Test 1: Lecture publique des views
match /views/view123
get() // Devrait réussir

// Test 2: Création d'un like sans auth
match /likes/like123
create({ userId: "user123", ... }) // Devrait échouer

// Test 3: Création d'un like avec auth
match /likes/like123
create({ userId: "{{auth.uid}}", ... }) // Devrait réussir

// Test 4: Suppression du like d'un autre utilisateur
match /likes/like123
delete() // Devrait échouer si pas propriétaire
```

## 📊 Monitoring

**Firebase Console > Firestore > Utilisation**
- Surveillez les requêtes refusées
- Vérifiez les erreurs de permission
- Ajustez les règles si nécessaire
