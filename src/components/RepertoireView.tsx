import {
  Edit3,
  ExternalLink,
  FileText,
  FolderOpen,
  Headphones,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import React, {useMemo, useRef, useState} from 'react';
import {DEFAULT_CATEGORIES} from '../data/seedData';
import type {Playlist, Song} from '../types';
import {PWAInstallButton} from './PWAInstallButton';

interface RepertoireViewProps {
  songs: Song[];
  playlists: Playlist[];
  memberCount: number;
  isAdmin: boolean;
  onSelectSong: (song: Song) => void;
  onAddSong: () => void;
  onEditSong: (song: Song) => void;
  onDeleteSong: (songId: string) => void;
  onImportJsonFile: (file: File) => void;
  onOpenMembersTab: () => void;
  onOpenDrive: () => void;
}

export const RepertoireView: React.FC<RepertoireViewProps> = ({
  songs,
  playlists,
  memberCount,
  isAdmin,
  onSelectSong,
  onAddSong,
  onEditSong,
  onDeleteSong,
  onImportJsonFile,
  onOpenMembersTab,
  onOpenDrive,
}) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Tümü');
  const [heroImgError, setHeroImgError] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const categories = useMemo(() => {
    const unique = new Set<string>(DEFAULT_CATEGORIES);
    songs.forEach((s) => {
      if (s.category.trim()) unique.add(s.category.trim());
    });
    return ['Tümü', ...Array.from(unique)];
  }, [songs]);

  const filteredSongs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return songs.filter((song) => {
      const matchesCat =
        selectedCategory === 'Tümü' || song.category === selectedCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        song.title.toLowerCase().includes(q) ||
        song.artist.toLowerCase().includes(q) ||
        song.notes.toLowerCase().includes(q) ||
        song.category.toLowerCase().includes(q)
      );
    });
  }, [songs, search, selectedCategory]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportJsonFile(file);
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-8">
      {/* Stage Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#121D42] via-[#0B132B] to-[#1A0D18] border border-white/10">
        {!heroImgError && (
          <img
            src="/src/assets/images/hero_pop_choir_stage_1796563893106.jpg"
            alt="TED Mezunlar Popüler Müzik Korosu sahne ışıkları"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgError(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#070D1F] via-[#070D1F]/70 to-[#070D1F]/35"
          aria-hidden="true"
        />

        <div className="relative z-10 p-6 sm:p-8 lg:p-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs sm:text-sm font-medium text-[#F5B82E] tracking-wide">
              TED Mezunlar Popüler Müzik Korosu
            </p>
            <h1 className="text-2xl sm:text-4xl font-display font-bold text-white leading-tight [text-wrap:balance]">
              Sahne Repertuvarı, Notalar ve Prova Akışı
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
              Onaylı koro parçalarına, şefin düzenleme notlarına ve referans kayıtlara tek yerden ulaşın.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={onOpenMembersTab}
              className="inline-flex items-center justify-center min-h-[48px] px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              Koroya Kendini Ekle
            </button>
          </div>
        </div>
      </section>

      {/* Clean 3-column Stage Metrics Strip */}
      <section className="grid grid-cols-3 gap-3 sm:gap-4 border-b border-white/10 pb-6">
        <div className="rounded-xl bg-[#0D1633] border border-white/10 p-4">
          <p className="text-xs text-slate-400">Onaylı Eser</p>
          <p className="mt-1 text-2xl sm:text-3xl font-display font-bold text-white font-mono tabular-nums">
            {songs.length}
          </p>
        </div>
        <div className="rounded-xl bg-[#0D1633] border border-white/10 p-4">
          <p className="text-xs text-slate-400">Konser Akışı</p>
          <p className="mt-1 text-2xl sm:text-3xl font-display font-bold text-[#F5B82E] font-mono tabular-nums">
            {playlists.length}
          </p>
        </div>
        <div className="rounded-xl bg-[#0D1633] border border-white/10 p-4">
          <p className="text-xs text-slate-400">Kayıtlı Üye</p>
          <p className="mt-1 text-2xl sm:text-3xl font-display font-bold text-white font-mono tabular-nums">
            {memberCount}
          </p>
        </div>
      </section>

      {/* Toolbar: Search, Actions & Category Filters */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Şarkı adı, sanatçı veya şef notu ara..."
              className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#0D1633] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5B82E] transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenDrive}
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#0D1633] hover:bg-[#131F42] border border-white/15 text-slate-200 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <FolderOpen className="w-4 h-4 text-[#F5B82E]" />
              <span>Google Drive</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#0D1633] hover:bg-[#131F42] border border-white/15 text-slate-200 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Upload className="w-4 h-4 text-[#F5B82E]" />
              <span>Güncel Listeyi Yükle (JSON)</span>
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={onAddSong}
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#E30613] hover:bg-[#c80510] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Şarkı Ekle</span>
              </button>
            )}
          </div>
        </div>

        {/* Category Segmented Filter Bar */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
          role="tablist"
          aria-label="Kategori filtresi"
        >
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#F5B82E] text-[#070D1F]'
                    : 'bg-[#0D1633] text-slate-300 hover:bg-[#131F42] hover:text-white border border-white/10'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </section>

      {/* Repertoire Grid */}
      {filteredSongs.length === 0 ? (
        <div className="rounded-2xl bg-[#0D1633] border border-white/10 p-10 text-center space-y-2">
          <p className="text-base font-display font-semibold text-white">
            Aramanızla eşleşen şarkı bulunamadı
          </p>
          <p className="text-sm text-slate-400">
            Farklı bir anahtar kelime deneyebilir veya tüm kategorileri seçebilirsiniz.
          </p>
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSongs.map((song, idx) => (
            <article
              key={song.id}
              className="group rounded-2xl bg-[#0D1633] hover:bg-[#121D42] border border-white/10 p-5 flex flex-col justify-between transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectSong(song)}
                    className="text-left flex-1 min-w-0 cursor-pointer"
                  >
                    <p className="text-xs text-slate-400 truncate">
                      <span className="font-mono text-[#F5B82E] tabular-nums mr-1.5">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      {song.category} <span aria-hidden="true">·</span> {song.artist}
                    </p>
                    <h2 className="mt-1.5 text-lg font-display font-bold text-white group-hover:text-[#F5B82E] transition-colors leading-snug">
                      {song.title}
                    </h2>
                  </button>

                  {isAdmin && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEditSong(song)}
                        aria-label={`${song.title} düzenle`}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSong(song.id)}
                        aria-label={`${song.title} sil`}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-[#E30613] hover:bg-[#E30613]/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onSelectSong(song)}
                  className="mt-3 w-full text-left cursor-pointer"
                >
                  <p className="text-sm text-slate-300 leading-relaxed line-clamp-2">
                    {song.notes || 'Düzenleme notu bulunmuyor.'}
                  </p>
                </button>
              </div>

              <div className="mt-4 pt-3.5 border-t border-white/10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 text-xs text-slate-400">
                  {song.externalUrl && (
                    <span className="inline-flex items-center gap-1 text-slate-300">
                      <ExternalLink className="w-3.5 h-3.5 text-[#E30613]" />
                      <span>Bağlantı</span>
                    </span>
                  )}
                  {song.audioFile && (
                    <span className="inline-flex items-center gap-1 text-slate-300">
                      <Headphones className="w-3.5 h-3.5 text-[#F5B82E]" />
                      <span>Ses</span>
                    </span>
                  )}
                  {song.pdfFile && (
                    <span className="inline-flex items-center gap-1 text-slate-300">
                      <FileText className="w-3.5 h-3.5 text-slate-200" />
                      <span>PDF</span>
                    </span>
                  )}
                  {!song.externalUrl && !song.audioFile && !song.pdfFile && (
                    <span>Sadece koro notları</span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onSelectSong(song)}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-xs font-semibold text-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  Detay & Medya
                </button>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
};
