/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface IdrisChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  wasStopped?: boolean;
}

export interface IdrisConversationRecord {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  context?: any;
  messages: IdrisChatMessage[];
}

const DB_NAME = 'crovo_idris_chats_db';
const STORE_NAME = 'conversations';
const DB_VERSION = 1;

export function openIdrisDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB not supported'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('updatedAt', 'updatedAt', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
  });
}

export async function getAllConversations(): Promise<IdrisConversationRecord[]> {
  try {
    const db = await openIdrisDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const index = store.index('updatedAt');
      const req = index.openCursor(null, 'prev');
      const list: IdrisConversationRecord[] = [];
      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor) {
          list.push(cursor.value);
          cursor.continue();
        } else {
          resolve(list);
        }
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function getConversation(id: string): Promise<IdrisConversationRecord | null> {
  try {
    const db = await openIdrisDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function saveConversation(record: IdrisConversationRecord): Promise<void> {
  try {
    const db = await openIdrisDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put({
        ...record,
        updatedAt: Date.now(),
      });
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // fallback or storage failure handling
  }
}

export async function deleteConversation(id: string): Promise<void> {
  try {
    const db = await openIdrisDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // ignore
  }
}
