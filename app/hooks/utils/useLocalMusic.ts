import { useCallback, useEffect, useState } from "react";

const DB_NAME = "mepod-local-music";
const DB_VERSION = 2;
const STORE_NAME = "tracks";
const PLAYLIST_STORE_NAME = "playlists";
const LOCAL_MUSIC_UPDATED_EVENT = "mepod:local-music-updated";

interface StoredLocalTrack {
  id: string;
  name: string;
  artistName?: string;
  albumName?: string;
  duration: number;
  fileBlob: Blob;
  artworkDataUrl?: string;
  addedAt: number;
}

interface StoredLocalPlaylist {
  id: string;
  name: string;
  trackIds: string[];
  artworkDataUrl?: string;
  addedAt: number;
}

export interface LocalPlaylist {
  id: string;
  name: string;
  songs: MediaApi.Song[];
  artworkUrl?: string;
}

const objectUrlCache = new Map<string, string>();

const getObjectUrl = (id: string, blob: Blob): string => {
  const existing = objectUrlCache.get(id);
  if (existing) return existing;
  const created = URL.createObjectURL(blob);
  objectUrlCache.set(id, created);
  return created;
};

const openLocalMusicDb = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(PLAYLIST_STORE_NAME)) {
        db.createObjectStore(PLAYLIST_STORE_NAME, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("IDB open failed"));
  });

const readAllTracksFromDb = async (): Promise<StoredLocalTrack[]> => {
  const db = await openLocalMusicDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => {
      const rows = (req.result as StoredLocalTrack[]) ?? [];
      rows.sort((a, b) => a.addedAt - b.addedAt);
      resolve(rows);
    };
    req.onerror = () => reject(req.error ?? new Error("IDB read failed"));
  });
};

const putTracksInDb = async (tracks: StoredLocalTrack[]): Promise<void> => {
  const db = await openLocalMusicDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    for (const track of tracks) {
      store.put(track);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("IDB write failed"));
  });
};

const deleteTrackFromDb = async (id: string): Promise<void> => {
  const db = await openLocalMusicDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("IDB delete failed"));
  });
};

const clearTracksFromDb = async (): Promise<void> => {
  const db = await openLocalMusicDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_NAME, PLAYLIST_STORE_NAME], "readwrite");
    tx.objectStore(STORE_NAME).clear();
    tx.objectStore(PLAYLIST_STORE_NAME).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("IDB clear failed"));
  });
};

const readAllPlaylistsFromDb = async (): Promise<StoredLocalPlaylist[]> => {
  const db = await openLocalMusicDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PLAYLIST_STORE_NAME, "readonly");
    const req = tx.objectStore(PLAYLIST_STORE_NAME).getAll();
    req.onsuccess = () => {
      const rows = (req.result as StoredLocalPlaylist[]) ?? [];
      rows.sort((a, b) => a.addedAt - b.addedAt);
      resolve(rows);
    };
    req.onerror = () => reject(req.error ?? new Error("IDB playlist read failed"));
  });
};

const putPlaylistsInDb = async (
  playlists: StoredLocalPlaylist[]
): Promise<void> => {
  const db = await openLocalMusicDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PLAYLIST_STORE_NAME, "readwrite");
    const store = tx.objectStore(PLAYLIST_STORE_NAME);
    for (const pl of playlists) {
      store.put(pl);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("IDB playlist write failed"));
  });
};

const deletePlaylistFromDb = async (id: string): Promise<string[]> => {
  const db = await openLocalMusicDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([PLAYLIST_STORE_NAME, STORE_NAME], "readwrite");
    const playlistStore = tx.objectStore(PLAYLIST_STORE_NAME);
    const trackStore = tx.objectStore(STORE_NAME);
    const getAllReq = playlistStore.getAll();
    let deletedTrackIds: string[] = [];

    getAllReq.onsuccess = () => {
      const allPlaylists = (getAllReq.result as StoredLocalPlaylist[]) ?? [];
      const target = allPlaylists.find((p) => p.id === id);
      const keptTrackIds = new Set<string>();
      for (const pl of allPlaylists) {
        if (pl.id === id) continue;
        for (const tid of pl.trackIds) {
          keptTrackIds.add(tid);
        }
      }
      if (target) {
        deletedTrackIds = target.trackIds.filter(
          (tid) => !keptTrackIds.has(tid)
        );
        for (const tid of deletedTrackIds) {
          trackStore.delete(tid);
        }
      }
      playlistStore.delete(id);
    };

    tx.oncomplete = () => resolve(deletedTrackIds);
    tx.onerror = () =>
      reject(tx.error ?? new Error("IDB playlist delete failed"));
  });
};

