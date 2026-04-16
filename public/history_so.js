
// **Load History Stock Opname**
async function loadStockOpnameHistory() {
    await new Promise(resolve => setTimeout(resolve, 500)); // Delay 500ms sebelum eksekusi
    const tableBody = document.getElementById("historyOpname");
    if (!tableBody) {
        console.warn("Halaman ini tidak memiliki tabel history, loadStockOpnameHistory dibatalkan.");
        return;
    }

    try {
        const response = await fetch("http://asm-hcd.tail18f09f.ts.net:3000/api/stock-opname");
        let history = await response.json();

        const selectedMonth = document.getElementById("filterBulan")?.value || "all";
        if (selectedMonth !== "all") {
            history = history.filter(item => {
                const bulanData = item.tanggal_opname.split("-")[1];
                return bulanData === selectedMonth;
            });
        }

        tableBody.innerHTML = "";

        history.forEach((item, index) => {
            const row = `
                <tr> 
                    <td>${index + 1}</td> 
                    <td>${item.keterangan || "-"}</td>
                    <td>${item.kode}</td>
                    <td>${item.nama}</td>
                    <td>${item.pemegang && item.pemegang !== "null" ? item.pemegang : "-"}</td>
                    <td>${item.tanggal_pinjam && item.tanggal_pinjam !== "null" ? item.tanggal_pinjam : "-"}</td>
                    <td>${item.status_awal}</td>
                    <td>${item.status_akhir}</td>
                    <td>${item.addketerangan || "-"}</td>
                    <td>${item.tanggal_opname}</td>
                    <td><button onclick="hapusHistoryOpname(${item.id})">🗑️ Hapus</button></td>
                </tr>
            `;
            tableBody.innerHTML += row;
        });

    } catch (error) {
        console.error("Error saat memuat history stock opname:", error);
        alert("Gagal memuat data history stock opname!");
    }
}


// Set default filter ke bulan saat ini saat halaman pertama kali dimuat
document.addEventListener("DOMContentLoaded", () => {
    const currentMonth = new Date().getMonth() + 1;
    document.getElementById("filterBulan").value = currentMonth < 10 ? `0${currentMonth}` : `${currentMonth}`;
    loadStockOpnameHistory();
});
async function downloadStockOpnamePDF() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: "landscape", format: "a3" });

    const bulan = document.getElementById("bulanFilter").value;
    const table = document.getElementById("historyOpname");

    if (!table || table.rows.length === 0) {
        alert("Tidak ada data untuk diunduh!");
        return;
    }

    const headers = [
        "No", "Kategori", "Kode Aset", "Nama Aset", "Pemegang",
        "Tanggal Pinjam", "Status Awal", "Status Akhir", "Keterangan", "Tanggal Opname"
    ];

    let data = [];

    // Ambil data langsung dari tabel (tanpa nambah nomor)
    for (let row of table.rows) {
        const tanggalOpname = row.cells[9]?.innerText;
        const bulanData = tanggalOpname?.split("-")[1];

        if (bulan === "all" || bulanData === bulan) {
            let rowData = [];
            for (let cell of row.cells) {
                rowData.push(cell.innerText.trim());
            }
            data.push(rowData);
        }
    }

    if (data.length === 0) {
        alert("Tidak ada data untuk bulan yang dipilih!");
        return;
    }

    const namaBulan = document.getElementById("bulanFilter").selectedOptions[0].text;
    const judul = bulan === "all"
        ? "Laporan Semua Data Stock Opname"
        : `Laporan Stock Opname Bulan ${namaBulan}`;
    doc.text(judul, 14, 10);

    doc.autoTable({
        head: [headers],
        body: data,
        startY: 20,
        theme: "grid",
        styles: {
            fontSize: 8,
            overflow: 'linebreak',
            halign: 'center',
            valign: 'top',
            cellPadding: 5,
        },
        headStyles: {
            fontSize: 10,
            fillColor: [0, 123, 255],
            halign: 'center',
            valign: 'middle',
        },
        columnStyles: {
            0: { cellWidth: 15 },   // No
            1: { cellWidth: 35 },   // Kategori
            2: { cellWidth: 30 },   // Kode Aset
            3: { cellWidth: 50 },   // Nama Aset
            4: { cellWidth: 40 },   // Pemegang
            5: { cellWidth: 35 },   // Tanggal Pinjam
            6: { cellWidth: 30 },   // Status Awal
            7: { cellWidth: 30 },   // Status Akhir
            8: { cellWidth: 60 },   // Keterangan
            9: { cellWidth: 60 },   // Tanggal Opname
        },
        margin: { left: 10, right: 10 },
        tableWidth: "auto",
        rowPageBreak: 'avoid',
    });

    const namaFile = bulan === "all"
        ? "History_Stock_Opname_All.pdf"
        : `History_Stock_Opname_${bulan}.pdf`;

    doc.save(namaFile);
}


// **Hapus History Stock Opname**
async function hapusHistoryOpname(id) {
    Swal.fire({
        title: 'Apakah Anda yakin?',
        text: "Data stock opname ini akan dihapus!",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Ya, hapus!',
        cancelButtonText: 'Batal',
        customClass: {
            popup: 'swal-popup', // Tambahkan kelas custom untuk popup
            title: 'swal-title', // Tambahkan kelas custom untuk judul
            content: 'swal-content', // Tambahkan kelas custom untuk konten
            confirmButton: 'btn-confirm-custom',
            cancelButton: 'btn-cancel-custom'
        }
    }).then(async (result) => {
        if (result.isConfirmed) {
            try {
                const response = await fetch(`http://asm-hcd.tail18f09f.ts.net:3000/api/stock-opname/${id}`, {
                    method: "DELETE",
                });

                const result = await response.json();
                console.log("Response dari server:", result);

                if (!response.ok) throw new Error(result.message || "Gagal menghapus data!");

                Swal.fire({
                    icon: 'success',
                    title: 'Berhasil!',
                    text: 'Data berhasil dihapus.',
                    timer: 1500,
                    showConfirmButton: false
                });

                // Delay sebelum refresh
                setTimeout(() => {
                    loadStockOpnameHistory();
                }, 1500);
            } catch (error) {
                console.error("Terjadi kesalahan saat menghapus data:", error);
                Swal.fire({
                    icon: 'error',
                    title: 'Gagal!',
                    text: error.message || 'Terjadi kesalahan saat menghapus data.'
                });
            }
        }
    });
}

