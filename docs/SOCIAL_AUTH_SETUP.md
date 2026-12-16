# 🔐 Configuration de l'Authentification Sociale (Google & Facebook)

## 🎯 Authentification Implémentée

Votre application Studnet supporte maintenant :
- ✅ **Google Sign-In** avec logo officiel
- ✅ **Facebook Login** avec logo officiel
- ✅ Création automatique du profil utilisateur dans Firestore
- ✅ Gestion des erreurs (popup bloquée, compte existant, etc.)

## 📋 Configuration Requise

### 1️⃣ Activer Google Sign-In dans Firebase

#### Étape 1 : Console Firebase
1. Allez sur https://console.firebase.google.com/
2. Sélectionnez votre projet : **studnet-99cac**
3. Dans le menu, cliquez sur **Authentication**
4. Allez dans l'onglet **Sign-in method**

#### Étape 2 : Activer Google
1. Dans la liste des fournisseurs, trouvez **Google**
2. Cliquez sur **Google**
3. **Activez** le fournisseur
4. Renseignez les informations :
   - **Nom public du projet** : Studnet
   - **Email d'assistance** : Votre email
5. Cliquez sur **Enregistrer**

✅ **C'est tout !** Google Sign-In est maintenant activé.

---

### 2️⃣ Activer Facebook Login dans Firebase

#### Étape 1 : Créer une Application Facebook

1. Allez sur https://developers.facebook.com/
2. Cliquez sur **Mes apps** → **Créer une application**
3. Sélectionnez **Consommateur** comme type d'app
4. Renseignez :
   - **Nom de l'app** : Studnet
   - **Email de contact** : Votre email
5. Créez l'application

#### Étape 2 : Configurer Facebook Login

1. Dans le tableau de bord de votre app Facebook
2. Cliquez sur **Ajouter un produit**
3. Trouvez **Facebook Login** et cliquez sur **Configurer**
4. Sélectionnez **Web**
5. Pour l'URL du site, entrez :
   - Développement : `http://localhost:5173`
   - Production : Votre URL de production

#### Étape 3 : Récupérer les Identifiants

1. Dans le menu de gauche : **Paramètres** → **Paramètres généraux**
2. Notez :
   - **ID de l'application** (App ID)
   - **Clé secrète de l'application** (App Secret) - Cliquez sur "Afficher"

#### Étape 4 : Configurer dans Firebase

1. Retournez dans **Firebase Console** → **Authentication** → **Sign-in method**
2. Cliquez sur **Facebook**
3. **Activez** le fournisseur
4. Collez :
   - **App ID** de Facebook
   - **App Secret** de Facebook
5. Copiez l'**URL de redirection OAuth** fournie par Firebase
   - Exemple : `https://studnet-99cac.firebaseapp.com/__/auth/handler`

#### Étape 5 : Configurer l'URL de Redirection dans Facebook

1. Retournez dans votre app Facebook
2. **Facebook Login** → **Paramètres**
3. Dans **URI de redirection OAuth valides**, collez l'URL copiée depuis Firebase
4. Enregistrez les modifications

#### Étape 6 : Rendre l'Application Publique

⚠️ **Important** : Votre app Facebook est en mode Développement par défaut.

1. Dans le tableau de bord Facebook, en haut à droite
2. Basculez le commutateur de **Développement** à **Production**
3. Remplissez les informations requises :
   - URL de la politique de confidentialité
   - URL des conditions d'utilisation
   - Catégorie de l'app : Éducation

---

## 🧪 Test de l'Authentification

### Test Local (localhost)

1. Démarrez votre application : `npm run dev`
2. Allez sur la page de connexion
3. Cliquez sur **Google** ou **Facebook**
4. Connectez-vous avec votre compte
5. Vérifiez que vous êtes redirigé vers la page d'accueil

### Vérification Firestore

Après connexion, vérifiez dans Firebase Console :
1. **Firestore Database** → Collection `users`
2. Un nouveau document devrait être créé avec :
   ```json
   {
     "id": "firebase-uid",
     "email": "user@example.com",
     "firstName": "John",
     "lastName": "Doe",
     "role": "student",
     "createdAt": "2026-02-03T..."
   }
   ```

