let keranjang = []; // { b: barang, jumlah: teks }
let metode = '';
let idTrx = '';
let idTerakhir = '';
let sibuk = false;

const rp = (n) => 'Rp' + n.toLocaleString('id-ID');
const angkaJumlah = (t) => Number(t.replace(',', '.')) || 0;
const subtotal = (k) => Math.round(k.b.jual * angkaJumlah(k.jumlah));
const totalBelanja = () => keranjang.reduce((t, k) => t + subtotal(k), 0);
const uang = () => Number($('diterima').value.replace(/\D/g, ''));

function buat(tag, teks) {
  const el = document.createElement(tag);
  el.textContent = teks;
  return el;
}

function gambarPilihan() {
  const kata = $('cariJual').value.toLowerCase();
  $('pilihan').replaceChildren(...semuaBarang
    .filter((b) => b.nama.toLowerCase().includes(kata))
    .map((b) => {
      const t = buat('button', `${b.nama} ${rp(b.jual)}/${b.satuan}`);
      t.onclick = () => {
        if (sibuk) return;
        const ada = keranjang.find((k) => k.b.id === b.id);
        if (ada) ada.jumlah = String(Math.round((angkaJumlah(ada.jumlah) + 1) * 1000) / 1000).replace('.', ',');
        else keranjang.push({ b, jumlah: '1' });
        berubah();
        gambarKeranjang();
      };
      return t;
    }));
}

function gambarKeranjang() {
  $('keranjang').replaceChildren(...keranjang.map((k) => {
    const baris = buat('div', '');
    baris.className = 'baris';
    const label = buat('span', '');
    const tulis = () => (label.textContent = `${k.b.nama} (${k.b.satuan}) ${rp(subtotal(k))}`);
    const input = buat('input', '');
    input.inputMode = 'decimal';
    input.value = k.jumlah;
    input.setAttribute('aria-label', 'Jumlah ' + k.b.nama);
    input.oninput = () => { k.jumlah = input.value; tulis(); berubah(); };
    const hapus = buat('button', '✕');
    hapus.setAttribute('aria-label', 'Hapus ' + k.b.nama);
    hapus.onclick = () => { if (sibuk) return; keranjang.splice(keranjang.indexOf(k), 1); berubah(); gambarKeranjang(); };
    tulis();
    baris.append(label, input, hapus);
    return baris;
  }));
  hitung();
}

// Keranjang berubah: konfirmasi QRIS harus diulang
function berubah() {
  $('sudahMasuk').checked = false;
  hitung();
}

function hitung() {
  $('total').textContent = rp(totalBelanja());
  const selisih = uang() - totalBelanja();
  $('kembali').textContent = selisih < 0 ? 'Uang kurang' : rp(selisih);
}

function pilihMetode(m) {
  metode = m;
  $('btnCash').classList.toggle('aktif', m === 'Cash');
  $('btnQris').classList.toggle('aktif', m === 'QRIS');
  $('areaCash').hidden = m !== 'Cash';
  $('areaQris').hidden = m !== 'QRIS';
  $('btnBayar').hidden = !m;
}

function kosongkan() {
  keranjang = [];
  idTrx = '';
  $('diterima').value = '';
  $('sudahMasuk').checked = false;
  pilihMetode('');
  gambarKeranjang();
}

$('btnKasir').onclick = async () => {
  tampil('layarKasir');
  if (await muatBarang()) {
    // pakai harga terbaru untuk isi keranjang
    keranjang.forEach((k) => (k.b = semuaBarang.find((b) => b.id === k.b.id) || k.b));
    gambarPilihan();
    gambarKeranjang();
  }
};
$('btnKasirKembali').onclick = () => { tampil('layarMenu'); pesan(''); };
$('cariJual').oninput = gambarPilihan;
$('btnCash').onclick = () => pilihMetode('Cash');
$('btnQris').onclick = () => pilihMetode('QRIS');
$('diterima').oninput = hitung;
$('btnPas').onclick = () => { $('diterima').value = totalBelanja(); hitung(); };

$('btnBayar').onclick = async () => {
  const total = totalBelanja();
  if (!keranjang.length || keranjang.some((k) => angkaJumlah(k.jumlah) <= 0)) return pesan('Isi keranjang dan jumlahnya dulu.');
  if (metode === 'Cash' && uang() < total) return pesan('Uang kurang.');
  if (metode === 'QRIS' && !$('sudahMasuk').checked) return pesan('Cek GoPay, lalu centang kotaknya.');
  sibuk = true;
  $('btnBayar').disabled = true;
  pesan('Menyimpan…');
  idTrx = idTrx || 'T' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  try {
    const h = await api('simpanJual', {
      id: idTrx, metode, total, diterima: uang(),
      item: keranjang.map((k) => ({ id: k.b.id, jumlah: angkaJumlah(k.jumlah) }))
    });
    if (h.ok) {
      const info = metode === 'Cash' ? ` Kembalian ${rp(uang() - total)}.` : '';
      idTerakhir = idTrx;
      kosongkan();
      $('btnBatalJual').hidden = false;
      pesan('Penjualan tersimpan.' + info);
      if (await muatBarang()) { gambarPilihan(); pesan('Penjualan tersimpan.' + info); }
    } else pesan(h.pesan);
  } catch { pesan('Koneksi terputus. Tekan Selesaikan lagi, tidak akan tercatat dobel.'); }
  sibuk = false;
  $('btnBayar').disabled = false;
};

$('btnBatalJual').onclick = async () => {
  if (!confirm('Batalkan penjualan terakhir? Stok dan uang dikembalikan.')) return;
  $('btnBatalJual').disabled = true;
  pesan('Membatalkan…');
  try {
    const h = await api('batalJual', { id: idTerakhir });
    if (h.ok) {
      $('btnBatalJual').hidden = true;
      if (await muatBarang()) gambarPilihan();
    }
    pesan(h.ok ? 'Penjualan dibatalkan.' : h.pesan);
  } catch { pesan('Koneksi terputus. Coba lagi.'); }
  $('btnBatalJual').disabled = false;
};
