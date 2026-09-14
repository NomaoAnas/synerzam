/**
 * Brouillons des formulaires de publication.
 *
 * La saisie (titre, description, liens, fiche…) est gardée dans localStorage,
 * les fichiers choisis dans IndexedDB, qui sait conserver des File. Actualiser
 * la page ou fermer l'onglet par erreur ne fait plus perdre un formulaire à
 * moitié rempli : le Studio le rouvre tel quel.
 */

export type DraftKind = 'course' | 'book' | 'exercise' | 'exam';

export const DRAFT_KINDS: DraftKind[] = ['course', 'book', 'exercise', 'exam'];

export type DraftFiles = Record<string, File[]>;

const textKey = (kind: DraftKind) => `synerzam-draft-${kind}`;

export function loadDraft<T>(kind: DraftKind): T | null {
  try {
    const raw = localStorage.getItem(textKey(kind));
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function saveDraft(kind: DraftKind, data: unknown): void {
  try {
    localStorage.setItem(textKey(kind), JSON.stringify(data));
  } catch {
    // Stockage plein ou bloqué : le formulaire marche, sans filet.
  }
}

function hasDraft(kind: DraftKind): boolean {
  try {
    return localStorage.getItem(textKey(kind)) !== null;
  } catch {
    return false;
  }
}

/** Premier brouillon en attente, pour que le Studio rouvre le bon formulaire. */
export const pendingDraft = (): DraftKind | null => DRAFT_KINDS.find(hasDraft) ?? null;

export function clearDraft(kind: DraftKind): void {
  try {
    localStorage.removeItem(textKey(kind));
  } catch {
    // Rien à effacer.
  }
  void run('readwrite', (store) => store.delete(kind)).catch(() => undefined);
}

const DB_NAME = 'synerzam-drafts';
const STORE = 'files';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<R>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<R>): Promise<R> {
  const db = await openDatabase();
  return new Promise<R>((resolve, reject) => {
    const transaction = db.transaction(STORE, mode);
    const request = action(transaction.objectStore(STORE));
    transaction.oncomplete = () => {
      db.close();
      resolve(request.result);
    };
    transaction.onerror = transaction.onabort = () => {
      db.close();
      reject(transaction.error);
    };
  });
}

export const saveDraftFiles = (kind: DraftKind, files: DraftFiles): Promise<void> =>
  run('readwrite', (store) => store.put(files, kind)).then(
    () => undefined,
    () => undefined,
  );

export const loadDraftFiles = (kind: DraftKind): Promise<DraftFiles> =>
  run<DraftFiles | undefined>('readonly', (store) => store.get(kind)).then(
    (files) => files ?? {},
    () => ({}),
  );
