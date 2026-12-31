/** Saved pictures live in IndexedDB: they're too big to sit alongside everything else. */
const STORE = "pictures";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("minecraft-playground", 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(mode: IDBTransactionMode, act: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction(STORE, mode);
      const request = act(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

export const putPicture = (id: number, data: string) => run("readwrite", (s) => s.put(data, id));
export const getPicture = (id: number) => run<string | undefined>("readonly", (s) => s.get(id));
export const deletePicture = (id: number) => run("readwrite", (s) => s.delete(id));
