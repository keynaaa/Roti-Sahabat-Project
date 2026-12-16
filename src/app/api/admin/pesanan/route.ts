import { NextRequest, NextResponse } from 'next/server';
import { PesananService } from '@/server/services/PesananService';
import { cekPeran } from '@/server/http/authMiddleware';
import { tanganiGalat } from '@/server/http/tanganiGalat';
import { isPembayaranTunai } from '@/lib/utils';

const pesananService = new PesananService();

export async function GET(req: NextRequest) {
  try {
    cekPeran(req, ['Owner', 'Staff']);
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status') || undefined;

    const list = await pesananService.daftarPesananMasuk(status);

<<<<<<< HEAD
    const hasil = list.map((p) => ({
      idPesanan: p.Id_Pesanan,
      kodePesanan: p.Kode_Pesanan,
      nomorPesanan: p.Kode_Pesanan,
      tanggal: p.Tanggal_Pesanan,
      tanggalPesanan: p.Tanggal_Pesanan,
      pelanggan: p.Pelanggan?.Nama_Pelanggan ?? 'Umum',
      namaPelanggan: p.Pelanggan?.Nama_Pelanggan ?? 'Umum',
      telepon: p.Pelanggan?.No_Telp,
      status: p.Status_Pesanan,
      totalPesanan: Number(
        p.Penjualan[0]?.Status_Penjualan === 'Lunas'
          ? p.Penjualan[0].Subtotal
          : p.Total_Pesanan
      ),
      totalEstimasi: Number(
        p.Penjualan[0]?.Status_Penjualan === 'Lunas'
          ? p.Penjualan[0].Subtotal
          : p.Total_Pesanan
      ),
      biayaPengiriman: Number(p.Biaya_Pengiriman),
      jenisPesanan: p.Alamat || Number(p.Biaya_Pengiriman) > 0 ? 'Kirim' : 'Ambil di toko',
      namaPenerima: p.Nama_Penerima,
      alamat: p.Alamat,
      kota: p.Kota_Pengiriman,
      catatan: p.Catatan_Pesanan,
      items:
        p.Penjualan[0]?.Status_Penjualan === 'Lunas'
          ? p.Penjualan[0].DetailPenjualan.map((d) => ({
              idVarian: d.Id_Varian,
              namaProduk: d.VarianProduk.Produk.Nama_Produk,
              jumlah: d.Jumlah_Item,
              kuantitas: d.Jumlah_Item,
              hargaSatuan: Number(d.Harga_Satuan),
              subtotal:
                Number(d.Jumlah_Item) * Number(d.Harga_Satuan) - Number(d.Diskon_Item || 0),
            }))
          : p.DetailPesanan.map((d) => ({
              idVarian: d.Id_Varian,
              namaProduk: d.VarianProduk.Produk.Nama_Produk,
              jumlah: d.Jumlah_Pesanan,
              kuantitas: d.Jumlah_Pesanan,
              hargaSatuan: Number(d.Harga_Satuan),
              subtotal: Number(d.Jumlah_Pesanan) * Number(d.Harga_Satuan),
            })),
    }));
=======
    const hasil = list.map((p) => {
      const matchPembayaran = p.Catatan_Pesanan?.match(/Pembayaran:\s*([^|]+)/i);
      const metodePembayaran = matchPembayaran?.[1]?.trim() || null;
      return {
        idPesanan: p.Id_Pesanan,
        kodePesanan: p.Kode_Pesanan,
        nomorPesanan: p.Kode_Pesanan,
        tanggal: p.Tanggal_Pesanan,
        tanggalPesanan: p.Tanggal_Pesanan,
        pelanggan: p.Pelanggan?.Nama_Pelanggan ?? 'Umum',
        namaPelanggan: p.Pelanggan?.Nama_Pelanggan ?? 'Umum',
        telepon: p.Pelanggan?.No_Telp,
        status: p.Status_Pesanan,
        totalPesanan: Number(p.Total_Pesanan),
        totalEstimasi: Number(p.Total_Pesanan),
        biayaPengiriman: Number(p.Biaya_Pengiriman),
        jenisPesanan: p.Alamat || Number(p.Biaya_Pengiriman) > 0 ? 'Kirim' : 'Ambil di toko',
        namaPenerima: p.Nama_Penerima,
        alamat: p.Alamat,
        kota: p.Kota_Pengiriman,
        catatan: p.Catatan_Pesanan,
        metodePembayaran,
        buktiPembayaran: isPembayaranTunai(metodePembayaran) ? null : (p.Bukti_Pembayaran ?? null),
        items: p.DetailPesanan.map((d) => ({
          idVarian: d.Id_Varian,
          namaProduk: d.VarianProduk.Produk.Nama_Produk,
          jumlah: d.Jumlah_Pesanan,
          kuantitas: d.Jumlah_Pesanan,
          hargaSatuan: Number(d.Harga_Satuan),
          subtotal: Number(d.Jumlah_Pesanan) * Number(d.Harga_Satuan),
        })),
      };
    });
>>>>>>> fe/migrasi-project-lama

    return NextResponse.json({
      status: 'success',
      data: hasil,
    });
  } catch (error) {
    return tanganiGalat(error);
  }
}
