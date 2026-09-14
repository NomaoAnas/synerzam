# SynerZam mobile

Application Flutter de SynerZam : cours, exercices et sujets partagés.
Elle lit et écrit **les mêmes données que le site** (Firebase Auth, Firestore,
stockage Appwrite) : un document publié depuis le téléphone apparaît sur le
site, et inversement.

## Fonctionnalités

- **Accueil** : nouveautés, sujets, exercices corrigés, les plus consultés, neuf matières et « Tout explorer ».
- **Bibliothèque** : cours, exercices et sujets en onglets, filtres (matière, format, type d’épreuve, année) et tri.
- **Explorer** : toutes les matières, puis une page par matière.
- **Recherche** dans les titres, descriptions et noms d’auteur, accents ignorés.
- **Fiche document** : lecture PDF intégrée, images, vidéos, liens YouTube ; téléchargement ; « J’aime » ; partage ; signalement ; correction ou corrigé ; code d’accès des documents privés ; documents de la même matière.
- **Profil d’auteur** avec ses documents publics.
- **Compte** : connexion email ou Google, inscription en trois étapes, mot de passe oublié, thème clair/sombre et couleur d’accent.
- **Studio** : audience, documents en cartes, publication (fichiers, liens, vignette tirée de la première page du PDF, épreuve, correction, diffusion privée), modification, suppression.

## Architecture

Découpage par fonctionnalité, et trois couches dans chacune :

```
lib/
├── app/            composition : di.dart, router.dart, thème appliqué, configuration
├── core/           erreurs métier, thème, utilitaires, widgets partagés
└── features/
    ├── library/    bibliothèque, fiche, lecteur, recherche, statistiques
    ├── auth/       session, connexion, inscription, profils
    ├── studio/     publication et gestion des documents
    └── settings/   préférences de l’appareil
        ├── domain/        entités, contrats (interfaces), cas d’usage — Dart pur
        ├── data/          implémentations : Firestore, Firebase Auth, Appwrite, pdfx, dio…
        └── presentation/  écrans, widgets, état (Riverpod)
```

| Couche | Rôle | Dépend de |
| --- | --- | --- |
| **domain** | Règles métier : `LibraryDocument`, `DocumentQuery`, `PublishDocument`… et les **contrats** `DocumentRepository`, `FileStorage`, `ThumbnailGenerator`, `AuthRepository`… | rien (aucun import Flutter ni Firebase) |
| **data** | Traduit ces contrats vers une technologie, et ses erreurs en `Failure` | domain |
| **presentation** | Affiche et appelle les cas d’usage | domain |

`lib/app/di.dart` est le **seul** endroit qui relie un contrat à son
implémentation.

### Changer de technologie

Exemple : remplacer Appwrite par un autre stockage.

1. Écrire `class S3FileStorage implements FileStorage { … }` dans `features/studio/data/services/`.
2. Dans `app/di.dart`, remplacer `AppwriteFileStorage(...)` par `S3FileStorage(...)`.

Rien d’autre ne change : ni la publication, ni les écrans. Il en va de même pour
la base de données (`DocumentRemoteDataSource`, `StatisticsRemoteDataSource`,
`PublicationRemoteDataSource`), l’authentification (`AuthRemoteDataSource`), le
rendu des vignettes (`ThumbnailGenerator`), le sélecteur de fichiers
(`DocumentPicker`) ou les téléchargements (`DownloadService`).

Les erreurs suivent le même principe : chaque implémentation traduit les
siennes en `Failure` (`NetworkFailure`, `PermissionFailure`…), déjà rédigées en
français pour l’écran.

## Mise en route

### 1. Déclarer l’application dans Firebase

Le fichier `lib/firebase_options.dart` contient la configuration web du projet
`studnet-99cac`. Pour Android et iOS :

```bash
dart pub global activate flutterfire_cli
flutterfire configure --project=studnet-99cac
```

La commande crée les applications `com.sahelsoftedge.synerzam` dans la console
et régénère `firebase_options.dart`.

### 2. Connexion Google

- Console Firebase → Authentication → Méthodes de connexion : activer **Google**.
- Android : ajouter les empreintes **SHA-1** et **SHA-256** de la clé de signature
  (`cd android && ./gradlew signingReport`) dans les paramètres de l’application Android.

### 3. Autoriser l’application dans Appwrite

Console Appwrite → projet → **Add platform** → Flutter :
Android `com.sahelsoftedge.synerzam`, et iOS avec le même identifiant de bundle.

### 4. Lancer

```bash
flutter pub get
flutter run
```

Les identifiants Appwrite et l’adresse du site ont des valeurs par défaut (celles du site). On peut les remplacer sans modifier le code :

```bash
flutter run --dart-define=APPWRITE_BUCKET_ID=… --dart-define=WEB_BASE_URL=https://…
```

iOS se compile uniquement sur macOS, avec Xcode.

## Qualité

```bash
flutter analyze
flutter test
```

Les tests couvrent le domaine sans aucun service réel : filtres et tri,
conversion des documents Firestore (dont les anciens formats), et la
publication complète avec des doublures de stockage et de base.
