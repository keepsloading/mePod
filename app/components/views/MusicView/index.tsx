import React, { useMemo } from "react";

import { defineView } from "@/components/views/defineView";
import { SelectableListOption } from "@/components/SelectableList";
import SelectableListView from "@/components/SelectableListView";
import { SplitScreenPreview } from "@/components/previews";
import { useAudioPlayer, useSettings } from "@/hooks";
import { useLikedSongs } from "@/hooks/utils/useLikedSongs";

const MusicViewComponent = () => {
  const { nowPlayingItem } = useAudioPlayer();
  const { isYoutubeAuthorized } = useSettings();
  const { likedSongs } = useLikedSongs();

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
        viewId: "localMusic",
        isPlaying: Boolean(nowPlayingItem?.isLocal),
        preview: SplitScreenPreview.Music,
      },
      {
        type: "view",
        label: "Liked Songs",
        viewId: "songs",
        props: { songs: likedSongs },
        headerTitle: "Liked Songs",
        isPlaying: Boolean(
          nowPlayingItem && likedSongs.some((s) => s.id === nowPlayingItem.id)
        ),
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
        isPlaying: Boolean(nowPlayingItem?.playlistName),
        preview: SplitScreenPreview.Music,
      },
      {
        type: "view",
        label: "Artists",
        sublabel: librarySublabel,
        viewId: "artists",
        isPlaying: Boolean(nowPlayingItem?.artistName),
        preview: SplitScreenPreview.Music,
      },
      {
        type: "view",
        label: "Albums",
        sublabel: librarySublabel,
        viewId: "albums",
        isPlaying: Boolean(nowPlayingItem?.albumName),
        preview: SplitScreenPreview.Music,
      },
    ];

    if (nowPlayingItem) {
      arr.push({
        type: "view",
        label: "Now playing",
        viewId: "nowPlaying",
        isPlaying: true,
        preview: SplitScreenPreview.NowPlaying,
      });
    }

    return arr;
  }, [isYoutubeAuthorized, likedSongs, nowPlayingItem]);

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
