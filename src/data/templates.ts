export type TemplateCategory = 'wedding' | 'greeting' | 'gift';

export const FLAT_TEMPLATE_PRICE = 38000;

export interface TemplateField {
  id: string;
  type: 'text' | 'textarea' | 'date' | 'photo' | 'audio' | 'color';
  label: { id: string; en: string };
  required: boolean;
  maxLength?: number;
  placeholder?: { id: string; en: string };
}

export interface Template {
  id: string;
  name: { id: string; en: string };
  description: { id: string; en: string };
  category: TemplateCategory;
  price: number;
  originalPrice?: number;
  discount?: number;
  previewImage: string;
  colorSchemes: Array<{
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    text: string;
  }>;
  fields: TemplateField[];
  features: Array<{ id: string; en: string }>;
}

export const templates: Template[] = [
  {
    id: 'sakura-gift',
    name: { id: 'Sakura Gift', en: 'Sakura Gift' },
    description: {
      id: 'Template hadiah ulang tahun bertema sakura Jepang dengan animasi kotak kado, kolase foto kenangan, buket pesan, cerita slide, dan pemutar musik persisten.',
      en: 'Japanese sakura birthday template featuring a gift box reveal, photo memory collage, message bouquet, story slides, and persistent background audio.',
    },
    category: 'gift',
    price: FLAT_TEMPLATE_PRICE,
    previewImage: '/images/home/hero_template_1.png',
    colorSchemes: [
      { primary: '#E8547A', secondary: '#F4A0B5', accent: '#FFD6E7', background: '#1A0A0F', text: '#FFE8F0' },
      { primary: '#C77DFF', secondary: '#9B5DE5', accent: '#F7C1FF', background: '#0D0015', text: '#F0E0FF' },
      { primary: '#FF9F1C', secondary: '#FFBF69', accent: '#FFE66D', background: '#1A0F00', text: '#FFF5E0' },
    ],
    fields: [
      { id: 'recipient_name', type: 'text', label: { id: 'Nama Penerima', en: "Recipient's Name" }, required: true, maxLength: 40 },
      { id: 'from_name', type: 'text', label: { id: 'Dari (Nama Pengirim)', en: 'From (Sender Name)' }, required: true, maxLength: 40 },
      { id: 'opening_message', type: 'textarea', label: { id: 'Pesan Pembuka Kotak Kado', en: 'Gift Box Opening Message' }, required: false, maxLength: 120 },
      { id: 'memory_photo_1', type: 'photo', label: { id: 'Foto Kenangan 1', en: 'Memory Photo 1' }, required: false },
      { id: 'memory_photo_2', type: 'photo', label: { id: 'Foto Kenangan 2', en: 'Memory Photo 2' }, required: false },
      { id: 'memory_photo_3', type: 'photo', label: { id: 'Foto Kenangan 3', en: 'Memory Photo 3' }, required: false },
      { id: 'memory_photo_4', type: 'photo', label: { id: 'Foto Kenangan 4', en: 'Memory Photo 4' }, required: false },
      { id: 'memory_photo_5', type: 'photo', label: { id: 'Foto Kenangan 5', en: 'Memory Photo 5' }, required: false },
      { id: 'memory_photo_6', type: 'photo', label: { id: 'Foto Kenangan 6', en: 'Memory Photo 6' }, required: false },
      { id: 'memory_photo_7', type: 'photo', label: { id: 'Foto Kenangan 7', en: 'Memory Photo 7' }, required: false },
      { id: 'memory_photo_8', type: 'photo', label: { id: 'Foto Kenangan 8', en: 'Memory Photo 8' }, required: false },
      { id: 'memories_caption', type: 'textarea', label: { id: 'Keterangan Foto Kenangan', en: 'Memories Caption' }, required: false, maxLength: 200 },
      { id: 'love_msg_1', type: 'text', label: { id: 'Pesan Kasih 1 (Balon Chat)', en: 'Love Message 1 (Chat Bubble)' }, required: false, maxLength: 60 },
      { id: 'love_msg_2', type: 'text', label: { id: 'Pesan Kasih 2 (Balon Chat)', en: 'Love Message 2 (Chat Bubble)' }, required: false, maxLength: 60 },
      { id: 'love_msg_3', type: 'text', label: { id: 'Pesan Kasih 3 (Balon Chat)', en: 'Love Message 3 (Chat Bubble)' }, required: false, maxLength: 60 },
      { id: 'love_msg_4', type: 'text', label: { id: 'Pesan Kasih 4 (Balon Chat)', en: 'Love Message 4 (Chat Bubble)' }, required: false, maxLength: 60 },
      { id: 'love_msg_5', type: 'text', label: { id: 'Pesan Kasih 5 (Balon Chat)', en: 'Love Message 5 (Chat Bubble)' }, required: false, maxLength: 60 },
      { id: 'love_msg_6', type: 'text', label: { id: 'Pesan Kasih 6 (Balon Chat)', en: 'Love Message 6 (Chat Bubble)' }, required: false, maxLength: 60 },
      { id: 'love_msg_7', type: 'text', label: { id: 'Pesan Kasih 7 (Balon Chat)', en: 'Love Message 7 (Chat Bubble)' }, required: false, maxLength: 60 },
      { id: 'love_msg_8', type: 'text', label: { id: 'Pesan Kasih 8 (Balon Chat)', en: 'Love Message 8 (Chat Bubble)' }, required: false, maxLength: 60 },
      { id: 'bucket_flower', type: 'photo', label: { id: 'Bunga Tengah Buket (foto objek)', en: 'Center Bucket Flower (object photo)' }, required: false },
      { id: 'slide_1_photo', type: 'photo', label: { id: 'Foto Slide 1', en: 'Slide 1 Photo' }, required: false },
      { id: 'slide_1_text', type: 'textarea', label: { id: 'Teks Slide 1', en: 'Slide 1 Text' }, required: false, maxLength: 300 },
      { id: 'slide_2_photo', type: 'photo', label: { id: 'Foto Slide 2', en: 'Slide 2 Photo' }, required: false },
      { id: 'slide_2_text', type: 'textarea', label: { id: 'Teks Slide 2', en: 'Slide 2 Text' }, required: false, maxLength: 300 },
      { id: 'slide_3_photo', type: 'photo', label: { id: 'Foto Slide 3', en: 'Slide 3 Photo' }, required: false },
      { id: 'slide_3_text', type: 'textarea', label: { id: 'Teks Slide 3', en: 'Slide 3 Text' }, required: false, maxLength: 300 },
      { id: 'song', type: 'audio', label: { id: 'Lagu Favorit (Audio)', en: 'Favorite Song (Audio)' }, required: false },
      { id: 'song_title', type: 'text', label: { id: 'Judul Lagu', en: 'Song Title' }, required: false, maxLength: 60 },
      { id: 'menu_icon_1', type: 'photo', label: { id: 'Ikon Menu 1 (Kenangan Kita)', en: 'Menu Icon 1 (Our Memories)' }, required: false },
      { id: 'menu_icon_2', type: 'photo', label: { id: 'Ikon Menu 2 (Buket Cinta)', en: 'Menu Icon 2 (Love Bucket)' }, required: false },
      { id: 'menu_icon_3', type: 'photo', label: { id: 'Ikon Menu 3 (Cerita Kita)', en: 'Menu Icon 3 (Our Story)' }, required: false },
      { id: 'menu_icon_4', type: 'photo', label: { id: 'Ikon Menu 4 (Lagu)', en: 'Menu Icon 4 (Song)' }, required: false },
    ],
    features: [
      { id: 'Animasi kotak kado dan tirai kelopak sakura', en: 'Gift box reveal with falling sakura curtain' },
      { id: '4 bagian interaktif dengan menu navigasi', en: '4 interactive chapters with custom menu' },
      { id: 'Kolase 8 foto polaroid kenangan', en: '8-photo overlapping polaroid collage' },
      { id: 'Buket bunga dengan 8 balon ucapan', en: 'Flower bouquet with 8 message bubbles' },
      { id: 'Slideshow 3 bab foto dan cerita', en: '3-chapter photo and story slideshow' },
      { id: 'Pemutar musik latar persisten', en: 'Persistent background music player' },
    ],
  },
  {
    id: 'velvet-letter',
    name: { id: 'Velvet Letter', en: 'Velvet Letter' },
    description: {
      id: 'Surat cinta bergaya meja linen hangat dengan amplop beludru bersegel lilin 3D, penghitung waktu kebersamaan, surat lipat, rol film 35mm, 4 amplop mini Open When, kupon hadiah sobek, dan kartu gosok foil.',
      en: 'Romantic linen-desk love letter featuring a 3D wax-sealed velvet envelope, live togetherness counter, unfolding letter, 35mm film roll, 4 mini Open When envelopes, tear-off vouchers, and scratch-off foil surprise.',
    },
    category: 'gift',
    price: FLAT_TEMPLATE_PRICE,
    previewImage: '/images/velvet-letter/linen-desk-bg.jpg',
    colorSchemes: [
      { primary: '#7F1D3A', secondary: '#C8A26A', accent: '#9B2242', background: '#FAF5EE', text: '#2A1C19' },
    ],
    fields: [
      { id: 'recipient_name', type: 'text', label: { id: 'Nama Penerima', en: "Recipient's Name" }, required: true, maxLength: 40 },
      { id: 'sender_name', type: 'text', label: { id: 'Nama Pengirim', en: 'Sender Name' }, required: true, maxLength: 40 },
      { id: 'seal_initials', type: 'text', label: { id: 'Inisial Segel Lilin (misal: R&N)', en: 'Wax Seal Initials (e.g. R&N)' }, required: false, maxLength: 5 },
      { id: 'envelope_tagline', type: 'textarea', label: { id: 'Kalimat Kartu di Dalam Amplop', en: 'Inner Envelope Card Tagline' }, required: false, maxLength: 120 },
      { id: 'hero_photo', type: 'photo', label: { id: 'Foto Utama Bingkai Emas', en: 'Main Gold Frame Photo' }, required: false },
      { id: 'special_date', type: 'date', label: { id: 'Tanggal Spesial Kebersamaan', en: 'Special Togetherness Date' }, required: false },
      { id: 'counter_title', type: 'text', label: { id: 'Judul Waktu Kebersamaan', en: 'Togetherness Counter Title' }, required: false, maxLength: 60 },
      { id: 'counter_subtitle', type: 'textarea', label: { id: 'Subjudul Waktu Kebersamaan', en: 'Togetherness Counter Subtitle' }, required: false, maxLength: 140 },
      { id: 'letter_greeting', type: 'text', label: { id: 'Sapaan Pembuka Surat', en: 'Letter Greeting' }, required: false, maxLength: 60 },
      { id: 'letter_p1', type: 'textarea', label: { id: 'Paragraf Surat 1', en: 'Letter Paragraph 1' }, required: false, maxLength: 420 },
      { id: 'letter_p2', type: 'textarea', label: { id: 'Paragraf Surat 2', en: 'Letter Paragraph 2' }, required: false, maxLength: 420 },
      { id: 'letter_p3', type: 'textarea', label: { id: 'Paragraf Surat 3', en: 'Letter Paragraph 3' }, required: false, maxLength: 420 },
      { id: 'letter_closing', type: 'text', label: { id: 'Ucapan Penutup Sebelum Tanda Tangan', en: 'Closing Sign-off' }, required: false, maxLength: 50 },
      { id: 'film_title', type: 'text', label: { id: 'Judul Halaman Rol Film', en: 'Film Roll Section Title' }, required: false, maxLength: 60 },
      { id: 'memory_1', type: 'photo', label: { id: 'Foto Kenangan 1', en: 'Memory Photo 1' }, required: false },
      { id: 'memory_1_date', type: 'text', label: { id: 'Judul Kenangan 1', en: 'Memory 1 Title' }, required: false, maxLength: 50 },
      { id: 'memory_1_note', type: 'textarea', label: { id: 'Catatan Kenangan 1', en: 'Memory Note 1' }, required: false, maxLength: 180 },
      { id: 'memory_2', type: 'photo', label: { id: 'Foto Kenangan 2', en: 'Memory Photo 2' }, required: false },
      { id: 'memory_2_date', type: 'text', label: { id: 'Judul Kenangan 2', en: 'Memory 2 Title' }, required: false, maxLength: 50 },
      { id: 'memory_2_note', type: 'textarea', label: { id: 'Catatan Kenangan 2', en: 'Memory Note 2' }, required: false, maxLength: 180 },
      { id: 'memory_3', type: 'photo', label: { id: 'Foto Kenangan 3', en: 'Memory Photo 3' }, required: false },
      { id: 'memory_3_date', type: 'text', label: { id: 'Judul Kenangan 3', en: 'Memory 3 Title' }, required: false, maxLength: 50 },
      { id: 'memory_3_note', type: 'textarea', label: { id: 'Catatan Kenangan 3', en: 'Memory Note 3' }, required: false, maxLength: 180 },
      { id: 'memory_4', type: 'photo', label: { id: 'Foto Kenangan 4', en: 'Memory Photo 4' }, required: false },
      { id: 'memory_4_date', type: 'text', label: { id: 'Judul Kenangan 4', en: 'Memory 4 Title' }, required: false, maxLength: 50 },
      { id: 'memory_4_note', type: 'textarea', label: { id: 'Catatan Kenangan 4', en: 'Memory Note 4' }, required: false, maxLength: 180 },
      { id: 'memory_5', type: 'photo', label: { id: 'Foto Kenangan 5', en: 'Memory Photo 5' }, required: false },
      { id: 'memory_5_date', type: 'text', label: { id: 'Judul Kenangan 5', en: 'Memory 5 Title' }, required: false, maxLength: 50 },
      { id: 'memory_5_note', type: 'textarea', label: { id: 'Catatan Kenangan 5', en: 'Memory Note 5' }, required: false, maxLength: 180 },
      { id: 'memory_6', type: 'photo', label: { id: 'Foto Kenangan 6', en: 'Memory Photo 6' }, required: false },
      { id: 'memory_6_date', type: 'text', label: { id: 'Judul Kenangan 6', en: 'Memory 6 Title' }, required: false, maxLength: 50 },
      { id: 'memory_6_note', type: 'textarea', label: { id: 'Catatan Kenangan 6', en: 'Memory Note 6' }, required: false, maxLength: 180 },
      { id: 'openwhen_title', type: 'text', label: { id: 'Judul Halaman Open When', en: 'Open When Section Title' }, required: false, maxLength: 60 },
      { id: 'open_1_label', type: 'text', label: { id: 'Label Amplop Mini 1', en: 'Mini Envelope 1 Label' }, required: false, maxLength: 45 },
      { id: 'open_1_msg', type: 'textarea', label: { id: 'Isi Pesan Amplop Mini 1', en: 'Mini Envelope 1 Message' }, required: false, maxLength: 280 },
      { id: 'open_2_label', type: 'text', label: { id: 'Label Amplop Mini 2', en: 'Mini Envelope 2 Label' }, required: false, maxLength: 45 },
      { id: 'open_2_msg', type: 'textarea', label: { id: 'Isi Pesan Amplop Mini 2', en: 'Mini Envelope 2 Message' }, required: false, maxLength: 280 },
      { id: 'open_3_label', type: 'text', label: { id: 'Label Amplop Mini 3', en: 'Mini Envelope 3 Label' }, required: false, maxLength: 45 },
      { id: 'open_3_msg', type: 'textarea', label: { id: 'Isi Pesan Amplop Mini 3', en: 'Mini Envelope 3 Message' }, required: false, maxLength: 280 },
      { id: 'open_4_label', type: 'text', label: { id: 'Label Amplop Mini 4', en: 'Mini Envelope 4 Label' }, required: false, maxLength: 45 },
      { id: 'open_4_msg', type: 'textarea', label: { id: 'Isi Pesan Amplop Mini 4', en: 'Mini Envelope 4 Message' }, required: false, maxLength: 280 },
      { id: 'gift_page_title', type: 'text', label: { id: 'Judul Halaman Hadiah', en: 'Gift Section Title' }, required: false, maxLength: 60 },
      { id: 'voucher_1_title', type: 'text', label: { id: 'Judul Kupon Hadiah 1', en: 'Gift Voucher 1 Title' }, required: false, maxLength: 55 },
      { id: 'voucher_1_desc', type: 'textarea', label: { id: 'Detail Kupon Hadiah 1', en: 'Gift Voucher 1 Detail' }, required: false, maxLength: 120 },
      { id: 'voucher_2_title', type: 'text', label: { id: 'Judul Kupon Hadiah 2', en: 'Gift Voucher 2 Title' }, required: false, maxLength: 55 },
      { id: 'voucher_2_desc', type: 'textarea', label: { id: 'Detail Kupon Hadiah 2', en: 'Gift Voucher 2 Detail' }, required: false, maxLength: 120 },
      { id: 'voucher_3_title', type: 'text', label: { id: 'Judul Kupon Hadiah 3', en: 'Gift Voucher 3 Title' }, required: false, maxLength: 55 },
      { id: 'voucher_3_desc', type: 'textarea', label: { id: 'Detail Kupon Hadiah 3', en: 'Gift Voucher 3 Detail' }, required: false, maxLength: 120 },
      { id: 'secret_gift_photo', type: 'photo', label: { id: 'Foto Kejutan di Balik Foil (Opsional)', en: 'Secret Foil Gift Photo (Optional)' }, required: false },
      { id: 'secret_gift_title', type: 'text', label: { id: 'Judul Kejutan Kartu Gosok', en: 'Scratch-Off Gift Title' }, required: false, maxLength: 60 },
      { id: 'secret_gift_note', type: 'textarea', label: { id: 'Isi Kejutan Kartu Gosok', en: 'Scratch-Off Gift Message' }, required: false, maxLength: 220 },
      { id: 'song_title', type: 'text', label: { id: 'Judul Lagu Latar', en: 'Background Song Title' }, required: false, maxLength: 60 },
      { id: 'song', type: 'audio', label: { id: 'File Lagu Latar (Audio)', en: 'Background Song File (Audio)' }, required: false },
    ],
    features: [
      { id: 'Amplop beludru berpita sutra & segel lilin 3D', en: '3D silk-ribbon velvet envelope & wax seal reveal' },
      { id: 'Bingkai emas barok & penghitung detik kebersamaan', en: 'Baroque gold frame & live togetherness clock' },
      { id: 'Surat cinta kertas katun lipat 3D & tanda tangan', en: '3D unfolding cotton love letter & quill signature' },
      { id: 'Rol film analog 35mm dengan 6 foto kenangan', en: '35mm analog film roll with 6 illuminated prints' },
      { id: '4 amplop mini Open When untuk berbagai suasana', en: '4 interactive Open When miniature envelopes' },
      { id: '3 kupon hadiah sobek & kartu gosok foil interaktif', en: '3 tear-off gift vouchers & interactive scratch-off card' },
    ],
  },
  {
    id: 'sage-lily',
    name: { id: 'Sage Lily', en: 'Sage Lily' },
    description: {
      id: 'Undangan pernikahan long-scroll bernuansa taman lily putih dan sage lembut dengan gerbang bunga yang membuka saat digulir, sketsa venue arsitektural, kalender interaktif, simulasi warna busana dresscode pada gantungan, kolase galeri prewedding berlapis, amplop digital, serta konfirmasi kehadiran (RSVP) terintegrasi.',
      en: 'Botanical sage and white lily long-scroll wedding invitation featuring a scroll-parting garden gate, architectural venue sketch, dynamic monthly calendar, interactive dresscode hanger try-on, layered scrapbook gallery, digital gift card, and live RSVP wishes.',
    },
    category: 'wedding',
    price: FLAT_TEMPLATE_PRICE,
    previewImage: '/images/sage-lily/hero-garden-bg.jpg',
    colorSchemes: [
      {
        primary: '#5E7055',
        secondary: '#96A68C',
        accent: '#DFB8BC',
        background: '#FAF7F2',
        text: '#2A3227',
      },
    ],
    fields: [
      { id: 'hero_title', type: 'text', label: { id: 'Tajuk Pembuka Hero', en: 'Hero Kicker Title' }, required: false, maxLength: 50 },
      { id: 'bride_nickname', type: 'text', label: { id: 'Nama Panggilan Mempelai Wanita', en: 'Bride Nickname' }, required: true, maxLength: 24 },
      { id: 'groom_nickname', type: 'text', label: { id: 'Nama Panggilan Mempelai Pria', en: 'Groom Nickname' }, required: true, maxLength: 24 },
      { id: 'couple_hero_photo', type: 'photo', label: { id: 'Foto Utama Pasangan (Bingkai Arch Emas)', en: 'Main Couple Portrait (Gold Arch)' }, required: false },
      { id: 'guest_greeting_label', type: 'text', label: { id: 'Label Sapaan Tamu (misal: Untuk)', en: 'Guest Label (e.g. For)' }, required: false, maxLength: 30 },
      { id: 'default_guest_name', type: 'text', label: { id: 'Nama Tamu Default (misal: Tamu & Rekan)', en: 'Default Guest Name (e.g. Guest & Partner)' }, required: false, maxLength: 60 },
      { id: 'song_title', type: 'text', label: { id: 'Judul Lagu Latar', en: 'Background Song Title' }, required: false, maxLength: 60 },
      { id: 'song', type: 'audio', label: { id: 'File Musik Latar (Audio)', en: 'Background Music File (Audio)' }, required: false },
      { id: 'couple_monogram', type: 'text', label: { id: 'Inisial Monogram (misal: AR)', en: 'Couple Monogram (e.g. AR)' }, required: false, maxLength: 4 },
      { id: 'opening_quote', type: 'textarea', label: { id: 'Kutipan Ayat / Kalimat Pembuka', en: 'Opening Verse or Quote' }, required: false, maxLength: 360 },
      { id: 'opening_quote_source', type: 'text', label: { id: 'Sumber Ayat / Kutipan', en: 'Quote Source' }, required: false, maxLength: 60 },
      { id: 'bride_photo', type: 'photo', label: { id: 'Foto Mempelai Wanita', en: 'Bride Portrait' }, required: false },
      { id: 'bride_full_name', type: 'text', label: { id: 'Nama Lengkap & Gelar Mempelai Wanita', en: 'Bride Full Name & Title' }, required: true, maxLength: 70 },
      { id: 'bride_parents', type: 'textarea', label: { id: 'Nama Orang Tua Mempelai Wanita', en: 'Bride Parents Names' }, required: false, maxLength: 140 },
      { id: 'groom_photo', type: 'photo', label: { id: 'Foto Mempelai Pria', en: 'Groom Portrait' }, required: false },
      { id: 'groom_full_name', type: 'text', label: { id: 'Nama Lengkap & Gelar Mempelai Pria', en: 'Groom Full Name & Title' }, required: true, maxLength: 70 },
      { id: 'groom_parents', type: 'textarea', label: { id: 'Nama Orang Tua Mempelai Pria', en: 'Groom Parents Names' }, required: false, maxLength: 140 },
      { id: 'wedding_date', type: 'date', label: { id: 'Tanggal Pernikahan', en: 'Wedding Date' }, required: true },
      { id: 'calendar_mini_photo', type: 'photo', label: { id: 'Foto Mini pada Lembar Kalender', en: 'Calendar Pad Mini Photo' }, required: false },
      { id: 'venue_name', type: 'text', label: { id: 'Nama Gedung / Lokasi Acara', en: 'Venue Name' }, required: true, maxLength: 70 },
      { id: 'venue_address', type: 'textarea', label: { id: 'Alamat Lengkap Lokasi', en: 'Venue Full Address' }, required: false, maxLength: 180 },
      { id: 'venue_maps_url', type: 'text', label: { id: 'Link Google Maps (Opsional)', en: 'Google Maps Link (Optional)' }, required: false, maxLength: 240 },
      { id: 'akad_time', type: 'text', label: { id: 'Waktu Acara 1 (Akad / Pemberkatan)', en: 'Event 1 Time (Ceremony)' }, required: false, maxLength: 40 },
      { id: 'akad_title', type: 'text', label: { id: 'Nama Acara 1', en: 'Event 1 Title' }, required: false, maxLength: 55 },
      { id: 'akad_desc', type: 'textarea', label: { id: 'Keterangan Acara 1', en: 'Event 1 Description' }, required: false, maxLength: 150 },
      { id: 'resepsi_time', type: 'text', label: { id: 'Waktu Acara 2 (Resepsi)', en: 'Event 2 Time (Reception)' }, required: false, maxLength: 40 },
      { id: 'resepsi_title', type: 'text', label: { id: 'Nama Acara 2', en: 'Event 2 Title' }, required: false, maxLength: 55 },
      { id: 'resepsi_desc', type: 'textarea', label: { id: 'Keterangan Acara 2', en: 'Event 2 Description' }, required: false, maxLength: 150 },
      { id: 'afterparty_time', type: 'text', label: { id: 'Waktu Acara 3 (Ramah Tamah / Soiree)', en: 'Event 3 Time (Afterparty)' }, required: false, maxLength: 40 },
      { id: 'afterparty_title', type: 'text', label: { id: 'Nama Acara 3', en: 'Event 3 Title' }, required: false, maxLength: 55 },
      { id: 'afterparty_desc', type: 'textarea', label: { id: 'Keterangan Acara 3', en: 'Event 3 Description' }, required: false, maxLength: 150 },
      { id: 'story_1_photo', type: 'photo', label: { id: 'Foto Kisah Bab 1', en: 'Love Story 1 Photo' }, required: false },
      { id: 'story_1_title', type: 'text', label: { id: 'Judul Kisah Bab 1', en: 'Love Story 1 Title' }, required: false, maxLength: 65 },
      { id: 'story_1_text', type: 'textarea', label: { id: 'Cerita Kisah Bab 1', en: 'Love Story 1 Narrative' }, required: false, maxLength: 280 },
      { id: 'story_2_photo', type: 'photo', label: { id: 'Foto Kisah Bab 2', en: 'Love Story 2 Photo' }, required: false },
      { id: 'story_2_title', type: 'text', label: { id: 'Judul Kisah Bab 2', en: 'Love Story 2 Title' }, required: false, maxLength: 65 },
      { id: 'story_2_text', type: 'textarea', label: { id: 'Cerita Kisah Bab 2', en: 'Love Story 2 Narrative' }, required: false, maxLength: 280 },
      { id: 'story_3_photo', type: 'photo', label: { id: 'Foto Kisah Bab 3', en: 'Love Story 3 Photo' }, required: false },
      { id: 'story_3_title', type: 'text', label: { id: 'Judul Kisah Bab 3', en: 'Love Story 3 Title' }, required: false, maxLength: 65 },
      { id: 'story_3_text', type: 'textarea', label: { id: 'Cerita Kisah Bab 3', en: 'Love Story 3 Narrative' }, required: false, maxLength: 280 },
      { id: 'dresscode_note', type: 'textarea', label: { id: 'Pesan Panduan Dresscode', en: 'Dresscode Guidance Note' }, required: false, maxLength: 200 },
      { id: 'dresscode_colors_label', type: 'text', label: { id: 'Daftar Nama Warna Dresscode', en: 'Dresscode Palette Label' }, required: false, maxLength: 90 },
      { id: 'gallery_1', type: 'photo', label: { id: 'Foto Prewedding 1 (Bingkai Utama)', en: 'Prewedding Photo 1 (Main Frame)' }, required: false },
      { id: 'gallery_2', type: 'photo', label: { id: 'Foto Prewedding 2 (Polaroid)', en: 'Prewedding Photo 2 (Polaroid)' }, required: false },
      { id: 'gallery_3', type: 'photo', label: { id: 'Foto Prewedding 3 (Polaroid)', en: 'Prewedding Photo 3 (Polaroid)' }, required: false },
      { id: 'gallery_4', type: 'photo', label: { id: 'Foto Prewedding 4 (Polaroid Mini)', en: 'Prewedding Photo 4 (Mini Polaroid)' }, required: false },
      { id: 'gallery_5', type: 'photo', label: { id: 'Foto Prewedding 5 (Polaroid)', en: 'Prewedding Photo 5 (Polaroid)' }, required: false },
      { id: 'gallery_6', type: 'photo', label: { id: 'Foto Prewedding 6 (Polaroid)', en: 'Prewedding Photo 6 (Polaroid)' }, required: false },
      { id: 'gift_intro', type: 'textarea', label: { id: 'Pengantar Amplop Digital', en: 'Digital Gift Intro' }, required: false, maxLength: 190 },
      { id: 'bank_name', type: 'text', label: { id: 'Nama Bank / Dompet Digital', en: 'Bank or Wallet Name' }, required: false, maxLength: 40 },
      { id: 'bank_account_number', type: 'text', label: { id: 'Nomor Rekening', en: 'Account Number' }, required: false, maxLength: 40 },
      { id: 'bank_account_holder', type: 'text', label: { id: 'Atas Nama Rekening', en: 'Account Holder Name' }, required: false, maxLength: 70 },
      { id: 'closing_message', type: 'textarea', label: { id: 'Ucapan Terima Kasih Penutup', en: 'Closing Thank-You Note' }, required: false, maxLength: 240 },
    ],
    features: [
      { id: 'Long-scroll gerbang bunga lily & merpati interaktif tanpa klik pembuka', en: 'Zero-click scroll-parting white lily garden gate & doves' },
      { id: 'Kalender bulanan otomatis dengan tanda hati & hitung mundur live', en: 'Dynamic monthly calendar pad with heart mark & live countdown' },
      { id: 'Sketsa arsitektur venue, tautan Maps, & linimasa 3 rangkaian acara', en: 'Architectural venue illustration, Maps link, & 3-stage event timeline' },
      { id: 'Ilustrasi jas & gaun pada gantungan dengan simulasi warna dresscode', en: 'Hanging suit & gown sketches with interactive dresscode color try-on' },
      { id: 'Kolase scrapbook 6 foto prewedding berlapis cincin, pita & prangko', en: '6-photo layered scrapbook gallery with rings, ribbon & lightbox' },
      { id: 'Amplop digital salin rekening, form RSVP & Tabel Kehadiran di Dasbor', en: '1-click bank gift copy, live RSVP wishes & Dashboard Attendance Table' },
    ],
  },
];

export function getTemplateById(id: string): Template | undefined {
  return templates.find((t) => t.id === id);
}

export function getTemplatesByCategory(category: TemplateCategory): Template[] {
  return templates.filter((t) => t.category === category);
}
