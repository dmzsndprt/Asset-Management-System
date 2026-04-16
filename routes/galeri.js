const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const db = require("../db/database");

// Konfigurasi penyimpanan
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/"); // Folder penyimpanan
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    cb(null, Date.now() + ext); // Nama unik
  }
});

const upload = multer({ storage });

// GET semua foto galeri
router.get("/", (req, res) => {
  const sql = `SELECT * FROM galeri_aset`;
  db.all(sql, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// POST upload foto
router.post("/upload", upload.single("foto"), (req, res) => {
  const { kode } = req.body;
  const filePath = `/uploads/${req.file.filename}`;

  // Cek apakah foto untuk kode ini sudah ada
  const checkSql = `SELECT * FROM galeri_aset WHERE kode = ?`;
  db.get(checkSql, [kode], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });

    if (row) {
      // Update foto jika sudah ada
      const updateSql = `UPDATE galeri_aset SET foto = ?, tanggal_upload = CURRENT_TIMESTAMP WHERE kode = ?`;
      db.run(updateSql, [filePath, kode], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Foto diperbarui", path: filePath });
      });
    } else {
      // Insert baru
      const insertSql = `INSERT INTO galeri_aset (kode, foto) VALUES (?, ?)`;
      db.run(insertSql, [kode, filePath], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Foto ditambahkan", path: filePath });
      });
    }
  });
});

//upload batch
router.post("/upload-batch", upload.array("fotos"), async (req, res) => {
  try {
    const stmt = db.prepare(`
      INSERT INTO galeri_aset (kode, foto, tanggal_upload)
      VALUES (?, ?, datetime('now'))
      ON CONFLICT(kode) DO UPDATE SET
        foto = excluded.foto,
        tanggal_upload = excluded.tanggal_upload
    `);

    for (const file of req.files) {
      const namaFile = file.originalname;
      const kode = namaFile.split(".")[0]; // "PNM001.jpg" -> "PNM001"
      const pathFoto = `/uploads/${file.filename}`; // public path untuk frontend

      stmt.run(kode, pathFoto);
    }

    stmt.finalize();

    res.json({ message: "Batch upload sukses", jumlah: req.files.length });
  } catch (err) {
    console.error("Upload batch gagal:", err.message);
    res.status(500).json({ error: "Gagal upload batch" });
  }
});


module.exports = router;