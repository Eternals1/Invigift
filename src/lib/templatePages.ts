import type { TemplateField } from '@/data/templates';

export interface EditorSubsectionGroup {
  id: string;
  title: { id: string; en: string };
  fieldIds: string[];
  slideIndex?: number;
}

export interface EditorPageGroup {
  id: string;
  pageNumber: number;
  title: { id: string; en: string };
  shortTitle: { id: string; en: string };
  subsections: EditorSubsectionGroup[];
}

const SAKURA_PAGES: EditorPageGroup[] = [
  {
    id: 'intro',
    pageNumber: 1,
    title: { id: 'Page 1: Pembuka Kotak Kado', en: 'Page 1: Gift Box Intro' },
    shortTitle: { id: 'Page 1', en: 'Page 1' },
    subsections: [
      {
        id: 'sakura-intro-main',
        title: { id: 'Nama & Pesan Pembuka', en: 'Names & Opening Note' },
        fieldIds: ['recipient_name', 'from_name', 'opening_message'],
      },
    ],
  },
  {
    id: 'menu',
    pageNumber: 2,
    title: { id: 'Page 2: Menu Pilihan Hadiah', en: 'Page 2: Gift Hub Menu' },
    shortTitle: { id: 'Page 2', en: 'Page 2' },
    subsections: [
      {
        id: 'sakura-menu-icons',
        title: { id: 'Ikon 4 Kartu Menu', en: '4 Menu Card Icons' },
        fieldIds: ['menu_icon_1', 'menu_icon_2', 'menu_icon_3', 'menu_icon_4'],
      },
    ],
  },
  {
    id: 'memories',
    pageNumber: 3,
    title: { id: 'Page 3: Kolase Kenangan', en: 'Page 3: Photo Memories' },
    shortTitle: { id: 'Page 3', en: 'Page 3' },
    subsections: [
      {
        id: 'sakura-memories-photos',
        title: { id: '8 Foto Polaroid', en: '8 Polaroid Photos' },
        fieldIds: [
          'memory_photo_1',
          'memory_photo_2',
          'memory_photo_3',
          'memory_photo_4',
          'memory_photo_5',
          'memory_photo_6',
          'memory_photo_7',
          'memory_photo_8',
        ],
      },
      {
        id: 'sakura-memories-caption',
        title: { id: 'Keterangan Kolase', en: 'Collage Caption' },
        fieldIds: ['memories_caption'],
      },
    ],
  },
  {
    id: 'bucket',
    pageNumber: 4,
    title: { id: 'Page 4: Buket Cinta', en: 'Page 4: Love Bouquet' },
    shortTitle: { id: 'Page 4', en: 'Page 4' },
    subsections: [
      {
        id: 'sakura-bucket-center',
        title: { id: 'Foto Buket Tengah', en: 'Center Bouquet Image' },
        fieldIds: ['bucket_flower'],
      },
      {
        id: 'sakura-bucket-msgs',
        title: { id: '8 Balon Ucapan', en: '8 Message Bubbles' },
        fieldIds: [
          'love_msg_1',
          'love_msg_2',
          'love_msg_3',
          'love_msg_4',
          'love_msg_5',
          'love_msg_6',
          'love_msg_7',
          'love_msg_8',
        ],
      },
    ],
  },
  {
    id: 'slides',
    pageNumber: 5,
    title: { id: 'Page 5: Cerita Slide', en: 'Page 5: Story Slides' },
    shortTitle: { id: 'Page 5', en: 'Page 5' },
    subsections: [
      {
        id: 'sakura-slide-1',
        title: { id: 'Slide Cerita 1', en: 'Story Slide 1' },
        fieldIds: ['slide_1_photo', 'slide_1_text'],
        slideIndex: 0,
      },
      {
        id: 'sakura-slide-2',
        title: { id: 'Slide Cerita 2', en: 'Story Slide 2' },
        fieldIds: ['slide_2_photo', 'slide_2_text'],
        slideIndex: 1,
      },
      {
        id: 'sakura-slide-3',
        title: { id: 'Slide Cerita 3', en: 'Story Slide 3' },
        fieldIds: ['slide_3_photo', 'slide_3_text'],
        slideIndex: 2,
      },
    ],
  },
  {
    id: 'song',
    pageNumber: 6,
    title: { id: 'Page 6: Pemutar Lagu', en: 'Page 6: Music Player' },
    shortTitle: { id: 'Page 6', en: 'Page 6' },
    subsections: [
      {
        id: 'sakura-song-media',
        title: { id: 'Judul & File Audio', en: 'Song Title & Audio File' },
        fieldIds: ['song_title', 'song'],
      },
    ],
  },
];

