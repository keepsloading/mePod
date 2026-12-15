import { useMemo } from "react";

import { SelectableListOption } from "@/components/SelectableList";
import SelectableListView from "@/components/SelectableListView";
import { SplitScreenPreview } from "@/components/previews";
import { defineView } from "@/components/views/defineView";
import { useMediaOptions } from "@/hooks/utils/useMediaOptions";
import * as Utils from "@/utils";

interface Props {
  songs?: MediaApi.Song[];
  albums?: MediaApi.Album[];
  artists?: MediaApi.Artist[];
  playlists?: MediaApi.Playlist[];
}

const AllResultsViewComponent = ({
  songs = [],
  albums = [],
  artists = [],
  playlists = [],
}: Props) => {
  const { getSongOptions } = useMediaOptions();

  const options: SelectableListOption[] = useMemo(() => {
    const list: SelectableListOption[] = [];

    songs.forEach((song) => {
      const queueOptions: MediaApi.QueueOptions = { song };
      list.push({
        type: "song",
        label: song.name,
        sublabel:
          ["Song", song.artistName, song.albumName]
            .filter(Boolean)
            .join(" • ") || "Song",
        queueOptions,
        imageUrl: Utils.getArtwork(50, song.artwork?.url),
        showNowPlayingView: true,
        longPressOptions: getSongOptions(song, queueOptions),
      });
    });

    albums.forEach((album) => {
      list.push({
        type: "view",
        label: album.name,
        sublabel: ["Album", album.artistName].filter(Boolean).join(" • "),
        viewId: "album",
        props: { id: album.id, inLibrary: false },
        headerTitle: album.name,
        imageUrl: Utils.getArtwork(50, album.artwork?.url),
      });
    });

    artists.forEach((artist) => {
      list.push({
        type: "view",
        label: artist.name,
        sublabel: "Artist",
        viewId: "artist",
        props: { id: artist.id, inLibrary: false },
        headerTitle: artist.name,
        imageUrl: Utils.getArtwork(50, artist.artwork?.url),
      });
    });

    playlists.forEach((playlist) => {
      list.push({
        type: "view",
        label: playlist.name,
        sublabel: ["Playlist", playlist.curatorName].filter(Boolean).join(" • "),
        viewId: "playlist",
        props: { id: playlist.id, inLibrary: false },
        headerTitle: playlist.name,
        imageUrl: Utils.getArtwork(50, playlist.artwork?.url),
      });
    });

    return list;
  }, [albums, artists, getSongOptions, playlists, songs]);

  return (
    <SelectableListView
      viewId="allResults"
      options={options}
      emptyMessage="No results found"
    />
  );
};

export const AllResultsView = Object.assign(AllResultsViewComponent, {
  viewConfig: defineView({
    component: AllResultsViewComponent,
    type: "full",
    title: "All Results",
    preview: SplitScreenPreview.Music,
  }),
});
