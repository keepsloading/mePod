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

export interface LocalImportProgress {
  current: number;
  total: number;
  fileName: string;
  label: string;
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

/** Resolve fresh blob object URLs for all stored local tracks by track ID. */
export const resolveLocalSongUrls = async (): Promise<Map<string, string>> => {
  try {
    const rows = await readAllTracksFromDb();
    const map = new Map<string, string>();
    for (const row of rows) {
      map.set(row.id, getObjectUrl(row.id, row.fileBlob));
    }
    return map;
  } catch {
    return new Map();
  }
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

const compressArtworkBytes = async (
  bytes: Uint8Array,
  mime: string
): Promise<string | undefined> => {
  if (!bytes.length) return undefined;
  const normalizedMime = mime.startsWith("image/") ? mime : "image/jpeg";
  if (bytes.length <= 120 * 1024) {
    return uint8ArrayToDataUrl(bytes, normalizedMime);
  }
  if (typeof document === "undefined") {
    return bytes.length < 450 * 1024
      ? uint8ArrayToDataUrl(bytes, normalizedMime)
      : undefined;
  }

  return new Promise((resolve) => {
    const copy = new Uint8Array(bytes.length);
    copy.set(bytes);
    const blob = new Blob([copy], { type: normalizedMime });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      try {
        const maxDim = 320;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(
            bytes.length < 450 * 1024
              ? uint8ArrayToDataUrl(bytes, normalizedMime)
              : undefined
          );
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.84));
      } catch {
        resolve(undefined);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(undefined);
    };
    img.src = url;
  });
};

const removeId3Unsync = (bytes: Uint8Array): Uint8Array => {
  const out: number[] = [];
  for (let i = 0; i < bytes.length; i++) {
    out.push(bytes[i]);
    if (bytes[i] === 0xff && i + 1 < bytes.length && bytes[i + 1] === 0x00) {
      i++;
    }
  }
  return new Uint8Array(out);
};

interface ParsedAudioMetadata {
  title?: string;
  artist?: string;
  album?: string;
  artworkDataUrl?: string;
}

