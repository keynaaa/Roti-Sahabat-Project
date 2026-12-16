'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import {
  Star,
  MessageSquarePlus,
  Trash2,
  UserCheck,
  LogIn,
  CheckCircle2,
  Store,
} from 'lucide-react';
import { fetcher, apiRequest } from '@/lib/api';
import { formatTanggal } from '@/lib/utils';
import { ProdukItem, UlasanListResponse, UlasanItem } from '@/types';
import { useAuthStore } from '@/store/useAuthStore';
import { Button } from '@/components/ui/Button';
import { StickyErrorBanner } from '@/components/ui/StickyErrorBanner';

interface UlasanSectionProps {
  idProduk?: number;
  namaProduk?: string;
  showProductSelector?: boolean;
  showFilter?: boolean;
  redirectPath?: string;
}

const LABEL_RATING: Record<number, string> = {
  1: 'Kurang Memuaskan',
  2: 'Cukup',
  3: 'Lumayan Enak',
  4: 'Enak',
  5: 'Sangat Enak & Direkomendasikan!',
};

function BintangRating({
  nilai,
  ukuran = 'sm',
}: {
  nilai: number;
  ukuran?: 'sm' | 'md';
}) {
  const sizeClass = ukuran === 'md' ? 'w-5 h-5' : 'w-4 h-4';
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`Rating ${nilai} dari 5`}>
      {[1, 2, 3, 4, 5].map((bintang) => (
        <Star
          key={bintang}
          className={`${sizeClass} ${
            bintang <= Math.round(nilai)
              ? 'fill-amber-400 text-amber-400'
              : 'fill-tertiary text-tertiary-dark'
          }`}
        />
      ))}
    </div>
  );
}

