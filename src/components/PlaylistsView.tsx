import {
  ArrowDown,
  ArrowUp,
  ChevronRight,
  Edit3,
  ListMusic,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import type {Playlist, Song} from '../types';

interface PlaylistsViewProps {
  playlists: Playlist[];
  songs: Song[];
  isAdmin: boolean;
  onOpenSongInPlaylist: (playlist: Playlist, index: number) => void;
  onCreatePlaylist: (title: string, description: string) => void;
  onUpdatePlaylist: (playlist: Playlist) => void;
  onDeletePlaylist: (playlistId: string) => void;
}

export const PlaylistsView: React.FC<PlaylistsViewProps> = ({
  playlists,
  songs,
  isAdmin,
  onOpenSongInPlaylist,
  onCreatePlaylist,
  onUpdatePlaylist,
  onDeletePlaylist,
}) => {
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string>(
    playlists[0]?.id ?? '',
  );
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [editingMeta, setEditingMeta] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [songToAddId, setSongToAddId] = useState('');

  const songMap = useMemo(() => {
    const map = new Map<string, Song>();
    songs.forEach((s) => map.set(s.id, s));
    return map;
  }, [songs]);

  const activePlaylist = useMemo(() => {
    return (
      playlists.find((p) => p.id === selectedPlaylistId) || playlists[0] || null
    );
  }, [playlists, selectedPlaylistId]);

  const activeSongs = useMemo(() => {
    if (!activePlaylist) return [];
    return activePlaylist.songIds
      .map((id) => songMap.get(id))
      .filter((s): s is Song => Boolean(s));
  }, [activePlaylist, songMap]);

  const availableSongsToAdd = useMemo(() => {
    if (!activePlaylist) return songs;
    const existing = new Set(activePlaylist.songIds);
    return songs.filter((s) => !existing.has(s.id));
  }, [songs, activePlaylist]);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onCreatePlaylist(newTitle.trim(), newDescription.trim());
    setNewTitle('');
    setNewDescription('');
    setShowCreateForm(false);
  };

  const startEditMeta = () => {
    if (!activePlaylist) return;
    setEditTitle(activePlaylist.title);
    setEditDesc(activePlaylist.description);
    setEditingMeta(true);
  };

  const saveEditMeta = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePlaylist || !editTitle.trim()) return;
    onUpdatePlaylist({
      ...activePlaylist,
      title: editTitle.trim(),
      description: editDesc.trim(),
    });
    setEditingMeta(false);
  };

  const moveSong = (index: number, direction: -1 | 1) => {
    if (!activePlaylist) return;
    const validIds = activePlaylist.songIds.filter((id) => songMap.has(id));
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= validIds.length) return;
    const next = [...validIds];
    const [item] = next.splice(index, 1);
    next.splice(targetIdx, 0, item);
    onUpdatePlaylist({...activePlaylist, songIds: next});
  };

  const removeSong = (index: number) => {
    if (!activePlaylist) return;
    const validIds = activePlaylist.songIds.filter((id) => songMap.has(id));
    validIds.splice(index, 1);
    onUpdatePlaylist({...activePlaylist, songIds: validIds});
  };

  const handleAddSongToPlaylist = () => {
    if (!activePlaylist) return;
    const targetId = songToAddId || availableSongsToAdd[0]?.id;
    if (!targetId) return;
    onUpdatePlaylist({
      ...activePlaylist,
      songIds: [...activePlaylist.songIds, targetId],
    });
    setSongToAddId('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-white">
            Prova ve Konser Playlistleri
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Konser sırasını takip edin, her parçanın referans bağlantısını ve şef notunu açın.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#E30613] hover:bg-[#c80510] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Yeni Playlist Oluştur</span>
          </button>
        )}
      </div>

      {isAdmin && showCreateForm && (
        <form
          onSubmit={handleCreateSubmit}
          className="rounded-2xl bg-[#0D1633] border border-[#F5B82E]/30 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-display font-bold text-white">
              Yeni Playlist Oluştur
            </h2>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Playlist Başlığı *
              </label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Örn: Bahar Konseri 1. Bölüm"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#070D1F] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5B82E]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Kısa Açıklama
              </label>
              <input
                type="text"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Örn: Sahne açılışı ve yüksek tempolu seçki"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#070D1F] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5B82E]"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#F5B82E] hover:bg-[#e5aa22] text-[#070D1F] text-sm font-semibold transition-colors cursor-pointer"
            >
              Playlisti Kaydet
            </button>
          </div>
        </form>
      )}

      {playlists.length === 0 ? (
        <div className="rounded-2xl bg-[#0D1633] border border-white/10 p-10 text-center">
          <ListMusic className="w-8 h-8 text-slate-500 mx-auto mb-3" />
          <p className="text-base font-display font-semibold text-white">
            Henüz oluşturulmuş playlist yok
          </p>
          <p className="mt-1 text-sm text-slate-400">
            Şef girişi yaparak prova ve konser akış listeleri ekleyebilirsiniz.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Playlist Selector List */}
          <div className="lg:col-span-4 space-y-2.5">
            {playlists.map((pl) => {
              const isSelected = activePlaylist?.id === pl.id;
              const validCount = pl.songIds.filter((id) => songMap.has(id)).length;
              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => {
                    setSelectedPlaylistId(pl.id);
                    setEditingMeta(false);
                  }}
                  className={`w-full text-left rounded-2xl p-4 border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#131F42] border-[#F5B82E]/50'
                      : 'bg-[#0D1633] hover:bg-[#111B3A] border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-[#F5B82E] font-mono tabular-nums">
                      {validCount} Parça
                    </span>
                    <ChevronRight
                      className={`w-4 h-4 transition-colors ${
                        isSelected ? 'text-[#F5B82E]' : 'text-slate-500'
                      }`}
                    />
                  </div>
                  <h2 className="mt-1 text-base font-display font-bold text-white">
                    {pl.title}
                  </h2>
                  {pl.description && (
                    <p className="mt-1 text-xs text-slate-400 line-clamp-2">
                      {pl.description}
                    </p>
                  )}
                </button>
              );
            })}
          </div>

          {/* Active Playlist Tracklist */}
          {activePlaylist && (
            <div className="lg:col-span-8 rounded-2xl bg-[#0D1633] border border-white/10 p-5 sm:p-6 space-y-5">
              {editingMeta ? (
                <form onSubmit={saveEditMeta} className="space-y-3 pb-4 border-b border-white/10">
                  <input
                    type="text"
                    required
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#070D1F] border border-white/15 text-sm font-semibold text-white focus:outline-none focus:border-[#F5B82E]"
                  />
                  <input
                    type="text"
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    placeholder="Açıklama..."
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#070D1F] border border-white/15 text-sm text-slate-200 focus:outline-none focus:border-[#F5B82E]"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      className="min-h-[40px] px-4 rounded-lg bg-[#F5B82E] text-[#070D1F] text-xs font-semibold cursor-pointer"
                    >
                      Kaydet
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingMeta(false)}
                      className="min-h-[40px] px-4 rounded-lg bg-white/10 text-white text-xs font-semibold cursor-pointer"
                    >
                      Vazgeç
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-white/10">
                  <div>
                    <p className="text-xs text-[#F5B82E] font-mono tabular-nums">
                      Konser / Prova Akışı · {activeSongs.length} Parça
                    </p>
                    <h2 className="mt-1 text-xl sm:text-2xl font-display font-bold text-white">
                      {activePlaylist.title}
                    </h2>
                    {activePlaylist.description && (
                      <p className="mt-1 text-sm text-slate-300">
                        {activePlaylist.description}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {activeSongs.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onOpenSongInPlaylist(activePlaylist, 0)}
                        className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#E30613] hover:bg-[#c80510] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Play className="w-4 h-4" />
                        <span>Akışı Başlat</span>
                      </button>
                    )}

                    {isAdmin && (
                      <>
                        <button
                          type="button"
                          onClick={startEditMeta}
                          aria-label="Playlist adını düzenle"
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePlaylist(activePlaylist.id)}
                          aria-label="Playlisti sil"
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-[#E30613]/20 text-slate-200 hover:text-[#E30613] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* Conductor Add Song to Playlist Bar */}
              {isAdmin && availableSongsToAdd.length > 0 && (
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <select
                    value={songToAddId || availableSongsToAdd[0]?.id || ''}
                    onChange={(e) => setSongToAddId(e.target.value)}
                    className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#070D1F] border border-white/15 text-sm text-white focus:outline-none focus:border-[#F5B82E]"
                  >
                    {availableSongsToAdd.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title} — {s.artist}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAddSongToPlaylist}
                    className="min-h-[44px] px-4 rounded-xl bg-[#F5B82E] hover:bg-[#e5aa22] text-[#070D1F] text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    + Akışa Ekle
                  </button>
                </div>
              )}

              {/* Ordered Song List */}
              {activeSongs.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-400">
                  Bu playlistte henüz şarkı bulunmuyor.
                </p>
              ) : (
                <ol className="divide-y divide-white/10">
                  {activeSongs.map((song, idx) => (
                    <li
                      key={`${song.id}-${idx}`}
                      className="py-3.5 flex items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenSongInPlaylist(activePlaylist, idx)}
                        className="flex-1 min-w-0 flex items-start gap-3.5 text-left group cursor-pointer"
                      >
                        <span className="mt-0.5 font-mono text-sm font-semibold text-[#F5B82E] tabular-nums shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm sm:text-base font-display font-semibold text-white group-hover:text-[#F5B82E] transition-colors truncate">
                            {song.title}
                          </p>
                          <p className="text-xs text-slate-400 truncate">
                            {song.artist} <span aria-hidden="true">·</span> {song.category}
                          </p>
                          {song.notes && (
                            <p className="mt-1 text-xs text-slate-300 line-clamp-1">
                              {song.notes}
                            </p>
                          )}
                        </div>
                      </button>

                      {isAdmin ? (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => moveSong(idx, -1)}
                            disabled={idx === 0}
                            aria-label="Yukarı taşı"
                            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveSong(idx, 1)}
                            disabled={idx === activeSongs.length - 1}
                            aria-label="Aşağı taşı"
                            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeSong(idx)}
                            aria-label="Playlistten çıkar"
                            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-400 hover:text-[#E30613] hover:bg-[#E30613]/10 cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenSongInPlaylist(activePlaylist, idx)}
                          aria-label={`${song.title} aç`}
                          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
