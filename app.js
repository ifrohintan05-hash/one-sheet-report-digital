/* One Sheet Report Digital — PT Maximus Indo Asia
   Web standalone tanpa build step. Semua data tersimpan di perangkat
   (localStorage), jadi bisa diisi tanpa sinyal (mode offline).
   Developer: Ifroh Intan Sepulau. */

'use strict';

var STORAGE_KEY = 'osr-digital-v1';

/* Profil bawaan untuk pengguna baru: hanya Batch yang terisi,
   sisanya kosong agar tiap anak mengedit profilnya sendiri. */
var DEFAULT_PROFILE = {
  nama: '',
  batch: '3',
  posisi: '',
  lokasi: '',
  mentor: '',
  mentorJabatan: '',
  diketahui: '',
  diketahuiJabatan: ''
};

var STATUS_LABEL = {
  draf: 'Draf',
  menunggu: 'Menunggu Persetujuan',
  disetujui: 'Disetujui',
  revisi: 'Perlu Revisi',
  selesai: 'Selesai (Tersimpan Permanen)'
};

/* ---------- tanggal (Senin–Minggu) ---------- */
function parseISO(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
function toISO(d) {
  var m = String(d.getMonth() + 1).padStart(2, '0');
  var day = String(d.getDate()).padStart(2, '0');
  return d.getFullYear() + '-' + m + '-' + day;
}
function mondayOf(d) {
  var x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  var dow = x.getDay(); // 0 Minggu, 1 Senin, ..., 6 Sabtu
  var diff = (dow + 6) % 7; // jarak mundur ke Senin
  x.setDate(x.getDate() - diff);
  return x;
}
function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
function isWeekday(d) { var dow = d.getDay(); return dow >= 1 && dow <= 5; }

/* Hari wajib = Senin–Jumat yang tidak ditandai libur manual.
   Sabtu–Minggu boleh diisi, tapi tidak dihitung menggantikan hari wajib. */
function hariLibur(rep) { return rep.holidays || []; }
function totalHariWajib(rep, weekStart) {
  var libur = hariLibur(rep);
  var total = 0;
  for (var i = 0; i < 5; i++) {
    if (libur.indexOf(toISO(addDays(weekStart, i))) === -1) total++;
  }
  return total;
}
function hariWajibTerisi(rep) {
  var libur = hariLibur(rep);
  var hari = {};
  rep.activities.forEach(function (a) {
    if (isWeekday(parseISO(a.date)) && libur.indexOf(a.date) === -1) hari[a.date] = true;
  });
  return Object.keys(hari).length;
}
var NAMA_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
var NAMA_BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli',
  'Agustus', 'September', 'Oktober', 'November', 'Desember'];
function formatTanggalID(d) {
  return NAMA_HARI[d.getDay()] + ', ' + d.getDate() + ' ' + NAMA_BULAN[d.getMonth()] + ' ' + d.getFullYear();
}
function formatTanggalSingkat(d) { return d.getDate() + ' ' + NAMA_BULAN[d.getMonth()] + ' ' + d.getFullYear(); }

/* ---------- penyimpanan lokal (mode offline) ---------- */
function loadData() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      var data = JSON.parse(raw);
      if (data && data.profile && data.reports) return data;
    }
  } catch (e) { /* data rusak -> mulai dari awal */ }
  return { profile: Object.assign({}, DEFAULT_PROFILE), reports: {}, pendingChanges: 0 };
}
function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  renderPending();
}
function markChanged() {
  state.pendingChanges = (state.pendingChanges || 0) + 1;
  saveData();
}

var state = loadData();
/* Rekapan mulai Desember 2026 saja: minggu pertama 30 Nov–4 Des 2026.
   Navigasi minggu sebelumnya berhenti di sini, tidak bablas ke bulan sebelumnya. */
var AWAL_REKAP = '2026-11-30';
var currentWeekStart = mondayOf(new Date()); // Senin minggu berjalan
if (toISO(currentWeekStart) < AWAL_REKAP) currentWeekStart = parseISO(AWAL_REKAP);
var editingActivityId = null;