const VELVET_LETTER_PAGES: EditorPageGroup[] = [
  {
    id: 'envelope',
    pageNumber: 1,
    title: { id: 'Page 1: Amplop & Segel Lilin', en: 'Page 1: Velvet Envelope & Seal' },
    shortTitle: { id: 'Page 1', en: 'Page 1' },
    subsections: [
      {
        id: 'vl-env-main',
        title: { id: 'Penerima, Segel & Pesan Kartu', en: 'Recipient, Wax Seal & Card Note' },
        fieldIds: ['recipient_name', 'sender_name', 'seal_initials', 'envelope_tagline'],
      },
      {
        id: 'vl-env-music',
        title: { id: 'Piringan Musik Latar', en: 'Vinyl Background Music' },
        fieldIds: ['song_title', 'song'],
      },
    ],
  },
  {
    id: 'counter',
    pageNumber: 2,
    title: { id: 'Page 2: Bingkai & Waktu Kita', en: 'Page 2: Portrait & Live Clock' },
    shortTitle: { id: 'Page 2', en: 'Page 2' },
    subsections: [
      {
        id: 'vl-counter-photo',
        title: { id: 'Foto Utama & Tanggal Spesial', en: 'Main Portrait & Special Date' },
        fieldIds: ['hero_photo', 'special_date'],
      },
      {
        id: 'vl-counter-copy',
        title: { id: 'Judul & Kalimat Waktu Kita', en: 'Counter Title & Subtitle' },
        fieldIds: ['counter_title', 'counter_subtitle'],
      },
    ],
  },
  {
    id: 'letter',
    pageNumber: 3,
    title: { id: 'Page 3: Surat Cinta', en: 'Page 3: Unfolding Love Letter' },
    shortTitle: { id: 'Page 3', en: 'Page 3' },
    subsections: [
      {
        id: 'vl-letter-body',
        title: { id: 'Sapaan, Isi Surat & Penutup', en: 'Greeting, Paragraphs & Sign-Off' },
        fieldIds: ['letter_greeting', 'letter_p1', 'letter_p2', 'letter_p3', 'letter_closing'],
      },
    ],
  },
  {
    id: 'film',
    pageNumber: 4,
    title: { id: 'Page 4: Rol Film 35mm', en: 'Page 4: 35mm Analog Film Roll' },
    shortTitle: { id: 'Page 4', en: 'Page 4' },
    subsections: [
      {
        id: 'vl-film-heading',
        title: { id: 'Judul Halaman Film', en: 'Film Section Heading' },
        fieldIds: ['film_title'],
      },
      {
        id: 'vl-film-1',
        title: { id: 'Kenangan 1', en: 'Memory 1' },
        fieldIds: ['memory_1', 'memory_1_date', 'memory_1_note'],
        slideIndex: 0,
      },
      {
        id: 'vl-film-2',
        title: { id: 'Kenangan 2', en: 'Memory 2' },
        fieldIds: ['memory_2', 'memory_2_date', 'memory_2_note'],
        slideIndex: 1,
      },
      {
        id: 'vl-film-3',
        title: { id: 'Kenangan 3', en: 'Memory 3' },
        fieldIds: ['memory_3', 'memory_3_date', 'memory_3_note'],
        slideIndex: 2,
      },
      {
        id: 'vl-film-4',
        title: { id: 'Kenangan 4', en: 'Memory 4' },
        fieldIds: ['memory_4', 'memory_4_date', 'memory_4_note'],
        slideIndex: 3,
      },
      {
        id: 'vl-film-5',
        title: { id: 'Kenangan 5', en: 'Memory 5' },
        fieldIds: ['memory_5', 'memory_5_date', 'memory_5_note'],
        slideIndex: 4,
      },
      {
        id: 'vl-film-6',
        title: { id: 'Kenangan 6', en: 'Memory 6' },
        fieldIds: ['memory_6', 'memory_6_date', 'memory_6_note'],
        slideIndex: 5,
      },
    ],
  },
  {
    id: 'openwhen',
    pageNumber: 5,
    title: { id: 'Page 5: Amplop Mini Open When', en: 'Page 5: Mini Open When Envelopes' },
    shortTitle: { id: 'Page 5', en: 'Page 5' },
    subsections: [
      {
        id: 'vl-open-1-2',
        title: { id: 'Judul & Amplop Mini 1-2', en: 'Heading & Mini Envelopes 1-2' },
        fieldIds: ['openwhen_title', 'open_1_label', 'open_1_msg', 'open_2_label', 'open_2_msg'],
      },
      {
        id: 'vl-open-3-4',
        title: { id: 'Amplop Mini 3-4', en: 'Mini Envelopes 3-4' },
        fieldIds: ['open_3_label', 'open_3_msg', 'open_4_label', 'open_4_msg'],
      },
    ],
  },
  {
    id: 'gift',
    pageNumber: 6,
    title: { id: 'Page 6: Kupon & Kartu Gosok', en: 'Page 6: Vouchers & Scratch Card' },
    shortTitle: { id: 'Page 6', en: 'Page 6' },
    subsections: [
      {
        id: 'vl-vouchers',
        title: { id: '3 Kupon Hadiah Sobek', en: '3 Tear-Off Love Vouchers' },
        fieldIds: [
          'gift_page_title',
          'voucher_1_title',
          'voucher_1_desc',
          'voucher_2_title',
          'voucher_2_desc',
          'voucher_3_title',
          'voucher_3_desc',
        ],
      },
      {
        id: 'vl-scratch',
        title: { id: 'Kartu Gosok Kejutan Foil', en: 'Scratch-Off Foil Surprise' },
        fieldIds: ['secret_gift_photo', 'secret_gift_title', 'secret_gift_note'],
      },
    ],
  },
];

