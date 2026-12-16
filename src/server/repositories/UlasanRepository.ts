import { prisma } from '../db';
import { Prisma } from '@prisma/client';

export interface FilterUlasan {
  idProduk?: number | null;
  hanyaUmum?: boolean;
  halaman?: number;
  limit?: number;
}

export class UlasanRepository {
  async daftar(filter: FilterUlasan = {}) {
    const halaman = Math.max(1, filter.halaman || 1);
    const limit = Math.min(50, Math.max(1, filter.limit || 20));
    const skip = (halaman - 1) * limit;

    const where: Prisma.UlasanWhereInput = {};
    if (filter.hanyaUmum) {
      where.Id_Produk = null;
    } else if (typeof filter.idProduk === 'number' && filter.idProduk > 0) {
      where.Id_Produk = filter.idProduk;
    }

    const [total, agg, items] = await Promise.all([
      prisma.ulasan.count({ where }),
      prisma.ulasan.aggregate({
        where,
        _avg: { Rating: true },
      }),
      prisma.ulasan.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ Tanggal_Dibuat: 'desc' }, { Id_Ulasan: 'desc' }],
        include: {
          Pengguna: {
            select: {
              Id_Pengguna: true,
              Nama_Pengguna: true,
            },
          },
          Produk: {
            select: {
              Id_Produk: true,
              Nama_Produk: true,
              Foto_Produk: true,
            },
          },
        },
      }),
    ]);

    return {
      total,
      halaman,
      totalHalaman: Math.max(1, Math.ceil(total / limit)),
      rataRataRating: agg._avg.Rating ? Number(Number(agg._avg.Rating).toFixed(1)) : 0,
      items,
    };
  }

  async ambilBerdasarkanId(idUlasan: number) {
    return prisma.ulasan.findUnique({
      where: { Id_Ulasan: idUlasan },
      include: {
        Pengguna: {
          select: {
            Id_Pengguna: true,
            Nama_Pengguna: true,
          },
        },
        Produk: {
          select: {
            Id_Produk: true,
            Nama_Produk: true,
            Foto_Produk: true,
          },
        },
      },
    });
  }

  async buat(data: {
    idPengguna: number;
    idProduk?: number | null;
    namaPelanggan: string;
    rating: number;
    komentar: string;
  }) {
    return prisma.ulasan.create({
      data: {
        Id_Pengguna: data.idPengguna,
        Id_Produk: data.idProduk ?? null,
        Nama_Pelanggan: data.namaPelanggan,
        Rating: data.rating,
        Komentar: data.komentar,
      },
      include: {
        Pengguna: {
          select: {
            Id_Pengguna: true,
            Nama_Pengguna: true,
          },
        },
        Produk: {
          select: {
            Id_Produk: true,
            Nama_Produk: true,
            Foto_Produk: true,
          },
        },
      },
    });
  }

  async hapus(idUlasan: number) {
    return prisma.ulasan.delete({
      where: { Id_Ulasan: idUlasan },
    });
  }
}
