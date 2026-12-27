let semuaBarang = [];
let pemindai = null;
let idEdit = '';

async function muatBarang() {
  pesan('Memuat barang…');
  try {
    const h = await api('daftarBarang');
    if (!h.ok) { pesan(h.pesan); return false; }
    semuaBarang = h.barang;
    gambarDaftar();
    pesan('');
    return true;
  } catch { pesan(GAGAL); return false; }
}

function gambarDaftar() {
  const kata = $('cari').value.toLowerCase();
  const tombol = semuaBarang
    .filter((b) => b.nama.toLowerCase().includes(kata))
    .map((b) => {
      const t = document.createElement('button');
      t.textContent = `${b.nama}: Rp${b.jual.toLocaleString('id-ID')} (stok ${b.stok.toLocaleString('id-ID')} ${b.satuan})`;
      t.onclick = () => bukaForm(b);
      return t;
    });
  $('isiDaftar').replaceChildren(...tombol);
}

function bukaForm(b, barcode = '') {
  idEdit = b ? b.id : '';
  $('formBarang').reset();
  $('judulForm').textContent = b ? 'Edit barang' : 'Barang baru';
  $('fBarcode').value = b ? b.barcode : barcode;
  if (b) {
    $('fNama').value = b.nama;
    $('fSatuan').value = b.satuan;
    $('fModal').value = b.modal;
    $('fJual').value = b.jual;
    $('fStok').value = String(b.stok).replace('.', ',');
    $('fMin').value = String(b.min).replace('.', ',');
  }
  $('daftar').hidden = true;
  $('formBarang').hidden = false;
  pesan('');
  window.scrollTo(0, 0);
}

function tutupForm() {
  $('formBarang').hidden = true;
  $('daftar').hidden = false;
}

async function stopKamera() {
  const p = pemindai;
  pemindai = null;
  $('btnStop').hidden = true;
  if (p) { try { await p.stop(); p.clear(); } catch {} }
}

async function scan() {
  if (pemindai) return;
  pemindai = new Html5Qrcode('kamera', {
    formatsToSupport: ['EAN_13', 'EAN_8', 'UPC_A', 'UPC_E', 'CODE_128', 'CODE_39']
      .map((f) => Html5QrcodeSupportedFormats[f]),
    experimentalFeatures: { useBarCodeDetectorIfSupported: true } // pemindai bawaan HP jika ada
  });
  $('btnStop').hidden = false;
  try {
    await pemindai.start({ facingMode: 'environment' }, {
        fps: 15,
        qrbox: (w, h) => ({ width: Math.floor(w * 0.9), height: Math.floor(h * 0.5) }),
        // gambar beresolusi tinggi agar garis barcode terbaca
        videoConstraints: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }
      },
      async (kode) => {
        if (!pemindai) return;
        await stopKamera();
        const ada = semuaBarang.find((b) => b.barcode === kode);
        bukaForm(ada, kode);
      });
  } catch {
    await stopKamera();
    pesan('Kamera tidak bisa dibuka. Izinkan akses kamera di browser.');
  }
}

// Harga: hanya angka ("15.000" jadi 15000). Stok: koma untuk desimal ("12,5").
const harga = (id) => $(id).value.replace(/\D/g, '');
const jumlah = (id) => $(id).value.trim().replace(',', '.');

$('btnBarang').onclick = async () => { tutupForm(); tampil('layarBarang'); await muatBarang(); };
$('btnKembali').onclick = async () => { await stopKamera(); tampil('layarMenu'); pesan(''); };
$('btnScan').onclick = scan;
$('btnStop').onclick = stopKamera;
$('btnManual').onclick = async () => { await stopKamera(); bukaForm(null); };
$('btnBatal').onclick = () => { tutupForm(); pesan(''); };
$('cari').oninput = gambarDaftar;

$('formBarang').onsubmit = async (e) => {
  e.preventDefault();
  $('btnSimpan').disabled = true;
  pesan('Menyimpan…');
  try {
    const h = await api('simpanBarang', { barang: {
      id: idEdit, barcode: $('fBarcode').value, nama: $('fNama').value, satuan: $('fSatuan').value,
      modal: harga('fModal'), jual: harga('fJual'), stok: jumlah('fStok'), min: jumlah('fMin')
    } });
    if (h.ok) { tutupForm(); if (await muatBarang()) pesan('Barang tersimpan.'); }
    else pesan(h.pesan);
  } catch { pesan('Koneksi terputus. Cek daftar barang sebelum menyimpan lagi.'); }
  $('btnSimpan').disabled = false;
};
