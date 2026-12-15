import { AlbumView } from "./AlbumView";
import { AlbumsView } from "./AlbumsView";
import { AllResultsView } from "./AllResultsView";
import { ArtistView } from "./ArtistView";
import { ArtistsView } from "./ArtistsView";
import { CoverFlowView } from "./CoverFlowView";
import { DiscoverView } from "./DiscoverView";
import { BrickGameView } from "./BrickGameView";
import { GamesView } from "./GamesView";
import { HomeView } from "./HomeView";
import { LocalImportView } from "./LocalImportView";
import { LocalMusicView } from "./LocalMusicView";
import { LocalPlaylistsView } from "./LocalPlaylistsView";
import { MusicView } from "./MusicView";
import { NowPlayingView } from "./NowPlayingView";
import { PacManGameView } from "./PacManGameView";
import { PlaylistView } from "./PlaylistView";
import { PlaylistsView } from "./PlaylistsView";
import { SearchView } from "./SearchView";
import { SettingsView } from "./SettingsView";
import { SolitaireGameView } from "./SolitaireGameView";
import { SongsView } from "./SongsView";
import { UpNextView } from "./UpNextView";

export const VIEW_REGISTRY = {
  home: HomeView.viewConfig,
  music: MusicView.viewConfig,
  games: GamesView.viewConfig,
  settings: SettingsView.viewConfig,
  artists: ArtistsView.viewConfig,
  artist: ArtistView.viewConfig,
  albums: AlbumsView.viewConfig,
  album: AlbumView.viewConfig,
  songs: SongsView.viewConfig,
  localMusic: LocalMusicView.viewConfig,
  localPlaylists: LocalPlaylistsView.viewConfig,
  localImport: LocalImportView.viewConfig,
  nowPlaying: NowPlayingView.viewConfig,
  playlists: PlaylistsView.viewConfig,
  playlist: PlaylistView.viewConfig,
  search: SearchView.viewConfig,
  allResults: AllResultsView.viewConfig,
  discover: DiscoverView.viewConfig,
  coverFlow: CoverFlowView.viewConfig,
  brickGame: BrickGameView.viewConfig,
  pacManGame: PacManGameView.viewConfig,
  upNext: UpNextView.viewConfig,
  solitaireGame: SolitaireGameView.viewConfig,
} as const;

export type ViewId = keyof typeof VIEW_REGISTRY;

type ExtractProps<T> =
  T extends { component: (...args: infer A) => any }
    ? A extends [infer P, ...any[]]
      ? P
      : {}
    : never;

export type ViewProps = {
  [K in ViewId]: ExtractProps<(typeof VIEW_REGISTRY)[K]>;
};

export type { ViewType, ViewConfigDef } from "./defineView";
