import type {ChoirAppData} from '../types';

export const DEFAULT_CATEGORIES = [
  'Türkçe Pop',
  "80'ler Pop",
  'Konser Seçkisi',
  'Yabancı Pop',
  'Nostalji',
];

export const CONDUCTOR_PIN = '1928';

export const INITIAL_CHOIR_DATA: ChoirAppData = {
  songs: [
    {
      id: 'song-1',
      title: 'Gülpembe (Pop Koro Düzenleme)',
      artist: 'Barış Manço',
      category: 'Konser Seçkisi',
      notes: 'Ton: Mi Minör · Giriş sadece Soprano ve Alto akapella, ikinci kıtada Tenor ve Bas bas gitar ritmiyle girer.',
      externalUrl: 'https://www.youtube.com/results?search_query=Baris+Manco+Gulpembe',
      createdAt: '2026-09-15T18:00:00.000Z',
    },
    {
      id: 'song-2',
      title: 'Sen Ağlama',
      artist: 'Sezen Aksu',
      category: 'Türkçe Pop',
      notes: 'Ton: La Minör · Nakaratta 3 sesli armoni. Köprü kısmında dinamikler piano (p) seviyesine çekilecek.',
      externalUrl: 'https://www.youtube.com/results?search_query=Sezen+Aksu+Sen+Aglama',
      createdAt: '2026-09-16T18:00:00.000Z',
    },
    {
      id: 'song-3',
      title: 'Ele Güne Karşı',
      artist: 'MFÖ',
      category: "80'ler Pop",
      notes: 'Ton: Sol Majör · Yüksek tempo (118 BPM). Alkış ritmi ve final modülasyonu şef işaretiyle 1 tam ses yukarı.',
      externalUrl: 'https://www.youtube.com/results?search_query=MFO+Ele+Gune+Karsi',
      createdAt: '2026-09-17T18:00:00.000Z',
    },
    {
      id: 'song-4',
      title: 'Don’t Stop Me Now',
      artist: 'Queen',
      category: 'Yabancı Pop',
      notes: 'Ton: Fa Majör · Açılış rubato solo tenor, ardından tüm koro patlamalı giriş. Finalde çok sesli "ah" vokal perdesi.',
      externalUrl: 'https://www.youtube.com/results?search_query=Queen+Dont+Stop+Me+Now',
      createdAt: '2026-09-18T18:00:00.000Z',
    },
    {
      id: 'song-5',
      title: 'Bir Başkadır Benim Memleketim',
      artist: 'Ayten Alpman',
      category: 'Konser Seçkisi',
      notes: 'Ton: Re Minör · Konser kapanış parçası. Seyirci eşliği öncesi 4 ölçü davul atağı beklenecek.',
      externalUrl: 'https://www.youtube.com/results?search_query=Ayten+Alpman+Memleketim',
      createdAt: '2026-09-19T18:00:00.000Z',
    },
  ],
  playlists: [
    {
      id: 'pl-1',
      title: 'Bahar Konseri 1. Bölüm',
      description: 'Sahne açılışı, 80’ler Türkçe pop seçkisi ve yüksek enerjili final akışı.',
      songIds: ['song-1', 'song-3', 'song-2', 'song-4', 'song-5'],
      createdAt: '2026-09-20T18:00:00.000Z',
    },
    {
      id: 'pl-2',
      title: 'Haftalık Prova Akışı',
      description: 'Ses açma sonrası armoni ve ritim çalışması yapılacak parçalar.',
      songIds: ['song-2', 'song-4', 'song-1'],
      createdAt: '2026-09-21T18:00:00.000Z',
    },
  ],
  suggestions: [
    {
      id: 'sug-1',
      suggesterName: 'Defne Yılmaz',
      title: 'Yalnızlık Senfonisi',
      artist: 'Sertab Erener',
      externalUrl: 'https://www.youtube.com/results?search_query=Sertab+Erener+Yalnizlik+Senfonisi',
      reason: 'Çok sesli koro armonisine çok uygun, özellikle soprano ve alto geçişleri sahnede harika duyulur.',
      status: 'pending',
      createdAt: '2026-09-25T14:20:00.000Z',
    },
  ],
  members: [
    {
      id: 'mem-1',
      firstName: 'Zeynep',
      lastName: 'Kaya',
      phone: '0532 555 01 28',
      email: 'zeynep.kaya@tedmezun.org',
      gender: 'Kadın',
      voicePart: 'Soprano',
      createdAt: '2026-09-10T12:00:00.000Z',
    },
    {
      id: 'mem-2',
      firstName: 'Kerem',
      lastName: 'Demir',
      phone: '0533 555 02 19',
      email: 'kerem.demir@tedmezun.org',
      gender: 'Erkek',
      voicePart: 'Tenor',
      createdAt: '2026-09-11T12:00:00.000Z',
    },
  ],
  updatedAt: '2026-09-25T14:20:00.000Z',
};
