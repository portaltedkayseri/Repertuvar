import {WifiOff} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {AdminPanelView} from './components/AdminPanelView';
import {AdminPinModal} from './components/AdminPinModal';
import {BottomNav} from './components/BottomNav';
import {GoogleDriveModal} from './components/GoogleDriveModal';
import {MembersView} from './components/MembersView';
import {PlaylistsView} from './components/PlaylistsView';
import {RepertoireView} from './components/RepertoireView';
import {SongDetailModal} from './components/SongDetailModal';
import {SongFormModal} from './components/SongFormModal';
import {SuggestSongView} from './components/SuggestSongView';
import {TopBar} from './components/TopBar';
import {CONDUCTOR_PIN} from './data/seedData';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import type {
  AppTab,
  ChoirAppData,
  ChoirMember,
  MemberGender,
  Playlist,
  Song,
  SongSuggestion,
  VoicePart,
} from './types';
import {deleteMediaBlob} from './utils/mediaStorage';
import {
  createExportBundle,
  fetchServerSync,
  loadAdminSession,
  loadLocalChoirData,
  loadMyMemberId,
  parseAndImportBundle,
  pushAdminStateToServer,
  pushMemberToServer,
  pushSuggestionToServer,
  saveAdminSession,
  saveLocalChoirData,
  saveMyMemberId,
} from './utils/storage';

