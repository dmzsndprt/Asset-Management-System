const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const multer = require('multer');
const path = require("path");
const xlsx = require('xlsx');
const cors = require("cors");
const session = require("express-session");
const app = express();
const port = 3000;
const db = require("./db/database");
// Setup multer untuk upload file
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });
const galeriRoutes = require("./routes/galeri");

// Middleware untuk parsing JSON
app.use(express.json());
app.use(cors({
    origin: "*", // Izinkan akses dari mana saja (ubah jika perlu)
    methods: "GET,POST,PUT,DELETE",
    allowedHeaders: "Content-Type"
}));
app.use(express.static("public"));
app.use("/uploads", express.static("uploads")); // Biar bisa akses gambar
app.use("/api/galeri_aset", galeriRoutes);

// Ambil semua aset
app.get("/api/aset", (req, res) => {
    const query = "SELECT * FROM aset";

    db.all(query, [], (err, rows) => {
        if (err) {
        
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

app.get("/api/aset/:id", (req, res) => {
    const id = parseInt(req.params.id);
    const query = "SELECT * FROM aset WHERE id = ?";

    db.get(query, [id], (err, row) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        if (!row) {
            res.status(404).json({ error: "Aset tidak ditemukan" });
            return;
        }
        res.json(row);
    });
});

// Tambah aset baru
app.post("/api/aset", (req, res) => {
    const { nama, kode, pemegang, status, keterangan, tanggal_pinjam, tanggal_kembali } = req.body;
    db.run(`INSERT INTO aset (nama, kode, pemegang, status, keterangan, tanggal_pinjam, tanggal_kembali) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [nama, kode, pemegang, status, keterangan, tanggal_pinjam, tanggal_kembali],
        function (err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ id: this.lastID });
        }
    );
});

// EDIT ASET
app.put('/api/aset/:id', (req, res) => {
    const { id } = req.params;
    const { nama, kode, pemegang, status, tanggal_pinjam, tanggal_estimasi_kembali, keterangan_status, keterangan } = req.body;

    console.log("Data yang diterima untuk update:", req.body); // Cek apakah data masuk

    const query = `UPDATE aset SET nama=?, kode=?, pemegang=?, status=?, tanggal_pinjam=?, tanggal_estimasi_kembali=?, keterangan_status=?, keterangan=? WHERE id=?`;

    db.run(query, [nama, kode, pemegang, status, tanggal_pinjam, tanggal_estimasi_kembali, keterangan_status, keterangan, id], function (err) {
        if (err) {
            console.error("Gagal update aset:", err);
            return res.status(500).json({ error: "Gagal update aset" });
        }
        res.json({ message: "Aset berhasil diupdate" });
    });
});

// HAPUS ASET
app.delete("/api/aset/:id", (req, res) => {
    const id = req.params.id;
    db.run("DELETE FROM aset WHERE id = ?", [id], function (err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: "Aset berhasil dihapus" });
    });
});

// Peminjaman Aset
app.post("/api/peminjaman", (req, res) => {
    console.log("Data yang diterima dari frontend:", req.body); // Debugging

    const { transaksi_id, asetIds, pemegang, tanggal_pinjam, tanggal_estimasi_kembali, tanda_tangan, nama_event } = req.body;

    if (!transaksi_id) {
        return res.status(400).json({ error: "transaksi_id tidak dikirim!" });
    }
    if (!Array.isArray(asetIds) || asetIds.length === 0) {
        return res.status(400).json({ error: "asetIds harus berupa array dan tidak boleh kosong" });
    }

    // Query untuk update aset yang dipinjam + transaksi_id
    const query = `
    UPDATE aset 
    SET pemegang = ?, status = 'Dipinjam', tanggal_pinjam = ?, tanggal_estimasi_kembali = ?, tanda_tangan = ?, transaksi_id = ?, nama_event = ? 
    WHERE id IN (${asetIds.map(() => "?").join(",")})`;

    db.run(query, [pemegang, tanggal_pinjam, tanggal_estimasi_kembali, tanda_tangan, transaksi_id, nama_event, ...asetIds], function (err){
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: "Aset berhasil dipinjam", transaksi_id });
    });
});

/// Pengembalian Aset dengan Validasi Status Aset
app.get("/api/detail_peminjaman/:transaksi_id", (req, res) => {
    const { transaksi_id } = req.params;

    console.log("Request data aset untuk transaksi:", transaksi_id); // Debugging

    const query = `SELECT kode, nama FROM aset WHERE transaksi_id = ?`;

    db.all(query, [transaksi_id], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        console.log("Hasil query aset:", rows); // Debugging

        if (rows.length === 0) {
            return res.status(404).json({ error: "Tidak ada aset dalam transaksi ini." });
        }

        res.json({ aset: rows });
    });
});


//Ngembaliin Aset
// Pengembalian Aset dengan Validasi List
app.put("/api/pengembalian/:transaksi_id", (req, res) => {
    const { transaksi_id } = req.params;
    const { tanda_tangan_pengembalian, tanda_tangan_pic, aset_validasi, nama_pic, nama_pengembali } = req.body;
    const tanggal_pengembalian = new Date().toISOString().split("T")[0]; // YYYY-MM-DD

    if (!transaksi_id) {
        return res.status(400).json({ error: "transaksi_id diperlukan untuk pengembalian aset" });
    }
    if (!aset_validasi || Object.keys(aset_validasi).length === 0) {
        return res.status(400).json({ error: "aset_validasi diperlukan untuk validasi aset" });
    }

    const selectQuery = `
        SELECT a.kode, a.nama, a.transaksi_id, a.pemegang, a.tanggal_pinjam, a.tanda_tangan, a.nama_event
        FROM aset a
        WHERE a.transaksi_id = ?`;

    db.all(selectQuery, [transaksi_id], (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (!rows || rows.length === 0) {
            return res.status(404).json({ error: "Tidak ada aset dengan transaksi_id ini" });
        }

        console.log("Aset yang dikembalikan:", rows);
        let daftarAsetHistory = [];
        let statusPeminjaman = "Selesai";

        rows.forEach(row => {
            const kondisi = aset_validasi[row.kode] || "Belum dikembalikan";
            daftarAsetHistory.push(`${row.kode} - ${row.nama} - ${kondisi}`);
            if (kondisi !== "Baik") {
                statusPeminjaman = "Bermasalah";
            }
        });

        const nama_event = rows[0].nama_event || "";

        const insertHistoryQuery = `
        INSERT INTO peminjaman (
            transaksi_id,
            pemegang,
            nama,
            tanggal_pinjam,
            tanggal_pengembalian,
            tanda_tangan,
            tanda_tangan_pengembalian,
            tanda_tangan_pic,
            status,
            nama_event,
            nama_pic,
            nama_pengembali
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    
        db.run(
            insertHistoryQuery,
            [
                transaksi_id,
                rows[0].pemegang,
                daftarAsetHistory.join(", "),
                rows[0].tanggal_pinjam,
                tanggal_pengembalian,
                rows[0].tanda_tangan,
                tanda_tangan_pengembalian,
                tanda_tangan_pic,
                statusPeminjaman,
                nama_event,
                nama_pic || "",
                nama_pengembali || ""
            ],
            function (insertErr) {
                if (insertErr) {
                    return res.status(500).json({ error: insertErr.message });
                }

                console.log("✅ Data peminjaman disimpan ke history");

                // Proses update setiap aset
               // Update status aset sesuai dengan dropdown
               rows.forEach(row => {
                const kondisiValidasi = aset_validasi[row.kode];
            
                // Skip update kalau masih dipinjam (tidak dicentang)
                if (!kondisiValidasi || kondisiValidasi.startsWith("Masih Dipinjam")) {
                    console.log(`⏭️ Aset ${row.kode} masih dipinjam, tidak diupdate.`);
                    return;
                }
            
                // Aset dikembalikan → update status & reset kolom peminjaman
                let status = "";
                if (kondisiValidasi === "Baik") {
                    status = "Tersedia";
                } else if (kondisiValidasi === "Rusak") {
                    status = "Rusak";
                } else if (kondisiValidasi === "Hilang") {
                    status = "Hilang";
                }
            
                let updateQuery = `
                    UPDATE aset
                    SET pemegang = NULL,
                        status = ?,
                        tanggal_pinjam = NULL,
                        tanggal_kembali = NULL,
                        tanggal_estimasi_kembali = NULL,
                        tanda_tangan = NULL,
                        tanda_tangan_pengembalian = NULL,
                        transaksi_id = NULL,
                        nama_event = NULL
                    WHERE kode = ?`;
                let updateParams = [status, row.kode];
            
                db.run(updateQuery, updateParams, function (updateErr) {
                    if (updateErr) {
                        console.error(`❌ Gagal update aset ${row.kode}:`, updateErr.message);
                    } else {
                        console.log(`✅ Aset ${row.kode} diupdate menjadi ${status}`);
                    }
                });
            });           

                res.json({ message: "Aset berhasil diproses dan disimpan ke history" });
            }
        );
    });
});

// Ambil daftar peminjam (hanya aset yang sedang dipinjam)
app.get("/api/peminjam", (req, res) => {
    const query = "SELECT * FROM aset WHERE status = 'Dipinjam'";

    db.all(query, [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

//tampil history
app.get("/api/history", (req, res) => {
    const { year, month } = req.query;

    let sql = `
        SELECT transaksi_id, pemegang, nama_event, GROUP_CONCAT(nama) AS daftar_aset, 
               tanggal_pinjam, tanggal_pengembalian, 
               tanda_tangan, tanda_tangan_pengembalian, tanda_tangan_pic,
               nama_pic, nama_pengembali
        FROM peminjaman
    `;
    let params = [];

    if (year && month) {
        sql += " WHERE strftime('%Y', tanggal_pinjam) = ? AND strftime('%m', tanggal_pinjam) = ?";
        params.push(year, month.padStart(2, "0"));
    }

    sql += " GROUP BY transaksi_id ORDER BY tanggal_pinjam DESC";

    db.all(sql, params, (err, rows) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(rows);
    });
});


app.delete("/api/history/:transaksi_id", (req, res) => {
    const { transaksi_id } = req.params;

    // Pastikan transaksi_id diberikan
    if (!transaksi_id) {
        return res.status(400).json({ error: "Transaksi ID diperlukan untuk menghapus history" });
    }

    const deleteQuery = "DELETE FROM peminjaman WHERE transaksi_id = ?";

    db.run(deleteQuery, [transaksi_id], function (err) {
        if (err) {
            console.error("Gagal menghapus history:", err.message);
            return res.status(500).json({ error: "Terjadi kesalahan saat menghapus history" });
        }

        if (this.changes === 0) {
            return res.status(404).json({ error: "History tidak ditemukan" });
        }

        res.json({ message: `History dengan Transaksi ID ${transaksi_id} berhasil dihapus` });
    });
});

// Endpoint login
app.post("/api/login", (req, res) => {
    const { username, password } = req.body;
    const sql = "SELECT * FROM admin WHERE username = ? AND password = ?";

    db.get(sql, [username, password], (err, row) => {
        if (err) {
            res.status(500).json({ success: false, message: "Database error" });
        } else if (row) {
            res.json({ success: true, message: "Login berhasil!" });
        } else {
            res.status(401).json({ success: false, message: "Username atau password salah!" });
        }
    });
});

//NEW STOCK OPNAME RUTE
// Route baru untuk ambil hanya aset yang belum distock opname
app.get("/api/aset-untuk-opname", (req, res) => {
    const query = "SELECT * FROM aset WHERE sudah_opname = 0";

    db.all(query, [], (err, rows) => {
        if (err) {
            console.error("Error ambil data aset untuk opname:", err.message);
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

//Stock Opname History logic
app.post("/api/stock-opname", (req, res) => {
    console.log("Data diterima dari frontend:", req.body);

    const { kode, nama, pemegang, tanggal_pinjam, keterangan, status_awal, status_akhir, addketerangan } = req.body;

    if (!kode || !nama) {
        return res.status(400).json({ error: "Kode dan nama aset wajib diisi!" });
    }

    console.log(`Simpan ke history: kode=${kode}, nama=${nama}, pemegang=${pemegang}, tanggal_pinjam=${tanggal_pinjam}, status_awal=${status_awal}, status_akhir=${status_akhir}, addketerangan=${addketerangan}`);

    db.run(
        "UPDATE aset SET status = ?, sudah_opname = 1 WHERE kode = ?",
        [status_akhir, kode],
        (err) => {
            if (err) {
                console.error("Error update aset:", err.message);
                return res.status(500).json({ error: err.message });
            }

            db.run(
                "INSERT INTO history_stock_opname (kode, nama, pemegang, tanggal_pinjam, keterangan, status_awal, status_akhir, addketerangan, tanggal_opname) VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now', 'localtime'))",
                [kode, nama, pemegang || "-", tanggal_pinjam || "-", keterangan || "-", status_awal, status_akhir, addketerangan || "-"],
                (err) => {
                    if (err) {
                        console.error("Error insert history:", err.message);
                        return res.status(500).json({ error: err.message });
                    }
                    console.log("Stock opname berhasil disimpan!");
                    res.json({ message: "Stock opname berhasil!" });
                }
            );
        }
    );
});

//reset stock opname status
app.post("/api/reset-opname", (req, res) => {
    db.run("UPDATE aset SET sudah_opname = 0", (err) => {
        if (err) {
            console.error("Gagal reset:", err.message);
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: "Stock opname berhasil di-reset." });
    });
});

//Fetch History
app.get("/api/stock-opname", (req, res) => {
    console.log("Mengambil history stock opname"); // Debugging

    db.all("SELECT * FROM history_stock_opname ORDER BY tanggal_opname DESC", [], (err, rows) => {
        if (err) {
            console.error("Error ambil history:", err.message);
            return res.status(500).json({ error: err.message });
        }
        console.log("Data history:", rows); // Debugging
        res.json(rows);
    });
});

//delete history stock opname
app.delete("/api/stock-opname/:id", (req, res) => {
    const { id } = req.params;
    console.log(`Menerima request hapus untuk ID: ${id}`); // Debugging

    const db = new sqlite3.Database("Aset.db");
    const idNum = parseInt(req.params.id, 10);
    db.run("DELETE FROM history_stock_opname WHERE id = ?", [idNum], function (err) {
    
        if (err) {
            console.error("❌ Gagal menghapus history (SQL Error):", err);
            return res.status(500).json({ message: "Gagal menghapus history!" });
        } 
        if (this.changes === 0) {
            console.warn("⚠️ ID tidak ditemukan dalam database!");
            return res.status(404).json({ message: "Data tidak ditemukan!" });
        }

        console.log("✅ History berhasil dihapus!");
        return res.json({ message: "History berhasil dihapus!" });
    });

    db.close();
});



app.post("/api/upload-aset", upload.single('file'), (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'File tidak ditemukan' });
        }

        // Pastikan file yang diunggah adalah Excel
        const fileType = req.file.mimetype;
        if (fileType !== 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' && 
            fileType !== 'application/vnd.ms-excel') {
            return res.status(400).json({ error: 'Format file harus Excel (.xlsx atau .xls)' });
        }

        // Baca file Excel
        const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
        const sheetName = workbook.SheetNames[0];
        const data = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);

        if (data.length === 0) {
            return res.status(400).json({ error: 'File Excel kosong atau format tidak sesuai' });
        }

        // Validasi kolom Excel
        const requiredColumns = ['Nama', 'Kode', 'Keterangan'];
        const firstRow = Object.keys(data[0]);

        for (let col of requiredColumns) {
            if (!firstRow.includes(col)) {
                return res.status(400).json({ error: `Kolom '${col}' tidak ditemukan dalam file` });
            }
        }

        db.serialize(() => {
            db.run("BEGIN TRANSACTION"); // Mulai transaksi

            const stmt = db.prepare("INSERT INTO aset (nama, kode, keterangan, status) VALUES (?, ?, ?, ?)");
            data.forEach(row => {
                stmt.run(row.Nama, row.Kode, row.Keterangan, "Tersedia" || '-');
            });
            stmt.finalize();

            db.run("COMMIT", err => {
                if (err) {
                    return res.status(500).json({ error: 'Gagal menyimpan data ke database' });
                }
                res.json({ message: 'Berhasil menambahkan aset!' });
            });
        });

    } catch (error) {
        console.error('Error:', error);
        res.status(500).json({ error: 'Terjadi kesalahan saat memproses file' });
    }
});

// Fungsi Dashboard
app.get("/api/dashboard-data", async (req, res) => {
    try {
        const db = new sqlite3.Database("aset.db");

        // Jumlah aset tersedia vs dipinjam
        const jumlahAset = await new Promise((resolve, reject) => {
            db.all("SELECT status, COUNT(*) as jumlah FROM aset GROUP BY status", [], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        // Statistik peminjaman per hari
        const statistikPeminjaman = await new Promise((resolve, reject) => {
            db.all("SELECT strftime('%Y-%m-%d', tanggal_pinjam) AS hari, COUNT(*) AS jumlah FROM aset WHERE tanggal_pinjam IS NOT NULL GROUP BY hari", [], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        // List peminjam aktif
        const peminjamAktif = await new Promise((resolve, reject) => {
            db.all("SELECT pemegang AS nama_peminjam, GROUP_CONCAT(nama, ', ') AS aset, tanggal_pinjam FROM aset WHERE status = 'Dipinjam' GROUP BY pemegang", [], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        // Jumlah aset per kategori (berdasarkan kolom keterangan)
        const jumlahKategoriAset = await new Promise((resolve, reject) => {
            db.all("SELECT keterangan AS kategori, COUNT(*) AS jumlah FROM aset GROUP BY keterangan", [], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        // 🔥 Jumlah peminjaman bulan ini
        const jumlahPeminjamanBulanIni = await new Promise((resolve, reject) => {
            db.get(`
                SELECT COUNT(*) AS jumlah 
                FROM aset 
                WHERE tanggal_pinjam IS NOT NULL 
                AND strftime('%Y-%m', tanggal_pinjam) = strftime('%Y-%m', 'now')
            `, [], (err, row) => {
                if (err) reject(err);
                else resolve(row.jumlah);
            });
        });

        res.json({ 
            jumlahAset, 
            statistikPeminjaman, 
            peminjamAktif, 
            jumlahKategoriAset,
            jumlahPeminjamanBulanIni
        });
    } catch (error) {
        res.status(500).json({ error: "Terjadi kesalahan saat mengambil data" });
    }
});

//-------------------------//
//Tambah Aset peminjaman list aset tersedia
app.get("/api/aset-tersedia", async (req, res) => {
    try {
        const sql = `SELECT kode, nama FROM aset WHERE transaksi_id IS NULL OR transaksi_id = '' ORDER BY nama`;
        db.all(sql, [], (err, rows) => {
            if (err) {
                return res.status(500).json({ success: false, message: "Gagal mengambil aset tersedia!", error: err.message });
            }
            res.json({ success: true, aset: rows });
        });
    } catch (error) {
        res.status(500).json({ success: false, message: "Terjadi kesalahan!", error: error.message });
    }
});

//Tambah Aset peminjaman
app.post("/api/tambah-aset-transaksi", async (req, res) => {
    const { transaksi_id, asetList } = req.body;

    if (!transaksi_id || !asetList || asetList.length === 0) {
        return res.status(400).json({ success: false, message: "Data tidak lengkap!" });
    }

    try {
        const db = new sqlite3.Database("aset.db");

        // 🔍 CARI DATA TRANSAKSI BERDASARKAN `transaksi_id` DARI ASET
        const transaksiQuery = `SELECT pemegang, tanggal_pinjam, tanggal_estimasi_kembali, nama_event, tanda_tangan FROM aset WHERE transaksi_id = ? LIMIT 1`;

        db.get(transaksiQuery, [transaksi_id], (err, transaksi) => {
            if (err) {
                return res.status(500).json({ success: false, message: "Gagal mengambil data aset!", error: err.message });
            }
            if (!transaksi) {
                return res.status(400).json({ success: false, message: "Transaksi tidak ditemukan di aset!" });
            }

            const { pemegang, tanggal_pinjam, tanggal_estimasi_kembali, nama_event, tanda_tangan } = transaksi;

            console.log("✅ Data Aset Ditemukan:", transaksi);

            // 🔄 UPDATE SETIAP ASET YANG DITAMBAHKAN KE TRANSAKSI INI
            const updateSql = `UPDATE aset SET transaksi_id = ?, pemegang = ?, tanggal_pinjam = ?, tanggal_estimasi_kembali = ?, nama_event = ?, tanda_tangan = ?, status = 'Dipinjam' WHERE kode = ?`;

            let updateErrors = [];
            asetList.forEach(asetKode => {
                db.run(updateSql, [transaksi_id, pemegang, tanggal_pinjam, tanggal_estimasi_kembali, nama_event, tanda_tangan, asetKode], function (err) {
                    if (err) {
                        updateErrors.push(asetKode);
                    }
                });
            });

            if (updateErrors.length > 0) {
                return res.status(500).json({ success: false, message: `Gagal memperbarui aset: ${updateErrors.join(", ")}` });
            }

            res.json({ success: true, message: "Aset berhasil ditambahkan!", pemegang, tanggal_pinjam, tanda_tangan });
        });

    } catch (error) {
        res.status(500).json({ success: false, message: "Terjadi kesalahan!", error: error.message });
    }
});

app.get("/api/transaksi-aktif", async (req, res) => {
    try {
        const sql = `
            SELECT DISTINCT transaksi_id, pemegang, tanggal_pinjam 
            FROM aset 
            WHERE transaksi_id IS NOT NULL
        `;
        db.all(sql, [], (err, rows) => {
            if (err) {
                return res.status(500).json({ success: false, message: "Gagal mengambil transaksi aktif", error: err.message });
            }
            res.json({ success: true, transaksi: rows });
        });
    } catch (error) {
        res.status(500).json({ success: false, message: "Terjadi kesalahan", error: error.message });
    }
});


// Jalankan server
app.listen(3000, "0.0.0.0", () => {
    console.log("Server berjalan di port 3000");
});
