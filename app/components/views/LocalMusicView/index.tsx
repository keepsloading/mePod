import { useMemo } from "react";

import { SelectableListOption } from "@/components/SelectableList";
import SelectableListView from "@/components/SelectableListView";
import { SplitScreenPreview } from "@/components/previews";
import { defineView } from "@/components/views/defineView";
import { useAudioPlayer } from "@/hooks";
import { useLocalMusic } from "@/hooks/utils/useLocalMusic";

const LocalMusicViewComponent = () => {
  const { localSongs, localPlaylists } = useLocalMusic();
  const { nowPlayingItem } = useAudioPlayer();

  const options: SelectableListOption[] = useMemo(
    () => [
      {
        type: "view",
        label: "Playlists",
        sublabel: `${localPlaylists.length} ${localPlaylists.length === 1 ? "playlist" : "playlists"}`,
        viewId: "localPlaylists",
        isPlaying: Boolean(
          nowPlayingItem?.isLocal &&
            localPlaylists.some((playlist) =>
              playlist.songs.some((song) => song.id === nowPlayingItem.id)
            )
        ),
        preview: SplitScreenPreview.Music,
      },
      {
        type: "view",
        label: "Songs",
        sublabel: `${localSongs.length} ${localSongs.length === 1 ? "song" : "songs"}`,
        viewId: "songs",
        props: { songs: localSongs },
        headerTitle: "Local Songs",
        isPlaying: Boolean(
          nowPlayingItem?.isLocal &&
            localSongs.some((song) => song.id === nowPlayingItem.id)
        ),
        preview: SplitScreenPreview.Music,
      },
      {
        type: "view",
        label: "Import",
        sublabel: "Add files or folders",
        viewId: "localImport",
        preview: SplitScreenPreview.Music,
      },
    ],
    [localPlaylists, localSongs, nowPlayingItem]
  );

  return <SelectableListView viewId="localMusic" options={options} />;
};

export const LocalMusicView = Object.assign(LocalMusicViewComponent, {
  viewConfig: defineView({
    component: LocalMusicViewComponent,
    type: "split",
    title: "Local Files",
    isSplitScreen: true,
    preview: SplitScreenPreview.Music,
  }),
});
