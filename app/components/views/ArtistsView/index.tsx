import { useCallback, useMemo } from "react";

import AuthPrompt from "@/components/AuthPrompt";
import { SelectableListOption } from "@/components/SelectableList";
import SelectableListView from "@/components/SelectableListView";
import { SplitScreenPreview } from "@/components/previews";
import { defineView } from "@/components/views/defineView";
import { useAudioPlayer, useSettings } from "@/hooks";
import * as Utils from "@/utils";
import { useFetchArtists } from "@/hooks/utils/useDataFetcher";

interface Props {
  artists?: MediaApi.Artist[];
  inLibrary?: boolean;
  showImages?: boolean;
}

const ArtistsViewComponent = ({
  artists,
  inLibrary = true,
  showImages = false,
}: Props) => {
  const { isAuthorized, isOffline } = useSettings();
  const { nowPlayingItem } = useAudioPlayer();
  const {
    data: fetchedArtists,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading: isQueryLoading,
  } = useFetchArtists({
    lazy: !!artists,
  });

  const options: SelectableListOption[] = useMemo(() => {
    const data =
      artists ?? fetchedArtists?.pages.flatMap((page) => page?.data ?? []);

    return (
      data?.map(
        (artist): SelectableListOption => ({
          type: "view",
          headerTitle: artist.name,
          label: artist.name,
          viewId: "artist",
          isPlaying: Boolean(
            nowPlayingItem && nowPlayingItem.artistName === artist.name
          ),
          imageUrl: showImages
            ? (Utils.getArtwork(50, artist.artwork?.url) ?? "artists_icon.svg")
            : "",
          props: { id: artist.id, inLibrary },
        })
      ) ?? []
    );
  }, [artists, fetchedArtists, inLibrary, nowPlayingItem, showImages]);

  const isLoading = !options.length && isQueryLoading;

  const handleNearEndOfList = useCallback(() => {
    if (!artists && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [artists, fetchNextPage, hasNextPage, isFetchingNextPage]);

  const needsAuth = inLibrary && (!isAuthorized || isOffline);

  return (
    <SelectableListView
      viewId="artists"
      options={needsAuth ? [] : options}
      loading={!needsAuth && isLoading}
      loadingNextItems={!artists && isFetchingNextPage}
      onNearEndOfList={handleNearEndOfList}
      emptyMessage="No saved artists"
      emptyContent={
        needsAuth ? (
          <AuthPrompt message="Sign in with Google to view your saved artists" />
        ) : undefined
      }
    />
  );
};

export const ArtistsView = Object.assign(ArtistsViewComponent, {
  viewConfig: defineView({
    component: ArtistsViewComponent,
    type: "full",
    title: "Artists",
    preview: SplitScreenPreview.Music,
  }),
});
