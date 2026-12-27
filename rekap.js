let saldoLaci = null;
let idRekap = '';

function hitungRekap() {
  const item = [];
  let total = 0;
  let salah = '';
  document.querySelectorAll('#isiRekap input').forEach((input) => {
    if (!input.value.trim()) return;
    const b = semuaBarang.find((x) => x.id === input.dataset.id);
    const sisa = Number(input.value.trim().replace(',', '.'));
    if (!(sisa >= 0) || sisa > b.stok) salah = `Cek sisa ${b.nama}. Kalau ada barang masuk, tambah stoknya dulu di menu Barang.`;
    else if (sisa < b.stok) {
      item.push({ id: b.id, awal: b.stok, sisa });
      total += Math.round(b.jual * (Math.round((b.stok - sisa) * 1000) / 1000));
    }
  });
  const qris = nominal('rQris');
  const dihitung = nominal('rLaci');
  if (!salah && qris > total) salah = 'QRIS lebih besar dari barang terjual. Cek sisa stok.';
  const harus = saldoLaci + total - qris;
  const beda = dihitung - harus;
  let teks = `Barang terjual: ${uangRp(total)}\nSeharusnya di laci: ${uangRp(harus)}`;
  if ($('rLaci').value) teks += beda === 0 ? '\nUang cocok.' : `\nUang ${beda > 0 ? 'lebih' : 'kurang'} ${uangRp(Math.abs(beda))}.`;
  $('hasilRekap').textContent = salah || teks;
  return { item, total, qris, dihitung, salah, teks };
}

async function bukaRekap() {
  saldoLaci = null;
  $('isiRekap').replaceChildren();
  $('hasilRekap').textContent = '';
  if (!(await muatBarang())) return;
  try {
    const h = await api('ringkasan');
    if (!h.ok) return pesan(h.pesan);
    saldoLaci = h.saldo.Laci;
  } catch { return pesan(GAGAL); }
  $('isiRekap').replaceChildren(...semuaBarang.map((b) => {
    const label = document.createElement('label');
    label.textContent = `${b.nama} (tadinya ${b.stok.toLocaleString('id-ID')} ${b.satuan})`;
    const input = document.createElement('input');
    input.inputMode = 'decimal';
    input.placeholder = 'Sisa sekarang';
    input.dataset.id = b.id;
    input.oninput = hitungRekap;
    label.append(input);
    return label;
  }));
  hitungRekap();
}

$('btnRekap').onclick = () => {
  tampil('layarRekap');
  $('rQris').value = '';
  $('rLaci').value = '';
  bukaRekap();
};
$('btnRekapKembali').onclick = () => { tampil('layarMenu'); pesan(''); };
$('rQris').oninput = hitungRekap;
$('rLaci').oninput = hitungRekap;

$('btnSimpanRekap').onclick = async () => {
  if (saldoLaci === null) return pesan('Data belum termuat.');
  const r = hitungRekap();
  if (r.salah) return pesan(r.salah);
  if (!r.item.length || !$('rQris').value || !$('rLaci').value) return pesan('Isi sisa stok, QRIS (boleh 0), dan uang di laci.');
  if (!confirm(r.teks + '\n\nSimpan rekap? Tidak bisa dibatalkan.')) return;
  idRekap = idRekap || 'R' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  $('btnSimpanRekap').disabled = true;
  pesan('Menyimpan…');
  try {
    const h = await api('rekap', { id: idRekap, item: r.item, total: r.total, qris: r.qris, dihitung: r.dihitung, saldo: saldoLaci });
    if (h.ok) { idRekap = ''; tampil('layarMenu'); pesan('Rekap tersimpan.'); }
    else pesan(h.pesan);
  } catch { pesan('Koneksi terputus. Tekan Simpan lagi tanpa mengubah isian.'); }
  $('btnSimpanRekap').disabled = false;
};
