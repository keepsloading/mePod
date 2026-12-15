import { useMemo, useState } from "react";

import { SelectableListOption } from "@/components/SelectableList";
import SelectableListView from "@/components/SelectableListView";
import { SplitScreenPreview } from "@/components/previews";
import { defineView } from "@/components/views/defineView";
import { useAudioPlayer, useViewContext } from "@/hooks";
import { useLocalMusic } from "@/hooks/utils/useLocalMusic";
import { useMediaOptions } from "@/hooks/utils/useMediaOptions";
import * as Utils from "@/utils";

interface Props {
  songs: MediaApi.Song[];
  radioMode?: boolean;
}

const SongsViewComponent = ({ songs, radioMode = false }: Props) => {
  const { getSongOptions } = useMediaOptions();
  const { removeLocalSong } = useLocalMusic();
  const { nowPlayingItem, reset } = useAudioPlayer();
  const { hideView } = useViewContext();
  const [removedIds, setRemovedIds] = useState<Set<string>>(() => new Set());

  const visibleSongs = useMemo(
    () => songs.filter((song) => !removedIds.has(song.id)),
    [removedIds, songs]
  );

  const options: SelectableListOption[] = useMemo(
    () =>
      visibleSongs.map((song, index) => {
        const queueOptions: MediaApi.QueueOptions = radioMode
          ? { song }
          : { songs: visibleSongs, startPosition: index };
        const baseOptions = getSongOptions(song, queueOptions);
        const longPressOptions: SelectableListOption[] = song.isLocal
          ? [
              ...baseOptions,
              {
                type: "popup",
                label: "Remove from Local Files",
                title: "Remove Track?",
                description: `Remove "${song.name}" from Local Files?`,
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
                        setRemovedIds((prev) => new Set(prev).add(song.id));
                        if (nowPlayingItem?.id === song.id) {
                          reset();
                        }
                        void removeLocalSong(song.id);
                      }, 480);
                    },
                  },
                ],
              },
            ]
          : baseOptions;
        return {
          type: "song",
          label: song.name,
          sublabel:
            [song.artistName, song.albumName].filter(Boolean).join(" • ") ||
            (song.isLocal ? "Local File" : "YouTube Music"),
          queueOptions,
          imageUrl: Utils.getArtwork(50, song.artwork?.url),
          showNowPlayingView: true,
          longPressOptions,
        };
      }) ?? [],
    [
      getSongOptions,
      hideView,
      nowPlayingItem?.id,
      radioMode,
      removeLocalSong,
      reset,
      visibleSongs,
    ]
  );

  return (
    <SelectableListView
      viewId="songs"
      options={options}
      emptyMessage="No songs to show"
    />
  );
};

export const SongsView = Object.assign(SongsViewComponent, {
  viewConfig: defineView({
    component: SongsViewComponent,
    type: "full",
    title: "Songs",
    preview: SplitScreenPreview.Music,
  }),
});
