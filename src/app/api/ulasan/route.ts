import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { UlasanService } from '@/server/services/UlasanService';
import { cekPeran } from '@/server/http/authMiddleware';
import { ambilIpKlien } from '@/server/http/requestMeta';
import { tanganiGalat } from '@/server/http/tanganiGalat';

const ulasanService = new UlasanService();

const tambahUlasanSchema = z.object({
  idProduk: z.number().int().positive().nullable().optional(),
  rating: z.number().int().min(1, 'Rating minimal 1 bintang').max(5, 'Rating maksimal 5 bintang'),
  komentar: z
    .string()
    .trim()
    .min(3, 'Ulasan minimal 3 karakter')
    .max(1000, 'Ulasan maksimal 1000 karakter'),
});

export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const idProdukParam = searchParams.get('idProduk');
    const umumParam = searchParams.get('umum');
    const halamanParam = searchParams.get('halaman');
    const limitParam = searchParams.get('limit');

    const idProduk =
      idProdukParam && /^\d+$/.test(idProdukParam) ? parseInt(idProdukParam, 10) : undefined;
    const hanyaUmum = umumParam === 'true' || idProdukParam === 'umum';
    const halaman = halamanParam ? parseInt(halamanParam, 10) || 1 : 1;
    const limit = limitParam ? parseInt(limitParam, 10) || 20 : 20;

    const hasil = await ulasanService.daftarUlasan({
      idProduk,
      hanyaUmum,
      halaman,
      limit,
    });

    return NextResponse.json({
      status: 'success',
      data: hasil,
    });
  } catch (error) {
    return tanganiGalat(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    // Hanya pelanggan yang telah login yang dapat menulis ulasan
    const sesi = cekPeran(req, ['Customer']);
    const rawBody = await req.json();

    const parsed = tambahUlasanSchema.parse({
      idProduk:
        rawBody.idProduk === '' || rawBody.idProduk === undefined || rawBody.idProduk === null
          ? null
          : Number(rawBody.idProduk),
      rating: Number(rawBody.rating),
      komentar: String(rawBody.komentar || ''),
    });

    const ip = ambilIpKlien(req);
    const baru = await ulasanService.tambahUlasan(parsed, sesi, ip);

    return NextResponse.json(
      {
        status: 'success',
        pesan: 'Ulasan berhasil dikirim',
        data: baru,
      },
      { status: 201 }
    );
  } catch (error) {
    return tanganiGalat(error);
  }
}
