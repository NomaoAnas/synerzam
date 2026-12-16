# Configuration Appwrite Storage

Ce document explique comment configurer Appwrite Storage pour l'upload de fichiers (cours, exercices, etc.).

## Prérequis

1. Un compte Appwrite (Cloud ou Self-hosted)
2. Un projet Appwrite créé
3. Les identifiants de configuration

## Étapes de configuration

### 1. Créer un compte Appwrite

Si vous n'avez pas encore de compte :
- Allez sur [https://cloud.appwrite.io](https://cloud.appwrite.io)
- Créez un compte gratuit
- Ou installez Appwrite localement : [Documentation](https://appwrite.io/docs/installation)

### 2. Créer un projet

1. Connectez-vous à la console Appwrite
2. Cliquez sur "Create Project"
3. Donnez un nom à votre projet (ex: "Studnet")
4. Notez le **Project ID** généré

### 3. Créer un bucket de storage

1. Dans votre projet, allez à **Storage** dans le menu latéral
2. Cliquez sur **Create bucket**
3. Configurez le bucket :
   - **Name** : `studnet-files` (ou un nom de votre choix)
   - **Bucket ID** : Laissez générer automatiquement ou créez un ID personnalisé
   - **File Security** : Enable
   - **Maximum File Size** : 50 MB (ou selon vos besoins)
   - **Allowed File Extensions** : Laissez vide pour accepter tous les types
   - **Compression** : None (ou selon préférence)
   - **Encryption** : Enable (recommandé)
   - **Antivirus** : Enable (si disponible)

4. Notez le **Bucket ID** généré

### 4. Configurer les permissions

Dans les paramètres du bucket, ajoutez les permissions suivantes :

**Read Access (who can view files):**
- `role:all` - Permet à tous de voir les fichiers (pour les contenus publics)
- Ou `role:member` - Seulement les utilisateurs connectés

**Write Access (who can upload/delete files):**
- `role:member` - Seulement les utilisateurs connectés peuvent uploader

### 5. Configurer les variables d'environnement

Créez un fichier `.env` à la racine de votre projet :

```env
# Appwrite Configuration
VITE_APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
VITE_APPWRITE_PROJECT_ID=votre_project_id
VITE_APPWRITE_BUCKET_ID=votre_bucket_id
```

**Important :** Remplacez les valeurs par vos véritables identifiants !

## Test de la configuration

Pour tester que votre configuration fonctionne :

1. Lancez l'application : `npm run dev`
2. Connectez-vous avec un compte enseignant
3. Essayez de publier un cours avec un fichier
4. Vérifiez dans la console Appwrite que le fichier apparaît dans le bucket

## Support et ressources

- [Documentation Appwrite Storage](https://appwrite.io/docs/storage)
- [API Reference](https://appwrite.io/docs/client/storage)
- [Communauté Discord](https://appwrite.io/discord)
