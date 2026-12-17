import React, { useMemo, useRef } from "react";
import styled from "styled-components";

import ProgressBar from "@/components/Controls/ProgressBar";
import { SelectableListOption } from "@/components/SelectableList";
import SelectableListView from "@/components/SelectableListView";
import { SplitScreenPreview } from "@/components/previews";
import { defineView } from "@/components/views/defineView";
import { useAudioPlayer, useViewContext } from "@/hooks";
import { useLocalMusic } from "@/hooks/utils/useLocalMusic";

const ImportProgressOverlay = styled.div`
  position: absolute;
  inset: 0;
  z-index: 20;
  display: flex;
  flex-direction: column;
  background: #ffffff;
  color: #111111;
  text-align: center;
`;

const ImportHeader = styled.div`
  height: 20px;
  padding: 0 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  font-weight: 600;
  color: #111111;
  background: linear-gradient(180deg, #feffff 0%, #b1b6b9 100%);
  border-bottom: 1px solid #7995a3;
  flex-shrink: 0;
`;

const ImportBody = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 16px 20px;
  min-width: 0;
`;

const ImportTitle = styled.div`
  font-size: 13px;
  font-weight: 600;
  color: #111111;
`;

const ImportFileName = styled.div`
  width: 100%;
  font-size: 11px;
  color: #55595e;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const ProgressWrap = styled.div`
  width: 100%;
  height: 16px;
  display: flex;
  align-items: center;
`;

const ImportCount = styled.div`
  font-size: 11px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: #4a4e54;
`;

const LocalImportViewComponent = () => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const playlistFilesInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const {
    localSongs,
    localPlaylists,
    isImporting,
    importProgress,
    importLocalFiles,
    importLocalPlaylistFiles,
    importLocalFolders,
    clearLocalSongs,
  } = useLocalMusic();
  const { nowPlayingItem, reset } = useAudioPlayer();
  const { hideView } = useViewContext();

  const handleFilesSelected = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = event.target.files;
    if (!files?.length) return;
    const imported = await importLocalFiles(files);
    event.target.value = "";
    if (imported.length > 0) {
      hideView("localImport");
    }
  };

  const handlePlaylistFilesSelected = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = event.target.files;
    if (!files?.length) return;
    const created = await importLocalPlaylistFiles(files);
    event.target.value = "";
    if (created) {
      hideView("localImport");
    }
  };

  const handleFolderSelected = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = event.target.files;
    if (!files?.length) return;
    const created = await importLocalFolders(files);
    event.target.value = "";
    if (created.length > 0) {
      hideView("localImport");
    }
  };

  const options: SelectableListOption[] = useMemo(() => {
    const list: SelectableListOption[] = [
      {
        type: "action",
        label: isImporting ? "Importing audio files..." : "Add Audio Files",
        sublabel: "MP3, M4A, WAV, FLAC, OGG",
        onSelect: () => {
          fileInputRef.current?.click();
        },
      },
      {
        type: "action",
        label: "Import Playlist Folder",
        sublabel: "Bulk import folder(s) as playlists",
        onSelect: () => {
          folderInputRef.current?.click();
        },
      },
      {
        type: "action",
        label: "New Playlist from Files",
        sublabel: "Select multiple songs into a playlist",
        onSelect: () => {
          playlistFilesInputRef.current?.click();
        },
      },
    ];

    if (localSongs.length > 0 || localPlaylists.length > 0) {
      list.push({
        type: "popup",
        label: "Clear Local Library",
        sublabel: `${localSongs.length} ${localSongs.length === 1 ? "track" : "tracks"} stored`,
        title: "Clear Local Library?",
        description: `Remove all ${localSongs.length} local ${localSongs.length === 1 ? "track" : "tracks"} and ${localPlaylists.length} ${localPlaylists.length === 1 ? "playlist" : "playlists"}?`,
        defaultSelectedIndex: 0,
        listOptions: [
          {
            type: "action",
            label: "Cancel",
            onSelect: () => {},
          },
          {
            type: "action",
            label: "Clear",
            onSelect: () => {
              if (nowPlayingItem?.isLocal) {
                reset();
              }
              void clearLocalSongs();
            },
          },
        ],
      });
    }

    return list;
  }, [
    clearLocalSongs,
    isImporting,
    localPlaylists.length,
    localSongs.length,
    nowPlayingItem?.isLocal,
    reset,
  ]);

  return (
    <>
      <input
        ref={fileInputRef}
        id="local-audio-files"
        name="local-audio-files"
        type="file"
        accept="audio/*,.mp3,.m4a,.aac,.wav,.flac,.ogg,.opus,.webm"
        multiple
        style={{ display: "none" }}
        onChange={handleFilesSelected}
      />
      <input
        ref={playlistFilesInputRef}
        id="local-playlist-files"
        name="local-playlist-files"
        type="file"
        accept="audio/*,.mp3,.m4a,.aac,.wav,.flac,.ogg,.opus,.webm"
        multiple
        style={{ display: "none" }}
        onChange={handlePlaylistFilesSelected}
      />
      <input
        ref={folderInputRef}
        id="local-playlist-folder"
        name="local-playlist-folder"
        type="file"
        multiple
        {...({
          webkitdirectory: "",
          directory: "",
        } as React.InputHTMLAttributes<HTMLInputElement>)}
        style={{ display: "none" }}
        onChange={handleFolderSelected}
      />
      <SelectableListView viewId="localImport" options={options} />
      {isImporting && importProgress && (
        <ImportProgressOverlay aria-live="polite">
          <ImportHeader>{importProgress.label}</ImportHeader>
          <ImportBody>
            <ImportTitle>
              Importing {importProgress.current} of {importProgress.total}
            </ImportTitle>
            <ImportFileName>{importProgress.fileName}</ImportFileName>
            <ProgressWrap>
              <ProgressBar
                percent={Math.round(
                  (importProgress.current / Math.max(importProgress.total, 1)) *
                    100
                )}
              />
            </ProgressWrap>
            <ImportCount>
              {Math.round(
                (importProgress.current / Math.max(importProgress.total, 1)) * 100
              )}
              %
            </ImportCount>
          </ImportBody>
        </ImportProgressOverlay>
      )}
    </>
  );
};

export const LocalImportView = Object.assign(LocalImportViewComponent, {
  viewConfig: defineView({
    component: LocalImportViewComponent,
    type: "full",
    title: "Import",
    preview: SplitScreenPreview.Music,
  }),
});
