app.delete("/api/history/:id", (req, res) => {
    const { id } = req.params;

    // Pastikan ID diberikan
    if (!id) {
        return res.status(400).json({ error: "ID diperlukan untuk menghapus history" });
    }

    const deleteQuery = "DELETE FROM peminjaman WHERE transaksi_id = ?";

    db.run(deleteQuery, [id], function (err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        if (this.changes === 0) {
            return res.status(404).json({ error: "History tidak ditemukan" });
        }

        res.json({ message: "History berhasil dihapus" });
    });
});