function getReport(weekISO) {
  if (!state.reports[weekISO]) {
    state.reports[weekISO] = {
      weekStart: weekISO, status: 'draf',
      activities: [], holidays: [], kendala: '', mentorNote: '',
      submittedAt: null, decidedAt: null
    };
  }
  return state.reports[weekISO];
}

/* ---------- render: status online/offline ---------- */
function renderNet() {
  var online = navigator.onLine;
  var box = document.getElementById('netStatus');
  box.classList.toggle('offline', !online);
  document.getElementById('netText').textContent = online ? 'Online' : 'Offline';
}
function renderPending() {
  var n = state.pendingChanges || 0;
  var badge = document.getElementById('pendingBadge');
  badge.hidden = n === 0;
  badge.textContent = n + ' perubahan belum dibagikan';
}
window.addEventListener('online', renderNet);
window.addEventListener('offline', renderNet);

/* ---------- render: Laporan ---------- */
function renderLaporan() {
  var weekISO = toISO(currentWeekStart);
  var sunday = addDays(currentWeekStart, 6);
  document.getElementById('weekLabel').textContent =
    formatTanggalSingkat(currentWeekStart) + ' – ' + formatTanggalSingkat(sunday);
  document.getElementById('prevWeek').disabled = weekISO <= AWAL_REKAP;
  var rep = getReport(weekISO);
  var p = state.profile;

  // Identitas
  document.getElementById('idNama').textContent = p.nama || '—';
  document.getElementById('idBatch').textContent = p.batch || '—';
  document.getElementById('idPosisi').textContent = p.posisi || '—';
  document.getElementById('idLokasi').textContent = p.lokasi || '—';
  document.getElementById('idMentor').textContent =
    (p.mentor || '—') + (p.mentorJabatan ? ' (' + p.mentorJabatan + ')' : '');

  // Tabel kegiatan: Senin–Jumat selalu tampil; Sabtu–Minggu hanya tampil
  // kalau diisi (anak cabang yang weekend masih berkegiatan bisa mengisi,
  // lembar yang weekend-nya kosong tidak makin panjang).
  var rows = '';
  for (var i = 0; i < 7; i++) {
    var day = addDays(currentWeekStart, i);
    var iso = toISO(day);
    var acts = rep.activities.filter(function (a) { return a.date === iso; });
    if (i >= 5 && !acts.length) continue;
    var keg = acts.map(function (a) { return '• ' + escapeHtml(a.kegiatan); }).join('<br>');
    var hsl = acts.map(function (a) { return a.hasil ? '• ' + escapeHtml(a.hasil) : '&nbsp;'; }).join('<br>');
    if (!acts.length && hariLibur(rep).indexOf(iso) !== -1) keg = 'Libur';
    rows += '<tr><td>' + formatTanggalID(day) + '</td><td>' + (keg || '—') + '</td><td>' + (hsl || '—') + '</td></tr>';
  }
  document.getElementById('sheetRows').innerHTML = rows;

  document.getElementById('sheetKendala').textContent = rep.kendala || '';
  document.getElementById('sheetMentorNote').textContent = rep.mentorNote || '';
  document.getElementById('sigDibuat').textContent = p.nama || '—';
  document.getElementById('sigDibuatRole').textContent = p.posisi || '';
  document.getElementById('sigMentor').textContent = p.mentor || '—';
  document.getElementById('sigDiketahui').textContent = p.diketahui || '—';
  document.getElementById('sigDiketahuiRole').textContent = p.diketahuiJabatan || '';

  // Status + stempel persetujuan
  var badge = document.getElementById('statusBadge');
  badge.textContent = STATUS_LABEL[rep.status] || rep.status;
  badge.className = 'status-badge ' + (rep.status === 'draf' ? '' : rep.status);
  var stamp = document.getElementById('approvalStamp');
  if (rep.status === 'selesai' && rep.savedPermanentlyAt) {
    stamp.hidden = false;
    stamp.textContent = 'Tersimpan permanen ' + formatTanggalID(parseISO(rep.savedPermanentlyAt));
  } else if (rep.decidedAt) {
    stamp.hidden = false;
    stamp.textContent = (rep.status === 'disetujui' ? 'Disetujui ' : 'Perlu revisi, ') +
      formatTanggalID(parseISO(rep.decidedAt));
  } else {
    stamp.hidden = true;
  }
  // Tandai Selesai: hanya bila hari wajib (Senin–Jumat yang tidak ditandai
  // libur) semuanya sudah ada kegiatan; Sabtu–Minggu opsional dan tidak
  // menggantikan hari wajib. Setelah selesai, kegiatan, kendala & tanda
  // libur terkunci total; Catatan Mentor tetap bisa diisi mentor.
  var jumlahHariTerisi = hariWajibTerisi(rep);
  var jumlahHariWajib = totalHariWajib(rep, currentWeekStart);
  var terkunci = rep.status === 'selesai';
  document.getElementById('weekProgress').textContent = terkunci
    ? 'Kegiatan & Kendala terkunci.'
    : 'Terisi ' + jumlahHariTerisi + ' dari ' + jumlahHariWajib + ' hari wajib. Sabtu–Minggu opsional.';
  var btnMarkDone = document.getElementById('btnMarkDone');
  btnMarkDone.hidden = terkunci;
  btnMarkDone.disabled = jumlahHariTerisi < jumlahHariWajib;
  renderTandaiLibur(rep, terkunci);
  document.getElementById('btnBackToDraft').hidden = rep.status === 'draf' || terkunci;
  document.getElementById('btnApprove').disabled = rep.status !== 'menunggu';
  document.getElementById('btnRevise').disabled = rep.status !== 'menunggu';
  ['actDate', 'actKegiatan', 'actHasil', 'actSubmitBtn', 'kendalaInput', 'btnSaveKendala'].forEach(function (id) {
    document.getElementById(id).disabled = terkunci;
  });

  // Form kegiatan: kunci tanggal ke Senin–Minggu minggu ini
  var dateInput = document.getElementById('actDate');
  dateInput.min = weekISO;
  dateInput.max = toISO(sunday);
  if (!dateInput.value) dateInput.value = weekISO;
  document.getElementById('kendalaInput').value = rep.kendala || '';
  document.getElementById('mentorNoteInput').value = rep.mentorNote || '';

  // Daftar kegiatan
  var list = document.getElementById('activityList');
  var sorted = rep.activities.slice().sort(function (a, b) {
    return a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
  });
  if (!sorted.length) {
    list.innerHTML = '<li>Belum ada kegiatan minggu ini.</li>';
  } else {
    list.innerHTML = '';
    sorted.forEach(function (a) {
      var li = document.createElement('li');
      var d = document.createElement('span'); d.className = 'date';
      d.textContent = formatTanggalID(parseISO(a.date));
      var g = document.createElement('span'); g.className = 'grow';
      g.innerHTML = '<strong>' + escapeHtml(a.kegiatan) + '</strong>' + (a.hasil ? '<br>' + escapeHtml(a.hasil) : '');
      var eb = document.createElement('button'); eb.type = 'button'; eb.className = 'btn'; eb.textContent = 'Ubah';
      eb.disabled = terkunci;
      eb.onclick = function () { startEditActivity(a.id); };
      var db = document.createElement('button'); db.type = 'button'; db.className = 'btn'; db.textContent = 'Hapus';
      db.disabled = terkunci;
      db.onclick = function () { deleteActivity(a.id); };
      li.appendChild(d); li.appendChild(g); li.appendChild(eb); li.appendChild(db);
      list.appendChild(li);
    });
  }
}

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

