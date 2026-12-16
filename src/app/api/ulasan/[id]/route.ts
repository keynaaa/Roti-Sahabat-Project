import { NextRequest, NextResponse } from 'next/server';
import { UlasanService } from '@/server/services/UlasanService';
import { cekPeran } from '@/server/http/authMiddleware';
import { ambilIpKlien } from '@/server/http/requestMeta';
import { tanganiGalat } from '@/server/http/tanganiGalat';

const ulasanService = new UlasanService();

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const sesi = cekPeran(req, ['Customer', 'Owner']);
    const { id: idStr } = await params;
    const idUlasan = parseInt(idStr, 10);
    const ip = ambilIpKlien(req);

    await ulasanService.hapusUlasan(idUlasan, sesi, ip);

    return NextResponse.json({
      status: 'success',
      pesan: 'Ulasan berhasil dihapus',
    });
  } catch (error) {
    return tanganiGalat(error);
  }
}
