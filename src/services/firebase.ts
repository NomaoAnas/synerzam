import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

/**
 * Firebase Analytics n'est volontairement pas chargé ici.
 *
 * Les bloqueurs de publicité rejettent toute requête dont l'URL contient
 * « analytics » (ERR_BLOCKED_BY_CLIENT). Importé au niveau du module, l'échec
 * remontait et emportait l'application entière au démarrage — chez une part
 * non négligeable des visiteurs. La mesure d'audience ne fait pas partie du
 * MVP ; si elle revient, elle devra être chargée à la demande et son échec
 * silencieusement absorbé.
 */
const firebaseConfig = {
  apiKey: 'AIzaSyA6iMmDJHLFYYqEwL_lVDvikVRkvTzr06w',
  authDomain: 'studnet-99cac.firebaseapp.com',
  projectId: 'studnet-99cac',
  storageBucket: 'studnet-99cac.firebasestorage.app',
  messagingSenderId: '767682043722',
  appId: '1:767682043722:web:02d6531f616096539cabb3',
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

export { app, auth, db, storage };