const parseId3Metadata = async (file: File): Promise<ParsedAudioMetadata> => {
  try {
    const headerBuf = new Uint8Array(await file.slice(0, 10).arrayBuffer());
    if (
      headerBuf.length < 10 ||
      headerBuf[0] !== 0x49 ||
      headerBuf[1] !== 0x44 ||
      headerBuf[2] !== 0x33
    ) {
      return {};
    }

    const majorVersion = headerBuf[3];
    const tagFlags = headerBuf[5];
    const tagSize =
      ((headerBuf[6] & 0x7f) << 21) |
      ((headerBuf[7] & 0x7f) << 14) |
      ((headerBuf[8] & 0x7f) << 7) |
      (headerBuf[9] & 0x7f);
    const maxRead = Math.min(file.size, 10 + Math.min(tagSize, 16 * 1024 * 1024));
    const rawBuf = new Uint8Array(await file.slice(0, maxRead).arrayBuffer());
    const buf =
      majorVersion < 4 && (tagFlags & 0x80) !== 0
        ? removeId3Unsync(rawBuf.subarray(10))
        : rawBuf.subarray(10);
    const limit = buf.length;

    let offset = 0;
    if ((tagFlags & 0x40) !== 0 && offset + 4 <= limit) {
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
    let artBytes: Uint8Array | undefined;
    let artMime = "image/jpeg";

    if (majorVersion === 2) {
      while (offset + 6 <= limit) {
        const frameId = String.fromCharCode(
          buf[offset],
          buf[offset + 1],
          buf[offset + 2]
        );
        if (!/^[A-Z0-9]{3}$/.test(frameId)) break;
        const frameSize =
          (buf[offset + 3] << 16) |
          (buf[offset + 4] << 8) |
          buf[offset + 5];
        offset += 6;
        if (frameSize <= 0 || offset + frameSize > limit) break;
        const payload = buf.subarray(offset, offset + frameSize);
        offset += frameSize;

        if (frameId === "TT2" && payload.length > 1) {
          title = decodeId3Text(payload.subarray(1), payload[0]) || title;
        } else if (frameId === "TP1" && payload.length > 1) {
          artist = decodeId3Text(payload.subarray(1), payload[0]) || artist;
        } else if (frameId === "TAL" && payload.length > 1) {
          album = decodeId3Text(payload.subarray(1), payload[0]) || album;
        } else if (frameId === "PIC" && !artBytes && payload.length > 6) {
          const encoding = payload[0];
          const fmt = String.fromCharCode(payload[1], payload[2], payload[3])
            .toLowerCase();
          artMime = fmt === "png" ? "image/png" : "image/jpeg";
          let p = 5; // encoding(1) + format(3) + picType(1)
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
          if (p < payload.length) {
            artBytes = payload.subarray(p);
          }
        }
      }
    } else {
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
        const frameFlags = buf[offset + 9];

        offset += 10;
        if (frameSize <= 0 || offset + frameSize > limit) break;

        let payload = buf.subarray(offset, offset + frameSize);
        offset += frameSize;

        if (majorVersion === 4 && (frameFlags & 0x02) !== 0) {
          payload = removeId3Unsync(payload);
        }

        if (frameId === "TIT2" && payload.length > 1) {
          title = decodeId3Text(payload.subarray(1), payload[0]) || title;
        } else if (frameId === "TPE1" && payload.length > 1) {
          artist = decodeId3Text(payload.subarray(1), payload[0]) || artist;
        } else if (frameId === "TALB" && payload.length > 1) {
          album = decodeId3Text(payload.subarray(1), payload[0]) || album;
        } else if (frameId === "APIC" && !artBytes && payload.length > 4) {
          const encoding = payload[0];
          let p = 1;
          while (p < payload.length && payload[p] !== 0) p++;
          artMime =
            new TextDecoder("iso-8859-1").decode(payload.subarray(1, p)) ||
            "image/jpeg";
          p += 2; // null terminator + picture type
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
          if (p < payload.length) {
            artBytes = payload.subarray(p);
          }
        }
      }
    }

    const artworkDataUrl = artBytes
      ? await compressArtworkBytes(artBytes, artMime)
      : undefined;
    return { title, artist, album, artworkDataUrl };
  } catch {
    return {};
  }
};

const parseMp4Metadata = async (file: File): Promise<ParsedAudioMetadata> => {
  try {
    const readSize = Math.min(file.size, 8 * 1024 * 1024);
    const buf = new Uint8Array(await file.slice(0, readSize).arrayBuffer());
    const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    if (buf.length < 12) return {};

    let title: string | undefined;
    let artist: string | undefined;
    let album: string | undefined;
    let artBytes: Uint8Array | undefined;
    let artMime = "image/jpeg";

    const readString = (start: number, len: number) =>
      String.fromCharCode(...buf.subarray(start, start + len));

    const walkBoxes = (start: number, end: number) => {
      let pos = start;
      while (pos + 8 <= end) {
        let size = view.getUint32(pos, false);
        const type = readString(pos + 4, 4);
        let headerLen = 8;
        if (size === 1 && pos + 16 <= end) {
          size = Number(view.getBigUint64(pos + 8, false));
          headerLen = 16;
        } else if (size === 0) {
          size = end - pos;
        }
        if (size < headerLen || pos + size > end) break;
        const bodyStart = pos + headerLen;
        const bodyEnd = pos + size;

        if (
          type === "moov" ||
          type === "udta" ||
          type === "ilst"
        ) {
          walkBoxes(bodyStart, bodyEnd);
        } else if (type === "meta" && bodyStart + 4 <= bodyEnd) {
          walkBoxes(bodyStart + 4, bodyEnd);
        } else if (
          (type === "\xa9nam" ||
            type === "\xa9ART" ||
            type === "\xa9alb" ||
            type === "covr") &&
          bodyStart + 16 <= bodyEnd
        ) {
          const dataSize = view.getUint32(bodyStart, false);
          const dataType = readString(bodyStart + 4, 4);
          if (dataType === "data" && bodyStart + dataSize <= bodyEnd && dataSize > 16) {
            const typeIndicator = view.getUint32(bodyStart + 8, false);
            const val = buf.subarray(bodyStart + 16, bodyStart + dataSize);
            if (type === "covr" && !artBytes) {
              artMime = typeIndicator === 14 ? "image/png" : "image/jpeg";
              artBytes = val;
            } else if (type === "\xa9nam") {
              title = new TextDecoder("utf-8").decode(val).trim() || title;
            } else if (type === "\xa9ART") {
              artist = new TextDecoder("utf-8").decode(val).trim() || artist;
            } else if (type === "\xa9alb") {
              album = new TextDecoder("utf-8").decode(val).trim() || album;
            }
          }
        }
        pos += size;
      }
    };

    walkBoxes(0, buf.length);
    const artworkDataUrl = artBytes
      ? await compressArtworkBytes(artBytes, artMime)
      : undefined;
    return { title, artist, album, artworkDataUrl };
  } catch {
    return {};
  }
};

