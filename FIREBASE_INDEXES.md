# Configuration des Index Firebase Firestore

Ce document explique comment créer les index composés nécessaires pour les requêtes Firebase Firestore de l'application.

## Pourquoi ces index sont nécessaires ?

Firebase Firestore nécessite des index composés pour les requêtes qui :
- Filtrent sur plusieurs champs
- Utilisent des opérateurs de comparaison (!=, <, >, <=, >=) avec orderBy
- Combinent where() et orderBy() sur différents champs

## Index requis

### 1. Index pour la collection `courses`

**Requête : Récupérer les cours par professeur**
- Champs indexés : `teacherId` (Ascending), `createdAt` (Descending)
- Scope de la requête : Collection
- URL de création : [Cliquez ici pour créer l'index](https://console.firebase.google.com/v1/r/project/studnet-99cac/firestore/indexes?create_composite=Cg9jb3Vyc2VzEAEaDQoJdGVhY2hlcklkEAEaDQoJY3JlYXRlZEF0EAIaDAoIX19uYW1lX18QAg)

**Requête : Récupérer les cours publics par discipline**
- Champs indexés : `visibility` (Ascending), `discipline` (Ascending), `publishedAt` (Descending)
- Scope de la requête : Collection

### 2. Index pour la collection `exercises`

**Requête : Récupérer les exercices par professeur**
- Champs indexés : `teacherId` (Ascending), `createdAt` (Descending)
- Scope de la requête : Collection
- URL de création : [Cliquez ici pour créer l'index](https://console.firebase.google.com/v1/r/project/studnet-99cac/firestore/indexes?create_composite=Cg9leGVyY2lzZXMQARoNCgl0ZWFjaGVySWQQARoNCgljcmVhdGVkQXQQAhoMCghfX25hbWVfXxAC)

**Requête : Récupérer les exercices publics par discipline**
- Champs indexés : `visibility` (Ascending), `discipline` (Ascending), `publishedAt` (Descending)
- Scope de la requête : Collection

### 3. Index pour la collection `tests`

**Requête : Récupérer les tests par professeur**
- Champs indexés : `teacherId` (Ascending), `createdAt` (Descending)
- Scope de la requête : Collection
- URL de création : [Cliquez ici pour créer l'index](https://console.firebase.google.com/v1/r/project/studnet-99cac/firestore/indexes?create_composite=Cg90ZXN0cxABGg0KCXRlYWNoZXJJZBABGg0KCWNyZWF0ZWRBdBACGgwKCF9fbmFtZV9fEAI)

**Requête : Récupérer les tests publics par discipline**
- Champs indexés : `visibility` (Ascending), `discipline` (Ascending), `publishedAt` (Descending)
- Scope de la requête : Collection

### 4. Index pour la collection `test_results`

**Requête : Récupérer les tentatives d'un utilisateur pour un test**
- Champs indexés : `testId` (Ascending), `userId` (Ascending), `completedAt` (Descending)
- Scope de la requête : Collection

**Requête : Récupérer toutes les tentatives d'un test**
- Champs indexés : `testId` (Ascending), `completedAt` (Descending)
- Scope de la requête : Collection

### 5. Index pour la collection `exercise_corrections`

**Requête : Récupérer la correction d'un exercice**
- Champs indexés : `exerciseId` (Ascending)
- Scope de la requête : Collection
- *(Cet index simple peut être créé automatiquement)*

## Comment créer ces index ?

### Méthode 1 : Via les liens d'erreur (Recommandé)

1. Lorsque vous voyez une erreur dans la console indiquant qu'un index est requis, cliquez sur le lien fourni dans l'erreur
2. Vous serez redirigé vers la console Firebase avec les paramètres d'index pré-remplis
3. Cliquez sur "Créer l'index"
4. Attendez que l'index soit construit (cela peut prendre quelques minutes)

### Méthode 2 : Manuellement via Firebase Console

1. Allez sur [Firebase Console](https://console.firebase.google.com/)
2. Sélectionnez votre projet `studnet-99cac`
3. Dans le menu latéral, allez à **Firestore Database** > **Indexes**
4. Cliquez sur **Create Index**
5. Sélectionnez la collection
6. Ajoutez les champs avec leur ordre (Ascending/Descending)
7. Cliquez sur **Create**

### Méthode 3 : Via firebase.indexes.json (Pour déploiement)

Créez un fichier `firestore.indexes.json` à la racine du projet :

```json
{
  "indexes": [
    {
      "collectionGroup": "courses",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "teacherId", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "courses",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "visibility", "order": "ASCENDING" },
        { "fieldPath": "discipline", "order": "ASCENDING" },
        { "fieldPath": "publishedAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "exercises",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "teacherId", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "exercises",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "visibility", "order": "ASCENDING" },
        { "fieldPath": "discipline", "order": "ASCENDING" },
        { "fieldPath": "publishedAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "tests",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "teacherId", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "tests",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "visibility", "order": "ASCENDING" },
        { "fieldPath": "discipline", "order": "ASCENDING" },
        { "fieldPath": "publishedAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "test_results",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "testId", "order": "ASCENDING" },
        { "fieldPath": "userId", "order": "ASCENDING" },
        { "fieldPath": "completedAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "test_results",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "testId", "order": "ASCENDING" },
        { "fieldPath": "completedAt", "order": "DESCENDING" }
      ]
    }
  ],
  "fieldOverrides": []
}
```

Puis déployez les index avec :
```bash
firebase deploy --only firestore:indexes
```

## Temps de construction des index

- Les index simples sont créés instantanément
- Les index composés peuvent prendre de quelques minutes à quelques heures selon la taille de votre base de données
- Vous pouvez continuer à développer pendant la construction des index
- Les requêtes échoueront jusqu'à ce que les index soient prêts

## Vérification des index

Pour vérifier que vos index sont créés :
1. Allez sur Firebase Console > Firestore Database > Indexes
2. Vérifiez que le statut est "Enabled" (vert)
3. Si le statut est "Building", attendez qu'il devienne "Enabled"

## Troubleshooting

### L'index n'apparaît pas
- Actualisez la page de la console Firebase
- Vérifiez que vous êtes dans le bon projet

### L'index est en erreur
- Supprimez l'index et recréez-le
- Vérifiez que les noms de champs correspondent exactement à votre code

### Les requêtes échouent toujours
- Attendez que tous les index soient en statut "Enabled"
- Vérifiez les logs de la console pour voir les erreurs exactes
- Assurez-vous que les règles de sécurité Firestore permettent l'accès

## Notes importantes

- Les index sont partagés entre tous les environnements (dev, prod)
- Une fois créés, les index ne nécessitent aucune maintenance
- Chaque index consomme de l'espace de stockage (généralement négligeable)
- Les index améliorent considérablement les performances des requêtes
