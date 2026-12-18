const DB_NAME = "mepod-playback-db";
const DB_VERSION = 1;
const STORE_NAME = "playback_state";
const RECORD_KEY = "last_played";
const FAST_BOOT_KEY = "ipod_playback_memory_v2";
const LEGACY_KEY = "ipod_playback_memory";

export interface PersistedPlaybackState {
  queue: MediaApi.Song[];
  queuePosition: number;
  currentTime: number;
  playlistName?: string;
  playlistArtworkUrl?: string;
  updatedAt: number;
}

const compactSong = (song: MediaApi.Song): MediaApi.Song => {
  const local = Boolean(song.isLocal || song.url?.startsWith("blob:"));
  return {
    id: song.id,
    name: song.name,
    artistName: song.artistName,
    albumName: song.albumName,
    duration: song.duration,
    trackNumber: song.trackNumber,
    artwork: song.artwork,
    // Never persist ephemeral blob: URLs; they are re-created from IndexedDB on reload.
    url: local ? "" : song.url,
    ...(local ? { isLocal: true } : {}),
  };
};

const openPlaybackDb = (): Promise<IDBDatabase | null> => {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
};

const normalizeState = (
  raw: Partial<PersistedPlaybackState> | null | undefined
): PersistedPlaybackState | null => {
  if (!raw || !Array.isArray(raw.queue) || raw.queue.length === 0) return null;
  const queue = raw.queue.filter(Boolean);
  if (queue.length === 0) return null;
  const rawPos = typeof raw.queuePosition === "number" ? raw.queuePosition : 0;
  const queuePosition = Math.min(Math.max(rawPos, 0), queue.length - 1);
  const currentTime =
    typeof raw.currentTime === "number" && Number.isFinite(raw.currentTime)
      ? Math.max(0, raw.currentTime)
      : 0;
  return {
    queue,
    queuePosition,
    currentTime,
    playlistName: raw.playlistName,
    playlistArtworkUrl: raw.playlistArtworkUrl,
    updatedAt: typeof raw.updatedAt === "number" ? raw.updatedAt : Date.now(),
  };
};

/** Synchronous fast-boot read from localStorage for instant UI hydration. */
export const readPlaybackSnapshotSync = (): PersistedPlaybackState | null => {
  if (typeof window === "undefined") return null;
  try {
    const raw =
      localStorage.getItem(FAST_BOOT_KEY) ?? localStorage.getItem(LEGACY_KEY);
    if (!raw) return null;
    return normalizeState(JSON.parse(raw) as Partial<PersistedPlaybackState>);
  } catch {
    return null;
  }
};

/** Async full-queue read from IndexedDB (supports arbitrarily large playlists). */
export const readPlaybackMemory = async (): Promise<PersistedPlaybackState | null> => {
  const db = await openPlaybackDb();
  if (!db) return readPlaybackSnapshotSync();
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(RECORD_KEY);
      req.onsuccess = () => {
        const normalized = normalizeState(
          req.result as Partial<PersistedPlaybackState> | undefined
        );
        resolve(normalized ?? readPlaybackSnapshotSync());
      };
      req.onerror = () => resolve(readPlaybackSnapshotSync());
    } catch {
      resolve(readPlaybackSnapshotSync());
    }
  });
};

/**
 * Persist full queue to IndexedDB and a lightweight fast-boot snapshot to localStorage
 * so reload always restores immediately regardless of playlist length.
 */
export const writePlaybackMemory = async (
  state: Omit<PersistedPlaybackState, "updatedAt">
): Promise<void> => {
  if (typeof window === "undefined") return;
  const compactQueue = state.queue.filter(Boolean).map(compactSong);
  if (compactQueue.length === 0) return;

  const safePos = Math.min(
    Math.max(state.queuePosition, 0),
    compactQueue.length - 1
  );
  const fullPayload: PersistedPlaybackState = {
    queue: compactQueue,
    queuePosition: safePos,
    currentTime: state.currentTime,
    playlistName: state.playlistName,
    playlistArtworkUrl: state.playlistArtworkUrl,
    updatedAt: Date.now(),
  };

  // Synchronous fast-boot snapshot (current track only if queue is large)
  try {
    const currentTrack = compactQueue[safePos];
    const fastPayload: PersistedPlaybackState = {
      queue: compactQueue.length <= 40 ? compactQueue : [currentTrack],
      queuePosition: compactQueue.length <= 40 ? safePos : 0,
      currentTime: state.currentTime,
      playlistName: state.playlistName,
      playlistArtworkUrl: state.playlistArtworkUrl,
      updatedAt: fullPayload.updatedAt,
    };
    localStorage.setItem(FAST_BOOT_KEY, JSON.stringify(fastPayload));
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    // Ignore localStorage quota errors; IndexedDB holds the full queue
  }

  const db = await openPlaybackDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(fullPayload, RECORD_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
};

export const clearPlaybackMemory = async (): Promise<void> => {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(FAST_BOOT_KEY);
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    // Ignore storage errors
  }
  const db = await openPlaybackDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(RECORD_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
};
