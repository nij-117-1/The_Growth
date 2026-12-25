/** Recordings kept in this browser only (IndexedDB), separated by signed-in user. Client-only. */
export interface Take {
  id: string;
  owner: string;
  /** ISO time. */
  at: string;
  blob: Blob;
}

export const MAX_TAKES = 20;
const STORE = "takes";

function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("studio-takes", 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE, { keyPath: "id" });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const transaction = db.transaction(STORE, mode);
      const request = work(transaction.objectStore(STORE));
      transaction.oncomplete = () => {
        db.close();
        resolve(request.result as T);
      };
      transaction.onabort = () => {
        db.close();
        reject(transaction.error);
      };
    };
  });
}

/** This person's takes, oldest first. */
export async function listTakes(owner: string): Promise<Take[]> {
  const all = await run<Take[]>("readonly", (store) => store.getAll());
  return all.filter((take) => take.owner === owner).sort((a, b) => a.at.localeCompare(b.at));
}

export const saveTake = (take: Take) => run<unknown>("readwrite", (store) => store.put(take));
export const deleteTake = (id: string) => run<unknown>("readwrite", (store) => store.delete(id));
