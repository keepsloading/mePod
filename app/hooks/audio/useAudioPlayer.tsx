import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useEventListener, useHapticFeedback } from "@/hooks";
import { useSettings, VOLUME_KEY, ShuffleMode, RepeatMode } from "..";
import { IpodEvent } from "@/utils/events";
import { fetchYoutubeMusic } from "@/hooks/youtubeMusic/useYoutubeMusic";
import { resolveLocalSongUrls } from "@/hooks/utils/useLocalMusic";
import {
  clearPlaybackMemory,
  PersistedPlaybackState,
  readPlaybackMemory,
  readPlaybackSnapshotSync,
  writePlaybackMemory,
} from "@/utils/playbackMemory";

const defaultPlaybackInfoState = {
  isPlaying: false,
  isPaused: false,
  isLoading: false,
  currentTime: 0,
  timeRemaining: 0,
  percent: 0,
  duration: 0,
};

const isLocalSong = (song?: MediaApi.Song): boolean =>
  Boolean(song?.isLocal || song?.url?.startsWith("blob:"));

const extractSongsFromQueueOptions = (
  queueOptions: MediaApi.QueueOptions
): MediaApi.Song[] =>
  queueOptions.album?.songs ??
  queueOptions.playlist?.songs ??
  queueOptions.songs ??
  (queueOptions.song ? [queueOptions.song] : []);

interface AudioPlayerState {
  playbackInfo: typeof defaultPlaybackInfoState;
  nowPlayingItem?: MediaApi.MediaItem;
  queue: MediaApi.Song[];
  queuePosition: number;
  volume: number;
  shuffleMode: ShuffleMode;
  repeatMode: RepeatMode;
  play: (queueOptions: MediaApi.QueueOptions) => Promise<void>;
  playNext: (queueOptions: MediaApi.QueueOptions) => Promise<void>;
  addToQueue: (queueOptions: MediaApi.QueueOptions) => Promise<void>;
  jumpToQueueIndex: (index: number) => Promise<void>;
  removeFromQueue: (index: number) => void;
  clearQueue: () => void;
  pause: () => Promise<void>;
  seekToTime: (time: number) => Promise<void>;
  setVolume: (volume: number) => void;
  setShuffleMode: (mode: ShuffleMode) => Promise<void>;
  setRepeatMode: (mode: RepeatMode) => Promise<void>;
  skipNext: () => Promise<void>;
  skipPrevious: () => Promise<void>;
  togglePlayPause: () => Promise<void>;
  updateNowPlayingItem: () => Promise<void>;
  updatePlaybackInfo: () => Promise<void>;
  reset: () => void;
}

// Context initialized with empty object - actual value provided by AudioPlayerProvider
export const AudioPlayerContext = createContext<AudioPlayerState>(
  {} as AudioPlayerState
);

interface AudioPlaybackStatus {
  nowPlayingItemId?: string;
  isPlaying: boolean;
}

const AudioPlaybackStatusContext = createContext<AudioPlaybackStatus>({
  nowPlayingItemId: undefined,
  isPlaying: false,
});

export const useAudioPlaybackStatus = (): AudioPlaybackStatus =>
  useContext(AudioPlaybackStatusContext);

type AudioPlayerHook = AudioPlayerState;

export const useAudioPlayer = (): AudioPlayerHook => {
  const state = useContext(AudioPlayerContext);

  return state;
};

interface Props {
  children: React.ReactNode;
}

