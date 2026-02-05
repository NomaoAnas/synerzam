# Guide d'intégration - Tracking Analytics

## 📊 Services disponibles

### 1. **downloadService** - Tracking des téléchargements

Enregistre chaque téléchargement avec informations complètes :
- Pays, ville, adresse IP
- Navigateur, OS, type d'appareil
- Utilisateur, session, timestamp

#### Utilisation

```typescript
import { trackDownload } from '@/services/downloadService';

// Lors d'un clic sur le bouton de téléchargement
const handleDownload = async (file) => {
  // Déclencher le téléchargement
  window.open(file.url, '_blank');
  
  // Enregistrer l'analytics
  await trackDownload(
    'course', // ou 'exercise'
    courseId,
    courseTitle,
    file.url,
    file.name,
    user?.id, // Optionnel
    user?.firstName + ' ' + user?.lastName // Optionnel
  );
};
```

#### Exemple d'intégration dans CourseDetail

```typescript
// Dans src/pages/CourseDetail.tsx
import { trackDownload } from '@/services/downloadService';

const CourseDetail = () => {
  const handleFileDownload = async (file) => {
    // Ouvrir le fichier
    window.open(file.url, '_blank');
    
    // Tracker le téléchargement
    if (course) {
      await trackDownload(
        'course',
        course.id,
        course.title,
        file.url,
        file.name,
        user?.id,
        user ? `${user.firstName} ${user.lastName}` : undefined
      );
      
      // Mettre à jour le compteur local
      updateDownloadCount(course.id);
    }
  };
  
  return (
    // ...
    <Button onClick={() => handleFileDownload(file)}>
      Télécharger
    </Button>
  );
};
```

---

### 2. **likeService** - Tracking des likes/unlikes

Enregistre chaque like avec informations complètes :
- Pays, ville, adresse IP
- Navigateur, OS, type d'appareil
- Utilisateur (requis), session, timestamp

#### Fonctions disponibles

```typescript
import { trackLike, trackUnlike, checkUserLike } from '@/services/likeService';

// Enregistrer un like
await trackLike(
  'course', // ou 'exercise' ou 'test'
  contentId,
  contentTitle,
  userId,
  userName
);

// Supprimer un like
await trackUnlike(contentId, userId);

// Vérifier si l'utilisateur a déjà liké
const hasLiked = await checkUserLike(contentId, userId);
```

#### Exemple d'intégration dans CourseDetail

```typescript
// Dans src/pages/CourseDetail.tsx
import { trackLike, trackUnlike, checkUserLike } from '@/services/likeService';

const CourseDetail = () => {
  const [isLiked, setIsLiked] = useState(false);
  
  useEffect(() => {
    // Vérifier si déjà liké au chargement
    const checkLike = async () => {
      if (user?.id && course?.id) {
        const liked = await checkUserLike(course.id, user.id);
        setIsLiked(liked);
      }
    };
    checkLike();
  }, [user?.id, course?.id]);
  
  const handleLike = async () => {
    if (!user) {
      toast.error('Connectez-vous pour liker');
      return;
    }
    
    if (!course) return;
    
    if (isLiked) {
      // Unlike
      await trackUnlike(course.id, user.id);
      setIsLiked(false);
      toast.success('Like retiré');
    } else {
      // Like
      await trackLike(
        'course',
        course.id,
        course.title,
        user.id,
        `${user.firstName} ${user.lastName}`
      );
      setIsLiked(true);
      toast.success('Ajouté aux favoris');
    }
    
    // Mettre à jour le compteur
    updateLikeCount(course.id);
  };
  
  return (
    <Button onClick={handleLike}>
      <Heart className={isLiked ? 'fill-red-500 text-red-500' : ''} />
      {isLiked ? 'Liké' : 'J\'aime'}
    </Button>
  );
};
```

---

## 🗄️ Collections Firebase

### Collection `downloads`

Structure d'un document :
```typescript
{
  contentType: 'course' | 'exercise',
  contentId: string,
  contentTitle: string,
  fileUrl: string,
  fileName: string,
  userId?: string,
  userName?: string,
  sessionId: string,
  ipAddress: string,
  country?: string,
  city?: string,
  browser: string,
  browserVersion: string,
  os: string,
  osVersion: string,
  device: string,
  deviceType: 'desktop' | 'mobile' | 'tablet',
  deviceVendor?: string,
  timestamp: Timestamp
}
```

### Collection `likes`