/* ---------- kegiatan: tambah / ubah / hapus ---------- */
function startEditActivity(id) {
  var rep = getReport(toISO(currentWeekStart));
  if (rep.status === 'selesai') return;
  var a = rep.activities.find(function (x) { return x.id === id; });
  if (!a) return;
  editingActivityId = id;
  document.getElementById('actDate').value = a.date;
  document.getElementById('actKegiatan').value = a.kegiatan;
  document.getElementById('actHasil').value = a.hasil;
  document.getElementById('actSubmitBtn').textContent = 'Simpan Perubahan';
  document.getElementById('actCancelEdit').hidden = false;
  document.getElementById('activityForm').scrollIntoView({ behavior: 'smooth' });
}
function deleteActivity(id) {
  var rep = getReport(toISO(currentWeekStart));
  if (rep.status === 'selesai') return;
  rep.activities = rep.activities.filter(function (a) { return a.id !== id; });
  markChanged();
  renderLaporan(); renderRekap();
}
document.getElementById('activityForm').addEventListener('submit', function (e) {
  e.preventDefault();
  if (getReport(toISO(currentWeekStart)).status === 'selesai') return;
  var err = document.getElementById('actError');
  var dateVal = document.getElementById('actDate').value;
  var kegiatan = document.getElementById('actKegiatan').value.trim();
  var hasil = document.getElementById('actHasil').value.trim();
  if (!dateVal || !kegiatan) {
    err.textContent = 'Tanggal dan aktivitas wajib diisi. Hasil boleh kosong.';
    err.hidden = false; return;
  }
  var weekISO = toISO(currentWeekStart);
  var sundayISO = toISO(addDays(currentWeekStart, 6));
  if (dateVal < weekISO || dateVal > sundayISO) {
    err.textContent = 'Tanggal kegiatan harus pada minggu laporan ini (Senin–Minggu).';
    err.hidden = false; return;
  }
  err.hidden = true;
  var rep = getReport(weekISO);
  if (editingActivityId) {
    var a = rep.activities.find(function (x) { return x.id === editingActivityId; });
    if (a) { a.date = dateVal; a.kegiatan = kegiatan; a.hasil = hasil; }
    editingActivityId = null;
    document.getElementById('actSubmitBtn').textContent = 'Tambah Kegiatan';
    document.getElementById('actCancelEdit').hidden = true;
  } else {
    rep.activities.push({
      id: 'a' + Date.now().toString(36) + Math.floor(Math.random() * 1000),
      date: dateVal, kegiatan: kegiatan, hasil: hasil
    });
  }
  e.target.reset();
  document.getElementById('actDate').value = weekISO;
  markChanged();
  renderLaporan(); renderRekap();
});
document.getElementById('actCancelEdit').addEventListener('click', function () {
  editingActivityId = null;
  document.getElementById('activityForm').reset();
  document.getElementById('actDate').value = toISO(currentWeekStart);
  document.getElementById('actSubmitBtn').textContent = 'Tambah Kegiatan';
  this.hidden = true;
  document.getElementById('actError').hidden = true;
});