export const AudioPlayerProvider = ({ children }: Props) => {
  const {
    isYoutubeAuthorized,
    shuffleMode,
    repeatMode,
    setShuffleMode: updateShuffleModeSetting,
    setRepeatMode: updateRepeatModeSetting,
  } = useSettings();
  const [volume, setVolume] = useState(0.5);
  const [nowPlayingItem, setNowPlayingItem] = useState<MediaApi.MediaItem>();
  const [playbackInfo, setPlaybackInfo] = useState(defaultPlaybackInfoState);
  const [queue, setQueue] = useState<MediaApi.Song[]>([]);
  const [queuePosition, setQueuePosition] = useState(0);
  const [restoredIframeConfig, setRestoredIframeConfig] = useState<{
    songId: string;
    startTime: number;
  } | null>(null);
  const hasHydratedMemoryRef = useRef(false);
  const pendingRestoreRef = useRef(false);
  const lastSavedMemoryAtRef = useRef(0);
  const restoredLocalTimeRef = useRef<number | null>(null);
  const youtubeQueue = useRef<MediaApi.Song[]>([]);
  const youtubeQueuePosition = useRef(0);
  const youtubeStartedAt = useRef<number | undefined>(undefined);
  const isPlayingRef = useRef(false);
  isPlayingRef.current = playbackInfo.isPlaying;
  const wasPlayingBeforeHiddenRef = useRef(false);
  const userPausedAtRef = useRef(0);
  const nowPlayingIdRef = useRef<string | undefined>(undefined);
  nowPlayingIdRef.current = nowPlayingItem?.id;
  const currentTimeRef = useRef(0);
  currentTimeRef.current = playbackInfo.currentTime;
  const durationRef = useRef(0);
  durationRef.current = playbackInfo.duration;
  const lastMediaPositionSyncRef = useRef(0);
  const isPlayingAdRef = useRef(false);
  const keepAliveAudioRef = useRef<HTMLAudioElement | null>(null);
  const localAudioRef = useRef<HTMLAudioElement | null>(null);
  const nowPlayingIsLocalRef = useRef(false);
  nowPlayingIsLocalRef.current = isLocalSong(nowPlayingItem);
  const volumeRef = useRef(volume);
  volumeRef.current = volume;

  const startKeepAliveAudio = useCallback(() => {
    if (typeof window === "undefined") return;
    if (!keepAliveAudioRef.current) {
      // Keep Android's Media Session on the parent page so its actions reach our handlers.
      const audio = new Audio(
        "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA"
      );
      audio.loop = true;
      audio.volume = 0.001;
      keepAliveAudioRef.current = audio;
    }
    void keepAliveAudioRef.current.play().catch(() => {});
  }, []);

  const stopKeepAliveAudio = useCallback(() => {
    keepAliveAudioRef.current?.pause();
  }, []);

  useEffect(() => () => stopKeepAliveAudio(), [stopKeepAliveAudio]);

  const hasNowPlayingItem = !!nowPlayingItem;

  useEffect(() => {
    document.title = nowPlayingItem?.name
      ? `${nowPlayingItem.name} | mePod`
      : "mePod";
  }, [nowPlayingItem?.name]);

  const syncQueueState = useCallback(
    (nextQueue: MediaApi.Song[], nextPos: number) => {
      youtubeQueue.current = nextQueue;
      youtubeQueuePosition.current = nextPos;
      setQueue([...nextQueue]);
      setQueuePosition(nextPos);
    },
    []
  );

  const sendYoutubeCommand = useCallback(
    (func: string, args: unknown[] = []) => {
      const frame = document.getElementById(
        "youtube-music-player"
      ) as HTMLIFrameElement | null;
      frame?.contentWindow?.postMessage(
        JSON.stringify({ event: "command", func, args }),
        "*"
      );
    },
    []
  );

  const playSongAt = useCallback(
    (
      songs: MediaApi.Song[],
      index: number,
      playlistMeta?: { name?: string; artworkUrl?: string }
    ) => {
      const song = songs[index];
      if (!song) return;
      hasHydratedMemoryRef.current = true;
      pendingRestoreRef.current = false;
      restoredLocalTimeRef.current = null;
      setRestoredIframeConfig(null);
      userPausedAtRef.current = 0;
      isPlayingAdRef.current = false;
      const local = isLocalSong(song);
      nowPlayingIsLocalRef.current = local;

      if (local) {
        sendYoutubeCommand("pauseVideo");
        startKeepAliveAudio();
        const audio = localAudioRef.current;
        if (audio) {
          audio.src = song.url;
          audio.volume = volumeRef.current;
          audio.currentTime = 0;
          void audio.play().catch(() => {});
        }
      } else {
        if (localAudioRef.current) {
          localAudioRef.current.pause();
          localAudioRef.current.removeAttribute("src");
          localAudioRef.current.load();
        }
        startKeepAliveAudio();
      }

      youtubeStartedAt.current = Date.now();
      setNowPlayingItem({
        ...song,
        playlistName: playlistMeta?.name,
        playlistArtworkUrl: playlistMeta?.artworkUrl,
      });
      setPlaybackInfo({
        ...defaultPlaybackInfoState,
        isPlaying: true,
        isLoading: !local,
        duration: song.duration,
      });
    },
    [sendYoutubeCommand, startKeepAliveAudio]
  );

  const play = useCallback(
    async (queueOptions: MediaApi.QueueOptions) => {
      const songs = extractSongsFromQueueOptions(queueOptions);
      if (!songs.length) {
        throw new Error("Unable to play: the YouTube Music queue is empty");
      }

      const startPosition = Math.min(
        Math.max(queueOptions.startPosition ?? 0, 0),
        songs.length - 1
      );
      syncQueueState([...songs], startPosition);
      playSongAt(songs, startPosition, {
        name: queueOptions.playlist?.name,
        artworkUrl: queueOptions.playlist?.artwork?.url,
      });

      // Mimic YouTube Music: when playing a single track (e.g. from Search or Discover),
      // populate the Up Next radio queue behind the scenes.
      if (
        songs.length === 1 &&
        !isLocalSong(songs[0]) &&
        !queueOptions.album &&
        !queueOptions.playlist
      ) {
        const seedId = songs[0].id;
        void fetchYoutubeMusic<MediaApi.Song[]>("upnext", { id: seedId })
          .then((upNextSongs) => {
            const current = youtubeQueue.current[youtubeQueuePosition.current];
            if (!current || current.id !== seedId) return;
            const existingIds = new Set(youtubeQueue.current.map((s) => s.id));
            const additions = upNextSongs.filter(
              (s) => !existingIds.has(s.id)
            );
            if (additions.length > 0) {
              syncQueueState(
                [...youtubeQueue.current, ...additions],
                youtubeQueuePosition.current
              );
            }
          })
          .catch(() => {});
      }
    },
    [playSongAt, syncQueueState]
  );

  const playNext = useCallback(
    async (queueOptions: MediaApi.QueueOptions) => {
      const songs = extractSongsFromQueueOptions(queueOptions);
      if (!songs.length) return;

      if (!youtubeQueue.current.length || !nowPlayingItem) {
        await play(queueOptions);
        return;
      }

      const insertAt = youtubeQueuePosition.current + 1;
      const nextQueue = [
        ...youtubeQueue.current.slice(0, insertAt),
        ...songs,
        ...youtubeQueue.current.slice(insertAt),
      ];
      syncQueueState(nextQueue, youtubeQueuePosition.current);
    },
    [nowPlayingItem, play, syncQueueState]
  );

  const addToQueue = useCallback(
    async (queueOptions: MediaApi.QueueOptions) => {
      const songs = extractSongsFromQueueOptions(queueOptions);
      if (!songs.length) return;

      if (!youtubeQueue.current.length || !nowPlayingItem) {
        await play(queueOptions);
        return;
      }

      const nextQueue = [...youtubeQueue.current, ...songs];
      syncQueueState(nextQueue, youtubeQueuePosition.current);
    },
    [nowPlayingItem, play, syncQueueState]
  );

  const jumpToQueueIndex = useCallback(
    async (index: number) => {
      if (index < 0 || index >= youtubeQueue.current.length) return;
      syncQueueState(youtubeQueue.current, index);
      playSongAt(youtubeQueue.current, index);
    },
    [playSongAt, syncQueueState]
  );

  const removeFromQueue = useCallback(
    (index: number) => {
      if (index < 0 || index >= youtubeQueue.current.length) return;
      if (index === youtubeQueuePosition.current) return;
      const nextQueue = youtubeQueue.current.filter((_, i) => i !== index);
      const nextPos =
        index < youtubeQueuePosition.current
          ? youtubeQueuePosition.current - 1
          : youtubeQueuePosition.current;
      syncQueueState(nextQueue, nextPos);
    },
    [syncQueueState]
  );

  const clearQueue = useCallback(() => {
    const current = youtubeQueue.current[youtubeQueuePosition.current];
    if (current) {
      syncQueueState([current], 0);
    } else {
      syncQueueState([], 0);
    }
  }, [syncQueueState]);

  const pause = useCallback(async () => {
    userPausedAtRef.current = Date.now();
    stopKeepAliveAudio();
    if (nowPlayingIsLocalRef.current) {
      localAudioRef.current?.pause();
    } else {
      sendYoutubeCommand("pauseVideo");
    }
    youtubeStartedAt.current = undefined;
    setPlaybackInfo((state) => ({
      ...state,
      isPlaying: false,
      isPaused: true,
    }));
  }, [sendYoutubeCommand, stopKeepAliveAudio]);

  const togglePlayPause = useCallback(async () => {
    if (!hasNowPlayingItem) {
      return;
    }

    const currentlyPlaying = isPlayingRef.current;
    if (nowPlayingIsLocalRef.current) {
      if (currentlyPlaying) {
        localAudioRef.current?.pause();
      } else {
        void localAudioRef.current?.play().catch(() => {});
      }
    } else {
      sendYoutubeCommand(currentlyPlaying ? "pauseVideo" : "playVideo");
    }
    if (currentlyPlaying) {
      userPausedAtRef.current = Date.now();
      stopKeepAliveAudio();
      youtubeStartedAt.current = undefined;
    } else {
      userPausedAtRef.current = 0;
      startKeepAliveAudio();
      youtubeStartedAt.current = Date.now();
    }
    setPlaybackInfo((state) => ({
      ...state,
      isPlaying: !currentlyPlaying,
      isPaused: currentlyPlaying,
    }));
  }, [
    hasNowPlayingItem,
    sendYoutubeCommand,
    startKeepAliveAudio,
    stopKeepAliveAudio,
  ]);

  const skipNext = useCallback(async () => {
    if (!nowPlayingItem) {
      return;
    }

    setPlaybackInfo((prevState) => ({
      ...prevState,
      isLoading: true,
    }));

    try {
      const nextPosition = youtubeQueuePosition.current + 1;
      if (nextPosition < youtubeQueue.current.length) {
        syncQueueState(youtubeQueue.current, nextPosition);
        playSongAt(youtubeQueue.current, nextPosition);
      } else if (repeatMode === "all" && youtubeQueue.current.length) {
        syncQueueState(youtubeQueue.current, 0);
        playSongAt(youtubeQueue.current, 0);
      } else if (!isLocalSong(nowPlayingItem)) {
        const nextSongs = await fetchYoutubeMusic<MediaApi.Song[]>("upnext", {
          id: nowPlayingItem.id,
        });
        const existingIds = new Set(youtubeQueue.current.map((s) => s.id));
        const additions = nextSongs.filter(
          (song) => song.id !== nowPlayingItem.id && !existingIds.has(song.id)
        );
        if (additions.length > 0) {
          const nextIndex = youtubeQueuePosition.current + 1;
          const nextQueue = [
            ...youtubeQueue.current.slice(0, nextIndex),
            ...additions,
            ...youtubeQueue.current.slice(nextIndex),
          ];
          syncQueueState(nextQueue, nextIndex);
          playSongAt(nextQueue, nextIndex);
        }
      }
    } catch (error) {
      console.error("[youtube-music] Could not skip to the next track:", error);
    } finally {
      setPlaybackInfo((prevState) => ({
        ...prevState,
        isLoading: false,
      }));
    }
  }, [nowPlayingItem, playSongAt, repeatMode, syncQueueState]);

  const skipPrevious = useCallback(async () => {
    if (!nowPlayingItem) {
      return;
    }

    setPlaybackInfo((prevState) => ({
      ...prevState,
      isLoading: true,
    }));

    try {
      const previousPosition = youtubeQueuePosition.current - 1;
      if (previousPosition >= 0) {
        syncQueueState(youtubeQueue.current, previousPosition);
        playSongAt(youtubeQueue.current, previousPosition);
      } else {
        if (nowPlayingIsLocalRef.current && localAudioRef.current) {
          localAudioRef.current.currentTime = 0;
        } else {
          sendYoutubeCommand("seekTo", [0, true]);
        }
        youtubeStartedAt.current = Date.now();
        setPlaybackInfo((state) => ({
          ...state,
          currentTime: 0,
          timeRemaining: state.duration,
          percent: 0,
        }));
      }
    } finally {
      setPlaybackInfo((prevState) => ({
        ...prevState,
        isLoading: false,
      }));
    }
  }, [nowPlayingItem, playSongAt, sendYoutubeCommand, syncQueueState]);

  const updateNowPlayingItem = useCallback(async () => {
    setNowPlayingItem(nowPlayingItem);
  }, [nowPlayingItem]);

  const updatePlaybackInfo = useCallback(async () => {
    if (!nowPlayingItem) return;

    const elapsed =
      playbackInfo.isPlaying && youtubeStartedAt.current
        ? (Date.now() - youtubeStartedAt.current) / 1000
        : 0;
    youtubeStartedAt.current = playbackInfo.isPlaying ? Date.now() : undefined;
    setPlaybackInfo((state) => {
      const duration =
        state.duration > 0 ? state.duration : nowPlayingItem.duration;
      const currentTime = state.currentTime + elapsed;
      const boundedTime =
        duration > 0 ? Math.min(currentTime, duration) : currentTime;
      return {
        ...state,
        currentTime: boundedTime,
        timeRemaining: Math.max(duration - boundedTime, 0),
        percent: duration > 0 ? (boundedTime / duration) * 100 : 0,
        duration,
      };
    });
  }, [nowPlayingItem, playbackInfo]);

  const seekToTime = useCallback(
    async (time: number) => {
      if (nowPlayingIsLocalRef.current && localAudioRef.current) {
        localAudioRef.current.currentTime = time;
      } else {
        sendYoutubeCommand("seekTo", [time, true]);
      }
      youtubeStartedAt.current = Date.now();
      setPlaybackInfo((state) => ({
        ...state,
        currentTime: time,
        timeRemaining: Math.max(state.duration - time, 0),
        percent: state.duration > 0 ? (time / state.duration) * 100 : 0,
      }));
      if (typeof navigator !== "undefined" && "mediaSession" in navigator) {
        const ms = navigator.mediaSession;
        const dur = durationRef.current;
        if ("setPositionState" in ms && Number.isFinite(dur) && dur > 0) {
          try {
            ms.setPositionState({
              duration: dur,
              playbackRate: isPlayingRef.current ? 1 : 0,
              position: Math.min(Math.max(0, time), dur),
            });
          } catch {
            // Ignore browsers with strict position state validation
          }
        }
      }
    },
    [sendYoutubeCommand]
  );

  const handleChangeVolume = useCallback(
    (newVolume: number) => {
      if (localAudioRef.current) {
        localAudioRef.current.volume = newVolume;
      }
      sendYoutubeCommand("setVolume", [Math.round(newVolume * 100)]);
      localStorage.setItem(VOLUME_KEY, `${newVolume}`);
      setVolume(newVolume);
    },
    [sendYoutubeCommand]
  );

  const reset = useCallback(() => {
    stopKeepAliveAudio();
    if (localAudioRef.current) {
      localAudioRef.current.pause();
      localAudioRef.current.removeAttribute("src");
      localAudioRef.current.load();
    }
    sendYoutubeCommand("stopVideo");
    syncQueueState([], 0);
    youtubeStartedAt.current = undefined;
    void clearPlaybackMemory();

    setNowPlayingItem(undefined);
    setPlaybackInfo(defaultPlaybackInfoState);
  }, [sendYoutubeCommand, stopKeepAliveAudio, syncQueueState]);

  const handleSetShuffleMode = useCallback(
    async (mode: ShuffleMode) => {
      updateShuffleModeSetting(mode);

      if (mode !== "off" && youtubeQueue.current.length > 1) {
        const currentSong = youtubeQueue.current[youtubeQueuePosition.current];
        const remainingSongs = youtubeQueue.current.filter(
          (_song, index) => index !== youtubeQueuePosition.current
        );
        for (let index = remainingSongs.length - 1; index > 0; index--) {
          const randomIndex = Math.floor(Math.random() * (index + 1));
          [remainingSongs[index], remainingSongs[randomIndex]] = [
            remainingSongs[randomIndex],
            remainingSongs[index],
          ];
        }
        const nextQueue = currentSong
          ? [currentSong, ...remainingSongs]
          : remainingSongs;
        syncQueueState(nextQueue, 0);
      }
    },
    [syncQueueState, updateShuffleModeSetting]
  );

  const handleSetRepeatMode = useCallback(
    async (mode: RepeatMode) => {
      updateRepeatModeSetting(mode);
    },
    [updateRepeatModeSetting]
  );

  const { triggerHaptics } = useHapticFeedback();

  const handlePlayPauseClick = useCallback(() => {
    triggerHaptics();
    void togglePlayPause();
  }, [togglePlayPause, triggerHaptics]);

  const handleSkipNext = useCallback(() => {
    triggerHaptics();
    void skipNext();
  }, [skipNext, triggerHaptics]);

  const handleSkipPrevious = useCallback(() => {
    triggerHaptics();
    void skipPrevious();
  }, [skipPrevious, triggerHaptics]);

  useEventListener<IpodEvent>("playpauseclick", handlePlayPauseClick);
  useEventListener<IpodEvent>("forwardclick", handleSkipNext);
  useEventListener<IpodEvent>("backwardclick", handleSkipPrevious);

  // Sync real currentTime/duration/state and auto-advance from YouTube iframe
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (
        event.origin !== "https://www.youtube.com" &&
        event.origin !== "https://www.youtube-nocookie.com"
      ) {
        return;
      }
      const currentFrame = document.getElementById(
        "youtube-music-player"
      ) as HTMLIFrameElement | null;
      if (!currentFrame || event.source !== currentFrame.contentWindow) return;
      try {
        const data =
          typeof event.data === "string" ? JSON.parse(event.data) : event.data;
        if (
          (data?.event === "infoDelivery" ||
            data?.event === "initialDelivery") &&
          data?.info
        ) {
          const info = data.info as {
            currentTime?: number;
            duration?: number;
            playerState?: number;
            videoData?: { video_id?: string };
          };
          if (info.videoData?.video_id && nowPlayingIdRef.current) {
            isPlayingAdRef.current =
              info.videoData.video_id !== nowPlayingIdRef.current;
          }
          const isAd = isPlayingAdRef.current;
          setPlaybackInfo((prev) => {
            const recentlyPausedByUser =
              userPausedAtRef.current > 0 &&
              Date.now() - userPausedAtRef.current < 1000;
            const playbackProgressed =
              !isAd &&
              !recentlyPausedByUser &&
              info.playerState !== 2 &&
              info.playerState !== 0 &&
              typeof info.currentTime === "number" &&
              info.currentTime > prev.currentTime + 0.02;
            const nextDuration =
              !isAd && typeof info.duration === "number" && info.duration > 0
                ? info.duration
                : prev.duration;
            const ignoreInitialZeroTime =
              prev.isPaused &&
              prev.currentTime > 0 &&
              info.currentTime === 0 &&
              (info.playerState === undefined ||
                info.playerState === -1 ||
                info.playerState === 5);
            const nextTime =
              !isAd &&
              typeof info.currentTime === "number" &&
              !ignoreInitialZeroTime
                ? info.currentTime
                : prev.currentTime;
            const boundedTime =
              nextDuration > 0 ? Math.min(nextTime, nextDuration) : nextTime;
            const staleBackgroundPause =
              info.playerState === 2 &&
              wasPlayingBeforeHiddenRef.current &&
              document.visibilityState === "hidden";
            const ignoreStalePlay = recentlyPausedByUser && info.playerState === 1;
            const nextIsPlaying = playbackProgressed
              ? true
              : staleBackgroundPause || ignoreStalePlay
              ? prev.isPlaying
              : info.playerState === 1
                ? true
                : info.playerState === 2 || info.playerState === 0
                  ? false
                  : prev.isPlaying;
            const nextIsPaused = playbackProgressed
              ? false
              : staleBackgroundPause || ignoreStalePlay
              ? prev.isPaused
              : info.playerState === 2
                ? true
                : info.playerState === 1 ||
                    info.playerState === 0 ||
                    info.playerState === 3
                  ? false
                  : prev.isPaused;
            const nextIsLoading =
              info.playerState === 3
                ? true
                : info.playerState === 1 ||
                    info.playerState === 2 ||
                    info.playerState === 0
                  ? false
                  : prev.isLoading;
            return {
              ...prev,
              currentTime: boundedTime,
              duration: nextDuration,
              timeRemaining: Math.max(
                Math.round(nextDuration) - Math.floor(boundedTime),
                0
              ),
              percent:
                nextDuration > 0 ? (boundedTime / nextDuration) * 100 : 0,
              isPlaying: nextIsPlaying,
              isPaused: nextIsPaused,
              isLoading: nextIsLoading,
            };
          });
          if (info.playerState === 0 && !isAd) {
            if (repeatMode === "one") {
              void seekToTime(0);
              sendYoutubeCommand("playVideo");
            } else {
              void skipNext();
            }
          }
          return;
        }
        if (data?.event === "onStateChange") {
          const state = Number(data.info);
          const recentlyPausedByUser =
            userPausedAtRef.current > 0 &&
            Date.now() - userPausedAtRef.current < 1000;
          const staleBackgroundPause =
            state === 2 &&
            wasPlayingBeforeHiddenRef.current &&
            document.visibilityState === "hidden";
          if (
            !staleBackgroundPause &&
            !(recentlyPausedByUser && state === 1) &&
            (state === 1 || state === 2 || state === 3 || state === 0)
          ) {
            setPlaybackInfo((previous) => ({
              ...previous,
              isPlaying:
                state === 1
                  ? true
                  : state === 2 || state === 0
                    ? false
                    : previous.isPlaying,
              isPaused:
                state === 2
                  ? true
                  : state === 1 || state === 0 || state === 3
                    ? false
                    : previous.isPaused,
              isLoading:
                state === 3
                  ? true
                  : state === 1 || state === 2 || state === 0
                    ? false
                    : previous.isLoading,
            }));
          }
          if (state === 0 && repeatMode === "one") {
            void seekToTime(0);
            sendYoutubeCommand("playVideo");
          } else if (state === 0) {
            void skipNext();
          }
        }
      } catch {
        // Ignore non-JSON messages
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [repeatMode, seekToTime, sendYoutubeCommand, skipNext]);

  // Keep background playback active when switching apps or locking screen on Android/Brave
  useEffect(() => {
    const handleVisibilityChange = () => {
      wasPlayingBeforeHiddenRef.current =
        document.visibilityState === "hidden" && isPlayingRef.current;
      if (document.visibilityState === "hidden" && isPlayingRef.current) {
        startKeepAliveAudio();
        if (!nowPlayingIsLocalRef.current) {
          setTimeout(() => {
            if (isPlayingRef.current && !nowPlayingIsLocalRef.current) {
              sendYoutubeCommand("playVideo");
            }
          }, 150);
        }
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [sendYoutubeCommand, startKeepAliveAudio]);

  // Register Media Session handlers once using refs so pause/play never tears down lockscreen controls
  const mediaHandlersRef = useRef({
    togglePlayPause,
    pause,
    skipNext,
    skipPrevious,
    seekToTime,
    startKeepAliveAudio,
  });
  mediaHandlersRef.current = {
    togglePlayPause,
    pause,
    skipNext,
    skipPrevious,
    seekToTime,
    startKeepAliveAudio,
  };

  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) {
      return;
    }
    const ms = navigator.mediaSession;
    const setHandler = <T extends MediaSessionAction>(
      action: T,
      handler: MediaSessionActionHandler | null
    ) => {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        // Ignore unsupported MediaSession actions
      }
    };

    setHandler("play", () => {
      mediaHandlersRef.current.startKeepAliveAudio();
      if (!isPlayingRef.current) {
        void mediaHandlersRef.current.togglePlayPause();
      }
    });
    setHandler("pause", () => void mediaHandlersRef.current.pause());
    setHandler("stop", () => void mediaHandlersRef.current.pause());
    setHandler("nexttrack", () => {
      mediaHandlersRef.current.startKeepAliveAudio();
      void mediaHandlersRef.current.skipNext();
    });
    setHandler("previoustrack", () => {
      mediaHandlersRef.current.startKeepAliveAudio();
      void mediaHandlersRef.current.skipPrevious();
    });
    setHandler("seekto", (details) => {
      if (typeof details.seekTime === "number") {
        void mediaHandlersRef.current.seekToTime(details.seekTime);
      }
    });
    // Clear seekbackward/seekforward so iOS Lock Screen & Control Center show Previous/Next track instead of +/-10s
    setHandler("seekbackward", null);
    setHandler("seekforward", null);
  }, []);

  // Update Media Session metadata only when the active track changes
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) {
      return;
    }
    const ms = navigator.mediaSession;
    if (nowPlayingItem) {
      lastMediaPositionSyncRef.current = 0;
      const rawArtwork =
        nowPlayingItem.artwork?.url ||
        (typeof window !== "undefined"
          ? `${window.location.origin}/mepod-logo.png`
          : undefined);
      let artworkUrl = rawArtwork;
      if (rawArtwork && typeof window !== "undefined") {
        try {
          artworkUrl = new URL(rawArtwork, window.location.origin).href;
        } catch {
          artworkUrl = rawArtwork;
        }
      }
      ms.metadata = new MediaMetadata({
        title: nowPlayingItem.name,
        artist:
          nowPlayingItem.artistName ??
          (isLocalSong(nowPlayingItem) ? "Local File" : "YouTube Music"),
        album: nowPlayingItem.albumName ?? "",
        artwork: artworkUrl
          ? [{ src: artworkUrl, sizes: "512x512" }]
          : [],
      });
    } else {
      ms.metadata = null;
      ms.playbackState = "none";
      if ("setPositionState" in ms) {
        try {
          ms.setPositionState();
        } catch {
          // Ignore browsers that reject empty setPositionState()
        }
      }
    }
  }, [nowPlayingItem]);

  // Sync Media Session playbackState separately from metadata
  useEffect(() => {
    if (
      typeof navigator === "undefined" ||
      !("mediaSession" in navigator) ||
      !nowPlayingItem
    ) {
      return;
    }
    navigator.mediaSession.playbackState = playbackInfo.isPlaying
      ? "playing"
      : "paused";
  }, [nowPlayingItem, playbackInfo.isPlaying]);

  // Keep Android / OS Media Session scrubber position and duration synced
  useEffect(() => {
    if (
      typeof navigator === "undefined" ||
      !("mediaSession" in navigator) ||
      !nowPlayingItem
    ) {
      return;
    }
    const ms = navigator.mediaSession;
    if (!("setPositionState" in ms)) return;

    const dur = playbackInfo.duration;
    if (!Number.isFinite(dur) || dur <= 0) return;

    const now = Date.now();
    if (
      playbackInfo.isPlaying &&
      now - lastMediaPositionSyncRef.current < 900
    ) {
      return;
    }
    lastMediaPositionSyncRef.current = now;

    try {
      ms.setPositionState({
        duration: dur,
        playbackRate: playbackInfo.isPlaying ? 1 : 0,
        position: Math.min(Math.max(0, playbackInfo.currentTime), dur),
      });
    } catch {
      // Ignore browsers with strict position state validation
    }
  }, [
    nowPlayingItem,
    playbackInfo.currentTime,
    playbackInfo.duration,
    playbackInfo.isPlaying,
  ]);

  // Initialize volume from localStorage
  useEffect(() => {
    const savedVolume = parseFloat(localStorage.getItem(VOLUME_KEY) ?? "0.5");
    handleChangeVolume(savedVolume);
  }, [handleChangeVolume]);

  // Restore last playback queue and track (always paused) on fresh reload
  useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelled = false;
    let userStartedPlayback = false;

    const preloadLocalAudio = (song: MediaApi.Song, cur: number) => {
      if (!isLocalSong(song) || !song.url || !localAudioRef.current) return;
      const audio = localAudioRef.current;
      if (audio.src !== song.url) {
        audio.src = song.url;
      }
      audio.volume = volumeRef.current;
      restoredLocalTimeRef.current = cur;
      if (audio.readyState >= 1) {
        audio.currentTime = cur;
      }
    };

    const hydrateLocalQueue = (
      savedQueue: MediaApi.Song[],
      safePos: number,
      cur: number,
      parsed: PersistedPlaybackState,
      fullQueueOnly: boolean
    ) => {
      void resolveLocalSongUrls().then((urlMap) => {
        if (cancelled || userStartedPlayback || isPlayingRef.current) return;
        const hydrated = savedQueue
          .map((song) => {
            if (!isLocalSong(song)) return song;
            const freshUrl = urlMap.get(song.id);
            return freshUrl ? { ...song, url: freshUrl } : null;
          })
          .filter((s): s is MediaApi.Song => Boolean(s));
        if (hydrated.length === 0) return;

        const targetId = savedQueue[safePos]?.id;
        const nextPos = targetId
          ? Math.max(
              0,
              hydrated.findIndex((s) => s.id === targetId)
            )
          : Math.min(safePos, hydrated.length - 1);
        const nextSong = hydrated[nextPos];
        if (!nextSong) return;

        syncQueueState(hydrated, nextPos);
        if (!fullQueueOnly || nowPlayingIdRef.current === nextSong.id) {
          setNowPlayingItem({
            ...nextSong,
            playlistName: parsed.playlistName,
            playlistArtworkUrl: parsed.playlistArtworkUrl,
          });
          preloadLocalAudio(nextSong, cur);
        }
      });
    };

    const applyRestoredState = (
      parsed: PersistedPlaybackState,
      fullQueueOnly: boolean
    ) => {
      const savedQueue = parsed.queue.filter(Boolean);
      if (savedQueue.length === 0) return;
      const safePos = Math.min(
        Math.max(parsed.queuePosition, 0),
        savedQueue.length - 1
      );
      const restoredSong = savedQueue[safePos];
      if (!restoredSong) return;

      const dur =
        typeof restoredSong.duration === "number" && restoredSong.duration > 0
          ? restoredSong.duration
          : 0;
      const cur = dur > 0 ? Math.min(parsed.currentTime, dur) : parsed.currentTime;
      const hasLocal = savedQueue.some((s) => isLocalSong(s));

      if (fullQueueOnly) {
        if (hasLocal) {
          hydrateLocalQueue(savedQueue, safePos, cur, parsed, true);
        } else {
          syncQueueState(savedQueue, safePos);
        }
        return;
      }

      pendingRestoreRef.current = true;
      syncQueueState(savedQueue, safePos);
      if (isLocalSong(restoredSong)) {
        setRestoredIframeConfig(null);
      } else {
        setRestoredIframeConfig({
          songId: restoredSong.id,
          startTime: Math.floor(cur),
        });
      }
      setNowPlayingItem({
        ...restoredSong,
        playlistName: parsed.playlistName,
        playlistArtworkUrl: parsed.playlistArtworkUrl,
      });
      setPlaybackInfo({
        isPlaying: false,
        isPaused: true,
        isLoading: false,
        currentTime: cur,
        duration: dur,
        timeRemaining:
          dur > 0 ? Math.max(Math.round(dur) - Math.floor(cur), 0) : 0,
        percent: dur > 0 ? (cur / dur) * 100 : 0,
      });

      if (hasLocal) {
        hydrateLocalQueue(savedQueue, safePos, cur, parsed, false);
      }
    };

    const syncSnapshot = readPlaybackSnapshotSync();
    if (syncSnapshot) {
      applyRestoredState(syncSnapshot, false);
    }
    hasHydratedMemoryRef.current = true;

    void readPlaybackMemory().then((fullState) => {
      if (cancelled || !fullState) return;
      // Don't overwrite if the user already started playing something else in this session
      if (userStartedPlayback || isPlayingRef.current) return;
      if (nowPlayingIdRef.current && syncSnapshot) {
        const syncTrack = syncSnapshot.queue[syncSnapshot.queuePosition];
        if (syncTrack && nowPlayingIdRef.current !== syncTrack.id) return;
        applyRestoredState(fullState, true);
      } else if (!nowPlayingIdRef.current) {
        applyRestoredState(fullState, false);
      }
    });

    return () => {
      cancelled = true;
      userStartedPlayback = true;
    };
  }, [syncQueueState]);

  const persistPlaybackMemory = useCallback(() => {
    if (typeof window === "undefined" || !hasHydratedMemoryRef.current) return;
    if (pendingRestoreRef.current) {
      if (!nowPlayingItem) return;
      pendingRestoreRef.current = false;
    }
    if (!nowPlayingItem) return;
    const activeQueue = youtubeQueue.current.filter(Boolean);
    if (activeQueue.length === 0) {
      void clearPlaybackMemory();
      return;
    }
    const currentIndex = activeQueue.findIndex(
      (song) => song.id === nowPlayingItem.id
    );
    const safePos =
      currentIndex >= 0
        ? currentIndex
        : Math.min(
            Math.max(youtubeQueuePosition.current, 0),
            activeQueue.length - 1
          );
    void writePlaybackMemory({
      queue: activeQueue,
      queuePosition: safePos,
      currentTime: currentTimeRef.current,
      playlistName: nowPlayingItem.playlistName,
      playlistArtworkUrl: nowPlayingItem.playlistArtworkUrl,
    });
  }, [nowPlayingItem]);

  useEffect(() => {
    lastSavedMemoryAtRef.current = Date.now();
    persistPlaybackMemory();
  }, [persistPlaybackMemory, queue, queuePosition, playbackInfo.isPaused]);

  useEffect(() => {
    if (!nowPlayingItem) return;
    const now = Date.now();
    if (now - lastSavedMemoryAtRef.current < 2000) return;
    lastSavedMemoryAtRef.current = now;
    persistPlaybackMemory();
  }, [nowPlayingItem, playbackInfo.currentTime, persistPlaybackMemory]);

  useEffect(() => {
    const flushMemory = () => persistPlaybackMemory();
    const handleVisibilityFlush = () => {
      if (document.visibilityState === "hidden") {
        persistPlaybackMemory();
      }
    };
    window.addEventListener("pagehide", flushMemory);
    window.addEventListener("beforeunload", flushMemory);
    document.addEventListener("visibilitychange", handleVisibilityFlush);
    return () => {
      window.removeEventListener("pagehide", flushMemory);
      window.removeEventListener("beforeunload", flushMemory);
      document.removeEventListener("visibilitychange", handleVisibilityFlush);
    };
  }, [persistPlaybackMemory]);

  const playbackStatus = useMemo<AudioPlaybackStatus>(
    () => ({
      nowPlayingItemId: nowPlayingItem?.id,
      isPlaying: playbackInfo.isPlaying && !playbackInfo.isPaused,
    }),
    [nowPlayingItem?.id, playbackInfo.isPaused, playbackInfo.isPlaying]
  );

  return (
    <AudioPlayerContext.Provider
      value={{
        playbackInfo,
        nowPlayingItem,
        queue,
        queuePosition,
        volume,
        shuffleMode,
        repeatMode,
        play,
        playNext,
        addToQueue,
        jumpToQueueIndex,
        removeFromQueue,
        clearQueue,
        pause,
        seekToTime,
        setVolume: handleChangeVolume,
        setShuffleMode: handleSetShuffleMode,
        setRepeatMode: handleSetRepeatMode,
        togglePlayPause,
        updateNowPlayingItem,
        updatePlaybackInfo,
        skipNext,
        skipPrevious,
        reset,
      }}
    >
      <AudioPlaybackStatusContext.Provider value={playbackStatus}>
        {children}
      <audio
        ref={localAudioRef}
        preload="auto"
        style={{ display: "none" }}
        onLoadedMetadata={(e) => {
          if (!nowPlayingIsLocalRef.current) return;
          const audio = e.currentTarget;
          if (restoredLocalTimeRef.current !== null) {
            const target = restoredLocalTimeRef.current;
            restoredLocalTimeRef.current = null;
            if (Number.isFinite(target) && target > 0) {
              audio.currentTime = target;
            }
          }
          const dur =
            Number.isFinite(audio.duration) && audio.duration > 0
              ? audio.duration
              : 0;
          if (dur > 0) {
            setPlaybackInfo((prev) => ({
              ...prev,
              duration: dur,
              timeRemaining: Math.max(Math.round(dur - audio.currentTime), 0),
              percent: (audio.currentTime / dur) * 100,
            }));
          }
        }}
        onTimeUpdate={(e) => {
          if (!nowPlayingIsLocalRef.current) return;
          const audio = e.currentTarget;
          const cur = audio.currentTime || 0;
          const dur =
            Number.isFinite(audio.duration) && audio.duration > 0
              ? audio.duration
              : 0;
          setPlaybackInfo((prev) => {
            const effectiveDur = dur > 0 ? dur : prev.duration;
            return {
              ...prev,
              currentTime: cur,
              duration: effectiveDur,
              timeRemaining: Math.max(
                Math.round(effectiveDur) - Math.floor(cur),
                0
              ),
              percent: effectiveDur > 0 ? (cur / effectiveDur) * 100 : 0,
            };
          });
        }}
        onPlay={() => {
          if (!nowPlayingIsLocalRef.current) return;
          setPlaybackInfo((prev) => ({
            ...prev,
            isPlaying: true,
            isPaused: false,
            isLoading: false,
          }));
        }}
        onPause={(e) => {
          if (!nowPlayingIsLocalRef.current || e.currentTarget.ended) return;
          setPlaybackInfo((prev) => ({
            ...prev,
            isPlaying: false,
            isPaused: true,
          }));
        }}
        onWaiting={() => {
          if (!nowPlayingIsLocalRef.current) return;
          setPlaybackInfo((prev) => ({ ...prev, isLoading: true }));
        }}
        onCanPlay={() => {
          if (!nowPlayingIsLocalRef.current) return;
          setPlaybackInfo((prev) => ({ ...prev, isLoading: false }));
        }}
        onEnded={() => {
          if (!nowPlayingIsLocalRef.current) return;
          if (repeatMode === "one" && localAudioRef.current) {
            localAudioRef.current.currentTime = 0;
            void localAudioRef.current.play().catch(() => {});
          } else {
            void skipNext();
          }
        }}
      />
      {nowPlayingItem && !isLocalSong(nowPlayingItem) && (
        <iframe
          key={nowPlayingItem.id}
          id="youtube-music-player"
          title={`YouTube Music: ${nowPlayingItem.name}`}
          src={`https://www.youtube.com/embed/${encodeURIComponent(nowPlayingItem.id)}?autoplay=${restoredIframeConfig?.songId === nowPlayingItem.id ? 0 : 1}&playsinline=1&controls=1&enablejsapi=1&rel=0${restoredIframeConfig?.songId === nowPlayingItem.id && restoredIframeConfig.startTime > 0 ? `&start=${restoredIframeConfig.startTime}` : ""}${typeof window !== "undefined" ? `&origin=${encodeURIComponent(window.location.origin)}` : ""}`}
          allow="autoplay; encrypted-media; picture-in-picture; web-share"
          style={{
            position: "fixed",
            bottom: 0,
            right: 0,
            width: "1px",
            height: "1px",
            zIndex: 0,
            opacity: 1,
            pointerEvents: "none",
            border: 0,
          }}
          onLoad={(event) => {
            event.currentTarget.contentWindow?.postMessage(
              JSON.stringify({
                event: "listening",
                id: 1,
                channel: "widget",
              }),
              "*"
            );
            if (isPlayingRef.current) {
              sendYoutubeCommand("playVideo");
            }
          }}
        />
      )}
      </AudioPlaybackStatusContext.Provider>
    </AudioPlayerContext.Provider>
  );
};

export default useAudioPlayer;