---

## 🎨 Design des Boutons

Les boutons utilisent :
- **Logos officiels** Google et Facebook en SVG
- **Couleurs de marque** officielles
- **Style cohérent** avec le reste de l'application
- **Hover effects** purple pour la cohérence

---

## ⚠️ Gestion des Erreurs

### Erreur : "Popup bloquée"
**Cause** : Le navigateur bloque les popups  
**Solution** : Autorisez les popups pour localhost dans les paramètres du navigateur

### Erreur : "Un compte existe déjà"
**Cause** : L'email est déjà utilisé avec un autre fournisseur  
**Solution** : Connectez-vous avec la méthode originale (email, Google, ou Facebook)

### Erreur : "Connexion annulée"
**Cause** : L'utilisateur a fermé la popup  
**Solution** : Normal, réessayez si nécessaire

---

## 🔒 Sécurité

### Domaines Autorisés

Dans Firebase Console → **Authentication** → **Settings** → **Authorized domains** :

Ajoutez vos domaines :
- ✅ `localhost` (déjà présent)
- ✅ Votre domaine de production

### Protection CORS

Firebase gère automatiquement le CORS pour les domaines autorisés.

---

## 💰 Coûts

L'authentification Google et Facebook est **gratuite** sur Firebase :
- ✅ Utilisations illimitées
- ✅ Pas de quota
- ✅ Inclus dans tous les plans (Spark et Blaze)

---

## 📱 Expérience Utilisateur

### Flux d'Inscription/Connexion

1. **Utilisateur clique** sur Google ou Facebook
2. **Popup s'ouvre** avec la page de connexion du fournisseur
3. **Utilisateur se connecte** et autorise l'application
4. **Popup se ferme** automatiquement
5. **Profil créé** dans Firestore (si nouveau)
6. **Redirection** vers la page d'accueil
7. **Toast de succès** affiché

### Avantages pour l'Utilisateur

- ✅ Pas besoin de créer un mot de passe
- ✅ Connexion en 1 clic après la première fois
- ✅ Informations (nom, email) récupérées automatiquement
- ✅ Sécurité gérée par Google/Facebook

---

## 🐛 Dépannage

### La popup ne s'ouvre pas
- Vérifiez que les popups ne sont pas bloquées
- Testez dans un autre navigateur
- Vérifiez la console pour les erreurs

### Erreur "auth/operation-not-allowed"
- Le fournisseur n'est pas activé dans Firebase
- Vérifiez Authentication → Sign-in method

### Erreur Facebook : "App Not Setup"
- L'app Facebook est en mode Développement
- Ajoutez votre compte comme testeur OU passez en Production

### Les données ne sont pas sauvegardées dans Firestore
- Vérifiez les règles de sécurité Firestore
- Vérifiez la console pour les erreurs

---

## 📚 Documentation Officielle

- [Firebase Authentication - Google](https://firebase.google.com/docs/auth/web/google-signin)
- [Firebase Authentication - Facebook](https://firebase.google.com/docs/auth/web/facebook-login)
- [Facebook Login Documentation](https://developers.facebook.com/docs/facebook-login/web)
- [Google Sign-In Branding Guidelines](https://developers.google.com/identity/branding-guidelines)

---

## ✅ Checklist de Configuration

- [ ] Google activé dans Firebase Authentication
- [ ] Facebook App créée sur developers.facebook.com
- [ ] Facebook Login configuré
- [ ] App ID et App Secret ajoutés dans Firebase
- [ ] URL de redirection OAuth configurée dans Facebook
- [ ] App Facebook en mode Production (ou compte ajouté comme testeur)
- [ ] Domaines autorisés configurés dans Firebase
- [ ] Tests effectués en local
- [ ] Vérification des données dans Firestore

---

Tout est prêt ! Les utilisateurs peuvent maintenant se connecter facilement avec Google ou Facebook ! 🎉