const decodeId3Text = (bytes: Uint8Array, encoding: number): string => {
  try {
    if (encoding === 1 || encoding === 2) {
      return new TextDecoder(encoding === 1 ? "utf-16" : "utf-16be")
        .decode(bytes)
        .replace(/\0/g, "")
        .trim();
    }
    if (encoding === 3) {
      return new TextDecoder("utf-8").decode(bytes).replace(/\0/g, "").trim();
    }
    return new TextDecoder("iso-8859-1")
      .decode(bytes)
      .replace(/\0/g, "")
      .trim();
  } catch {
    return "";
  }
};

const uint8ArrayToDataUrl = (bytes: Uint8Array, mime: string): string => {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return `data:${mime || "image/jpeg"};base64,${btoa(binary)}`;
};

const parseId3Metadata = async (
  file: File
): Promise<{
  title?: string;
  artist?: string;
  album?: string;
  artworkDataUrl?: string;
}> => {
  try {
    const headerSlice = await file.slice(0, 512 * 1024).arrayBuffer();
    const buf = new Uint8Array(headerSlice);
    if (buf.length < 10 || buf[0] !== 0x49 || buf[1] !== 0x44 || buf[2] !== 0x33) {
      return {};
    }

    const majorVersion = buf[3];
    const tagSize =
      ((buf[6] & 0x7f) << 21) |
      ((buf[7] & 0x7f) << 14) |
      ((buf[8] & 0x7f) << 7) |
      (buf[9] & 0x7f);
    const limit = Math.min(buf.length, 10 + tagSize);

    let offset = 10;
    // Skip extended header if present (bit 6 of flags)
    if ((buf[5] & 0x40) !== 0 && offset + 4 <= limit) {
      const extSize =
        majorVersion === 4
          ? ((buf[offset] & 0x7f) << 21) |
            ((buf[offset + 1] & 0x7f) << 14) |
            ((buf[offset + 2] & 0x7f) << 7) |
            (buf[offset + 3] & 0x7f)
          : (buf[offset] << 24) |
            (buf[offset + 1] << 16) |
            (buf[offset + 2] << 8) |
            buf[offset + 3];
      offset += extSize;
    }

    let title: string | undefined;
    let artist: string | undefined;
    let album: string | undefined;
    let artworkDataUrl: string | undefined;

    while (offset + 10 <= limit) {
      const frameId = String.fromCharCode(
        buf[offset],
        buf[offset + 1],
        buf[offset + 2],
        buf[offset + 3]
      );
      if (!/^[A-Z0-9]{4}$/.test(frameId)) break;

      const frameSize =
        majorVersion === 4
          ? ((buf[offset + 4] & 0x7f) << 21) |
            ((buf[offset + 5] & 0x7f) << 14) |
            ((buf[offset + 6] & 0x7f) << 7) |
            (buf[offset + 7] & 0x7f)
          : (buf[offset + 4] << 24) |
            (buf[offset + 5] << 16) |
            (buf[offset + 6] << 8) |
            buf[offset + 7];

      offset += 10;
      if (frameSize <= 0 || offset + frameSize > limit) break;

      const payload = buf.subarray(offset, offset + frameSize);
      offset += frameSize;

      if (frameId === "TIT2" && payload.length > 1) {
        title = decodeId3Text(payload.subarray(1), payload[0]) || title;
      } else if (frameId === "TPE1" && payload.length > 1) {
        artist = decodeId3Text(payload.subarray(1), payload[0]) || artist;
      } else if (frameId === "TALB" && payload.length > 1) {
        album = decodeId3Text(payload.subarray(1), payload[0]) || album;
      } else if (frameId === "APIC" && !artworkDataUrl && payload.length > 4) {
        const encoding = payload[0];
        let p = 1;
        while (p < payload.length && payload[p] !== 0) p++;
        const mime =
          new TextDecoder("iso-8859-1").decode(payload.subarray(1, p)) ||
          "image/jpeg";
        p += 2; // skip null terminator + picture type byte
        if (encoding === 1 || encoding === 2) {
          while (
            p + 1 < payload.length &&
            !(payload[p] === 0 && payload[p + 1] === 0)
          ) {
            p += 2;
          }
          p += 2;
        } else {
          while (p < payload.length && payload[p] !== 0) p++;
          p += 1;
        }
        if (p < payload.length && payload.length - p < 450 * 1024) {
          artworkDataUrl = uint8ArrayToDataUrl(payload.subarray(p), mime);
        }
      }
    }

    return { title, artist, album, artworkDataUrl };
  } catch {
    return {};
  }
};