/* ---------- kendala & catatan mentor ---------- */
document.getElementById('btnSaveKendala').addEventListener('click', function () {
  var rep = getReport(toISO(currentWeekStart));
  if (rep.status === 'selesai') return;
  rep.kendala = document.getElementById('kendalaInput').value.trim();
  markChanged(); renderLaporan();
  alert('Kendala tersimpan di perangkat.');
});
document.getElementById('btnSaveMentorNote').addEventListener('click', function () {
  var rep = getReport(toISO(currentWeekStart));
  rep.mentorNote = document.getElementById('mentorNoteInput').value.trim();
  markChanged(); renderLaporan(); renderRekap();
  alert('Catatan Mentor tersimpan di perangkat.');
});

/* ---------- alur persetujuan ---------- */
function setStatus(status) {
  var rep = getReport(toISO(currentWeekStart));
  rep.status = status;
  rep.mentorNote = document.getElementById('mentorNoteInput').value.trim();
  if (status === 'menunggu') rep.submittedAt = toISO(new Date());
  if (status === 'disetujui' || status === 'revisi') rep.decidedAt = toISO(new Date());
  if (status === 'draf') { rep.submittedAt = null; rep.decidedAt = null; rep.savedPermanentlyAt = null; }
  markChanged();
  renderLaporan(); renderRekap();
}
document.getElementById('btnBackToDraft').addEventListener('click', function () { setStatus('draf'); });
document.getElementById('btnApprove').addEventListener('click', function () { setStatus('disetujui'); });
document.getElementById('btnRevise').addEventListener('click', function () { setStatus('revisi'); });
document.getElementById('btnPrint').addEventListener('click', function () { window.print(); });
var konfirmasiSelesai = false;
var konfirmasiTimer = null;
document.getElementById('btnMarkDone').addEventListener('click', function () {
  var rep = getReport(toISO(currentWeekStart));
  if (hariWajibTerisi(rep) < totalHariWajib(rep, currentWeekStart)) {
    alert('Belum bisa ditandai selesai: hari wajib (Senin–Jumat yang tidak libur) harus terisi semua dulu.');
    return;
  }
  var btn = document.getElementById('btnMarkDone');
  if (!konfirmasiSelesai) {
    // Konfirmasi dua langkah di dalam halaman (bukan dialog bawaan browser):
    // klik pertama mengubah tombol jadi peringatan, klik kedua mengunci total.
    konfirmasiSelesai = true;
    btn.textContent = 'Yakin? Klik lagi — terkunci total';
    document.getElementById('weekProgress').textContent =
      'Kegiatan & Kendala akan terkunci total dan tidak bisa diubah lagi. Catatan Mentor tetap bisa diisi mentor.';
    clearTimeout(konfirmasiTimer);
    konfirmasiTimer = setTimeout(function () {
      konfirmasiSelesai = false;
      btn.textContent = 'Tandai Selesai';
      renderLaporan();
    }, 6000);
    return;
  }
  clearTimeout(konfirmasiTimer);
  konfirmasiSelesai = false;
  btn.textContent = 'Tandai Selesai';
  rep.status = 'selesai';
  rep.savedPermanentlyAt = toISO(new Date());
  editingActivityId = null;
  markChanged();
  renderLaporan(); renderRekap();
});

