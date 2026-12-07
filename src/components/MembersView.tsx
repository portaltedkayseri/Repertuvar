import {
  Check,
  CheckCircle2,
  Copy,
  Mail,
  Phone,
  Search,
  Share2,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import type {ChoirMember, MemberGender, VoicePart} from '../types';
import {PWAInstallButton} from './PWAInstallButton';

interface MembersViewProps {
  members: ChoirMember[];
  myMemberId: string | null;
  isAdmin: boolean;
  onRegisterMember: (payload: {
    firstName: string;
    lastName: string;
    phone: string;
    email: string;
    gender: MemberGender;
    voicePart: VoicePart;
  }) => Promise<void> | void;
  onDeleteMember: (memberId: string) => void;
}

const VOICE_PARTS: VoicePart[] = ['Soprano', 'Alto', 'Tenor', 'Bas', 'Belirsiz'];

export const MembersView: React.FC<MembersViewProps> = ({
  members,
  myMemberId,
  isAdmin,
  onRegisterMember,
  onDeleteMember,
}) => {
  const existingMe = useMemo(
    () => members.find((m) => m.id === myMemberId) || null,
    [members, myMemberId],
  );

  const [firstName, setFirstName] = useState(existingMe?.firstName || '');
  const [lastName, setLastName] = useState(existingMe?.lastName || '');
  const [phone, setPhone] = useState(existingMe?.phone || '');
  const [email, setEmail] = useState(existingMe?.email || '');
  const [gender, setGender] = useState<MemberGender>(existingMe?.gender || 'Kadın');
  const [voicePart, setVoicePart] = useState<VoicePart>(
    existingMe?.voicePart || 'Belirsiz',
  );
  const [savedNotice, setSavedNotice] = useState(false);
  const [search, setSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState<string>('Tümü');
  const [copiedLink, setCopiedLink] = useState(false);

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (genderFilter !== 'Tümü' && m.gender !== genderFilter) return false;
      if (!q) return true;
      return (
        `${m.firstName} ${m.lastName}`.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q) ||
        (m.voicePart || '').toLowerCase().includes(q)
      );
    });
  }, [members, search, genderFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !phone.trim() || !email.trim()) {
      return;
    }
    await onRegisterMember({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      gender,
      voicePart,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 5000);
  };

  const appUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `TED Mezunlar Popüler Müzik Korosu uygulaması yayında! Linke tıklayıp telefonunuza kurabilir ve koro üyesi kaydınızı ekleyebilirsiniz: ${appUrl}`,
  )}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="space-y-8">
      {/* Install & Share Card */}
      <section className="rounded-2xl bg-[#0D1633] border border-white/10 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#F5B82E]">
            PWA / Android APK Uyumlu Koro Uygulaması
          </p>
          <h1 className="text-xl sm:text-2xl font-display font-bold text-white">
            Uygulamayı İndir ve Koroya Katıl
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl">
            Yayınlanan bağlantıya tıklayan tüm koro üyeleri uygulamayı telefonuna kurabilir ve aşağıdaki formdan kendini koro listesine ekleyebilir.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <PWAInstallButton variant="compact" />
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            {copiedLink ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                <span>Link Kopyalandı</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-slate-300" />
                <span>Linki Kopyala</span>
              </>
            )}
          </button>
          <a
            href={whatsappShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#F5B82E] hover:bg-[#e5aa22] text-[#070D1F] text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <Share2 className="w-4 h-4" />
            <span>WhatsApp&apos;ta Paylaş</span>
          </a>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Member Self-Registration Form */}
        <section className="lg:col-span-5 rounded-2xl bg-[#0D1633] border border-white/10 p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E30613]/15 border border-[#E30613]/30 flex items-center justify-center text-[#E30613]">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-display font-bold text-white">
                {existingMe ? 'Koro Üyesi Bilgilerini Güncelle' : 'Kendini Koroya Ekle'}
              </h2>
              <p className="text-xs text-slate-400">
                Bilgileriniz uygulama içinde koro listesinde görünür.
              </p>
            </div>
          </div>

          {savedNotice && (
            <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/30 p-3.5 flex items-start gap-2.5 text-xs text-emerald-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                Koro üyesi kaydınız başarıyla kaydedildi ve üye listesine eklendi.
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="member-firstname"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  İsim *
                </label>
                <input
                  id="member-firstname"
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Adınız"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#070D1F] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5B82E]"
                />
              </div>

              <div>
                <label
                  htmlFor="member-lastname"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Soyisim *
                </label>
                <input
                  id="member-lastname"
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Soyadınız"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#070D1F] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5B82E]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="member-phone"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Telefon Numarası *
              </label>
              <input
                id="member-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="05XX XXX XX XX"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#070D1F] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5B82E]"
              />
            </div>

            <div>
              <label
                htmlFor="member-email"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                E-posta Adresi *
              </label>
              <input
                id="member-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ornek@mail.com"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#070D1F] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5B82E]"
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-300 mb-1.5">
                Cinsiyet *
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(['Kadın', 'Erkek', 'Belirtmek İstemiyorum'] as MemberGender[]).map(
                  (opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setGender(opt)}
                      className={`min-h-[44px] px-2 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        gender === opt
                          ? 'bg-[#F5B82E] text-[#070D1F] border-[#F5B82E]'
                          : 'bg-[#070D1F] text-slate-300 border-white/15 hover:border-white/30'
                      }`}
                    >
                      {opt === 'Belirtmek İstemiyorum' ? 'Diğer' : opt}
                    </button>
                  ),
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="member-voice"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Ses Grubu (İsteğe Bağlı)
              </label>
              <select
                id="member-voice"
                value={voicePart}
                onChange={(e) => setVoicePart(e.target.value as VoicePart)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#070D1F] border border-white/15 text-sm text-white focus:outline-none focus:border-[#F5B82E]"
              >
                {VOICE_PARTS.map((vp) => (
                  <option key={vp} value={vp}>
                    {vp === 'Belirsiz' ? 'Henüz Belirlenmedi' : vp}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#E30613] hover:bg-[#c80510] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {existingMe ? 'Bilgilerimi Güncelle' : 'Koro Listesine Kaydol'}
            </button>
          </form>
        </section>

        {/* Choir Members Directory (Visible inside App / APK) */}
        <section className="lg:col-span-7 rounded-2xl bg-[#0D1633] border border-white/10 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Users className="w-5 h-5 text-[#F5B82E]" />
              <h2 className="text-lg font-display font-bold text-white">
                Koro Üyeleri
              </h2>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                ({members.length})
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {['Tümü', 'Kadın', 'Erkek'].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGenderFilter(g)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    genderFilter === g
                      ? 'bg-[#F5B82E] text-[#070D1F]'
                      : 'bg-[#070D1F] text-slate-300 border border-white/10 hover:text-white'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Üye adı, telefon, e-posta veya ses grubu ara..."
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-[#070D1F] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5B82E]"
            />
          </div>

          {filteredMembers.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              Kriterlere uyan koro üyesi bulunamadı.
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {filteredMembers.map((member, index) => (
                <div
                  key={member.id}
                  className="py-4 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span className="font-mono text-[#F5B82E] tabular-nums">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span>{member.gender}</span>
                      {member.voicePart && member.voicePart !== 'Belirsiz' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-slate-200 font-medium">
                            {member.voicePart}
                          </span>
                        </>
                      )}
                      {member.id === myMemberId && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#F5B82E] font-semibold">Siz</span>
                        </>
                      )}
                    </div>

                    <h3 className="text-base font-display font-bold text-white truncate">
                      {member.firstName} {member.lastName}
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
                      <a
                        href={`tel:${member.phone.replace(/\s+/g, '')}`}
                        className="inline-flex items-center gap-1.5 hover:text-[#F5B82E] transition-colors font-mono tabular-nums"
                      >
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        <span>{member.phone}</span>
                      </a>
                      <a
                        href={`mailto:${member.email}`}
                        className="inline-flex items-center gap-1.5 hover:text-[#F5B82E] transition-colors truncate"
                      >
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        <span className="truncate">{member.email}</span>
                      </a>
                    </div>
                  </div>

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => onDeleteMember(member.id)}
                      aria-label={`${member.firstName} ${member.lastName} üyeliğini sil`}
                      className="self-start sm:self-center min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-[#E30613] hover:bg-[#E30613]/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