export default function App() {
  const [data, setData] = useState<ChoirAppData>(() => loadLocalChoirData());
  const [activeTab, setActiveTab] = useState<AppTab>('repertoire');
  const [isAdmin, setIsAdmin] = useState<boolean>(() => loadAdminSession());
  const [myMemberId, setMyMemberId] = useState<string | null>(() => loadMyMemberId());

  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [playlistPlayState, setPlaylistPlayState] = useState<{
    playlist: Playlist;
    index: number;
  } | null>(null);

  const [songFormOpen, setSongFormOpen] = useState(false);
  const [editingSong, setEditingSong] = useState<Song | null>(null);
  const [driveModalOpen, setDriveModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const isOnline = useOnlineStatus();

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  // Sync with server on load, focus, and interval while keeping localStorage immediately ready
  useEffect(() => {
    let active = true;

    const syncFromServer = async () => {
      const remote = await fetchServerSync();
      if (!active || !remote) return;
      setData((local) => {
        const localTime = Date.parse(local.updatedAt || '0') || 0;
        const remoteTime = Date.parse(remote.updatedAt || '0') || 0;

        if (remoteTime > localTime) {
          // Preserve locally registered member if server hasn't received it yet
          const myLocalMember = myMemberId
            ? local.members.find((m) => m.id === myMemberId)
            : undefined;
          if (
            myLocalMember &&
            !remote.members.some((m) => m.id === myLocalMember.id)
          ) {
            void pushMemberToServer(myLocalMember);
            const merged: ChoirAppData = {
              ...remote,
              members: [myLocalMember, ...remote.members],
            };
            saveLocalChoirData(merged);
            return merged;
          }
          saveLocalChoirData(remote);
          return remote;
        }
        return local;
      });
    };

    void syncFromServer();

    const onVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void syncFromServer();
      }
    };

    window.addEventListener('focus', onVisibilityOrFocus);
    document.addEventListener('visibilitychange', onVisibilityOrFocus);
    const intervalId = window.setInterval(() => {
      if (navigator.onLine && document.visibilityState === 'visible') {
        void syncFromServer();
      }
    }, 30000);

    return () => {
      active = false;
      window.removeEventListener('focus', onVisibilityOrFocus);
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
      window.clearInterval(intervalId);
    };
  }, [myMemberId]);

  const persistAndSync = (next: ChoirAppData, pushAdmin = false) => {
    const withTimestamp: ChoirAppData = {
      ...next,
      updatedAt: new Date().toISOString(),
    };
    setData(withTimestamp);
    saveLocalChoirData(withTimestamp);
    if (pushAdmin && isAdmin) {
      void pushAdminStateToServer(withTimestamp, CONDUCTOR_PIN);
    }
  };

  const pendingSuggestionsCount = useMemo(
    () => data.suggestions.filter((s) => s.status === 'pending').length,
    [data.suggestions],
  );

  const myMember = useMemo(
    () => data.members.find((m) => m.id === myMemberId) || null,
    [data.members, myMemberId],
  );

  // Song handlers (Conductor only)
  const handleSaveSong = (song: Song) => {
    const exists = data.songs.some((s) => s.id === song.id);
    const nextSongs = exists
      ? data.songs.map((s) => (s.id === song.id ? song : s))
      : [song, ...data.songs];
    persistAndSync({...data, songs: nextSongs}, true);
    showToast(exists ? 'Şarkı güncellendi.' : 'Yeni şarkı repertuvara eklendi.');
  };

  const handleDeleteSong = async (songId: string) => {
    const target = data.songs.find((s) => s.id === songId);
    if (target?.audioFile?.id) await deleteMediaBlob(target.audioFile.id);
    if (target?.pdfFile?.id) await deleteMediaBlob(target.pdfFile.id);

    const nextSongs = data.songs.filter((s) => s.id !== songId);
    const nextPlaylists = data.playlists.map((pl) => ({
      ...pl,
      songIds: pl.songIds.filter((id) => id !== songId),
    }));
    persistAndSync({...data, songs: nextSongs, playlists: nextPlaylists}, true);
    showToast('Şarkı repertuvardan silindi.');
  };

  // Playlist handlers (Conductor only)
  const handleCreatePlaylist = (title: string, description: string) => {
    const newPl: Playlist = {
      id: `pl-${Date.now()}`,
      title,
      description,
      songIds: [],
      createdAt: new Date().toISOString(),
    };
    persistAndSync({...data, playlists: [newPl, ...data.playlists]}, true);
    showToast('Yeni playlist oluşturuldu.');
  };

  const handleUpdatePlaylist = (updated: Playlist) => {
    const nextPlaylists = data.playlists.map((p) =>
      p.id === updated.id ? updated : p,
    );
    persistAndSync({...data, playlists: nextPlaylists}, true);
  };

  const handleDeletePlaylist = (playlistId: string) => {
    const nextPlaylists = data.playlists.filter((p) => p.id !== playlistId);
    persistAndSync({...data, playlists: nextPlaylists}, true);
    showToast('Playlist silindi.');
  };

  // Suggestion handlers
  const handleSubmitSuggestion = async (payload: {
    suggesterName: string;
    title: string;
    artist: string;
    externalUrl?: string;
    reason: string;
  }) => {
    const newSuggestion: SongSuggestion = {
      id: `sug-${Date.now()}`,
      suggesterName: payload.suggesterName,
      title: payload.title,
      artist: payload.artist,
      externalUrl: payload.externalUrl,
      reason: payload.reason,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    const nextData: ChoirAppData = {
      ...data,
      suggestions: [newSuggestion, ...data.suggestions],
      updatedAt: new Date().toISOString(),
    };
    setData(nextData);
    saveLocalChoirData(nextData);

    const synced = await pushSuggestionToServer(newSuggestion);
    if (synced) {
      setData(synced);
      saveLocalChoirData(synced);
    }
  };

  const handleApproveSuggestion = (
    sug: SongSuggestion,
    category: string,
    notes: string,
  ) => {
    const newSong: Song = {
      id: `song-${Date.now()}`,
      title: sug.title,
      artist: sug.artist,
      category,
      notes,
      externalUrl: sug.externalUrl,
      createdAt: new Date().toISOString(),
    };
    const nextSuggestions = data.suggestions.map((s) =>
      s.id === sug.id ? {...s, status: 'approved' as const} : s,
    );
    persistAndSync(
      {
        ...data,
        songs: [newSong, ...data.songs],
        suggestions: nextSuggestions,
      },
      true,
    );
    showToast(`"${sug.title}" ana repertuvara eklendi!`);
  };

  const handleDeleteSuggestion = (suggestionId: string) => {
    const nextSuggestions = data.suggestions.filter((s) => s.id !== suggestionId);
    persistAndSync({...data, suggestions: nextSuggestions}, true);
    showToast('Öneri silindi.');
  };

  // Member registration handler (All users)
  const handleRegisterMember = async (payload: {
    firstName: string;
    lastName: string;
    phone: string;
    email: string;
    gender: MemberGender;
    voicePart: VoicePart;
  }) => {
    const memberId = myMemberId || `mem-${Date.now()}`;
    const member: ChoirMember = {
      id: memberId,
      firstName: payload.firstName,
      lastName: payload.lastName,
      phone: payload.phone,
      email: payload.email,
      gender: payload.gender,
      voicePart: payload.voicePart,
      createdAt: new Date().toISOString(),
    };

    saveMyMemberId(memberId);
    setMyMemberId(memberId);

    const existsIdx = data.members.findIndex((m) => m.id === memberId);
    const nextMembers = [...data.members];
    if (existsIdx >= 0) {
      nextMembers[existsIdx] = member;
    } else {
      nextMembers.unshift(member);
    }

    const nextData: ChoirAppData = {
      ...data,
      members: nextMembers,
      updatedAt: new Date().toISOString(),
    };
    setData(nextData);
    saveLocalChoirData(nextData);

    const synced = await pushMemberToServer(member);
    if (synced) {
      setData(synced);
      saveLocalChoirData(synced);
    }
    showToast('Koro üyesi kaydınız kaydedildi.');
  };

  const handleDeleteMember = (memberId: string) => {
    const nextMembers = data.members.filter((m) => m.id !== memberId);
    persistAndSync({...data, members: nextMembers}, true);
    showToast('Üye listeden çıkarıldı.');
  };

  // JSON Export & Import (WhatsApp Sharing & Google Drive)
  const handleExportJson = async () => {
    try {
      const bundle = await createExportBundle(data);
      const jsonStr = JSON.stringify(bundle, null, 2);
      const blob = new Blob([jsonStr], {type: 'application/json'});
      const url = URL.createObjectURL(blob);
      const dateTag = new Date().toISOString().slice(0, 10);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ted-koro-repertuvar-${dateTag}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Repertuvar JSON dosyası indirildi.');
    } catch {
      showToast('Dışa aktarma sırasında bir hata oluştu.');
    }
  };

  const handleImportJsonText = async (text: string) => {
    const imported = await parseAndImportBundle(text);
    setData(imported);
    if (isAdmin) {
      void pushAdminStateToServer(imported, CONDUCTOR_PIN);
    }
    showToast('Güncel repertuvar ve playlistler telefonunuza yüklendi!');
  };

  const handleImportJsonFile = async (file: File) => {
    try {
      const text = await file.text();
      await handleImportJsonText(text);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Dosya okunamadı.';
      showToast(msg);
    }
  };

  // Playlist Stage Follower context
  const playlistSongs = useMemo(() => {
    if (!playlistPlayState) return [];
    const map = new Map(data.songs.map((s) => [s.id, s]));
    return playlistPlayState.playlist.songIds
      .map((id) => map.get(id))
      .filter((s): s is Song => Boolean(s));
  }, [playlistPlayState, data.songs]);

  const activeModalSong = playlistPlayState
    ? playlistSongs[playlistPlayState.index] || null
    : selectedSong;

  const handleAdminLoginSuccess = () => {
    setIsAdmin(true);
    saveAdminSession(true);
    showToast('Şef modu aktif edildi.');
  };

  const handleAdminLogout = () => {
    setIsAdmin(false);
    saveAdminSession(false);
    if (activeTab === 'admin') {
      setActiveTab('repertoire');
    }
    showToast('Üye moduna geçildi.');
  };

  return (
    <div className="min-h-screen bg-[#070D1F] text-[#F8FAFC] flex flex-col">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isAdmin={isAdmin}
        onOpenAdminLogin={() => setPinModalOpen(true)}
        onLogoutAdmin={handleAdminLogout}
        pendingCount={pendingSuggestionsCount}
      />

      {!isOnline && (
        <div className="bg-amber-500/15 border-b border-amber-400/30 px-4 py-2 text-center text-xs text-amber-200 flex items-center justify-center gap-2">
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>Çevrimdışı mod — Cihazınızdaki kayıtlı repertuvar görüntüleniyor.</span>
        </div>
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-12">
        {activeTab === 'repertoire' && (
          <RepertoireView
            songs={data.songs}
            playlists={data.playlists}
            memberCount={data.members.length}
            isAdmin={isAdmin}
            onSelectSong={(song) => {
              setPlaylistPlayState(null);
              setSelectedSong(song);
            }}
            onAddSong={() => {
              setEditingSong(null);
              setSongFormOpen(true);
            }}
            onEditSong={(song) => {
              setEditingSong(song);
              setSongFormOpen(true);
            }}
            onDeleteSong={handleDeleteSong}
            onImportJsonFile={handleImportJsonFile}
            onOpenMembersTab={() => setActiveTab('members')}
            onOpenDrive={() => setDriveModalOpen(true)}
          />
        )}

        {activeTab === 'playlists' && (
          <PlaylistsView
            playlists={data.playlists}
            songs={data.songs}
            isAdmin={isAdmin}
            onOpenSongInPlaylist={(playlist, index) => {
              setSelectedSong(null);
              setPlaylistPlayState({playlist, index});
            }}
            onCreatePlaylist={handleCreatePlaylist}
            onUpdatePlaylist={handleUpdatePlaylist}
            onDeletePlaylist={handleDeletePlaylist}
          />
        )}

        {activeTab === 'suggest' && (
          <SuggestSongView
            suggestions={data.suggestions}
            defaultMemberName={
              myMember ? `${myMember.firstName} ${myMember.lastName}` : ''
            }
            onSubmitSuggestion={handleSubmitSuggestion}
          />
        )}

        {activeTab === 'members' && (
          <MembersView
            members={data.members}
            myMemberId={myMemberId}
            isAdmin={isAdmin}
            onRegisterMember={handleRegisterMember}
            onDeleteMember={handleDeleteMember}
          />
        )}

        {activeTab === 'admin' && isAdmin && (
          <AdminPanelView
            suggestions={data.suggestions}
            members={data.members}
            songCount={data.songs.length}
            playlistCount={data.playlists.length}
            onApproveSuggestion={handleApproveSuggestion}
            onDeleteSuggestion={handleDeleteSuggestion}
            onDeleteMember={handleDeleteMember}
            onAddNewSong={() => {
              setEditingSong(null);
              setSongFormOpen(true);
            }}
            onExportJson={handleExportJson}
            onImportJsonFile={handleImportJsonFile}
            onOpenDrive={() => setDriveModalOpen(true)}
          />
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isAdmin={isAdmin}
        pendingCount={pendingSuggestionsCount}
      />

      <SongDetailModal
        song={activeModalSong}
        onClose={() => {
          setSelectedSong(null);
          setPlaylistPlayState(null);
        }}
        playlistContext={
          playlistPlayState && playlistSongs.length > 0
            ? {
                playlistTitle: playlistPlayState.playlist.title,
                currentIndex: playlistPlayState.index,
                totalCount: playlistSongs.length,
                onPrev:
                  playlistPlayState.index > 0
                    ? () =>
                        setPlaylistPlayState((prev) =>
                          prev ? {...prev, index: prev.index - 1} : null,
                        )
                    : undefined,
                onNext:
                  playlistPlayState.index < playlistSongs.length - 1
                    ? () =>
                        setPlaylistPlayState((prev) =>
                          prev ? {...prev, index: prev.index + 1} : null,
                        )
                    : undefined,
              }
            : undefined
        }
      />

      <SongFormModal
        isOpen={songFormOpen}
        initialSong={editingSong}
        onClose={() => {
          setSongFormOpen(false);
          setEditingSong(null);
        }}
        onSave={handleSaveSong}
      />

      <AdminPinModal
        isOpen={pinModalOpen}
        onClose={() => setPinModalOpen(false)}
        onSuccess={handleAdminLoginSuccess}
      />

      <GoogleDriveModal
        isOpen={driveModalOpen}
        mode="archive"
        isAdmin={isAdmin}
        appData={data}
        onClose={() => setDriveModalOpen(false)}
        onImportJsonText={handleImportJsonText}
        onNotify={showToast}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#131F42] border border-[#F5B82E]/40 text-sm font-medium text-white shadow-xl whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