/* ---------- tandai libur manual per hari ---------- */
function renderTandaiLibur(rep, terkunci) {
  var box = document.getElementById('holidayList');
  if (!box) return;
  box.innerHTML = '';
  var libur = hariLibur(rep);
  for (var i = 0; i < 5; i++) {
    (function (day) {
      var iso = toISO(day);
      var isLibur = libur.indexOf(iso) !== -1;
      var row = document.createElement('div');
      row.className = 'holiday-row';
      var label = document.createElement('span');
      label.className = 'date';
      label.textContent = formatTanggalID(day) + (isLibur ? ' — Libur' : '');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn' + (isLibur ? '' : ' holiday-btn');
      btn.textContent = isLibur ? 'Batalkan Libur' : 'Tandai Libur';
      btn.disabled = terkunci;
      btn.onclick = function () { toggleLibur(iso); };
      row.appendChild(label);
      row.appendChild(btn);
      box.appendChild(row);
    })(addDays(currentWeekStart, i));
  }
}
function toggleLibur(iso) {
  var rep = getReport(toISO(currentWeekStart));
  if (rep.status === 'selesai') return;
  rep.holidays = hariLibur(rep).slice();
  var idx = rep.holidays.indexOf(iso);
  if (idx === -1) rep.holidays.push(iso); else rep.holidays.splice(idx, 1);
  markChanged();
  renderLaporan(); renderRekap();
}

/* ---------- navigasi minggu ---------- */
document.getElementById('prevWeek').addEventListener('click', function () {
  if (toISO(currentWeekStart) <= AWAL_REKAP) return; // berhenti di Desember, tidak bablas
  currentWeekStart = addDays(currentWeekStart, -7); renderLaporan();
});
document.getElementById('nextWeek').addEventListener('click', function () {
  currentWeekStart = addDays(currentWeekStart, 7); renderLaporan();
});

