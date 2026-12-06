import {
  ConceptNode,
  ExplainBackAttempt,
  LocalProfile,
  QuizAttempt,
  StudyDocument,
} from '@/types/mindtrace';

const DB_NAME = 'mindtrace_local_db';
const DB_VERSION = 1;

const STORES = {
  PROFILES: 'profiles',
  DOCUMENTS: 'documents',
  EXPLAINBACKS: 'explainbacks',
  QUIZZES: 'quizzes',
  CONCEPT_MAPS: 'concept_maps',
} as const;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined') {
      reject(new Error('IndexedDB is only available in the browser.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORES.PROFILES)) {
        db.createObjectStore(STORES.PROFILES, { keyPath: 'username' });
      }
      if (!db.objectStoreNames.contains(STORES.DOCUMENTS)) {
        const docStore = db.createObjectStore(STORES.DOCUMENTS, { keyPath: 'id' });
        docStore.createIndex('profileUsername', 'profileUsername', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.EXPLAINBACKS)) {
        const ebStore = db.createObjectStore(STORES.EXPLAINBACKS, { keyPath: 'id' });
        ebStore.createIndex('profileUsername', 'profileUsername', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.QUIZZES)) {
        const qStore = db.createObjectStore(STORES.QUIZZES, { keyPath: 'id' });
        qStore.createIndex('profileUsername', 'profileUsername', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.CONCEPT_MAPS)) {
        db.createObjectStore(STORES.CONCEPT_MAPS, { keyPath: 'key' }); // `${username}::${documentId}`
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function getAllByProfile<T>(storeName: string, username: string): Promise<T[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const index = store.index('profileUsername');
    const req = index.getAll(username);
    req.onsuccess = () => resolve(req.result as T[]);
    req.onerror = () => reject(req.error);
  });
}

export const localDB = {
  async getProfiles(): Promise<LocalProfile[]> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.PROFILES, 'readonly');
      const req = tx.objectStore(STORES.PROFILES).getAll();
      req.onsuccess = () => resolve(req.result as LocalProfile[]);
      req.onerror = () => reject(req.error);
    });
  },

  async saveProfile(profile: LocalProfile): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.PROFILES, 'readwrite');
      tx.objectStore(STORES.PROFILES).put(profile);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  async deleteProfileAndData(username: string): Promise<void> {
    const db = await openDB();
    const docs = await this.getDocuments(username);
    const ebs = await this.getExplainBacks(username);
    const quizzes = await this.getQuizzes(username);

    return new Promise((resolve, reject) => {
      const tx = db.transaction(
        [STORES.PROFILES, STORES.DOCUMENTS, STORES.EXPLAINBACKS, STORES.QUIZZES, STORES.CONCEPT_MAPS],
        'readwrite'
      );
      tx.objectStore(STORES.PROFILES).delete(username);
      docs.forEach((d) => {
        tx.objectStore(STORES.DOCUMENTS).delete(d.id);
        tx.objectStore(STORES.CONCEPT_MAPS).delete(`${username}::${d.id}`);
      });
      ebs.forEach((e) => tx.objectStore(STORES.EXPLAINBACKS).delete(e.id));
      quizzes.forEach((q) => tx.objectStore(STORES.QUIZZES).delete(q.id));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  async clearStudyHistory(username: string): Promise<void> {
    const db = await openDB();
    const ebs = await this.getExplainBacks(username);
    const quizzes = await this.getQuizzes(username);
    return new Promise((resolve, reject) => {
      const tx = db.transaction([STORES.EXPLAINBACKS, STORES.QUIZZES], 'readwrite');
      ebs.forEach((e) => tx.objectStore(STORES.EXPLAINBACKS).delete(e.id));
      quizzes.forEach((q) => tx.objectStore(STORES.QUIZZES).delete(q.id));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  async getDocuments(username: string): Promise<StudyDocument[]> {
    return getAllByProfile<StudyDocument>(STORES.DOCUMENTS, username);
  },

  async saveDocument(doc: StudyDocument): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.DOCUMENTS, 'readwrite');
      tx.objectStore(STORES.DOCUMENTS).put(doc);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  async deleteDocument(username: string, docId: string): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction([STORES.DOCUMENTS, STORES.CONCEPT_MAPS], 'readwrite');
      tx.objectStore(STORES.DOCUMENTS).delete(docId);
      tx.objectStore(STORES.CONCEPT_MAPS).delete(`${username}::${docId}`);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  async getExplainBacks(username: string): Promise<ExplainBackAttempt[]> {
    return getAllByProfile<ExplainBackAttempt>(STORES.EXPLAINBACKS, username);
  },

  async saveExplainBack(attempt: ExplainBackAttempt): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.EXPLAINBACKS, 'readwrite');
      tx.objectStore(STORES.EXPLAINBACKS).put(attempt);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  async getQuizzes(username: string): Promise<QuizAttempt[]> {
    return getAllByProfile<QuizAttempt>(STORES.QUIZZES, username);
  },

  async saveQuiz(attempt: QuizAttempt): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.QUIZZES, 'readwrite');
      tx.objectStore(STORES.QUIZZES).put(attempt);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  async getConceptMap(username: string, documentId: string): Promise<ConceptNode[] | null> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.CONCEPT_MAPS, 'readonly');
      const req = tx.objectStore(STORES.CONCEPT_MAPS).get(`${username}::${documentId}`);
      req.onsuccess = () => resolve(req.result?.concepts ?? null);
      req.onerror = () => reject(req.error);
    });
  },

  async saveConceptMap(
    username: string,
    documentId: string,
    concepts: ConceptNode[]
  ): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.CONCEPT_MAPS, 'readwrite');
      tx.objectStore(STORES.CONCEPT_MAPS).put({
        key: `${username}::${documentId}`,
        concepts,
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },
};