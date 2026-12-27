const $ = (id) => document.getElementById(id);

// Semua komunikasi ke backend lewat fungsi ini.
// Body dikirim sebagai teks biasa agar tidak diblokir aturan CORS.
async function api(aksi, data = {}) {
  const res = await fetch(API_URL, {
    method: 'POST',
    body: JSON.stringify({ aksi, token: localStorage.getItem('token'), ...data })
  });
  const hasil = await res.json();
  if (hasil.kode === 'SESI') { localStorage.removeItem('token'); tampil('layarPin'); }
  return hasil;
}

function tampil(layar) {
  ['layarPin', 'layarMenu', 'layarBarang', 'layarKasir', 'layarCek', 'layarUang', 'layarRekap'].forEach((id) => ($(id).hidden = id !== layar));
}
const pesan = (teks) => ($('pesan').textContent = teks);
const GAGAL = 'Tidak bisa terhubung. Cek internet dan URL di config.js.';

$('formPin').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('btnMasuk').disabled = true;
  pesan('Memeriksa PIN…');
  try {
    const h = await api('masuk', { pin: $('pin').value });
    if (h.ok) { localStorage.setItem('token', h.token); tampil('layarMenu'); pesan(''); }
    else pesan(h.pesan);
  } catch { pesan(GAGAL); }
  $('pin').value = '';
  $('btnMasuk').disabled = false;
});

$('btnKeluar').addEventListener('click', async () => {
  try { await api('keluar'); } catch {}
  localStorage.removeItem('token');
  tampil('layarPin');
  pesan('');
});

(async function mulai() {
  if (!localStorage.getItem('token')) return tampil('layarPin');
  pesan('Membuka…');
  try {
    const h = await api('cek');
    if (h.ok) tampil('layarMenu');
    pesan(h.ok ? '' : h.pesan);
  } catch { tampil('layarPin'); pesan(GAGAL); }
})();
