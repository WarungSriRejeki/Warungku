let data = null;
let idKas = '';
let idTutup = '';

const nominal = (id) => Number($(id).value.replace(/\D/g, ''));
const uangRp = (n) => (n < 0 ? '-Rp' : 'Rp') + Math.abs(n).toLocaleString('id-ID');
const idBaru = () => 'K' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

async function muatUang() {
  pesan('Memuat…');
  data = null;
  $('ringkas').textContent = '';
  try {
    const h = await api('ringkasan');
    if (!h.ok) return pesan(h.pesan);
    data = h;
    $('ringkas').textContent =
      `Saldo laci: ${uangRp(h.saldo.Laci)}\nSaldo GoPay: ${uangRp(h.saldo.GoPay)}\nSaldo bank: ${uangRp(h.saldo.Bank)}\n` +
      `Jual cash hari ini: ${uangRp(h.jual.Cash)}\nJual QRIS hari ini: ${uangRp(h.jual.QRIS)}`;
    cekSelisih();
    pesan('');
  } catch { pesan(GAGAL); }
}

function cekSelisih() {
  if (!data || !$('tHitung').value) return ($('hasilTutup').textContent = '');
  const beda = nominal('tHitung') - data.saldo.Laci;
  let teks = beda === 0 ? 'Laci cocok.' : `Laci ${beda > 0 ? 'lebih' : 'kurang'} ${uangRp(Math.abs(beda))}.`;
  if ($('tGopay').value) teks += nominal('tGopay') === data.jual.QRIS ? ' QRIS cocok.' : ' QRIS tidak cocok, cek lagi.';
  $('hasilTutup').textContent = teks;
}

function aturDompet() {
  const jenis = $('kJenis').value;
  $('lDompet').hidden = jenis === 'Mutasi';
}

async function kirim(tombol, aksi, isian, sukses, selesai) {
  tombol.disabled = true;
  pesan('Menyimpan…');
  try {
    const h = await api(aksi, isian);
    if (h.ok) { selesai(); await muatUang(); pesan(sukses); }
    else pesan(h.pesan);
  } catch { pesan('Koneksi terputus. Tekan simpan lagi tanpa mengubah isian.'); }
  tombol.disabled = false;
}

$('btnUang').onclick = () => { tampil('layarUang'); aturDompet(); muatUang(); };
$('btnUangKembali').onclick = () => { tampil('layarMenu'); pesan(''); };
$('kJenis').onchange = aturDompet;
$('tHitung').oninput = cekSelisih;
$('tGopay').oninput = cekSelisih;

$('formKas').onsubmit = (e) => {
  e.preventDefault();
  idKas = idKas || idBaru();
  kirim($('btnKas'), 'catatKas', {
    id: idKas, jenis: $('kJenis').value, dompet: $('lDompet').hidden ? 'GoPay' : $('kDompet').value,
    jumlah: nominal('kJumlah'), ket: $('kKet').value
  }, 'Catatan tersimpan.', () => { idKas = ''; $('formKas').reset(); aturDompet(); });
};

$('formTutup').onsubmit = (e) => {
  e.preventDefault();
  if (!data) return pesan('Data belum termuat. Buka Keuangan lagi.');
  if (!confirm('Simpan tutup kas?')) return;
  idTutup = idTutup || idBaru();
  kirim($('btnTutup'), 'tutupKas', {
    id: idTutup, seharusnya: data.saldo.Laci, dihitung: nominal('tHitung'), gopay: nominal('tGopay'), ket: $('tKet').value
  }, 'Tutup kas tersimpan.', () => { idTutup = ''; $('formTutup').reset(); $('hasilTutup').textContent = ''; });
};
