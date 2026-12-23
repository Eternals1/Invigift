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

export function getTemplateEditorPages(
  templateId: string,
  fields: TemplateField[]
): EditorPageGroup[] {
  if (templateId === 'sakura-gift') return SAKURA_PAGES;
  if (templateId === 'velvet-letter') return VELVET_LETTER_PAGES;
  if (templateId === 'sage-lily') return SAGE_LILY_PAGES;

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
