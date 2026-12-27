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

// Pembaca barcode ZXing-C++ (kuat di iPhone Safari), dimuat saat halaman dibuka
const pustaka = document.createElement('script');
pustaka.src = 'https://cdn.jsdelivr.net/npm/barcode-detector@3.2.5/dist/iife/ponyfill.js';
document.head.append(pustaka);

async function stopKamera() {
  const p = pemindai;
  pemindai = null;
  $('btnStop').hidden = true;
  if (p && p.aliran) p.aliran.getTracks().forEach((t) => t.stop());
  $('kamera').replaceChildren();
}

async function scan() {
  if (pemindai) return;
  if (!window.BarcodeDetectionAPI) return pesan('Pemindai belum siap. Tunggu sebentar, lalu coba lagi.');
  const sesi = (pemindai = {});
  $('btnStop').hidden = false;
  try {
    sesi.aliran = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }
    });
    if (pemindai !== sesi) return sesi.aliran.getTracks().forEach((t) => t.stop());
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.style.width = '100%';
    video.srcObject = sesi.aliran;
    $('kamera').replaceChildren(video);
    await video.play();
    pesan('Arahkan barcode, jarak sekitar 20 cm.');

    const pembaca = new BarcodeDetectionAPI.BarcodeDetector({
      formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39']
    });
    while (pemindai === sesi) {
      const hasil = await pembaca.detect(video);
      if (pemindai === sesi && hasil.length) {
        const kode = hasil[0].rawValue;
        await stopKamera();
        bukaForm(semuaBarang.find((b) => b.barcode === kode), kode);
        return;
      }
      await new Promise((lanjut) => setTimeout(lanjut, 150));
    }
  } catch (err) {
    if (pemindai !== sesi) return;
    await stopKamera();
    pesan('Pemindai gagal: ' + err.message);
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