const parseFlacMetadata = async (file: File): Promise<ParsedAudioMetadata> => {
  try {
    const readSize = Math.min(file.size, 8 * 1024 * 1024);
    const buf = new Uint8Array(await file.slice(0, readSize).arrayBuffer());
    if (
      buf.length < 8 ||
      buf[0] !== 0x66 ||
      buf[1] !== 0x4c ||
      buf[2] !== 0x61 ||
      buf[3] !== 0x43
    ) {
      return {};
    }
    const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    let pos = 4;
    let title: string | undefined;
    let artist: string | undefined;
    let album: string | undefined;
    let artBytes: Uint8Array | undefined;
    let artMime = "image/jpeg";

    while (pos + 4 <= buf.length) {
      const header = buf[pos];
      const isLast = (header & 0x80) !== 0;
      const blockType = header & 0x7f;
      const blockLen = (buf[pos + 1] << 16) | (buf[pos + 2] << 8) | buf[pos + 3];
      pos += 4;
      if (pos + blockLen > buf.length) break;

      if (blockType === 4 && blockLen >= 8) {
        const vendorLen = view.getUint32(pos, true);
        let cPos = pos + 4 + vendorLen;
        if (cPos + 4 <= pos + blockLen) {
          const count = view.getUint32(cPos, true);
          cPos += 4;
          for (let i = 0; i < count && cPos + 4 <= pos + blockLen; i++) {
            const len = view.getUint32(cPos, true);
            cPos += 4;
            if (cPos + len > pos + blockLen) break;
            const comment = new TextDecoder("utf-8").decode(
              buf.subarray(cPos, cPos + len)
            );
            cPos += len;
            const eq = comment.indexOf("=");
            if (eq > 0) {
              const key = comment.slice(0, eq).toUpperCase();
              const val = comment.slice(eq + 1).trim();
              if (key === "TITLE" && val) title = title ?? val;
              else if (key === "ARTIST" && val) artist = artist ?? val;
              else if (key === "ALBUM" && val) album = album ?? val;
            }
          }
        }
      } else if (blockType === 6 && !artBytes && blockLen >= 32) {
        let p = pos + 4; // skip picture type
        const mimeLen = view.getUint32(p, false);
        p += 4;
        if (p + mimeLen + 4 <= pos + blockLen) {
          artMime =
            new TextDecoder("utf-8").decode(buf.subarray(p, p + mimeLen)) ||
            "image/jpeg";
          p += mimeLen;
          const descLen = view.getUint32(p, false);
          p += 4 + descLen + 16; // skip desc + width/height/depth/colors
          if (p + 4 <= pos + blockLen) {
            const dataLen = view.getUint32(p, false);
            p += 4;
            if (p + dataLen <= pos + blockLen) {
              artBytes = buf.subarray(p, p + dataLen);
            }
          }
        }
      }

      pos += blockLen;
      if (isLast) break;
    }

    const artworkDataUrl = artBytes
      ? await compressArtworkBytes(artBytes, artMime)
      : undefined;
    return { title, artist, album, artworkDataUrl };
  } catch {
    return {};
  }
};

