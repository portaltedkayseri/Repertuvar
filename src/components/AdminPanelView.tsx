import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FolderOpen,
  Music2,
  Plus,
  Share2,
  Trash2,
  Upload,
} from 'lucide-react';
import React, {useRef, useState} from 'react';
import {DEFAULT_CATEGORIES} from '../data/seedData';
import type {ChoirMember, SongSuggestion} from '../types';
import {sanitizeExternalUrl} from '../utils/storage';

interface AdminPanelViewProps {
  suggestions: SongSuggestion[];
  members: ChoirMember[];
  songCount: number;
  playlistCount: number;
  onApproveSuggestion: (
    suggestion: SongSuggestion,
    category: string,
    notes: string,
  ) => void;
  onDeleteSuggestion: (suggestionId: string) => void;
  onDeleteMember: (memberId: string) => void;
  onAddNewSong: () => void;
  onExportJson: () => void;
  onImportJsonFile: (file: File) => void;
  onOpenDrive: () => void;
}

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  suggestions,
  members,
  songCount,
  playlistCount,
  onApproveSuggestion,
  onDeleteSuggestion,
  onDeleteMember,
  onAddNewSong,
  onExportJson,
  onImportJsonFile,
  onOpenDrive,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [catById, setCatById] = useState<Record<string, string>>({});
  const [copiedInvite, setCopiedInvite] = useState(false);

  const pendingSuggestions = suggestions.filter((s) => s.status === 'pending');

  const portalUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const inviteText = `🎵 TED Mezunlar Popüler Müzik Korosu portalımız yayında!\n\n1️⃣ Linke tıklayın: ${portalUrl}\n2️⃣ "Uygulamayı İndir" butonuna basıp telefonunuza kurun (WhatsApp içinden açılırsa Chrome/Safari'de açın).\n3️⃣ "Üyeler" sekmesinden ad, soyad, telefon, e-posta ve cinsiyet bilgilerinizi ekleyerek koroya kaydolun.`;
  const whatsappInviteUrl = `https://wa.me/?text=${encodeURIComponent(inviteText)}`;

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteText);
      setCopiedInvite(true);
      setTimeout(() => setCopiedInvite(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportJsonFile(file);
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#F5B82E]">
            Şef Yönetim Paneli
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-display font-bold text-white">
            Repertuvar, Öneri Onayı ve Paylaşım
          </h1>
        </div>

        <button
          type="button"
          onClick={onAddNewSong}
          className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl bg-[#E30613] hover:bg-[#c80510] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Yeni Şarkı Ekle</span>
        </button>
      </div>

      {/* Portal Link & WhatsApp Member Invite Kit */}
      <section className="rounded-2xl bg-[#0D1633] border border-[#F5B82E]/30 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[#F5B82E]">
              Koro Daveti ve Telefon Kurulumu
            </p>
            <h2 className="text-lg font-display font-bold text-white">
              Portal Linkini Üyelere Gönder
            </h2>
            <p className="text-sm text-slate-300 max-w-2xl">
              Yayınladığınız linki ve hazır kurulum mesajını tek tıkla kopyalayıp WhatsApp koro grubuna gönderin. Linke tıklayan üyeler uygulamayı telefonlarına kurup kendilerini koro listesine ekleyebilir.
            </p>
            <p className="text-xs font-mono text-slate-400 break-all pt-1">
              {portalUrl}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleCopyInvite}
              className="inline-flex items-center gap-2 min-h-[46px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              {copiedInvite ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>Davet Mesajı Kopyalandı</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-[#F5B82E]" />
                  <span>Davet Mesajını Kopyala</span>
                </>
              )}
            </button>

            <a
              href={whatsappInviteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#E30613] hover:bg-[#c80510] text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <Share2 className="w-4 h-4" />
              <span>WhatsApp Grubuna Gönder</span>
            </a>
          </div>
        </div>
      </section>

      {/* Export / Import for WhatsApp Sharing */}
      <section className="rounded-2xl bg-[#0D1633] border border-white/10 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-display font-bold text-white">
              WhatsApp Listesi Paylaşımı ve Yedekleme (JSON)
            </h2>
            <p className="text-sm text-slate-300 max-w-2xl">
              Güncel repertuvarı, playlistleri, referans ses/PDF dosyalarını ve üye listesini tek dosyada dışa aktarıp WhatsApp grubunda paylaşabilirsiniz. Üyeler dosyayı tek tıkla yükleyebilir.
            </p>
            <p className="text-xs text-slate-400 font-mono tabular-nums pt-1">
              {songCount} Eser · {playlistCount} Playlist · {members.length} Üye
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenDrive}
              className="inline-flex items-center gap-2 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#131F42] hover:bg-[#192854] border border-[#F5B82E]/40 text-[#F5B82E] text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <FolderOpen className="w-4 h-4" />
              <span>Google Drive Arşiv / Yedek</span>
            </button>

            <button
              type="button"
              onClick={onExportJson}
              className="inline-flex items-center gap-2 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#F5B82E] hover:bg-[#e5aa22] text-[#070D1F] text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Repertuvarı Dışa Aktar (JSON)</span>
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
              className="inline-flex items-center gap-2 min-h-[46px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Upload className="w-4 h-4 text-[#F5B82E]" />
              <span>Güncel Listeyi Yükle (JSON)</span>
            </button>
          </div>
        </div>
      </section>

      {/* Pending Member Suggestions Approval Queue */}
      <section className="rounded-2xl bg-[#0D1633] border border-white/10 p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-display font-bold text-white">
              Gelen Şarkı Tavsiyeleri
            </h2>
            <p className="text-xs text-slate-400">
              Üyelerin önerilerini inceleyin ve tek tıkla ana repertuvara aktarın.
            </p>
          </div>
          <span className="font-mono text-xs text-[#F5B82E] tabular-nums">
            {pendingSuggestions.length} Onay Bekleyen
          </span>
        </div>

        {pendingSuggestions.length === 0 ? (
          <div className="py-8 text-center space-y-2 border-t border-white/10">
            <Music2 className="w-7 h-7 text-slate-500 mx-auto" />
            <p className="text-sm text-slate-400">
              Onay bekleyen şarkı tavsiyesi bulunmuyor.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/10 border-t border-white/10">
            {pendingSuggestions.map((sug) => {
              const safeUrl = sanitizeExternalUrl(sug.externalUrl);
              const selectedCat = catById[sug.id] || DEFAULT_CATEGORIES[0];
              const customNote = notesById[sug.id] ?? '';

              return (
                <div key={sug.id} className="py-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-xs text-slate-400">
                        Öneren: <strong className="text-slate-200">{sug.suggesterName}</strong>{' '}
                        <span aria-hidden="true">·</span> {sug.artist}
                      </p>
                      <h3 className="text-lg font-display font-bold text-white">
                        {sug.title}
                      </h3>
                      <p className="text-sm text-slate-300 leading-relaxed">
                        &ldquo;{sug.reason}&rdquo;
                      </p>
                    </div>

                    {safeUrl && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white shrink-0 self-start"
                      >
                        <span>Dinle</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-4">
                      <select
                        value={selectedCat}
                        onChange={(e) =>
                          setCatById((prev) => ({...prev, [sug.id]: e.target.value}))
                        }
                        aria-label="Kategori seç"
                        className="w-full min-h-[42px] px-3 rounded-xl bg-[#070D1F] border border-white/15 text-xs text-white focus:outline-none focus:border-[#F5B82E]"
                      >
                        {DEFAULT_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-8">
                      <input
                        type="text"
                        value={customNote}
                        onChange={(e) =>
                          setNotesById((prev) => ({...prev, [sug.id]: e.target.value}))
                        }
                        placeholder="İsteğe bağlı koro düzenleme notu ekle (Örn: Ton: La Minör)"
                        className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#070D1F] border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5B82E]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        onApproveSuggestion(
                          sug,
                          selectedCat,
                          customNote.trim() || `Üye önerisi (${sug.suggesterName}): ${sug.reason}`,
                        )
                      }
                      className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      <span>Repertuvara Ekle (Onayla)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteSuggestion(sug.id)}
                      className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-white/10 hover:bg-[#E30613]/20 text-slate-300 hover:text-[#E30613] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Öneriyi Sil</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Registered Members Management Summary */}
      <section className="rounded-2xl bg-[#0D1633] border border-white/10 p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-display font-bold text-white">
              Kayıtlı Koro Üyeleri ({members.length})
            </h2>
            <p className="text-xs text-slate-400">
              Uygulamadan kayıt olan tüm koro üyelerinin iletişim ve cinsiyet bilgileri.
            </p>
          </div>
        </div>

        {members.length === 0 ? (
          <p className="text-sm text-slate-400 py-4">Henüz kayıtlı üye yok.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="py-2.5 pr-3 font-medium">Ad Soyad</th>
                  <th className="py-2.5 pr-3 font-medium">Telefon</th>
                  <th className="py-2.5 pr-3 font-medium">E-posta</th>
                  <th className="py-2.5 pr-3 font-medium">Cinsiyet</th>
                  <th className="py-2.5 text-right font-medium">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {members.map((m) => (
                  <tr key={m.id}>
                    <td className="py-3 pr-3 font-semibold text-white whitespace-nowrap">
                      {m.firstName} {m.lastName}
                    </td>
                    <td className="py-3 pr-3 font-mono text-slate-300 tabular-nums whitespace-nowrap">
                      {m.phone}
                    </td>
                    <td className="py-3 pr-3 text-slate-300">{m.email}</td>
                    <td className="py-3 pr-3 text-slate-300 whitespace-nowrap">
                      {m.gender}
                      {m.voicePart && m.voicePart !== 'Belirsiz' ? ` · ${m.voicePart}` : ''}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteMember(m.id)}
                        aria-label={`${m.firstName} ${m.lastName} sil`}
                        className="inline-flex items-center justify-center min-h-[36px] min-w-[36px] rounded-lg text-slate-400 hover:text-[#E30613] hover:bg-[#E30613]/10 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
