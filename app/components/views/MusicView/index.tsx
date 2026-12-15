import React, { useMemo } from "react";

import { defineView } from "@/components/views/defineView";
import { SelectableListOption } from "@/components/SelectableList";
import SelectableListView from "@/components/SelectableListView";
import { SplitScreenPreview } from "@/components/previews";
import { useAudioPlayer, useSettings } from "@/hooks";
import { useLikedSongs } from "@/hooks/utils/useLikedSongs";
import { useLocalMusic } from "@/hooks/utils/useLocalMusic";

const MusicViewComponent = () => {
  const { nowPlayingItem } = useAudioPlayer();
  const { isYoutubeAuthorized } = useSettings();
  const { likedSongs } = useLikedSongs();
  const { localSongs, localPlaylists } = useLocalMusic();

  const options: SelectableListOption[] = useMemo(() => {
    const librarySublabel = !isYoutubeAuthorized
      ? "Requires Google sign-in"
      : undefined;
    const arr: SelectableListOption[] = [
      {
        type: "view",
        label: "Discover",
        viewId: "discover",
        preview: SplitScreenPreview.Music,
      },
      {
        type: "view",
        label: "Search",
        viewId: "search",
        preview: SplitScreenPreview.Music,
      },
      {
        type: "view",
        label: "Local Files",
        sublabel:
          localPlaylists.length > 0 || localSongs.length > 0
            ? [
                localPlaylists.length > 0
                  ? `${localPlaylists.length} ${localPlaylists.length === 1 ? "playlist" : "playlists"}`
                  : null,
                localSongs.length > 0
                  ? `${localSongs.length} ${localSongs.length === 1 ? "song" : "songs"}`
                  : null,
              ]
                .filter(Boolean)
                .join(" • ")
            : "Play from device",
        viewId: "localMusic",
        preview: SplitScreenPreview.Music,
      },
      {
        type: "view",
        label: "Liked Songs",
        viewId: "songs",
        props: { songs: likedSongs },
        headerTitle: "Liked Songs",
        preview: SplitScreenPreview.Music,
      },
      {
        type: "view",
        label: "Cover Flow",
        sublabel: librarySublabel,
        viewId: "coverFlow",
        preview: SplitScreenPreview.Music,
      },
      {
        type: "view",
        label: "Playlists",
        sublabel: librarySublabel,
        viewId: "playlists",
        preview: SplitScreenPreview.Music,
      },
      {
        type: "view",
        label: "Artists",
        sublabel: librarySublabel,
        viewId: "artists",
        preview: SplitScreenPreview.Music,
      },
      {
        type: "view",
        label: "Albums",
        sublabel: librarySublabel,
        viewId: "albums",
        preview: SplitScreenPreview.Music,
      },
    ];

    if (nowPlayingItem) {
      arr.push({
        type: "view",
        label: "Now playing",
        viewId: "nowPlaying",
        preview: SplitScreenPreview.NowPlaying,
      });
    }

    return arr;
  }, [
    isYoutubeAuthorized,
    likedSongs,
    localPlaylists.length,
    localSongs.length,
    nowPlayingItem,
  ]);

  return <SelectableListView viewId="music" options={options} />;
};

export const MusicView = Object.assign(MusicViewComponent, {
  viewConfig: defineView({
    component: MusicViewComponent,
    type: "split",
    title: "Music",
    isSplitScreen: true,
    preview: SplitScreenPreview.Music,
  }),
});