const extractLocalMetadata = async (
  file: File
): Promise<ParsedAudioMetadata> => {
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (head[0] === 0x49 && head[1] === 0x44 && head[2] === 0x33) {
    return parseId3Metadata(file);
  }
  if (
    head.length >= 8 &&
    head[4] === 0x66 &&
    head[5] === 0x74 &&
    head[6] === 0x79 &&
    head[7] === 0x70
  ) {
    return parseMp4Metadata(file);
  }
  if (
    head[0] === 0x66 &&
    head[1] === 0x4c &&
    head[2] === 0x61 &&
    head[3] === 0x43
  ) {
    return parseFlacMetadata(file);
  }
  return parseId3Metadata(file);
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
  const [meta, duration] = await Promise.all([
    extractLocalMetadata(file),
    readAudioDuration(file),
  ]);
  const fallback = parseFilenameFallback(file.name);
  const id = `local:${addedAt}:${index}:${file.name}:${file.size}`;

  return {
    id,
    name: meta.title || fallback.title,
    artistName: meta.artist || fallback.artist || "Local File",
    albumName: meta.album || albumOverride || "Local Library",
    duration,
    fileBlob: file,
    artworkDataUrl: meta.artworkDataUrl,
    addedAt: addedAt + index,
  };
};

export const useLocalMusic = () => {
  const [localSongs, setLocalSongs] = useState<MediaApi.Song[]>([]);
  const [localPlaylists, setLocalPlaylists] = useState<LocalPlaylist[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] =
    useState<LocalImportProgress | null>(null);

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

const getUniqueName = (desiredName: string, usedNamesLower: Set<string>): string => {
  const base = desiredName.trim() || "Untitled";
  if (!usedNamesLower.has(base.toLowerCase())) {
    usedNamesLower.add(base.toLowerCase());
    return base;
  }
  let counter = 2;
  while (usedNamesLower.has(`${base} (${counter})`.toLowerCase())) {
    counter++;
  }
  const unique = `${base} (${counter})`;
  usedNamesLower.add(unique.toLowerCase());
  return unique;
};

  const importLocalFiles = useCallback(
    async (fileList: FileList | File[]): Promise<MediaApi.Song[]> => {
      const files = Array.from(fileList).filter(isAudioFile);
      if (!files.length) return [];

      setIsImporting(true);
      try {
        const [existingTracks, existingPlaylists] = await Promise.all([
          readAllTracksFromDb(),
          readAllPlaylistsFromDb(),
        ]);
        const playlistTrackIds = new Set(
          existingPlaylists.flatMap((p) => p.trackIds)
        );
        const usedTrackNames = new Set(
          existingTracks
            .filter((t) => !playlistTrackIds.has(t.id))
            .map((t) => t.name.trim().toLowerCase())
        );
        const now = Date.now();
        const tracksToStore: StoredLocalTrack[] = [];
        for (let i = 0; i < files.length; i++) {
          setImportProgress({
            current: i + 1,
            total: files.length,
            fileName: files[i].name,
            label: "Adding Songs",
          });
          const track = await buildStoredTrack(files[i], now, i);
          track.name = getUniqueName(track.name, usedTrackNames);
          tracksToStore.push(track);
        }

        await putTracksInDb(tracksToStore);
        await reloadLocalSongs();
        window.dispatchEvent(new Event(LOCAL_MUSIC_UPDATED_EVENT));
        return tracksToStore.map((t, idx) => toMediaSong(t, idx));
      } finally {
        setImportProgress(null);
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
        const existingPlaylists = await readAllPlaylistsFromDb();
        const usedTrackNames = new Set<string>();
        const usedPlaylistNames = new Set(
          existingPlaylists.map((p) => p.name.trim().toLowerCase())
        );
        const now = Date.now();
        const rawName =
          playlistName?.trim() ||
          `Local Playlist ${existingPlaylists.length + 1}`;
        const resolvedName = getUniqueName(rawName, usedPlaylistNames);
        const tracksToStore: StoredLocalTrack[] = [];
        for (let i = 0; i < files.length; i++) {
          setImportProgress({
            current: i + 1,
            total: files.length,
            fileName: files[i].name,
            label: `Creating ${resolvedName}`,
          });
          const track = await buildStoredTrack(files[i], now, i, resolvedName);
          track.name = getUniqueName(track.name, usedTrackNames);
          tracksToStore.push(track);
        }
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
        setImportProgress(null);
        setIsImporting(false);
      }
    },
    [reloadLocalSongs]
  );

  const importLocalFolders = useCallback(
    async (fileList: FileList | File[]): Promise<LocalPlaylist[]> => {
      const files = Array.from(fileList).filter(isAudioFile);
      if (!files.length) return [];

      setIsImporting(true);
      try {
        const existingPlaylists = await readAllPlaylistsFromDb();
        const usedPlaylistNames = new Set(
          existingPlaylists.map((p) => p.name.trim().toLowerCase())
        );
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
              : `Imported Playlist ${existingPlaylists.length + 1}`;
          const existing = groups.get(folderName) ?? [];
          existing.push(file);
          groups.set(folderName, existing);
        }

        const allTracks: StoredLocalTrack[] = [];
        const playlistsToStore: StoredLocalPlaylist[] = [];
        let globalIdx = 0;

        for (const [folderName, groupFiles] of groups.entries()) {
          const uniqueFolderName = getUniqueName(folderName, usedPlaylistNames);
          const usedPlaylistTrackNames = new Set<string>();
          groupFiles.sort((a, b) => a.name.localeCompare(b.name));
          const groupTracks: StoredLocalTrack[] = [];
          for (const file of groupFiles) {
            setImportProgress({
              current: globalIdx + 1,
              total: files.length,
              fileName: file.name,
              label: uniqueFolderName,
            });
            const track = await buildStoredTrack(
              file,
              now,
              globalIdx++,
              uniqueFolderName
            );
            track.name = getUniqueName(track.name, usedPlaylistTrackNames);
            groupTracks.push(track);
          }
          allTracks.push(...groupTracks);
          playlistsToStore.push({
            id: `local-pl:${now}:${playlistsToStore.length}:${uniqueFolderName}`,
            name: uniqueFolderName,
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
        setImportProgress(null);
        setIsImporting(false);
      }
    },
    [reloadLocalSongs]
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
      const existingPlaylists = await readAllPlaylistsFromDb();
      const usedNames = new Set(
        existingPlaylists
          .filter((p) => p.id !== id)
          .map((p) => p.name.trim().toLowerCase())
      );
      const uniqueName = getUniqueName(trimmed, usedNames);
      const db = await openLocalMusicDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(PLAYLIST_STORE_NAME, "readwrite");
        const store = tx.objectStore(PLAYLIST_STORE_NAME);
        const req = store.get(id);
        req.onsuccess = () => {
          const existing = req.result as StoredLocalPlaylist | undefined;
          if (existing) {
            store.put({ ...existing, name: uniqueName });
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
    importProgress,
    importLocalFiles,
    importLocalPlaylistFiles,
    importLocalFolders,
    removeLocalSong,
    renameLocalPlaylist,
    removeLocalPlaylist,
    clearLocalSongs,
  };
};
