import { useMemo } from "react";

import { SelectableListOption } from "@/components/SelectableList";
import SelectableListView from "@/components/SelectableListView";
import { SplitScreenPreview } from "@/components/previews";
import { defineView } from "@/components/views/defineView";
import { useAudioPlayer, useViewContext } from "@/hooks";
import { useLocalMusic } from "@/hooks/utils/useLocalMusic";
import * as Utils from "@/utils";

const LocalPlaylistsViewComponent = () => {
  const { localPlaylists, isLoading, removeLocalPlaylist } = useLocalMusic();
  const { play, playNext, addToQueue } = useAudioPlayer();
  const { showView } = useViewContext();

  const options: SelectableListOption[] = useMemo(
    () =>
      localPlaylists.map((playlist) => {
        const queueOptions: MediaApi.QueueOptions = {
          songs: playlist.songs,
          startPosition: 0,
        };
        return {
          type: "view",
          label: playlist.name,
          sublabel: `${playlist.songs.length} ${playlist.songs.length === 1 ? "song" : "songs"}`,
          viewId: "songs",
          props: { songs: playlist.songs },
          headerTitle: playlist.name,
          imageUrl: Utils.getArtwork(50, playlist.artworkUrl),
          longPressOptions: [
            {
              type: "action",
              label: "Play Playlist",
              onSelect: () => {
                void play(queueOptions).then(() => showView("nowPlaying"));
              },
            },
            {
              type: "action",
              label: "Play Next",
              onSelect: () => {
                void playNext(queueOptions);
              },
            },
            {
              type: "action",
              label: "Add to Queue",
              onSelect: () => {
                void addToQueue(queueOptions);
              },
            },
            {
              type: "action",
              label: "Remove Playlist",
              onSelect: () => {
                void removeLocalPlaylist(playlist.id);
              },
            },
          ],
        };
      }),
    [addToQueue, localPlaylists, play, playNext, removeLocalPlaylist, showView]
  );

  return (
    <SelectableListView
      viewId="localPlaylists"
      options={options}
      loading={isLoading}
      emptyMessage="No local playlists"
    />
  );
};

export const LocalPlaylistsView = Object.assign(LocalPlaylistsViewComponent, {
  viewConfig: defineView({
    component: LocalPlaylistsViewComponent,
    type: "full",
    title: "Playlists",
    preview: SplitScreenPreview.Music,
  }),
});