const parseFilenameFallback = (
  filename: string
): { title: string; artist?: string } => {
  const base = filename.replace(/\.[^/.]+$/, "").trim();
  const dashIdx = base.indexOf(" - ");
  if (dashIdx > 0 && dashIdx < base.length - 3) {
    return {
      artist: base.slice(0, dashIdx).trim(),
      title: base.slice(dashIdx + 3).trim(),
    };
  }
  return { title: base || "Untitled Track" };
};

const readAudioDuration = (blob: Blob): Promise<number> =>
  new Promise((resolve) => {
    const tempUrl = URL.createObjectURL(blob);
    const audio = new Audio();
    let settled = false;
    const finish = (dur: number) => {
      if (settled) return;
      settled = true;
      URL.revokeObjectURL(tempUrl);
      resolve(Number.isFinite(dur) && dur > 0 ? dur : 0);
    };
    const timer = window.setTimeout(() => finish(0), 4000);
    audio.preload = "metadata";
    audio.onloadedmetadata = () => {
      window.clearTimeout(timer);
      finish(audio.duration);
    };
    audio.onerror = () => {
      window.clearTimeout(timer);
      finish(0);
    };
    audio.src = tempUrl;
  });

const toMediaSong = (
  track: StoredLocalTrack,
  index: number
): MediaApi.Song => {
  const url = getObjectUrl(track.id, track.fileBlob);
  return {
    id: track.id,
    name: track.name,
    artistName: track.artistName ?? "Local File",
    albumName: track.albumName ?? "Local Library",
    duration: track.duration,
    trackNumber: index + 1,
    url,
    isLocal: true,
    artwork: track.artworkDataUrl ? { url: track.artworkDataUrl } : undefined,
  };
};

const isAudioFile = (file: File): boolean =>
  file.type.startsWith("audio/") ||
  /\.(mp3|m4a|aac|wav|flac|ogg|opus|webm)$/i.test(file.name);

const buildStoredTrack = async (
  file: File,
  addedAt: number,
  index: number,
  albumOverride?: string
): Promise<StoredLocalTrack> => {
  const [id3, duration] = await Promise.all([
    parseId3Metadata(file),
    readAudioDuration(file),
  ]);
  const fallback = parseFilenameFallback(file.name);
  const id = `local:${addedAt}:${index}:${file.name}:${file.size}`;

  return {
    id,
    name: id3.title || fallback.title,
    artistName: id3.artist || fallback.artist || "Local File",
    albumName: id3.album || albumOverride || "Local Library",
    duration,
    fileBlob: file,
    artworkDataUrl: id3.artworkDataUrl,
    addedAt: addedAt + index,
  };
};

