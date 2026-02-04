# 🚀 Instructions de démarrage

## 1️⃣ Configuration immédiate

### Créer les index Firebase

**IMPORTANT** : Lorsque vous accédez au tableau de bord, vous verrez des erreurs dans la console du type :

```
Error getting teacher courses: FirebaseError: The query requires an index. 
You can create it here: https://console.firebase.google.com/...
```

**Solution simple** : 
1. **Cliquez sur le lien** fourni dans l'erreur
2. Vous serez redirigé vers Firebase Console
3. Les paramètres de l'index seront **pré-remplis automatiquement**
4. Cliquez sur **"Créer l'index"**
5. Attendez 1-2 minutes que l'index soit créé
6. Actualisez la page

**Répétez pour chaque erreur d'index** (généralement 3 erreurs : courses, exercises, tests)

### Configurer Appwrite

1. Créez un compte sur [cloud.appwrite.io](https://cloud.appwrite.io)
2. Créez un nouveau projet
3. Allez dans **Storage** > **Create bucket**
4. Configurez les permissions :
   - Read: `role:all`
   - Write: `role:member`
5. Créez le fichier `.env` à la racine :

```env
VITE_APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
VITE_APPWRITE_PROJECT_ID=votre_project_id
VITE_APPWRITE_BUCKET_ID=votre_bucket_id
```

## 2️⃣ Test de l'application

```bash
npm run dev
```

1. **Connectez-vous** avec un compte enseignant
2. **Allez sur `/dashboard`**
3. Si vous voyez les erreurs d'index, suivez les liens
4. **Publiez un cours de test** :
   - Cliquez sur "Publier un cours"
   - Remplissez le formulaire
   - Uploadez un petit fichier PDF
   - Cliquez sur "Publier"

5. **Vérifiez** :
   - Le cours apparaît dans le Dashboard
   - Le cours apparaît dans `/courses`
   - Vous pouvez cliquer et voir les détails

## 3️⃣ Résolution des problèmes

### ❌ "The query requires an index"
→ Cliquez sur le lien dans l'erreur, créez l'index

### ❌ "Project not found" (Appwrite)
→ Vérifiez `VITE_APPWRITE_PROJECT_ID` dans `.env`

### ❌ "Unauthorized" (Appwrite)
→ Vérifiez les permissions du bucket

### ❌ Les cours ne s'affichent pas
→ Attendez 2-3 minutes que les index Firebase soient créés

### ❌ Le bouton "Publier" ne fait rien
→ Ouvrez la console et vérifiez les erreurs

## ✅ C'est tout !

Une fois les index créés et Appwrite configuré, tout devrait fonctionner parfaitement ! 🎉

## 📝 Pages mises à jour

- ✅ `/courses` - Affiche tous les cours publics depuis Firebase
- ✅ `/exercises` - Affiche tous les exercices depuis Firebase  
- ✅ `/tests` - Affiche tous les tests depuis Firebase
- ✅ `/courses/:id` - Détails d'un cours avec stats temps réel
- ✅ `/dashboard` - Tableau de bord avec tous vos contenus

**Les données mockées ne sont plus utilisées** - Tout vient maintenant de Firebase ! 🔥