Structure d'un document :
```typescript
{
  contentType: 'course' | 'exercise' | 'test',
  contentId: string,
  contentTitle: string,
  userId: string, // REQUIS
  userName: string, // REQUIS
  sessionId: string,
  ipAddress: string,
  country?: string,
  city?: string,
  browser: string,
  browserVersion: string,
  os: string,
  osVersion: string,
  device: string,
  deviceType: 'desktop' | 'mobile' | 'tablet',
  deviceVendor?: string,
  timestamp: Timestamp
}
```

---

## 📈 Affichage dans Analytics

Les données sont automatiquement récupérées et affichées dans le Dashboard > Analytics :

### Charts disponibles :

1. **Vues** - Timeline 30 jours (déjà implémenté via viewService)
2. **J'aimes** - Timeline 30 jours + distribution géographique
3. **Téléchargements** - Timeline 30 jours + distribution géographique
4. **Participants** - Timeline 30 jours (déjà implémenté)

### Nouvelles fonctions analyticsService :

```typescript
// Timeline des likes
const likesData = await getLikesTimelineData(30);
// Format: [{ date: '01/02/2026', likes: 15 }, ...]

// Timeline des downloads
const downloadsData = await getDownloadsTimelineData(30);
// Format: [{ date: '01/02/2026', downloads: 8 }, ...]

// Distribution géographique des likes
const likesGeo = await getLikesGeographicData();
// Format: [{ country: 'France', views: 125, percentage: 45.2 }, ...]

// Distribution géographique des downloads
const downloadsGeo = await getDownloadsGeographicData();
// Format: [{ country: 'France', views: 89, percentage: 38.1 }, ...]
```

---

## ✅ Checklist d'intégration

### Pour les téléchargements :

- [ ] Importer `trackDownload` dans CourseDetail.tsx
- [ ] Importer `trackDownload` dans ExerciseDetail.tsx
- [ ] Appeler `trackDownload()` lors du clic sur bouton télécharger
- [ ] Tester avec un fichier et vérifier la collection `downloads` dans Firebase

### Pour les likes :

- [ ] Importer `trackLike`, `trackUnlike`, `checkUserLike` dans CourseDetail.tsx
- [ ] Importer dans ExerciseDetail.tsx
- [ ] Importer dans TestDetail.tsx
- [ ] Implémenter l'état `isLiked` avec useState
- [ ] Vérifier le statut au chargement avec `checkUserLike()`
- [ ] Appeler `trackLike()` ou `trackUnlike()` selon l'état
- [ ] Ajouter un icône Heart qui change selon isLiked
- [ ] Tester et vérifier la collection `likes` dans Firebase

---

## 🎨 Dashboard Overview - Changements

### ✅ Conservé :
- Stats principales (4 cartes)
- **Statistiques d'engagement** (chart)
- **Activité récente** (timeline)
- **Top 5 cours les plus vus**

### ❌ Supprimé :
- Cartes secondaires (J'aimes reçus, Téléchargements, Participants)
- Distribution du contenu (pie chart)

### 📊 Dashboard Analytics - Ajouts

**Nouvelles cartes overview (6 au total) :**
1. Vues totales
2. J'aimes totaux
3. Téléchargements
4. Participants
5. Visiteurs uniques
6. Contenu publié

**Nouveaux charts individuels :**
1. Évolution des J'aimes (30j)
2. Évolution des Téléchargements (30j)
3. J'aimes par pays (top 10)
4. Téléchargements par pays (top 10)

---

## 🔧 APIs externes utilisées

- **ip-api.com** - Géolocalisation par IP (gratuit, 45 req/min)
- **ipify.org** - Récupération IP publique (gratuit, illimité)
- **ua-parser-js** - Parsing User-Agent (bibliothèque locale)

---

## 🚨 Gestion d'erreurs

Tous les services incluent une gestion d'erreurs robuste :

```typescript
try {
  await trackDownload(...);
  console.log('Téléchargement enregistré');
} catch (error) {
  console.error('Erreur tracking:', error);
  // L'application continue de fonctionner normalement
}
```

Les erreurs de tracking n'affectent pas l'expérience utilisateur.

---

## 📝 Notes importantes

1. **User requis pour likes** : Contrairement aux vues et downloads, les likes nécessitent un utilisateur connecté
2. **Sessions** : Chaque type d'action (view, download, like) a son propre sessionId
3. **IP et Géolocalisation** : Récupérées automatiquement, peuvent échouer sans bloquer
4. **Performance** : Les appels API sont asynchrones et n'impactent pas l'UX
