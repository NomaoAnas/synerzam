# SynerZam

Une bibliothèque partagée de cours, d'exercices corrigés et de sujets d'examen, sur le web et sur Android.

Projet personnel, conçu et développé seul · [synerzam.vercel.app](https://synerzam.vercel.app)

![SynerZam](docs/screenshots/web-accueil.png)

## Le problème

Les cours et les exercices corrigés circulent en PDF dans des groupes de discussion et des dossiers personnels. Ils se perdent vite, on ne sait pas lequel est à jour, et retrouver le sujet d'une année précise ou sa correction prend du temps.

## La solution

Un seul endroit où enseignants et élèves déposent leurs documents, et où chacun peut les retrouver :

- cours, exercices avec leur correction, sujets d'examen par matière et par année ;
- recherche et filtres par matière, format, type d'épreuve et année ;
- lecture des PDF et des vidéos directement dans la fiche, téléchargement ;
- documents publics ou privés, accessibles avec un code ;
- un espace auteur pour publier, modifier et suivre l'audience de ses documents.

Le site et l'application mobile partagent les mêmes données : un document publié depuis le téléphone apparaît sur le site, et inversement.

## Aperçu

| | |
|---|---|
| ![Bibliothèque](docs/screenshots/web-bibliotheque.png) | ![Fiche document](docs/screenshots/web-document.png) |
| La bibliothèque et ses filtres | Une fiche avec le lecteur PDF |

### Application mobile

<p align="center">
  <img src="docs/screenshots/app-accueil.png" alt="Accueil" width="200">
  <img src="docs/screenshots/app-bibliotheque.png" alt="Bibliothèque" width="200">
  <img src="docs/screenshots/app-document.png" alt="Fiche document" width="200">
</p>
<p align="center">Accueil · Bibliothèque · Fiche document</p>

## Technologies

- **Web** : React, TypeScript, Vite, Tailwind CSS, Zustand
- **Mobile** : Flutter (Android)
- **Backend** : Firebase (authentification, Firestore), Appwrite (stockage des fichiers)
- **Déploiement** : Vercel

Installation et détails techniques : [docs/DEVELOPPEMENT.md](docs/DEVELOPPEMENT.md)

## Auteur

Hamissou Nomao Anas · [LinkedIn](https://www.linkedin.com/in/hamissou-anas) · [GitHub](https://github.com/NomaoAnas) · [Site](https://nomao.vercel.app/)
