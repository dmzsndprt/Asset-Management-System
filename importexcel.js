const sqlite3 = require("sqlite3").verbose();
const xlsx = require("xlsx");

// 1. Buka database SQLite
const db = new sqlite3.Database("./aset.db");

// 2. Buka file Excel
const workbook = xlsx.readFile("data_aset.xlsx"); // Ganti dengan nama file Excel
const sheetName = workbook.SheetNames[0]; // Ambil sheet pertama
const data = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]); // Konversi ke JSON

// 3. Masukkan data ke database
db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS aset (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nama TEXT,
            kode TEXT UNIQUE,
            pemegang TEXT,
            status TEXT,
            keterangan TEXT,
            tanggal_pinjam TEXT,
            tanggal_kembali TEXT,
            tanda_tangan BLOB
        )
    `);
    

    const stmt = db.prepare("INSERT INTO aset (nama, kode, pemegang, status, keterangan, tanggal_pinjam, tanggal_kembali, tanda_tangan) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");

data.forEach(row => {
    stmt.run(
        row["Nama Barang"],
        row["Kode Barang"],
        row["Pemegang"] || "",
        row["Status"],
        row["Keterangan"] || "",
        row["Tanggal Pinjam"] && row["Tanggal Pinjam"] !== "-" ? row["Tanggal Pinjam"] : null,
        row["Tanggal Kembali"] && row["Tanggal Kembali"] !== "-" ? row["Tanggal Kembali"] : null,
        row["Tanda Tangan"] || null // Jika ada kolom tanda tangan di Excel
    );
});

    stmt.finalize();
    console.log("✅ Data aset berhasil diimport dari Excel!");
});

// 4. Tutup database
db.close();