export function UlasanSection({
  idProduk,
  namaProduk,
  showProductSelector = false,
  showFilter = false,
  redirectPath,
}: UlasanSectionProps) {
  const { user, hasHydrated } = useAuthStore();
  const [mounted, setMounted] = useState(false);

  const [filterProduk, setFilterProduk] = useState<string>('semua');
  const [selectedProdukId, setSelectedProdukId] = useState<string>(
    idProduk ? String(idProduk) : ''
  );
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [komentar, setKomentar] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [errorPesan, setErrorPesan] = useState('');
  const [suksesPesan, setSuksesPesan] = useState('');

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (idProduk) {
      setSelectedProdukId(String(idProduk));
    }
  }, [idProduk]);

  const queryApi = (() => {
    if (idProduk) {
      return `/api/ulasan?idProduk=${idProduk}&limit=50`;
    }
    if (showFilter && filterProduk === 'umum') {
      return '/api/ulasan?umum=true&limit=50';
    }
    if (showFilter && filterProduk !== 'semua') {
      return `/api/ulasan?idProduk=${encodeURIComponent(filterProduk)}&limit=50`;
    }
    return '/api/ulasan?limit=50';
  })();

  const {
    data: ulasanData,
    isLoading,
    mutate,
  } = useSWR<UlasanListResponse>(queryApi, fetcher, {
    refreshInterval: 10000,
  });

  const { data: rawProdukList } = useSWR<any>(
    showProductSelector || showFilter ? '/api/produk?limit=100' : null,
    fetcher
  );
  const daftarProduk: ProdukItem[] = Array.isArray(rawProdukList)
    ? rawProdukList
    : rawProdukList?.items || [];

  const ulasanList: UlasanItem[] = ulasanData?.items || [];
  const totalUlasan = ulasanData?.total ?? 0;
  const rataRataRating = ulasanData?.rataRataRating ?? 0;

  const isCustomer = mounted && hasHydrated && user?.peran === 'Customer';
  const isStaffOrOwner =
    mounted && hasHydrated && user && (user.peran === 'Owner' || user.peran === 'Staff');

  const loginHref = `/login?redirect=${encodeURIComponent(
    redirectPath || (idProduk ? `/produk/${idProduk}` : '/ulasan')
  )}`;

  const handleKirimUlasan = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorPesan('');
    setSuksesPesan('');

    const komentarClean = komentar.trim();
    if (komentarClean.length < 3) {
      setErrorPesan('Tulis ulasan minimal 3 karakter.');
      return;
    }

    setSubmitting(true);
    try {
      const targetProdukId = idProduk
        ? idProduk
        : selectedProdukId
        ? Number(selectedProdukId)
        : null;

      const res = await apiRequest('/api/ulasan', {
        method: 'POST',
        body: JSON.stringify({
          idProduk: targetProdukId,
          rating,
          komentar: komentarClean,
        }),
      });

      if (res.status === 'success') {
        setKomentar('');
        setRating(5);
        setSuksesPesan('Terima kasih! Ulasan Anda berhasil ditambahkan.');
        await mutate();
      } else {
        setErrorPesan(res.pesan || 'Gagal mengirim ulasan.');
      }
    } catch (err: any) {
      setErrorPesan(err.message || 'Gagal mengirim ulasan.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleHapusUlasan = async (idUlasan: number) => {
    if (!confirm('Hapus ulasan ini?')) return;
    setErrorPesan('');
    setSuksesPesan('');
    setDeletingId(idUlasan);
    try {
      const res = await apiRequest(`/api/ulasan/${idUlasan}`, {
        method: 'DELETE',
      });
      if (res.status === 'success') {
        setSuksesPesan('Ulasan berhasil dihapus.');
        await mutate();
      } else {
        setErrorPesan(res.pesan || 'Gagal menghapus ulasan.');
      }
    } catch (err: any) {
      setErrorPesan(err.message || 'Gagal menghapus ulasan.');
    } finally {
      setDeletingId(null);
    }
  };

  const activeRating = hoverRating || rating;

  return (
    <section className="space-y-6" id="ulasan-pelanggan">
      {/* Header Ringkasan Rating */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-tertiary-dark pb-4">
        <div>
          <h2 className="text-2xl font-black italic text-primary">
            {namaProduk ? `Ulasan untuk ${namaProduk}` : 'Ulasan Pelanggan'}
          </h2>
          <p className="text-xs text-neutral-muted mt-0.5">
            Pendapat jujur dari pelanggan Roti Sahabat Kebumen.
          </p>
        </div>

        <div className="flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-tertiary border border-tertiary-dark self-start sm:self-auto">
          <div className="text-2xl font-black text-primary leading-none">
            {totalUlasan > 0 ? rataRataRating.toFixed(1) : '0.0'}
          </div>
          <div>
            <BintangRating nilai={rataRataRating} ukuran="sm" />
            <span className="block text-[11px] font-semibold text-neutral-muted">
              {totalUlasan} ulasan
            </span>
          </div>
        </div>
      </div>

      {/* Form Tulis Ulasan */}
      <div className="p-6 rounded-3xl bg-white border border-tertiary-dark shadow-sm space-y-4">
        {!mounted || !hasHydrated ? (
          <div className="h-24 rounded-2xl bg-tertiary/50 animate-pulse" />
        ) : !user ? (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-primary">
                <MessageSquarePlus className="w-4 h-4" />
                <span>Tulis Ulasan Anda</span>
              </div>
              <p className="text-sm text-neutral-muted">
                Silakan masuk terlebih dahulu sebagai pelanggan untuk menulis ulasan. Nama pelanggan
                pada ulasan akan ditampilkan sesuai akun login Anda.
              </p>
            </div>
            <Link href={loginHref} className="shrink-0">
              <Button variant="primary" size="md" className="gap-2">
                <LogIn className="w-4 h-4" />
                <span>Masuk untuk Mengulas</span>
              </Button>
            </Link>
          </div>
        ) : isStaffOrOwner ? (
          <div className="p-4 rounded-2xl bg-tertiary/60 border border-tertiary-dark text-xs text-neutral">
            Anda saat ini masuk sebagai <strong>{user.peran}</strong> (
            <strong>{user.namaLengkap || user.username}</strong>). Fitur menulis ulasan khusus
            untuk pelanggan yang telah masuk dengan akun Pelanggan.
          </div>
        ) : isCustomer ? (
          <form onSubmit={handleKirimUlasan} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-base font-black italic text-primary flex items-center gap-2">
                <MessageSquarePlus className="w-5 h-5" />
                <span>Tulis Ulasan Pelanggan</span>
              </h3>

              {/* Identitas Pelanggan sesuai Login (Read-only) */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-tertiary border border-tertiary-dark text-xs">
                <UserCheck className="w-3.5 h-3.5 text-primary" />
                <span className="text-neutral-muted">Mengulas sebagai:</span>
                <strong className="text-primary">{user.namaLengkap || user.username}</strong>
              </div>
            </div>

            {suksesPesan && (
              <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{suksesPesan}</span>
              </div>
            )}

            <StickyErrorBanner message={errorPesan} onClose={() => setErrorPesan('')} />

            {/* Pilihan Produk (jika di halaman /ulasan) */}
            {showProductSelector && !idProduk && (
              <div>
                <label className="text-xs font-bold text-neutral block mb-1.5">
                  Produk yang Diulas (Opsional)
                </label>
                <select
                  value={selectedProdukId}
                  onChange={(e) => setSelectedProdukId(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl bg-white border border-tertiary-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">🏪 Ulasan Umum Toko Roti Sahabat</option>
                  {daftarProduk.map((p) => (
                    <option key={p.idProduk} value={String(p.idProduk)}>
                      🍞 {p.namaProduk}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Pemilih Bintang Rating */}
            <div>
              <label className="text-xs font-bold text-neutral block mb-1.5">
                Penilaian Anda *
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((bintang) => (
                    <button
                      key={bintang}
                      type="button"
                      onClick={() => setRating(bintang)}
                      onMouseEnter={() => setHoverRating(bintang)}
                      onMouseLeave={() => setHoverRating(0)}
                      className="p-1 rounded-lg hover:scale-110 transition-transform focus:outline-none"
                      aria-label={`Beri ${bintang} bintang`}
                    >
                      <Star
                        className={`w-7 h-7 transition-colors ${
                          bintang <= activeRating
                            ? 'fill-amber-400 text-amber-400'
                            : 'fill-tertiary text-tertiary-dark'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <span className="text-xs font-bold text-primary bg-tertiary px-3 py-1 rounded-full">
                  {activeRating}/5 — {LABEL_RATING[activeRating]}
                </span>
              </div>
            </div>

            {/* Komentar */}
            <div>
              <label className="text-xs font-bold text-neutral block mb-1.5">
                Ulasan / Komentar *
              </label>
              <textarea
                rows={3}
                maxLength={1000}
                placeholder="Ceritakan pengalaman Anda menikmati roti, pelayanan, atau pengirimannya..."
                value={komentar}
                onChange={(e) => setKomentar(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-white border border-tertiary-dark text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-y"
              />
              <div className="flex justify-between items-center mt-1 text-[11px] text-neutral-muted">
                <span>Minimal 3 karakter. Nama Anda ({user.namaLengkap || user.username}) akan tampil di ulasan.</span>
                <span>{komentar.length}/1000</span>
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="submit" variant="primary" size="md" disabled={submitting}>
                {submitting ? 'Mengirim Ulasan...' : 'Kirim Ulasan'}
              </Button>
            </div>
          </form>
        ) : null}
      </div>

      {/* Filter Ulasan (opsional di halaman /ulasan) */}
      {showFilter && !idProduk && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-bold text-neutral-muted uppercase tracking-wider">
            Filter Ulasan ({totalUlasan})
          </span>
          <select
            value={filterProduk}
            onChange={(e) => setFilterProduk(e.target.value)}
            className="px-4 py-2 rounded-full bg-white border border-tertiary-dark text-xs font-semibold text-neutral focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="semua">Semua Ulasan</option>
            <option value="umum">Ulasan Umum Toko</option>
            {daftarProduk.map((p) => (
              <option key={p.idProduk} value={String(p.idProduk)}>
                Produk: {p.namaProduk}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Daftar Ulasan */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-28 rounded-3xl bg-tertiary/60 animate-pulse border border-tertiary-dark"
            />
          ))}
        </div>
      ) : ulasanList.length === 0 ? (
        <div className="p-10 rounded-3xl bg-tertiary border border-tertiary-dark text-center space-y-2">
          <span className="text-4xl block">💬</span>
          <h3 className="font-bold text-primary text-base">Belum Ada Ulasan</h3>
          <p className="text-xs text-neutral-muted max-w-sm mx-auto">
            Jadilah pelanggan pertama yang membagikan pengalaman menikmati sajian Roti Sahabat!
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {ulasanList.map((item) => {
            const initial = (item.namaPelanggan || 'P').trim().charAt(0).toUpperCase();
            const bolehHapus =
              mounted &&
              user &&
              (user.id === item.idPengguna || user.peran === 'Owner');

            return (
              <article
                key={item.idUlasan}
                className="p-5 rounded-3xl bg-white border border-tertiary-dark shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary text-white font-black flex items-center justify-center shrink-0 shadow-sm">
                      {initial}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-bold text-sm text-neutral">{item.namaPelanggan}</h4>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Pelanggan Terverifikasi
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-0.5">
                        <BintangRating nilai={item.rating} ukuran="sm" />
                        {item.tanggalDibuat && (
                          <span className="text-[11px] text-neutral-muted">
                            • {formatTanggal(item.tanggalDibuat)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {bolehHapus && (
                    <button
                      type="button"
                      onClick={() => handleHapusUlasan(item.idUlasan)}
                      disabled={deletingId === item.idUlasan}
                      className="p-2 rounded-full text-neutral-muted hover:text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-40"
                      title="Hapus ulasan"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Badge produk terkait jika sedang tidak di halaman detail produk tersebut */}
                {!idProduk && (
                  <div>
                    {item.idProduk && item.namaProduk ? (
                      <Link
                        href={`/produk/${item.idProduk}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-tertiary text-primary text-[11px] font-bold hover:bg-tertiary-dark transition-colors"
                      >
                        <span>🍞 {item.namaProduk}</span>
                      </Link>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-tertiary/70 text-neutral-muted text-[11px] font-semibold">
                        <Store className="w-3 h-3" />
                        <span>Ulasan Umum Toko</span>
                      </span>
                    )}
                  </div>
                )}

                <p className="text-sm text-neutral/90 leading-relaxed whitespace-pre-line">
                  {item.komentar}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