const SAGE_LILY_PAGES: EditorPageGroup[] = [
  {
    id: 'hero',
    pageNumber: 1,
    title: { id: 'Section 1: Gerbang Taman & Pembuka', en: 'Section 1: Garden Gate & Hero' },
    shortTitle: { id: 'Sec 1', en: 'Sec 1' },
    subsections: [
      {
        id: 'sl-hero-couple',
        title: { id: 'Nama Panggilan & Foto Utama Arch', en: 'Couple Names & Main Arch Photo' },
        fieldIds: ['hero_title', 'bride_nickname', 'groom_nickname', 'couple_hero_photo'],
      },
      {
        id: 'sl-hero-guest',
        title: { id: 'Sapaan Tamu Undangan', en: 'Guest Greeting Card' },
        fieldIds: ['guest_greeting_label', 'default_guest_name'],
      },
    ],
  },
  {
    id: 'opening',
    pageNumber: 2,
    title: { id: 'Section 2: Musik, Monogram & Kutipan', en: 'Section 2: Music, Monogram & Quote' },
    shortTitle: { id: 'Sec 2', en: 'Sec 2' },
    subsections: [
      {
        id: 'sl-opening-music',
        title: { id: 'Soundtrack Musik Latar', en: 'Background Soundtrack' },
        fieldIds: ['song_title', 'song'],
      },
      {
        id: 'sl-opening-quote',
        title: { id: 'Inisial Monogram & Ayat Pembuka', en: 'Monogram & Opening Verse' },
        fieldIds: ['couple_monogram', 'opening_quote', 'opening_quote_source'],
      },
    ],
  },
  {
    id: 'couple',
    pageNumber: 3,
    title: { id: 'Section 3: Profil Mempelai', en: 'Section 3: Bride & Groom Profiles' },
    shortTitle: { id: 'Sec 3', en: 'Sec 3' },
    subsections: [
      {
        id: 'sl-couple-bride',
        title: { id: 'Data & Foto Mempelai Wanita', en: 'Bride Photo & Details' },
        fieldIds: ['bride_photo', 'bride_full_name', 'bride_parents'],
      },
      {
        id: 'sl-couple-groom',
        title: { id: 'Data & Foto Mempelai Pria', en: 'Groom Photo & Details' },
        fieldIds: ['groom_photo', 'groom_full_name', 'groom_parents'],
      },
    ],
  },
  {
    id: 'savedate',
    pageNumber: 4,
    title: { id: 'Section 4: Kalender & Hitung Mundur', en: 'Section 4: Save The Date & Countdown' },
    shortTitle: { id: 'Sec 4', en: 'Sec 4' },
    subsections: [
      {
        id: 'sl-savedate-main',
        title: { id: 'Tanggal Pernikahan & Foto Mini Kalender', en: 'Wedding Date & Calendar Mini Photo' },
        fieldIds: ['wedding_date', 'calendar_mini_photo'],
      },
    ],
  },
  {
    id: 'venue',
    pageNumber: 5,
    title: { id: 'Section 5: Lokasi & Susunan Acara', en: 'Section 5: Venue & Event Rundown' },
    shortTitle: { id: 'Sec 5', en: 'Sec 5' },
    subsections: [
      {
        id: 'sl-venue-loc',
        title: { id: 'Nama Gedung, Alamat & Google Maps', en: 'Venue Name, Address & Maps URL' },
        fieldIds: ['venue_name', 'venue_address', 'venue_maps_url'],
      },
      {
        id: 'sl-venue-rundown-1',
        title: { id: 'Acara 1 (Akad / Pemberkatan)', en: 'Event 1 (Ceremony)' },
        fieldIds: ['akad_time', 'akad_title', 'akad_desc'],
      },
      {
        id: 'sl-venue-rundown-2',
        title: { id: 'Acara 2 (Resepsi)', en: 'Event 2 (Reception)' },
        fieldIds: ['resepsi_time', 'resepsi_title', 'resepsi_desc'],
      },
      {
        id: 'sl-venue-rundown-3',
        title: { id: 'Acara 3 (Ramah Tamah / Afterparty)', en: 'Event 3 (Garden Soiree)' },
        fieldIds: ['afterparty_time', 'afterparty_title', 'afterparty_desc'],
      },
    ],
  },
  {
    id: 'story',
    pageNumber: 6,
    title: { id: 'Section 6: Kisah Cinta Kami', en: 'Section 6: Our Love Story' },
    shortTitle: { id: 'Sec 6', en: 'Sec 6' },
    subsections: [
      {
        id: 'sl-story-1',
        title: { id: 'Bab Kisah 1', en: 'Story Chapter 1' },
        fieldIds: ['story_1_photo', 'story_1_title', 'story_1_text'],
      },
      {
        id: 'sl-story-2',
        title: { id: 'Bab Kisah 2', en: 'Story Chapter 2' },
        fieldIds: ['story_2_photo', 'story_2_title', 'story_2_text'],
      },
      {
        id: 'sl-story-3',
        title: { id: 'Bab Kisah 3', en: 'Story Chapter 3' },
        fieldIds: ['story_3_photo', 'story_3_title', 'story_3_text'],
      },
    ],
  },
  {
    id: 'dresscode',
    pageNumber: 7,
    title: { id: 'Section 7: Panduan Dresscode', en: 'Section 7: Interactive Dresscode' },
    shortTitle: { id: 'Sec 7', en: 'Sec 7' },
    subsections: [
      {
        id: 'sl-dresscode-copy',
        title: { id: 'Catatan & Label Palet Warna', en: 'Dresscode Note & Palette Label' },
        fieldIds: ['dresscode_note', 'dresscode_colors_label'],
      },
      {
        id: 'sl-dresscode-colors',
        title: { id: 'Pilihan Warna Swatch Dresscode (Kilau Sutra)', en: 'Customizable Dresscode Swatch Colors' },
        fieldIds: [
          'dresscode_color_1',
          'dresscode_color_2',
          'dresscode_color_3',
          'dresscode_color_4',
          'dresscode_color_5',
          'dresscode_color_6',
        ],
      },
    ],
  },
  {
    id: 'gallery',
    pageNumber: 8,
    title: { id: 'Section 8: Galeri Prewedding', en: 'Section 8: Prewedding Scrapbook' },
    shortTitle: { id: 'Sec 8', en: 'Sec 8' },
    subsections: [
      {
        id: 'sl-gallery-photos',
        title: { id: '6 Foto Kolase Prewedding', en: '6 Prewedding Collage Photos' },
        fieldIds: ['gallery_1', 'gallery_2', 'gallery_3', 'gallery_4', 'gallery_5', 'gallery_6'],
      },
    ],
  },
  {
    id: 'rsvp',
    pageNumber: 9,
    title: { id: 'Section 9: Amplop Digital & Penutup', en: 'Section 9: Digital Gift & Closing' },
    shortTitle: { id: 'Sec 9', en: 'Sec 9' },
    subsections: [
      {
        id: 'sl-gift-bank',
        title: { id: 'Rekening Tanda Kasih', en: 'Wedding Gift Bank Details' },
        fieldIds: ['gift_intro', 'bank_name', 'bank_account_number', 'bank_account_holder'],
      },
      {
        id: 'sl-closing-note',
        title: { id: 'Ucapan Terima Kasih Penutup', en: 'Closing Thank-You Note' },
        fieldIds: ['closing_message'],
      },
    ],
  },
];

