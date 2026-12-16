import { prisma } from '../db';
import { UlasanRepository, FilterUlasan } from '../repositories/UlasanRepository';
import { PenggunaRepository } from '../repositories/PenggunaRepository';
import { AuditRepository } from '../repositories/AuditRepository';
import { SesiPengguna } from './AuthService';
import {
  OtorisasiError,
  TidakDitemukanError,
  ValidasiError,
} from '../errors/AppError';

export interface UlasanDto {
  idUlasan: number;
  idPengguna: number;
  idProduk: number | null;
  namaProduk: string | null;
  fotoProduk: string | null;
  namaPelanggan: string;
  rating: number;
  komentar: string;
  tanggalDibuat: Date | null;
}

function mapUlasanDto(u: any): UlasanDto {
  return {
    idUlasan: u.Id_Ulasan,
    idPengguna: u.Id_Pengguna,
    idProduk: u.Id_Produk ?? null,
    namaProduk: u.Produk?.Nama_Produk ?? null,
    fotoProduk: u.Produk?.Foto_Produk ?? null,
    namaPelanggan: u.Pengguna?.Nama_Pengguna || u.Nama_Pelanggan,
    rating: Number(u.Rating),
    komentar: u.Komentar,
    tanggalDibuat: u.Tanggal_Dibuat ?? null,
  };
}

export class UlasanService {
  constructor(
    private readonly ulasanRepo: UlasanRepository = new UlasanRepository(),
    private readonly penggunaRepo: PenggunaRepository = new PenggunaRepository(),
    private readonly auditRepo: AuditRepository = new AuditRepository()
  ) {}

  async daftarUlasan(filter: FilterUlasan = {}) {
    const hasil = await this.ulasanRepo.daftar(filter);
    return {
      total: hasil.total,
      halaman: hasil.halaman,
      totalHalaman: hasil.totalHalaman,
      rataRataRating: hasil.rataRataRating,
      items: hasil.items.map(mapUlasanDto),
    };
  }

  async tambahUlasan(
    input: { idProduk?: number | null; rating: number; komentar: string },
    sesi: SesiPengguna,
    ip?: string
  ): Promise<UlasanDto> {
    if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
      throw new ValidasiError('ERR-REV-01', 'Rating ulasan harus antara 1 sampai 5 bintang');
    }

    const komentarClean = (input.komentar || '').trim();
    if (komentarClean.length < 3 || komentarClean.length > 1000) {
      throw new ValidasiError('ERR-REV-02', 'Komentar ulasan harus 3 sampai 1000 karakter');
    }

    const pengguna = await this.penggunaRepo.cariBerdasarkanId(sesi.id);
    if (!pengguna || !pengguna.Status_Aktif) {
      throw new TidakDitemukanError('ERR-USR-01', 'Akun pelanggan tidak ditemukan atau nonaktif');
    }

    let idProdukValid: number | null = null;
    let namaProdukLabel = 'Umum / Toko';

    if (input.idProduk !== undefined && input.idProduk !== null) {
      const produk = await prisma.produk.findUnique({
        where: { Id_Produk: input.idProduk },
        select: { Id_Produk: true, Nama_Produk: true, Status_Produk: true },
      });
      if (!produk || produk.Status_Produk !== 'Aktif') {
        throw new TidakDitemukanError('ERR-PRD-02', 'Produk yang diulas tidak ditemukan');
      }
      idProdukValid = produk.Id_Produk;
      namaProdukLabel = produk.Nama_Produk;
    }

    // Selalu gunakan nama pelanggan sesuai akun login
    const namaPelanggan = pengguna.Nama_Pengguna?.trim() || sesi.nama || sesi.username;

    const dibuat = await this.ulasanRepo.buat({
      idPengguna: pengguna.Id_Pengguna,
      idProduk: idProdukValid,
      namaPelanggan,
      rating: input.rating,
      komentar: komentarClean,
    });

    await this.auditRepo.catat(
      prisma,
      'REVIEW_CREATED',
      pengguna.Id_Pengguna,
      'ULASAN',
      dibuat.Id_Ulasan,
      undefined,
      JSON.stringify({ idProduk: idProdukValid, rating: input.rating, namaPelanggan }),
      `Ulasan baru oleh ${namaPelanggan} untuk ${namaProdukLabel} (${input.rating}/5)`,
      ip
    );

    return mapUlasanDto(dibuat);
  }

  async hapusUlasan(idUlasan: number, sesi: SesiPengguna, ip?: string) {
    if (!Number.isInteger(idUlasan) || idUlasan <= 0) {
      throw new ValidasiError('ERR-REV-03', 'ID ulasan tidak valid');
    }

    const ulasan = await this.ulasanRepo.ambilBerdasarkanId(idUlasan);
    if (!ulasan) {
      throw new TidakDitemukanError('ERR-REV-03', 'Ulasan tidak ditemukan');
    }

    const peranLower = (sesi.peran || '').toLowerCase();
    const isOwner = peranLower.includes('owner') || peranLower.includes('super admin');
    if (ulasan.Id_Pengguna !== sesi.id && !isOwner) {
      throw new OtorisasiError('ERR-ACC-01', 'Anda tidak memiliki izin untuk menghapus ulasan ini');
    }

    await this.ulasanRepo.hapus(idUlasan);

    await this.auditRepo.catat(
      prisma,
      'REVIEW_DELETED',
      sesi.id,
      'ULASAN',
      idUlasan,
      JSON.stringify({ namaPelanggan: ulasan.Nama_Pelanggan, rating: ulasan.Rating }),
      undefined,
      `Ulasan #${idUlasan} dihapus oleh ${sesi.nama}`,
      ip
    );

    return { sukses: true };
  }
}
