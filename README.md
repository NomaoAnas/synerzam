# SynerZam

Bibliothèque de cours, d'exercices corrigés, de sujets d'examen et d'ouvrages libres, alimentée par les enseignants et les élèves qui la consultent. Site web et application Android, en français et en anglais.

[synerzam.vercel.app](https://synerzam.vercel.app) · [Application Android](https://synerzam.vercel.app/application)

![Accueil du site SynerZam](docs/screenshots/web-accueil.png)

## Quatre rayons

Chaque document appartient à une famille, et chaque famille a ses propres repères de classement :

| Rayon | Ce qu'on y range | Classé par |
|---|---|---|
| **Cours** | leçons, résumés, fiches de révision, en PDF, en vidéo YouTube ou en lien | matière, format |
| **Exercices** | séries d'exercices, avec leur correction dans le même fichier ou à part | matière, présence d'un corrigé |
| **Sujets** | bac, brevet, concours, examens, devoirs, interrogations | type d'épreuve, année, session, série |
| **Ouvrages** | manuels, dictionnaires, œuvres, mémoires, modèles | type d'ouvrage, auteur, éditeur |

Un ouvrage n'est publié que si son auteur confirme en avoir le droit : domaine public, licence libre ou travail personnel.

## La fiche d'un document

| | |
|---|---|
| ![Bibliothèque et filtres](docs/screenshots/web-bibliotheque.png) | ![Fiche d'un ouvrage](docs/screenshots/web-document.png) |
| La bibliothèque : filtres par rayon, matière, format, épreuve et année | Une fiche : lecture du PDF sur la page, repères à droite, autres documents de l'auteur |

L'action principale change selon le contenu : *Lire le document* pour un PDF, *Regarder sur YouTube* pour une vidéo, *Ouvrir le lien* pour une ressource externe. Le téléchargement n'apparaît que si l'auteur l'autorise.

Un document peut aussi rester hors des listes : il s'ouvre alors avec un code d'accès de huit caractères que l'auteur transmet à sa classe.

## Sur Android

<p align="center">
  <img src="docs/screenshots/app-accueil.png" alt="Accueil de l'application" width="230">
  &nbsp;
  <img src="docs/screenshots/app-bibliotheque.png" alt="Bibliothèque de l'application" width="230">
  &nbsp;
  <img src="docs/screenshots/app-document.png" alt="Fiche d'un document dans l'application" width="230">
</p>

L'application lit les mêmes données que le site : ce qui est publié d'un côté apparaît de l'autre. Elle ajoute ce qu'un téléphone permet :

- **lecture hors ligne** : un document enregistré reste lisible sans connexion ;
- **publication depuis le téléphone** : la première page du PDF devient la vignette, générée sur l'appareil avant l'envoi ;
- **mises à jour** : l'application signale une nouvelle version et l'installe par-dessus, sans perte de données.

## Choix techniques

- **Données communes au site et à l'application** : Firestore pour les fiches, les comptes et les statistiques ; Appwrite Storage pour les fichiers. Les champs historiques du site sont conservés, pour que l'application relise les documents existants sans migration.
- **Traduction sans fichiers de clés** : sur le site comme dans l'application, la phrase française du code sert de clé à un dictionnaire anglais. Les valeurs enregistrées en base (sessions d'examen, motifs de signalement) restent en français et ne sont traduites qu'à l'affichage.
- **Comptes** : inscription par email avec vérification de l'adresse avant de publier, ou connexion Google suivie d'un court profil à compléter.
- **Application en trois couches** (données, domaine, présentation) avec Riverpod et go_router : les écrans ne connaissent ni Firebase ni Appwrite, ce qui permet de tester les parcours avec de fausses sources de données.

| | |
|---|---|
| Site | React, TypeScript, Vite, Tailwind CSS, Zustand, PDF.js |
| Application | Flutter, Riverpod, go_router, pdfx |
| Services | Firebase Authentication, Firestore, Appwrite Storage, Vercel |

Installation, variables d'environnement et structure du code : [docs/DEVELOPPEMENT.md](docs/DEVELOPPEMENT.md)

---

Conçu et développé par Hamissou Nomao Anas · [LinkedIn](https://www.linkedin.com/in/hamissou-anas/) · [GitHub](https://github.com/NomaoAnas) · [Site personnel](https://nomao.vercel.app/)
