// db/database.js
const sqlite3 = require("sqlite3").verbose();

const db = new sqlite3.Database("./aset.db", (err) => {
  if (err) {
    console.error("Gagal konek ke database:", err.message);
  } else {
    console.log("Terhubung ke database aset.db");
  }
});

module.exports = db;
