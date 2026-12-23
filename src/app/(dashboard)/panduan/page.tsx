import PageHeader from "@/components/PageHeader";
import CategoryGroup from "@/components/CategoryGroup";

export const dynamic = "force-static";

export default function PanduanPage() {
  return (
    <div className="space-y-4">
      <PageHeader title="Panduan" showBack />

      <div className="card text-sm" style={{ color: "var(--muted)" }}>
        Panduan singkat memakai aplikasi Teako Cups. Ketuk tiap judul untuk
        membuka/menutup.
      </div>

      {/* 1. Alur harian + pengenalan */}
      <CategoryGroup prefix={null} nama="1. Mulai dari sini (alur harian)" defaultOpen>
        <div className="card space-y-2 text-sm">
          <p>Urutan pemakaian yang disarankan setiap hari:</p>
          <ol className="list-decimal space-y-1 pl-5">
            <li><b>Cek harga bahan</b> di <i>Kelola Bahan</i> — pastikan Harga Satuan sesuai harga beli hari ini (ini dipakai untuk hitung HPP).</li>
            <li><b>Input Stok</b> bila ada belanja/stok masuk baru (menu <b>+</b> → Input Stok).</li>
            <li><b>Input Penjualan</b> setiap ada transaksi (menu <b>+</b> → Input Penjualan).</li>
            <li><b>Pantau Beranda</b> (dashboard) untuk revenue, laba, dan transaksi.</li>
            <li><b>Cek Stok</b> untuk bahan yang menipis/habis dan perlu restok.</li>
          </ol>
          <p style={{ color: "var(--muted)" }}>
            Navigasi: ikon bawah = Beranda, Penjualan, Stok. Tombol <b>+</b> di
            tengah = input. Titik tiga (<b>⋮</b>) = menu lengkap (Log, Kelola, Panduan, Admin).
          </p>
        </div>
      </CategoryGroup>

      {/* 2. Input penjualan */}
      <CategoryGroup prefix={null} nama="2. Cara input penjualan">
        <div className="card space-y-2 text-sm">
          <ol className="list-decimal space-y-1 pl-5">
            <li>Ketuk <b>+</b> → <b>Input Penjualan</b>.</li>
            <li>Pilih <b>Produk</b>. Harga jual terisi otomatis (boleh diubah per transaksi).</li>
            <li>Isi <b>Qty</b>, <b>Diskon</b> (opsional), dan <b>Tipe Pembayaran</b> (QRIS / Tunai).</li>
            <li><b>Remarks</b> opsional (catatan bebas).</li>
            <li>Tanggal otomatis = waktu server saat simpan (tak perlu diisi).</li>
            <li>Simpan. Stok bahan otomatis berkurang sesuai resep (BOM), dan HPP dikunci saat itu.</li>
          </ol>
          <p style={{ color: "var(--muted)" }}>
            Nomor penjualan dibuat otomatis. Lihat hasilnya di <i>Log Penjualan</i>
            (ada kolom HPP &amp; Margin per transaksi).
          </p>
        </div>
      </CategoryGroup>

      {/* 3. Input stok */}
      <CategoryGroup prefix={null} nama="3. Cara input stok (stok masuk)">
        <div className="card space-y-2 text-sm">
          <ol className="list-decimal space-y-1 pl-5">
            <li>Ketuk <b>+</b> → <b>Input Stok</b>.</li>
            <li>Pilih <b>Bahan</b>.</li>
            <li>Isi <b>Quantity Masuk</b> (jumlah yang ditambahkan ke stok).</li>
            <li>Isi <b>Keperluan/Sumber</b>, tanggal beli/kirim/tiba (opsional), dan catatan.</li>
            <li>Simpan — stok bahan bertambah.</li>
          </ol>
          <p style={{ background: "rgba(245,197,66,0.18)", color: "#8a6d1a" }} className="rounded-md px-3 py-2 text-xs">
            <b>Penting:</b> halaman ini hanya untuk <b>stok masuk</b>. Stok keluar
            terjadi otomatis saat penjualan (lewat resep). Harga di input stok
            TIDAK mengubah HPP — HPP memakai <b>Harga Satuan</b> di Kelola Bahan.
          </p>
        </div>
      </CategoryGroup>

      {/* 4. Cara snapshot HPP bekerja */}
      <CategoryGroup prefix={null} nama="4. Cara kerja snapshot HPP">
        <div className="card space-y-2 text-sm">
          <p><b>HPP</b> (harga pokok penjualan) dihitung dari resep:</p>
          <p className="soft rounded-md px-3 py-2 text-xs">
            HPP = Σ (qty bahan di resep × Harga Satuan bahan) × jumlah terjual
          </p>
          <p>
            Saat sebuah penjualan <b>disimpan</b>, HPP dihitung dari harga bahan
            <b> saat itu</b> lalu <b>dikunci</b> (snapshot) di baris penjualan itu.
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Mengubah harga bahan besok <b>tidak</b> mengubah HPP penjualan kemarin.</li>
            <li>Penjualan baru memakai harga bahan terbaru.</li>
            <li>Produk <b>tanpa resep</b> → HPP = 0 (tak ada perkiraan).</li>
          </ul>
          <p className="soft rounded-md px-3 py-2 text-xs">
            <b>FIFO:</b> biaya diambil dari <b>batch stok</b> (harga per pembelian),
            dikonsumsi urut masuk — yang lebih dulu dibeli dipakai lebih dulu. Satu
            penjualan bisa memakai beberapa batch dgn harga berbeda. Bila stok batch
            kurang, HPP dipakai estimasi (harga batch terakhir / Harga Beli Standar)
            dan ditandai <b>est.</b> di Log Penjualan.
          </p>
          <p style={{ color: "var(--muted)" }}>
            Contoh: harga Indomie kemarin 2.950 → margin penjualan kemarin tetap
            (jual 6.000 − 2.950). Hari ini harga naik 3.000 → penjualan hari ini
            margin 6.000 − 3.000. Laba mingguan menjumlahkan keduanya secara akurat.
          </p>
        </div>
      </CategoryGroup>

      {/* 5. Ganti harga stok harian */}
      <CategoryGroup prefix={null} nama="5. Mengubah harga bahan (harian)">
        <div className="card space-y-2 text-sm">
          <ol className="list-decimal space-y-1 pl-5">
            <li>Buka <b>Kelola Bahan</b> (menu <b>⋮</b>).</li>
            <li>Cari bahan (pakai kotak <b>Cari</b> bila banyak).</li>
            <li>Ketuk <b>Ubah</b> → ubah <b>Harga Satuan</b> ke harga beli terbaru → Simpan.</li>
          </ol>
          <p style={{ color: "var(--muted)" }}>
            Lakukan <b>sebelum</b> mencatat penjualan hari itu, supaya HPP yang
            dikunci memakai harga yang benar. Harga lama tetap aman di penjualan
            sebelumnya (karena snapshot).
          </p>
        </div>
      </CategoryGroup>

      {/* 6. Halaman Kelola */}
      <CategoryGroup prefix={null} nama="6. Halaman Kelola">
        <div className="card space-y-2 text-sm">
          <p><b>Kelola Produk</b> — tambah/ubah produk. Dua cara input:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li><b>Produk dengan Resep</b>: produk racikan (mis. Es Teh, Indomie). Tambah resep (BOM) lewat tautan "Resep / BOM".</li>
            <li><b>Produk Resale</b>: barang beli-jual apa adanya (mis. Golda, es krim). Otomatis membuat bahan kembar + resep 1:1 → jual 1 = stok turun 1.</li>
          </ul>
          <p>HPP/porsi &amp; margin tampil di kartu produk (perkiraan dari harga bahan sekarang).</p>
          <p><b>Kelola Bahan</b> — master stok. Set Harga Satuan, stok minimum, lokasi. Dikelompokkan per kategori, bisa dicari.</p>
          <p><b>Kelola Biaya Operasional</b> — daftar kategori biaya (listrik, sewa, dll) untuk input biaya &amp; laba bersih.</p>
          <p><b>Kelola Kategori</b> — tambah/ubah/hapus kategori produk &amp; bahan. Tombol <b>Ubah</b> untuk ganti nama.</p>
          <p style={{ color: "var(--muted)" }}>
            ID produk: <b>XX-01</b> (XX = kategori). ID bahan: <b>B-XX-01</b>
            (awalan B) agar tak bentrok dengan ID produk.
          </p>
        </div>
      </CategoryGroup>

      {/* 7. Membaca dashboard + status stok + FAQ */}
      <CategoryGroup prefix={null} nama="7. Membaca dashboard, status stok & FAQ">
        <div className="card space-y-3 text-sm">
          <div>
            <p className="font-semibold">Membaca dashboard (Beranda)</p>
            <ul className="list-disc space-y-1 pl-5">
              <li><b>Total Penjualan (Revenue)</b>: jumlah omzet pada periode.</li>
              <li><b>Total Penjualan Maya</b>: khusus kategori Minuman Kulkas + Ice Cream.</li>
              <li><b>Laba Kotor</b>: revenue − HPP.</li>
              <li><b>Laba Bersih</b>: laba kotor − biaya operasional.</li>
              <li>Filter periode: <b>Harian</b> = hari ini, <b>Mingguan</b> = sejak Senin, <b>Bulanan</b> = sejak tgl 1, <b>Tahunan</b> = sejak Jan, <b>Semua</b> = tanpa batas.</li>
            </ul>
          </div>
          <div>
            <p className="font-semibold">Arti status stok</p>
            <ul className="list-disc space-y-1 pl-5">
              <li><b>aman</b>: stok di atas minimum.</li>
              <li><b>menipis</b>: stok ≤ stok minimum.</li>
              <li><b>habis</b>: stok 0 atau kurang.</li>
            </ul>
            <p style={{ color: "var(--muted)" }}>Stok boleh minus (kebijakan: peringatkan, bukan blokir). Segera input stok masuk bila minus.</p>
          </div>
          <div>
            <p className="font-semibold">FAQ / masalah umum</p>
            <ul className="list-disc space-y-1 pl-5">
              <li><b>HPP 0?</b> Produk belum punya resep, atau Harga Satuan bahan masih 0. Set di Kelola Bahan.</li>
              <li><b>Penjualan tak muncul di dashboard?</b> Cek filter periode (mis. pakai "Semua"), dan pastikan tanggal penjualan masuk periode.</li>
              <li><b>Stok minus?</b> Terjual melebihi stok tercatat — input stok masuk untuk mengoreksi.</li>
              <li><b>Tak bisa tambah/ubah data?</b> Peran akun harus editor/admin. Hubungi admin.</li>
            </ul>
          </div>
        </div>
      </CategoryGroup>
    </div>
  );
}
