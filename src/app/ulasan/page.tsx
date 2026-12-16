'use client';

import React from 'react';
import Link from 'next/link';
import { MessageSquareHeart, ArrowLeft } from 'lucide-react';
import { UlasanSection } from '@/components/ulasan/UlasanSection';

export default function UlasanPage() {
  return (
    <div className="space-y-10 pb-12">
      {/* Banner Lavender */}
      <section className="bg-bakery-pattern border-b border-tertiary-dark py-12 px-4 sm:px-6 lg:px-8 text-center">
        <div className="max-w-3xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white text-primary text-xs font-bold border border-tertiary-dark shadow-sm">
            <MessageSquareHeart className="w-4 h-4 text-primary" />
            <span>Suara Pelanggan Roti Sahabat</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black italic text-primary">
            Ulasan Pelanggan
          </h1>
          <p className="text-sm sm:text-base text-neutral-muted max-w-xl mx-auto">
            Baca ulasan asli dari pelanggan setia kami atau bagikan pengalaman Anda setelah masuk
            dengan akun pelanggan.
          </p>
        </div>
      </section>

      {/* Konten Utama Ulasan */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <Link
          href="/katalog"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-muted hover:text-primary transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Katalog</span>
        </Link>

        <UlasanSection showProductSelector={true} showFilter={true} redirectPath="/ulasan" />
      </div>
    </div>
  );
}
