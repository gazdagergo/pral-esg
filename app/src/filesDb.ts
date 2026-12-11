// The converted input files of the current session, in IndexedDB (they are too big for localStorage).
const DB = 'esg-lens'
const STORE = 'files'

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export async function saveFiles(files: unknown[]): Promise<void> {
  try {
    const db = await open()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite')
      tx.objectStore(STORE).put(files, 'current')
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } catch {
    /* storage blocked: the session keeps working in memory */
  }
}

export async function loadFiles<T>(): Promise<T[] | null> {
  try {
    const db = await open()
    return await new Promise((resolve) => {
      const req = db.transaction(STORE).objectStore(STORE).get('current')
      req.onsuccess = () => resolve((req.result as T[] | undefined) ?? null)
      req.onerror = () => resolve(null)
    })
  } catch {
    return null
  }
}