/* ---------- Rekap ---------- */
function renderRekap() {
  var keys = Object.keys(state.reports).sort().filter(function (k) { return k >= AWAL_REKAP; });
  var tbody = document.getElementById('rekapRows');
  if (!keys.length) {
    tbody.innerHTML = '<tr><td colspan="5">Belum ada laporan mulai Desember 2026.</td></tr>';
    return;
  }
  tbody.innerHTML = '';
  keys.forEach(function (k) {
    var rep = state.reports[k];
    var start = parseISO(k);
    var end = addDays(start, 6);
    var tr = document.createElement('tr');
    var tdW = document.createElement('td');
    tdW.textContent = formatTanggalSingkat(start) + ' – ' + formatTanggalSingkat(end);
    var tdS = document.createElement('td'); tdS.textContent = STATUS_LABEL[rep.status];
    var tdA = document.createElement('td'); tdA.textContent = rep.activities.length + ' kegiatan';
    var tdN = document.createElement('td');
    tdN.textContent = rep.mentorNote ? 'ada catatan mentor' : '—';
    var tdB = document.createElement('td');
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'btn'; btn.textContent = 'Lihat';
    btn.onclick = function () {
      currentWeekStart = start;
      switchTab('laporan'); renderLaporan();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    tdB.appendChild(btn);
    tr.appendChild(tdW); tr.appendChild(tdS); tr.appendChild(tdA); tr.appendChild(tdN); tr.appendChild(tdB);
    tbody.appendChild(tr);
  });
}
document.getElementById('btnExportJson').addEventListener('click', function () {
  var blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'one-sheet-report-' + toISO(new Date()) + '.json';
  a.click();
  URL.revokeObjectURL(a.href);
});
document.getElementById('importJsonInput').addEventListener('change', function (e) {
  var file = e.target.files[0];
  if (!file) return;
  var reader = new FileReader();
  reader.onload = function () {
    try {
      var data = JSON.parse(reader.result);
      if (!data || !data.profile || !data.reports) throw new Error('format tidak dikenal');
      state = data;
      state.pendingChanges = state.pendingChanges || 0;
      saveData(); renderAll();
      alert('Data berhasil diimpor.');
    } catch (err) { alert('Gagal mengimpor: file JSON tidak valid.'); }
  };
  reader.readAsText(file);
  e.target.value = '';
});
document.getElementById('btnMarkShared').addEventListener('click', function () {
  state.pendingChanges = 0;
  saveData();
  alert('Penghitung perubahan belum dibagikan diatur ulang.');
});

/* ---------- Profil ---------- */
function renderProfil() {
  var p = state.profile;
  document.getElementById('pfNama').value = p.nama || '';
  document.getElementById('pfBatch').value = p.batch || '';
  document.getElementById('pfPosisi').value = p.posisi || '';
  document.getElementById('pfLokasi').value = p.lokasi || '';
  document.getElementById('pfMentor').value = p.mentor || '';
  document.getElementById('pfMentorJabatan').value = p.mentorJabatan || '';
  document.getElementById('pfDiketahui').value = p.diketahui || '';
  document.getElementById('pfDiketahuiJabatan').value = p.diketahuiJabatan || '';
}
document.getElementById('profileForm').addEventListener('submit', function (e) {
  e.preventDefault();
  state.profile = {
    nama: document.getElementById('pfNama').value.trim(),
    batch: document.getElementById('pfBatch').value.trim(),
    posisi: document.getElementById('pfPosisi').value.trim(),
    lokasi: document.getElementById('pfLokasi').value.trim(),
    mentor: document.getElementById('pfMentor').value.trim(),
    mentorJabatan: document.getElementById('pfMentorJabatan').value.trim(),
    diketahui: document.getElementById('pfDiketahui').value.trim(),
    diketahuiJabatan: document.getElementById('pfDiketahuiJabatan').value.trim()
  };
  markChanged();
  renderLaporan();
  alert('Profil tersimpan.');
});

/* ---------- tab & init ---------- */
function switchTab(name) {
  document.querySelectorAll('.tab').forEach(function (b) {
    b.classList.toggle('active', b.dataset.tab === name);
  });
  document.querySelectorAll('.tab-panel').forEach(function (s) {
    s.hidden = s.id !== 'tab-' + name;
  });
  if (name === 'rekap') renderRekap();
  if (name === 'profil') renderProfil();
}
document.querySelectorAll('.tab').forEach(function (b) {
  b.addEventListener('click', function () { switchTab(b.dataset.tab); });
});
function renderAll() { renderLaporan(); renderRekap(); renderProfil(); }
renderNet();
renderPending();
renderAll();