const MIDNIGHT_LANTERN_PAGES: EditorPageGroup[] = [
  {
    id: 'scene1',
    pageNumber: 1,
    title: { id: 'Scene 1: Pembuka Langit Malam', en: 'Scene 1: Midnight Opening' },
    shortTitle: { id: 'Scene 1', en: 'Scene 1' },
    subsections: [
      {
        id: 'ml-s1-main',
        title: { id: 'Label Bab, Penerima, Judul & Tombol', en: 'Chapter, Names, Headline & CTA' },
        fieldIds: ['chapter_label', 'recipient_name', 'sender_name', 'headline', 'cta_label'],
      },
    ],
  },
  {
    id: 'scene2',
    pageNumber: 2,
    title: { id: 'Scene 2: Lagu Favorit & Disc Player', en: 'Scene 2: Favorite Songs & Disc Player' },
    shortTitle: { id: 'Scene 2', en: 'Scene 2' },
    subsections: [
      {
        id: 'ml-s2-head',
        title: { id: 'Judul & Tombol Lanjut', en: 'Heading & CTA' },
        fieldIds: ['songs_section_title', 'songs_cta_label'],
      },
      {
        id: 'ml-s2-track1',
        title: { id: 'Lagu 1 (YouTube)', en: 'Track 1 (YouTube)' },
        fieldIds: ['song_1_audio', 'song_1_when'],
      },
      {
        id: 'ml-s2-track2',
        title: { id: 'Lagu 2 (YouTube)', en: 'Track 2 (YouTube)' },
        fieldIds: ['song_2_audio', 'song_2_when'],
      },
      {
        id: 'ml-s2-track3',
        title: { id: 'Lagu 3 (YouTube)', en: 'Track 3 (YouTube)' },
        fieldIds: ['song_3_audio', 'song_3_when'],
      },
      {
        id: 'ml-s2-track4',
        title: { id: 'Lagu 4 (YouTube)', en: 'Track 4 (YouTube)' },
        fieldIds: ['song_4_audio', 'song_4_when'],
      },
      {
        id: 'ml-s2-track5',
        title: { id: 'Lagu 5 (YouTube)', en: 'Track 5 (YouTube)' },
        fieldIds: ['song_5_audio', 'song_5_when'],
      },
    ],
  },
  {
    id: 'scene3',
    pageNumber: 3,
    title: { id: 'Scene 3: Peti Terapung & 5 Benda Kenangan', en: 'Scene 3: Floating Keepsake Crate' },
    shortTitle: { id: 'Scene 3', en: 'Scene 3' },
    subsections: [
      {
        id: 'ml-s3-cta',
        title: { id: 'Tombol Lanjut', en: 'CTA Label' },
        fieldIds: ['memories_cta_label'],
      },
      {
        id: 'ml-s3-m1',
        title: { id: 'Benda 1 — Kado Pita (Urutan Tap 1)', en: 'Keepsake 1 — Twine Gift Box (Tap 1)' },
        fieldIds: ['moment_1_photo', 'moment_1_category', 'moment_1_date'],
      },
      {
        id: 'ml-s3-m2',
        title: { id: 'Benda 2 — Kompas Antik (Urutan Tap 2)', en: 'Keepsake 2 — Antique Compass (Tap 2)' },
        fieldIds: ['moment_2_photo', 'moment_2_category', 'moment_2_date'],
      },
      {
        id: 'ml-s3-m3',
        title: { id: 'Benda 3 — Kotak Kayu Ukiran (Urutan Tap 3)', en: 'Keepsake 3 — Carved Jewelry Box (Tap 3)' },
        fieldIds: ['moment_3_photo', 'moment_3_category', 'moment_3_date'],
      },
      {
        id: 'ml-s3-m4',
        title: { id: 'Benda 4 — Botol Surat (Urutan Tap 4)', en: 'Keepsake 4 — Message in a Bottle (Tap 4)' },
        fieldIds: ['moment_4_photo', 'moment_4_category', 'moment_4_date'],
      },
      {
        id: 'ml-s3-m5',
        title: { id: 'Benda 5 — Lentera Lilin (Urutan Tap 5)', en: 'Keepsake 5 — Candle Lantern (Tap 5)' },
        fieldIds: ['moment_5_photo', 'moment_5_category', 'moment_5_date'],
      },
    ],
  },
  {
    id: 'scene4',
    pageNumber: 4,
    title: { id: 'Scene 4: Lentera Pecah & Tumpukan 6 Foto', en: 'Scene 4: Shattering Lantern Photo Stack' },
    shortTitle: { id: 'Scene 4', en: 'Scene 4' },
    subsections: [
      {
        id: 'ml-s4-cta',
        title: { id: 'Tombol Menuju 2027', en: 'Step to 2027 CTA' },
        fieldIds: ['more_cta_label'],
      },
      {
        id: 'ml-s4-g12',
        title: { id: 'Kolase Foto 1 & 2', en: 'Collage Photos 1 & 2' },
        fieldIds: [
          'collage_1_photo',
          'collage_1_date',
          'collage_1_caption',
          'collage_2_photo',
          'collage_2_date',
          'collage_2_caption',
        ],
      },
      {
        id: 'ml-s4-g34',
        title: { id: 'Kolase Foto 3 & 4', en: 'Collage Photos 3 & 4' },
        fieldIds: [
          'collage_3_photo',
          'collage_3_date',
          'collage_3_caption',
          'collage_4_photo',
          'collage_4_date',
          'collage_4_caption',
        ],
      },
      {
        id: 'ml-s4-g56',
        title: { id: 'Kolase Foto 5 & 6', en: 'Collage Photos 5 & 6' },
        fieldIds: [
          'collage_5_photo',
          'collage_5_date',
          'collage_5_caption',
          'collage_6_photo',
          'collage_6_date',
          'collage_6_caption',
        ],
      },
    ],
  },
  {
    id: 'scene5',
    pageNumber: 5,
    title: { id: 'Scene 5: Transisi 2026 → 2027', en: 'Scene 5: 2026 → 2027 Transition' },
    shortTitle: { id: 'Scene 5', en: 'Scene 5' },
    subsections: [
      {
        id: 'ml-s5-main',
        title: { id: 'Pesan Terima Kasih & Angka Tahun', en: 'Gratitude Beat & Years' },
        fieldIds: ['transition_message', 'from_year', 'to_year'],
      },
    ],
  },
  {
    id: 'scene6',
    pageNumber: 6,
    title: { id: 'Scene 6: Harapan & Wish Card', en: 'Scene 6: Wish & Goals' },
    shortTitle: { id: 'Scene 6', en: 'Scene 6' },
    subsections: [
      {
        id: 'ml-s6-hopes',
        title: { id: 'Judul & 3 Kartu Tanzaku Gantung', en: 'Heading & 3 Hanging Hope Cards' },
        fieldIds: [
          'wish_section_title',
          'hope_1_title',
          'hope_1_body',
          'hope_2_title',
          'hope_2_body',
          'hope_3_title',
          'hope_3_body',
        ],
      },
      {
        id: 'ml-s6-card',
        title: { id: 'Surat Wish Card Besar', en: 'Big Wish Card Letter' },
        fieldIds: ['wish_card_title', 'wish_card_body', 'wish_card_signature'],
      },
    ],
  },
];

