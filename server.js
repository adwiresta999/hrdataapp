const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
app.use(session({
  secret: process.env.SESSION_SECRET || 'rahasia-hr-app-2024',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 8 } // 8 jam
}));

// =====================
// DATA (simpan di memory, cukup untuk pemula)
// =====================

// Akun pengguna — password sudah di-hash
// Default: admin / admin123  |  user / user123
const users = [
  { id: 1, username: 'admin', password: bcrypt.hashSync('admin123', 10), role: 'admin', nama: 'Administrator' },
  { id: 2, username: 'user',  password: bcrypt.hashSync('user123', 10),  role: 'user',  nama: 'Staff HR' },
];

let karyawan = [
  { id: 'KRY-001', nama: 'Andi Pratama',  jabatan: 'Frontend Developer', divisi: 'IT',      email: 'andi@company.com', hp: '0812-3456-7890', gaji: '8000000',  status: 'Aktif' },
  { id: 'KRY-002', nama: 'Siti Rahayu',   jabatan: 'HR Manager',         divisi: 'HR',      email: 'siti@company.com', hp: '0813-9876-5432', gaji: '12000000', status: 'Aktif' },
  { id: 'KRY-003', nama: 'Budi Setiawan', jabatan: 'Akuntan',            divisi: 'Finance', email: 'budi@company.com', hp: '0811-2345-6789', gaji: '7500000',  status: 'Non-aktif' },
];
let counter = 4;

function genId() { return 'KRY-' + String(counter++).padStart(3, '0'); }

// =====================
// MIDDLEWARE AUTH
// =====================
function requireLogin(req, res, next) {
  if (req.session.user) return next();
  res.redirect('/login');
}

// =====================
// ROUTES — AUTH
// =====================
app.get('/login', (req, res) => {
  if (req.session.user) return res.redirect('/');
  res.sendFile(__dirname + '/public/login.html');
});

app.post('/login', (req, res) => {
  const { username, password } = req.body;
  const user = users.find(u => u.username === username);
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.json({ ok: false, pesan: 'Username atau password salah!' });
  }
  req.session.user = { id: user.id, username: user.username, role: user.role, nama: user.nama };
  res.json({ ok: true });
});

app.post('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/login');
});

app.get('/api/me', requireLogin, (req, res) => {
  res.json(req.session.user);
});

// =====================
// ROUTES — KARYAWAN
// =====================
app.get('/', requireLogin, (req, res) => {
  res.sendFile(__dirname + '/public/index.html');
});

app.get('/api/karyawan', requireLogin, (req, res) => {
  res.json(karyawan);
});

app.post('/api/karyawan', requireLogin, (req, res) => {
  const { nama, jabatan, divisi, email, hp, gaji, status } = req.body;
  if (!nama || !jabatan || !divisi) return res.json({ ok: false, pesan: 'Nama, jabatan, divisi wajib diisi!' });
  const baru = { id: genId(), nama, jabatan, divisi, email: email||'', hp: hp||'', gaji: gaji||'', status: status||'Aktif' };
  karyawan.push(baru);
  res.json({ ok: true, data: baru });
});

app.put('/api/karyawan/:id', requireLogin, (req, res) => {
  const idx = karyawan.findIndex(k => k.id === req.params.id);
  if (idx === -1) return res.json({ ok: false, pesan: 'Data tidak ditemukan' });
  karyawan[idx] = { ...karyawan[idx], ...req.body };
  res.json({ ok: true, data: karyawan[idx] });
});

app.delete('/api/karyawan/:id', requireLogin, (req, res) => {
  if (req.session.user.role !== 'admin') return res.json({ ok: false, pesan: 'Hanya admin yang bisa hapus data!' });
  karyawan = karyawan.filter(k => k.id !== req.params.id);
  res.json({ ok: true });
});

app.listen(PORT, () => console.log(`Server berjalan di http://localhost:${PORT}`));
