import { NextRequest, NextResponse } from 'next/server';
import heicConvert from 'heic-convert';

export const runtime = 'nodejs';
export const maxDuration = 30;

const MAX_BYTES = 4.5 * 1024 * 1024;

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get('content-type') || '';
    let inputBuffer: Buffer | null = null;

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file');
      if (!file || !(file instanceof Blob)) {
        return NextResponse.json(
          { error: 'File gambar HEIC/HEIF tidak ditemukan.' },
          { status: 400 }
        );
      }
      if (file.size > MAX_BYTES) {
        return NextResponse.json(
          { error: 'Ukuran file melebihi batas konversi server (4.5MB).' },
          { status: 413 }
        );
      }
      inputBuffer = Buffer.from(await file.arrayBuffer());
    } else {
      const raw = await req.arrayBuffer();
      if (!raw || raw.byteLength === 0) {
        return NextResponse.json(
          { error: 'Payload gambar kosong.' },
          { status: 400 }
        );
      }
      if (raw.byteLength > MAX_BYTES) {
        return NextResponse.json(
          { error: 'Ukuran file melebihi batas konversi server (4.5MB).' },
          { status: 413 }
        );
      }
      inputBuffer = Buffer.from(raw);
    }

    const jpegOut = await heicConvert({
      buffer: inputBuffer,
      format: 'JPEG',
      quality: 0.9,
    });

    return new NextResponse(new Uint8Array(jpegOut), {
      status: 200,
      headers: {
        'Content-Type': 'image/jpeg',
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    console.error('[API /media/convert] HEIC conversion failed:', err);
    return NextResponse.json(
      { error: 'Gagal mengonversi gambar HEIC menjadi JPG.' },
      { status: 422 }
    );
  }
}