export const useLocalMusic = () => {
  const [localSongs, setLocalSongs] = useState<MediaApi.Song[]>([]);
  const [localPlaylists, setLocalPlaylists] = useState<LocalPlaylist[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isImporting, setIsImporting] = useState(false);

  const reloadLocalSongs = useCallback(async () => {
    try {
      const [tracks, playlists] = await Promise.all([
        readAllTracksFromDb(),
        readAllPlaylistsFromDb(),
      ]);
      const songs = tracks.map((track, idx) => toMediaSong(track, idx));
      const songById = new Map(songs.map((s) => [s.id, s]));
      const resolvedPlaylists: LocalPlaylist[] = playlists
        .map((pl) => {
          const plSongs = pl.trackIds
            .map((id) => songById.get(id))
            .filter((s): s is MediaApi.Song => Boolean(s));
          return {
            id: pl.id,
            name: pl.name,
            songs: plSongs,
            artworkUrl:
              pl.artworkDataUrl ||
              plSongs.find((s) => s.artwork?.url)?.artwork?.url,
          };
        })
        .filter((pl) => pl.songs.length > 0);
      setLocalSongs(songs);
      setLocalPlaylists(resolvedPlaylists);
    } catch {
      setLocalSongs([]);
      setLocalPlaylists([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void reloadLocalSongs();
    const handleUpdate = () => {
      void reloadLocalSongs();
    };
    window.addEventListener(LOCAL_MUSIC_UPDATED_EVENT, handleUpdate);
    return () =>
      window.removeEventListener(LOCAL_MUSIC_UPDATED_EVENT, handleUpdate);
  }, [reloadLocalSongs]);

  const importLocalFiles = useCallback(
    async (fileList: FileList | File[]): Promise<MediaApi.Song[]> => {
      const files = Array.from(fileList).filter(isAudioFile);
      if (!files.length) return [];

      setIsImporting(true);
      try {
        const now = Date.now();
        const tracksToStore = await Promise.all(
          files.map((file, i) => buildStoredTrack(file, now, i))
        );

        await putTracksInDb(tracksToStore);
        await reloadLocalSongs();
        window.dispatchEvent(new Event(LOCAL_MUSIC_UPDATED_EVENT));
        return tracksToStore.map((t, idx) => toMediaSong(t, idx));
      } finally {
        setIsImporting(false);
      }
    },
    [reloadLocalSongs]
  );

  const importLocalPlaylistFiles = useCallback(
    async (
      fileList: FileList | File[],
      playlistName?: string
    ): Promise<LocalPlaylist | null> => {
      const files = Array.from(fileList).filter(isAudioFile);
      if (!files.length) return null;

      setIsImporting(true);
      try {
        const now = Date.now();
        const resolvedName =
          playlistName?.trim() ||
          `Local Playlist ${localPlaylists.length + 1}`;
        const tracksToStore = await Promise.all(
          files.map((file, i) => buildStoredTrack(file, now, i, resolvedName))
        );
        const playlist: StoredLocalPlaylist = {
          id: `local-pl:${now}:${resolvedName}`,
          name: resolvedName,
          trackIds: tracksToStore.map((t) => t.id),
          artworkDataUrl: tracksToStore.find((t) => t.artworkDataUrl)
            ?.artworkDataUrl,
          addedAt: now,
        };

        await putTracksInDb(tracksToStore);
        await putPlaylistsInDb([playlist]);
        await reloadLocalSongs();
        window.dispatchEvent(new Event(LOCAL_MUSIC_UPDATED_EVENT));

        const songs = tracksToStore.map((t, idx) => toMediaSong(t, idx));
        return {
          id: playlist.id,
          name: playlist.name,
          songs,
          artworkUrl: playlist.artworkDataUrl,
        };
      } finally {
        setIsImporting(false);
      }
    },
    [localPlaylists.length, reloadLocalSongs]
  );

  const importLocalFolders = useCallback(
    async (fileList: FileList | File[]): Promise<LocalPlaylist[]> => {
      const files = Array.from(fileList).filter(isAudioFile);
      if (!files.length) return [];

      setIsImporting(true);
      try {
        const now = Date.now();
        const groups = new Map<string, File[]>();

        for (const file of files) {
          const relPath =
            (file as File & { webkitRelativePath?: string }).webkitRelativePath ||
            "";
          const parts = relPath.split("/").filter(Boolean);
          // Use the immediate parent directory of the audio file as its playlist name
          const folderName =
            parts.length >= 2
              ? parts[parts.length - 2]
              : `Imported Playlist ${localPlaylists.length + 1}`;
          const existing = groups.get(folderName) ?? [];
          existing.push(file);
          groups.set(folderName, existing);
        }

        const allTracks: StoredLocalTrack[] = [];
        const playlistsToStore: StoredLocalPlaylist[] = [];
        let globalIdx = 0;

        for (const [folderName, groupFiles] of groups.entries()) {
          groupFiles.sort((a, b) => a.name.localeCompare(b.name));
          const groupTracks = await Promise.all(
            groupFiles.map((file) =>
              buildStoredTrack(file, now, globalIdx++, folderName)
            )
          );
          allTracks.push(...groupTracks);
          playlistsToStore.push({
            id: `local-pl:${now}:${playlistsToStore.length}:${folderName}`,
            name: folderName,
            trackIds: groupTracks.map((t) => t.id),
            artworkDataUrl: groupTracks.find((t) => t.artworkDataUrl)
              ?.artworkDataUrl,
            addedAt: now + playlistsToStore.length,
          });
        }

        await putTracksInDb(allTracks);
        await putPlaylistsInDb(playlistsToStore);
        await reloadLocalSongs();
        window.dispatchEvent(new Event(LOCAL_MUSIC_UPDATED_EVENT));

        const trackMap = new Map(
          allTracks.map((t, idx) => [t.id, toMediaSong(t, idx)])
        );
        return playlistsToStore.map((pl) => ({
          id: pl.id,
          name: pl.name,
          songs: pl.trackIds
            .map((id) => trackMap.get(id))
            .filter((s): s is MediaApi.Song => Boolean(s)),
          artworkUrl: pl.artworkDataUrl,
        }));
      } finally {
        setIsImporting(false);
      }
    },
    [localPlaylists.length, reloadLocalSongs]
  );

  const removeLocalSong = useCallback(
    async (id: string) => {
      const cached = objectUrlCache.get(id);
      if (cached) {
        URL.revokeObjectURL(cached);
        objectUrlCache.delete(id);
      }
      await deleteTrackFromDb(id);
      await reloadLocalSongs();
      window.dispatchEvent(new Event(LOCAL_MUSIC_UPDATED_EVENT));
    },
    [reloadLocalSongs]
  );

  const renameLocalPlaylist = useCallback(
    async (id: string, newName: string) => {
      const trimmed = newName.trim();
      if (!trimmed) return;
      const db = await openLocalMusicDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(PLAYLIST_STORE_NAME, "readwrite");
        const store = tx.objectStore(PLAYLIST_STORE_NAME);
        const req = store.get(id);
        req.onsuccess = () => {
          const existing = req.result as StoredLocalPlaylist | undefined;
          if (existing) {
            store.put({ ...existing, name: trimmed });
          }
        };
        tx.oncomplete = () => resolve();
        tx.onerror = () =>
          reject(tx.error ?? new Error("IDB playlist rename failed"));
      });
      await reloadLocalSongs();
      window.dispatchEvent(new Event(LOCAL_MUSIC_UPDATED_EVENT));
    },
    [reloadLocalSongs]
  );

  const removeLocalPlaylist = useCallback(
    async (id: string) => {
      const deletedTrackIds = await deletePlaylistFromDb(id);
      for (const tid of deletedTrackIds) {
        const cached = objectUrlCache.get(tid);
        if (cached) {
          URL.revokeObjectURL(cached);
          objectUrlCache.delete(tid);
        }
      }
      await reloadLocalSongs();
      window.dispatchEvent(new Event(LOCAL_MUSIC_UPDATED_EVENT));
    },
    [reloadLocalSongs]
  );

  const clearLocalSongs = useCallback(async () => {
    for (const url of objectUrlCache.values()) {
      URL.revokeObjectURL(url);
    }
    objectUrlCache.clear();
    await clearTracksFromDb();
    await reloadLocalSongs();
    window.dispatchEvent(new Event(LOCAL_MUSIC_UPDATED_EVENT));
  }, [reloadLocalSongs]);

  return {
    localSongs,
    localPlaylists,
    isLoading,
    isImporting,
    importLocalFiles,
    importLocalPlaylistFiles,
    importLocalFolders,
    removeLocalSong,
    renameLocalPlaylist,
    removeLocalPlaylist,
    clearLocalSongs,
  };
};
