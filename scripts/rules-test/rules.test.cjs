// Lancer : cd scripts/rules-test && npm install && npm test
// (Java 11+ requis par l'émulateur ; celui d'Android Studio convient.)
// Tests des règles Firestore : chaque écriture réelle du site et de
// l'application doit passer, chaque abus doit être refusé.
const fs = require('fs');
const path = require('path');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const {
  doc, setDoc, updateDoc, deleteDoc, getDoc, increment, arrayUnion, arrayRemove, serverTimestamp, runTransaction,
} = require('firebase/firestore');

let passed = 0;
let failed = 0;
async function check(name, promise) {
  try {
    await promise;
    passed++;
    console.log('  ok   ' + name);
  } catch (error) {
    failed++;
    console.log('  ÉCHEC ' + name + ' — ' + (error && error.message ? error.message.split('\n')[0] : error));
  }
}

(async () => {
  const env = await initializeTestEnvironment({
    projectId: 'demo-synerzam',
    firestore: { host: '127.0.0.1', port: 8181, rules: fs.readFileSync(path.join(__dirname, '..', '..', 'firestore.rules'), 'utf8') },
  });

  const seed = async (fn) => env.withSecurityRulesDisabled(async (ctx) => fn(ctx.firestore()));
  const anon = env.unauthenticatedContext().firestore();
  const awa = env.authenticatedContext('awa').firestore();
  const moussa = env.authenticatedContext('moussa').firestore();
  const now = () => new Date().toISOString();

  await seed(async (db) => {
    await setDoc(doc(db, 'courseStatistics', 'c1'), { viewsCount: 5, downloadCount: 2, likeCount: 1, likedBy: ['moussa'], updatedAt: now() });
    await setDoc(doc(db, 'courseStatistics', 'c2'), { viewsCount: 3, likeCount: 2, likedBy: ['moussa', 'fatou'], updatedAt: now() });
    await setDoc(doc(db, 'users', 'awa'), { id: 'awa', firstName: 'Awa', role: 'teacher' });
    await setDoc(doc(db, 'users', 'moussa'), { id: 'moussa', firstName: 'Moussa', role: 'student' });
    await setDoc(doc(db, 'courses', 'c1'), { title: 'Cours', teacherId: 'awa', visibility: 'public' });
  });

  console.log('Statistiques — écritures légitimes');
  await check('site : initialisation à zéro', setDoc(doc(anon, 'courseStatistics', 'n1'), {
    id: 'n1', courseId: 'n1', viewsCount: 0, uniqueViewsCount: 0, downloadCount: 0, likeCount: 0, likedBy: [], updatedAt: now(),
  }));
  await check('application : première vue (fusion sur document absent)', setDoc(doc(anon, 'exerciseStatistics', 'n2'),
    { viewsCount: increment(1), updatedAt: now() }, { merge: true }));
  await check('vue : +1', updateDoc(doc(anon, 'courseStatistics', 'c1'), { viewsCount: increment(1), updatedAt: now() }));
  await check('vue unique et vue : +1 chacune', updateDoc(doc(anon, 'courseStatistics', 'c1'),
    { viewsCount: increment(1), uniqueViewsCount: increment(1), updatedAt: now() }));
  await check('téléchargement : +1', updateDoc(doc(anon, 'courseStatistics', 'c1'), { downloadCount: increment(1), updatedAt: now() }));
  await check('site : j’aime (arrayUnion)', updateDoc(doc(awa, 'courseStatistics', 'c1'),
    { likeCount: increment(1), likedBy: arrayUnion('awa'), updatedAt: now() }));
  await check('site : je n’aime plus (arrayRemove)', updateDoc(doc(awa, 'courseStatistics', 'c1'),
    { likeCount: increment(-1), likedBy: arrayRemove('awa'), updatedAt: now() }));
  await check('ancien service du site : liste réécrite avec soi en plus', updateDoc(doc(awa, 'courseStatistics', 'c1'),
    { likeCount: increment(1), likedBy: ['moussa', 'awa'], updatedAt: now() }));
  await check('application : transaction, compte = taille de la liste', runTransaction(moussa, async (tx) => {
    const ref = doc(moussa, 'courseStatistics', 'c1');
    const snap = await tx.get(ref);
    const likedBy = new Set(snap.data().likedBy);
    likedBy.delete('moussa');
    tx.set(ref, { likeCount: likedBy.size, likedBy: arrayRemove('moussa'), updatedAt: now() }, { merge: true });
  }));
  await check('application : premier j’aime sur document absent', setDoc(doc(awa, 'courseStatistics', 'n3'),
    { likeCount: 1, likedBy: arrayUnion('awa'), updatedAt: now() }, { merge: true }));
  await check('lecture des compteurs par un visiteur', getDoc(doc(anon, 'courseStatistics', 'c1')));

  console.log('Statistiques — abus refusés');
  await check('gonfler les vues de 1000', assertFails(updateDoc(doc(anon, 'courseStatistics', 'c1'), { viewsCount: 999999 })));
  await check('remettre les vues à zéro', assertFails(updateDoc(doc(anon, 'courseStatistics', 'c1'), { viewsCount: 0 })));
  await check('créer avec 500 vues', assertFails(setDoc(doc(anon, 'courseStatistics', 'n4'), { viewsCount: 500 })));
  await check('champ inventé', assertFails(updateDoc(doc(anon, 'courseStatistics', 'c1'), { hacked: true })));
  await check('j’aime sans compte', assertFails(updateDoc(doc(anon, 'courseStatistics', 'c1'),
    { likeCount: increment(1), likedBy: arrayUnion('quelqu-un') })));
  await check('aimer au nom d’un autre', assertFails(updateDoc(doc(awa, 'courseStatistics', 'c1'),
    { likeCount: increment(1), likedBy: arrayUnion('fantome') })));
  await check('retirer le j’aime d’un autre', assertFails(updateDoc(doc(awa, 'courseStatistics', 'c1'),
    { likeCount: increment(-1), likedBy: arrayRemove('moussa') })));
  await check('compte de j’aime sans toucher la liste', assertFails(updateDoc(doc(awa, 'courseStatistics', 'c1'),
    { likeCount: increment(1) })));
  await check('vider la liste des j’aime des autres', assertFails(updateDoc(doc(awa, 'courseStatistics', 'c2'), { likedBy: [], likeCount: 0 })));
  await check('supprimer les statistiques', assertFails(deleteDoc(doc(awa, 'courseStatistics', 'c1'))));
  await check('créer avec le j’aime d’un autre', assertFails(setDoc(doc(awa, 'courseStatistics', 'n5'),
    { likeCount: 1, likedBy: ['moussa'] })));

  console.log('Profils');
  await check('modifier son propre profil', updateDoc(doc(awa, 'users', 'awa'), { firstName: 'Awa B.', isOnline: true }));
  await check('modifier le profil d’un autre', assertFails(updateDoc(doc(awa, 'users', 'moussa'), { role: 'teacher' })));
  await check('modifier un profil sans compte', assertFails(updateDoc(doc(anon, 'users', 'awa'), { firstName: 'X' })));

  console.log('Documents');
  await check('l’auteur modifie son cours', updateDoc(doc(awa, 'courses', 'c1'), { title: 'Nouveau titre', teacherId: 'awa' }));
  await check('l’auteur réattribue son cours', assertFails(updateDoc(doc(awa, 'courses', 'c1'), { teacherId: 'moussa' })));
  await check('un autre modifie le cours', assertFails(updateDoc(doc(moussa, 'courses', 'c1'), { title: 'Piraté' })));

  console.log('Signalements');
  await check('signalement d’un membre', setDoc(doc(awa, 'reports', 'r1'), {
    reporterId: 'awa', reporterName: 'Awa', contentType: 'course', contentId: 'c1', contentTitle: 'Cours',
    reason: 'Contenu inapproprié', createdAt: serverTimestamp(),
  }));
  await check('signalement sans compte', assertFails(setDoc(doc(anon, 'reports', 'r2'), {
    reporterId: 'x', contentId: 'c1', reason: 'spam', createdAt: serverTimestamp(),
  })));
  await check('signalement démesuré', assertFails(setDoc(doc(awa, 'reports', 'r3'), {
    reporterId: 'awa', contentId: 'c1', reason: 'x'.repeat(5000), createdAt: serverTimestamp(),
  })));

  console.log('Collections ouvertes au public');
  const siteView = {
    contentType: 'course', contentId: 'c1', contentTitle: 'Cours', userId: null, userName: null,
    sessionId: 'session_1', ipAddress: '1.2.3.4', country: 'Niger', city: 'Niamey', browser: 'Chrome',
    browserVersion: '130', os: 'Android', osVersion: '14', device: 'Pixel', deviceType: 'mobile',
    deviceVendor: 'Google', timestamp: new Date(),
  };
  await check('site : ligne d’analyse d’une vue', setDoc(doc(anon, 'views', 'v1'), siteView));
  await check('vue avec un champ inventé', assertFails(setDoc(doc(anon, 'views', 'v2'), { ...siteView, payload: 'x' })));
  await check('vue au titre démesuré', assertFails(setDoc(doc(anon, 'views', 'v3'), { ...siteView, contentTitle: 'x'.repeat(5000) })));
  await check('ancienne collection test_attempts fermée', assertFails(setDoc(doc(anon, 'test_attempts', 't1'), { a: 1 })));
  await check('ancienne collection user_test_summaries fermée', assertFails(setDoc(doc(anon, 'user_test_summaries', 't1'), { a: 1 })));
  await check('ancienne collection participantsTest fermée', assertFails(setDoc(doc(anon, 'participantsTest', 't1'), { a: 1 })));
  await check('ancienne collection testPassed fermée', assertFails(setDoc(doc(anon, 'testPassed', 't1'), { a: 1 })));
  await check('notifications fermées', assertFails(setDoc(doc(awa, 'notifications', 'n1'), { userId: 'awa' })));
  await env.cleanup();
  console.log(`\n${passed} réussis, ${failed} échoués`);
  process.exit(failed ? 1 : 0);
})();