const GOLDEN_ODYSSEY_PAGES: EditorPageGroup[] = [
  {
    id: 'gate',
    pageNumber: 1,
    title: { id: 'Sampul: Pintu Gatefold & Segel Monogram', en: 'Cover: Gatefold Doors & Monogram Seal' },
    shortTitle: { id: 'Sampul', en: 'Cover' },
    subsections: [
      {
        id: 'go-gate-seal',
        title: { id: 'Inisial Segel Monogram & Tombol Buka', en: 'Embossed Crest Monogram & Open Label' },
        fieldIds: ['couple_monogram', 'gate_cta_label'],
      },
      {
        id: 'go-gate-guest',
        title: { id: 'Sapaan Tamu Kehormatan', en: 'Honored Guest Greeting' },
        fieldIds: ['guest_greeting_label', 'default_guest_name'],
      },
      {
        id: 'go-gate-music',
        title: { id: 'Orkestra & Musik Latar (YouTube)', en: 'Orchestral Soundtrack (YouTube)' },
        fieldIds: ['song_title', 'song'],
      },
    ],
  },
  {
    id: 'hero',
    pageNumber: 2,
    title: { id: 'Act I: Hero Nama Mempelai (Full Layar)', en: 'Act I: Couple Names Hero (Full Viewport)' },
    shortTitle: { id: 'Hero', en: 'Hero' },
    subsections: [
      {
        id: 'go-hero-names',
        title: { id: 'Nama Mempelai & Kalimat Pengantar', en: 'Couple Names & Opening Invitation Line' },
        fieldIds: ['bride_nickname', 'groom_nickname', 'hero_kicker'],
      },
    ],
  },
  {
    id: 'sanctuary',
    pageNumber: 3,
    title: { id: 'Prelude: Potret Utama & Sabda Cinta', en: 'Prelude: Sanctuary Portrait & Verse' },
    shortTitle: { id: 'Prelude', en: 'Prelude' },
    subsections: [
      {
        id: 'go-sanctuary-hero',
        title: { id: 'Potret Utama Relung Emas & Sabda', en: 'Main Sanctuary Portrait & Verse Plaque' },
        fieldIds: ['couple_hero_photo', 'opening_quote', 'opening_quote_source'],
      },
    ],
  },
  {
    id: 'houses',
    pageNumber: 4,
    title: { id: 'Act II: Dua Rumah Bangsawan (Mempelai)', en: 'Act II: The Two Noble Houses' },
    shortTitle: { id: 'Act II', en: 'Act II' },
    subsections: [
      {
        id: 'go-house-bride',
        title: { id: 'Profil & Potret Mempelai Wanita', en: 'Bride Portrait & Lineage' },
        fieldIds: ['sanctuary_subtitle', 'bride_photo', 'bride_title_badge', 'bride_full_name', 'bride_parents'],
      },
      {
        id: 'go-house-groom',
        title: { id: 'Profil & Potret Mempelai Pria', en: 'Groom Portrait & Lineage' },
        fieldIds: ['groom_photo', 'groom_title_badge', 'groom_full_name', 'groom_parents'],
      },
    ],
  },
  {
    id: 'voyage',
    pageNumber: 5,
    title: { id: 'Act III: Peta Pelayaran (The Odyssey of Us)', en: 'Act III: The Odyssey of Us Voyage' },
    shortTitle: { id: 'Act III', en: 'Act III' },
    subsections: [
      {
        id: 'go-voyage-head',
        title: { id: 'Judul Peta & Pelabuhan I', en: 'Map Title & Port I (First Meeting)' },
        fieldIds: ['voyage_heading', 'story_1_port', 'story_1_photo', 'story_1_title', 'story_1_text'],
        slideIndex: 0,
      },
      {
        id: 'go-voyage-p2',
        title: { id: 'Pelabuhan II (Mengarungi Waktu)', en: 'Port II (Crossing the Seas)' },
        fieldIds: ['story_2_port', 'story_2_photo', 'story_2_title', 'story_2_text'],
        slideIndex: 1,
      },
      {
        id: 'go-voyage-p3',
        title: { id: 'Pelabuhan III (Berlabuh di Ithaca)', en: 'Port III (Homecoming in Ithaca)' },
        fieldIds: ['story_3_port', 'story_3_photo', 'story_3_title', 'story_3_text'],
        slideIndex: 2,
      },
    ],
  },
  {
    id: 'astrolabe',
    pageNumber: 6,
    title: { id: 'Act IV: Jam Astrolabe & Prasasti Tanggal', en: 'Act IV: Celestial Astrolabe & Date' },
    shortTitle: { id: 'Act IV', en: 'Act IV' },
    subsections: [
      {
        id: 'go-astrolabe-date',
        title: { id: 'Tanggal Pernikahan & Hitung Mundur', en: 'Wedding Date & Countdown' },
        fieldIds: ['savedate_headline', 'wedding_date', 'calendar_mini_photo'],
      },
    ],
  },
  {
    id: 'symposium',
    pageNumber: 7,
    title: { id: 'Act V: Kuil Acara, Dress Code & Galeri', en: 'Act V: Symposium, Dress Code & Gallery' },
    shortTitle: { id: 'Act V', en: 'Act V' },
    subsections: [
      {
        id: 'go-symp-venue',
        title: { id: 'Lokasi Kuil Perjamuan & Maps', en: 'Grand Venue & Google Maps' },
        fieldIds: ['venue_name', 'venue_address', 'venue_maps_url'],
      },
      {
        id: 'go-symp-events',
        title: { id: '4 Babak Rangkaian Acara (Progress Perisai)', en: '4-Stage Symposium Timeline (Shield Progress)' },
        fieldIds: [
          'akad_time',
          'akad_title',
          'akad_desc',
          'resepsi_time',
          'resepsi_title',
          'resepsi_desc',
          'afterparty_time',
          'afterparty_title',
          'afterparty_desc',
          'event_4_time',
          'event_4_title',
          'event_4_desc',
        ],
      },
      {
        id: 'go-symp-attire',
        title: { id: 'Panduan & Medali Warna Dress Code', en: 'Dress Code Guidance & Shiny Color Medallions' },
        fieldIds: [
          'dresscode_note',
          'dresscode_colors_label',
          'dresscode_color_1',
          'dresscode_color_2',
          'dresscode_color_3',
        ],
      },
      {
        id: 'go-symp-gallery',
        title: { id: '6 Foto Galeri Hall of Muses', en: '6 Hall of Muses Arch Photos' },
        fieldIds: ['gallery_1', 'gallery_2', 'gallery_3', 'gallery_4', 'gallery_5', 'gallery_6'],
      },
    ],
  },
  {
    id: 'treasury',
    pageNumber: 8,
    title: { id: 'Act VI: Peti Emas, RSVP & Penutup', en: 'Act VI: Royal Treasury, RSVP & Closing' },
    shortTitle: { id: 'Act VI', en: 'Act VI' },
    subsections: [
      {
        id: 'go-treasury-ingots',
        title: { id: 'Lempeng Emas Amplop Digital (1 & 2)', en: 'Royal Treasury Digital Gift Ingots' },
        fieldIds: [
          'gift_intro',
          'bank_name',
          'bank_account_number',
          'bank_account_holder',
          'bank_2_name',
          'bank_2_account_number',
          'bank_2_account_holder',
        ],
      },
      {
        id: 'go-treasury-closing',
        title: { id: 'Sabda Terima Kasih Penutup', en: 'Closing Olympian Blessing' },
        fieldIds: ['closing_message'],
      },
    ],
  },
];

