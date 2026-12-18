import { useMemo } from "react";

import { SelectableListOption } from "@/components/SelectableList";
import SelectableListView from "@/components/SelectableListView";
import { SplitScreenPreview } from "@/components/previews";
import { defineView } from "@/components/views/defineView";
import { useAudioPlayer, useViewContext } from "@/hooks";
import { useLocalMusic } from "@/hooks/utils/useLocalMusic";
import * as Utils from "@/utils";

const LocalPlaylistsViewComponent = () => {
  const { localPlaylists, isLoading, renameLocalPlaylist, removeLocalPlaylist } =
    useLocalMusic();
  const { play, playNext, addToQueue, nowPlayingItem, reset } = useAudioPlayer();
  const { showView, showKeyboard, hideView } = useViewContext();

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
          isPlaying: Boolean(
            nowPlayingItem &&
              (nowPlayingItem.playlistName === playlist.name ||
                playlist.songs.some((s) => s.id === nowPlayingItem.id))
          ),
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
              label: "Rename Playlist",
              onSelect: () => {
                window.setTimeout(() => {
                  showKeyboard({
                    id: "keyboard",
                    targetViewId: "localPlaylists",
                    initialValue: playlist.name,
                    onEnterPress: (nextName) => {
                      if (nextName.trim()) {
                        void renameLocalPlaylist(playlist.id, nextName.trim());
                      }
                    },
                  });
                }, 60);
              },
            },
            {
              type: "popup",
              label: "Remove Playlist",
              title: "Remove Playlist?",
              description: `Remove "${playlist.name}" and its ${playlist.songs.length} local ${playlist.songs.length === 1 ? "song" : "songs"}?`,
              defaultSelectedIndex: 0,
              listOptions: [
                {
                  type: "action",
                  label: "Cancel",
                  onSelect: () => {},
                },
                {
                  type: "action",
                  label: "Remove",
                  onSelect: () => {
                    window.setTimeout(() => hideView(), 220);
                    window.setTimeout(() => {
                      if (
                        nowPlayingItem &&
                        playlist.songs.some((s) => s.id === nowPlayingItem.id)
                      ) {
                        reset();
                      }
                      void removeLocalPlaylist(playlist.id);
                    }, 480);
                  },
                },
              ],
            },
          ],
        };
      }),
    [
      addToQueue,
      hideView,
      localPlaylists,
      nowPlayingItem,
      play,
      playNext,
      removeLocalPlaylist,
      renameLocalPlaylist,
      reset,
      showKeyboard,
      showView,
    ]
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
