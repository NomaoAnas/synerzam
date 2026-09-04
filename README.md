# RabaNet

Bibliothèque partagée de cours et d'exercices corrigés. Les enseignants et les élèves y déposent
des documents — PDF, vidéos, liens — que les autres peuvent chercher, consulter et télécharger.

## Périmètre du MVP

Le produit est volontairement resserré autour du partage de documents.

**Inclus** — authentification, publication de cours et d'exercices (avec correction), navigation et
filtres par discipline et format, recherche, fiche document avec lecteur intégré et téléchargement,
visibilité publique ou sur code d'accès, profil public d'auteur, tableau de bord personnel
(mes documents, édition, suppression, compteurs), signalement.

**Reporté** — commentaires, messagerie, abonnements et notifications, statistiques avancées,
tests / QCM. Le code correspondant est conservé sur la branche `feature/phase-2`.

## Démarrer

```sh
npm install
cp .env.example .env   # renseigner les clés Firebase et Appwrite
npm run dev
```

| Commande | Effet |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production dans `dist/` |
| `npm run preview` | Prévisualise le build |
| `npm run lint` | ESLint |
| `npm test` | Vitest |
| `npm run deploy:rules` | Déploie les règles Firestore |

## Pile technique

Vite · React 18 · TypeScript · Tailwind CSS · shadcn/ui · Zustand · React Router
Firebase (authentification, Firestore) · Appwrite (stockage des fichiers)

## Système de design

Direction « vif, couleur par matière » : il n'y a pas de couleur de marque dominante — la
couleur vient des onze disciplines, portées en aplats francs. L'encre profonde tient les actions,
et le surligneur (classe `.marker`) sert de signature. Typographie : **Bricolage Grotesque** pour
les titres, **Public Sans** pour l'interface.

Les couleurs de matière sont vérifiées en contraste : les onze passent AA avec le texte posé
dessus, en thème clair comme en thème sombre.

**Toutes les couleurs passent par les jetons définis dans [`src/index.css`](src/index.css)**
(`bg-primary`, `text-muted-foreground`, `bg-ink`, `text-discipline-physique`…). Aucune classe de
couleur Tailwind brute — `purple-600`, `gray-700` — ne doit apparaître dans un composant : c'est ce
qui rendait le thème impossible à faire évoluer et cassait le mode sombre.

Briques communes :

- [`src/lib/content.ts`](src/lib/content.ts) — disciplines, types de fichier, formatage
- [`src/components/common/`](src/components/common/) — en-têtes, états vides, squelettes, couverture
- [`src/components/cards/ContentCard.tsx`](src/components/cards/ContentCard.tsx) — carte de document
- [`src/components/detail/`](src/components/detail/) — en-tête et colonne d'actions d'une fiche

## Structure

```
src/
  components/   common · cards · detail · dashboard · filters · layout · modals · ui
  hooks/        useContentFilters (filtres liés à l'URL) · useContentStats (compteurs groupés)
  lib/          content.ts · documentActions.ts · utils.ts
  pages/        Index · Courses · Exercises · CourseDetail · ExerciseDetail · SearchResults
                Dashboard · Profile · Settings · Login · Register · pages légales
  services/     firebase · appwrite · courseService · exerciseService · statisticsService
                viewService · viewSyncService · reportService
  store/        authStore · courseStore · exerciseStore  (Zustand)
```

## Configuration

Les variables d'environnement attendues sont listées dans `.env.example`. Voir aussi
[`APPWRITE_SETUP.md`](APPWRITE_SETUP.md), [`FIRESTORE_RULES.md`](FIRESTORE_RULES.md) et
[`FIREBASE_INDEXES.md`](FIREBASE_INDEXES.md).