const LA_PETITE_FLEURISTE_PAGES: EditorPageGroup[] = [
  {
    id: 'gate',
    pageNumber: 1,
    title: { id: 'Babak 0: Pintu Kaca Berembun Atelier', en: 'Prologue: Frosted Atelier Glass Door' },
    shortTitle: { id: 'Pintu', en: 'Door' },
    subsections: [
      {
        id: 'lpf-gate-identity',
        title: { id: 'Nama Pasangan & Segel Monogram', en: 'Couple Names & Wax Seal Monogram' },
        fieldIds: ['atelier_label', 'recipient_name', 'sender_name', 'seal_initials'],
      },
      {
        id: 'lpf-gate-copy',
        title: { id: 'Judul Pintu & Tombol Masuk', en: 'Door Headline & Enter Button' },
        fieldIds: ['door_headline', 'door_subtitle', 'door_cta'],
      },
    ],
  },
  {
    id: 'entree',
    pageNumber: 2,
    title: { id: 'Scene 1: Meja Sambutan & Mangkuk Air Mawar', en: 'Scene 1: Welcome Table & Rosewater Basin' },
    shortTitle: { id: 'Scene 1', en: 'Scene 1' },
    subsections: [
      {
        id: 'lpf-s1-welcome',
        title: { id: 'Kartu Sambutan Pembuka', en: 'Welcome Card Note' },
        fieldIds: ['welcome_eyebrow', 'welcome_title', 'welcome_quote'],
      },
    ],
  },
  {
    id: 'music',
    pageNumber: 3,
    title: { id: 'Scene 2: Kotak Musik Porselen & 5 Lagu', en: 'Scene 2: Porcelain Music Box (5 Songs)' },
    shortTitle: { id: 'Scene 2', en: 'Scene 2' },
    subsections: [
      {
        id: 'lpf-s2-head',
        title: { id: 'Judul & Pengantar Kotak Musik', en: 'Music Box Heading & Intro' },
        fieldIds: ['music_section_title', 'music_section_subtitle'],
      },
      {
        id: 'lpf-s2-song1',
        title: { id: 'Piringan Bunga 1 (Lagu Utama)', en: 'Floral Disc 1 (Main Track)' },
        fieldIds: ['song_1_audio', 'song_1_when'],
      },
      {
        id: 'lpf-s2-song2',
        title: { id: 'Piringan Bunga 2', en: 'Floral Disc 2' },
        fieldIds: ['song_2_audio', 'song_2_when'],
      },
      {
        id: 'lpf-s2-song3',
        title: { id: 'Piringan Bunga 3', en: 'Floral Disc 3' },
        fieldIds: ['song_3_audio', 'song_3_when'],
      },
      {
        id: 'lpf-s2-song4',
        title: { id: 'Piringan Bunga 4', en: 'Floral Disc 4' },
        fieldIds: ['song_4_audio', 'song_4_when'],
      },
      {
        id: 'lpf-s2-song5',
        title: { id: 'Piringan Bunga 5', en: 'Floral Disc 5' },
        fieldIds: ['song_5_audio', 'song_5_when'],
      },
    ],
  },
  {
    id: 'cabinet',
    pageNumber: 4,
    title: { id: 'Scene 3: Kabinet 5 Laci Apoteker Kenangan', en: 'Scene 3: 5-Drawer Herbarium Cabinet' },
    shortTitle: { id: 'Scene 3', en: 'Scene 3' },
    subsections: [
      {
        id: 'lpf-s3-head',
        title: { id: 'Judul & Petunjuk Kabinet', en: 'Cabinet Heading & Hint' },
        fieldIds: ['cabinet_section_title', 'cabinet_section_subtitle'],
      },
      {
        id: 'lpf-s3-d1',
        title: { id: 'Laci I — Parfum Kristal Mawar', en: 'Drawer I — Crystal Rose Perfume' },
        fieldIds: ['drawer_1_photo', 'drawer_1_title', 'drawer_1_date', 'drawer_1_story'],
      },
      {
        id: 'lpf-s3-d2',
        title: { id: 'Laci II — Liontin Emas Enamel Pink', en: 'Drawer II — Blush Enamel Heart Locket' },
        fieldIds: ['drawer_2_photo', 'drawer_2_title', 'drawer_2_date', 'drawer_2_story'],
      },
      {
        id: 'lpf-s3-d3',
        title: { id: 'Laci III — Jurnal Herbarium Bunga Kering', en: 'Drawer III — Pressed-Flower Journal' },
        fieldIds: ['drawer_3_photo', 'drawer_3_title', 'drawer_3_date', 'drawer_3_story'],
      },
      {
        id: 'lpf-s3-d4',
        title: { id: 'Laci IV — Kamera Film Rose-Gold', en: 'Drawer IV — Rose-Gold Film Camera' },
        fieldIds: ['drawer_4_photo', 'drawer_4_title', 'drawer_4_date', 'drawer_4_story'],
      },
      {
        id: 'lpf-s3-d5',
        title: { id: 'Laci V — Kotak Porselen Makaron Mawar', en: 'Drawer V — Porcelain Rose Macaron Tin' },
        fieldIds: ['drawer_5_photo', 'drawer_5_title', 'drawer_5_date', 'drawer_5_story'],
      },
    ],
  },
  {
    id: 'cloche',
    pageNumber: 5,
    title: { id: 'Scene 4: Kubah Kristal Mekar & 6 Foto', en: 'Scene 4: Blooming Cloche & 6 Photos' },
    shortTitle: { id: 'Scene 4', en: 'Scene 4' },
    subsections: [
      {
        id: 'lpf-s4-head',
        title: { id: 'Judul & Petunjuk Kubah Kristal', en: 'Crystal Cloche Heading & Hint' },
        fieldIds: ['cloche_section_title', 'cloche_section_subtitle'],
      },
      {
        id: 'lpf-s4-p12',
        title: { id: 'Foto Herbarium 1 & 2', en: 'Herbarium Photos 1 & 2' },
        fieldIds: [
          'cloche_1_photo',
          'cloche_1_date',
          'cloche_1_caption',
          'cloche_2_photo',
          'cloche_2_date',
          'cloche_2_caption',
        ],
      },
      {
        id: 'lpf-s4-p34',
        title: { id: 'Foto Herbarium 3 & 4', en: 'Herbarium Photos 3 & 4' },
        fieldIds: [
          'cloche_3_photo',
          'cloche_3_date',
          'cloche_3_caption',
          'cloche_4_photo',
          'cloche_4_date',
          'cloche_4_caption',
        ],
      },
      {
        id: 'lpf-s4-p56',
        title: { id: 'Foto Herbarium 5 & 6', en: 'Herbarium Photos 5 & 6' },
        fieldIds: [
          'cloche_5_photo',
          'cloche_5_date',
          'cloche_5_caption',
          'cloche_6_photo',
          'cloche_6_date',
          'cloche_6_caption',
        ],
      },
    ],
  },
  {
    id: 'clock',
    pageNumber: 6,
    title: { id: 'Scene 5: Jam Tanggal Jadian & Surat Utama', en: 'Scene 5: Anniversary Clock & Love Letter' },
    shortTitle: { id: 'Scene 5', en: 'Scene 5' },
    subsections: [
      {
        id: 'lpf-s5-clock',
        title: { id: 'Tanggal Jadian & Penghitung Waktu', en: 'Anniversary Date & Live Counter' },
        fieldIds: ['clock_section_title', 'anniversary_date', 'counter_heading'],
      },
      {
        id: 'lpf-s5-letter',
        title: { id: 'Surat Cinta Utama di Bawah Jam', en: 'Main Love Letter Below Clock' },
        fieldIds: ['letter_greeting', 'letter_body'],
      },
    ],
  },
  {
    id: 'bouquet',
    pageNumber: 7,
    title: { id: 'Scene 6: Meja Rangkai Buket & 5 Pesan Bunga', en: 'Scene 6: Bouquet Wrapping & 5 Stem Notes' },
    shortTitle: { id: 'Scene 6', en: 'Scene 6' },
    subsections: [
      {
        id: 'lpf-s6-head',
        title: { id: 'Judul Meja Rangkai & Ucapan Valentine', en: 'Wrapping Table & Valentine Greeting' },
        fieldIds: ['bouquet_section_title', 'bouquet_section_subtitle', 'valentine_greeting'],
      },
      {
        id: 'lpf-s6-stems',
        title: { id: '5 Pesan Rahasia pada Tiap Tangkai Buket', en: '5 Secret Love Notes on Bouquet Stems' },
        fieldIds: ['stem_1_note', 'stem_2_note', 'stem_3_note', 'stem_4_note', 'stem_5_note'],
      },
    ],
  },
  {
    id: 'finale',
    pageNumber: 8,
    title: { id: 'Scene 7: 3 Kartu Janji & Voucher Valentine', en: 'Scene 7: 3 Promise Cards & Date Voucher' },
    shortTitle: { id: 'Scene 7', en: 'Scene 7' },
    subsections: [
      {
        id: 'lpf-s7-promises',
        title: { id: '3 Kartu Janji Gantung di Dahan Mawar', en: '3 Hanging Rose-Branch Promise Cards' },
        fieldIds: [
          'finale_section_title',
          'promise_1_title',
          'promise_1_body',
          'promise_2_title',
          'promise_2_body',
          'promise_3_title',
          'promise_3_body',
        ],
      },
      {
        id: 'lpf-s7-voucher',
        title: { id: 'Kartu Voucher Kencan / Kejutan Valentine Berpita', en: 'Ribbon-Sealed Valentine Date / Gift Voucher' },
        fieldIds: [
          'voucher_ribbon_prompt',
          'voucher_eyebrow',
          'voucher_title',
          'voucher_datetime',
          'voucher_location',
          'closing_signature',
        ],
      },
    ],
  },
];

export function getTemplateEditorPages(
  templateId: string,
  fields: TemplateField[]
): EditorPageGroup[] {
  if (templateId === 'sakura-gift') return SAKURA_PAGES;
  if (templateId === 'velvet-letter') return VELVET_LETTER_PAGES;
  if (templateId === 'sage-lily') return SAGE_LILY_PAGES;
  if (templateId === 'midnight-lantern-2627') return MIDNIGHT_LANTERN_PAGES;
  if (templateId === 'golden-odyssey') return GOLDEN_ODYSSEY_PAGES;
  if (templateId === 'la-petite-fleuriste') return LA_PETITE_FLEURISTE_PAGES;

  return [
    {
      id: 'main',
      pageNumber: 1,
      title: { id: 'Page 1: Konten Utama', en: 'Page 1: Main Content' },
      shortTitle: { id: 'Page 1', en: 'Page 1' },
      subsections: [
        {
          id: 'default-main',
          title: { id: 'Semua Kolom', en: 'All Fields' },
          fieldIds: fields.map((f) => f.id),
        },
      ],
    },
  ];
}
