let hanyaMenipis = false;
const menipis = (b) => b.stok <= b.min;

function gambarCek() {
  const kata = $('cariCek').value.toLowerCase();
  const jumlahTipis = semuaBarang.filter(menipis).length;
  $('btnMenipis').textContent = hanyaMenipis ? 'Tampilkan semua barang' : `Lihat stok menipis (${jumlahTipis})`;
  const daftar = semuaBarang
    .filter((b) => b.nama.toLowerCase().includes(kata) && (!hanyaMenipis || menipis(b)))
    .map((b) => {
      const kartu = document.createElement('div');
      kartu.className = menipis(b) ? 'kartu tipis' : 'kartu';
      const nama = document.createElement('strong');
      nama.textContent = b.nama;
      const info = document.createElement('div');
      info.textContent = `Harga Rp${b.jual.toLocaleString('id-ID')} per ${b.satuan}. Stok ${b.stok.toLocaleString('id-ID')} ${b.satuan}.` +
        (menipis(b) ? ' Stok menipis!' : '');
      kartu.append(nama, info);
      return kartu;
    });
  $('hasilCek').replaceChildren(...daftar);
}

$('btnCek').onclick = async () => {
  hanyaMenipis = false;
  $('cariCek').value = '';
  tampil('layarCek');
  if (await muatBarang()) gambarCek();
};
$('btnCekKembali').onclick = () => { tampil('layarMenu'); pesan(''); };
$('cariCek').oninput = gambarCek;
$('btnMenipis').onclick = () => { hanyaMenipis = !hanyaMenipis; gambarCek(); };
