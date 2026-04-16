document.addEventListener("DOMContentLoaded", () => {
    isiDropdownFilter();
    loadAsetData();

    // Pas user ubah filter
    document.getElementById("filterKategori").addEventListener("change", loadAsetData);
    document.getElementById("filterStatus").addEventListener("change", loadAsetData);
});

async function isiDropdownFilter() {
    try {
        const response = await fetch("http://asm-hcd.tail18f09f.ts.net:3000/api/aset");
        const data = await response.json();

        const kategoriSet = new Set(); // isinya dari 'keterangan'
        const statusSet = new Set();

        data.forEach(aset => {
            if (aset.keterangan) kategoriSet.add(aset.keterangan); // ← ganti dari .kategori
            if (aset.status) statusSet.add(aset.status);
        });

        const filterKategori = document.getElementById("filterKategori");
        const filterStatus = document.getElementById("filterStatus");

        kategoriSet.forEach(kat => {
            const opt = document.createElement("option");
            opt.value = kat;
            opt.textContent = kat;
            filterKategori.appendChild(opt);
        });

        statusSet.forEach(st => {
            const opt = document.createElement("option");
            opt.value = st;
            opt.textContent = st;
            filterStatus.appendChild(opt);
        });

    } catch (error) {
        console.error("Gagal isi dropdown filter:", error);
    }
}

// **Load Data Aset dari Route Baru (hanya yang belum opname)**
async function loadAsetData(retry = 3) {
    const filterKategori = document.getElementById("filterKategori").value;
    const filterStatus = document.getElementById("filterStatus").value;

    // TAMPILKAN LOADING
    Swal.fire({
        title: 'Memuat data aset...',
        didOpen: () => Swal.showLoading(),
        allowOutsideClick: false,
        allowEscapeKey: false,
        showConfirmButton: false,
    });

    try {
        const response = await fetch("http://asm-hcd.tail18f09f.ts.net:3000/api/aset-untuk-opname");
        const asetList = await response.json();
        const tableBody = document.getElementById("asetTable");
        tableBody.innerHTML = "";

        const filteredList = asetList.filter(aset => {
            const matchKategori = !filterKategori || aset.keterangan === filterKategori;
            const matchStatus = !filterStatus || aset.status === filterStatus;
            return matchKategori && matchStatus;
        });

        filteredList.forEach((aset, index) => {
            const row = `
                <tr>
                    <td>${index + 1}</td> 
                    <td>${aset.keterangan || ""}</td>
                    <td>${aset.kode}</td>
                    <td>${aset.nama}</td>
                    <td>${aset.pemegang || "-"}</td>
                    <td>${aset.tanggal_pinjam || "-"}</td>
                    <td>${aset.status || "-"}</td>
                    <td>
                        <select id="status-${aset.kode}">
                            <option value="Tersedia" ${aset.status === "Tersedia" ? "selected" : ""}>Tersedia</option>
                            <option value="Dipinjam" ${aset.status === "Dipinjam" ? "selected" : ""}>Dipinjam</option>
                            <option value="Rusak" ${aset.status === "Rusak" ? "selected" : ""}>Rusak</option>
                            <option value="Tidak Tersedia" ${aset.status === "Tidak Tersedia" ? "selected" : ""}>Tidak Tersedia</option>
                            <option value="Hilang" ${aset.status === "Hilang" ? "selected" : ""}>Hilang</option>
                        </select>
                    </td>
                    <td><input type="text" id="addketerangan-${aset.kode}" placeholder="Catatan tambahan"></td>
                    <td><button onclick="simpanOpname('${aset.kode}', '${aset.nama}', '${aset.keterangan}', '${aset.pemegang}', '${aset.tanggal_pinjam}', '${aset.status}')">Simpan</button></td>
                </tr>
            `;
            tableBody.innerHTML += row;
        });

    } catch (error) {
        console.error("Error:", error);
        Swal.fire("Gagal", "Gagal memuat data aset!", "error");
    } finally {
        // TUTUP LOADING
        Swal.close();
    }
}

//reset opname
document.getElementById("resetOpnameBtn").addEventListener("click", async () => {
    const konfirmasi = confirm("Apakah kamu yakin ingin mereset stock opname? Semua aset akan muncul kembali.");

    if (!konfirmasi) return;

    try {
        const response = await fetch("http://asm-hcd.tail18f09f.ts.net:3000/api/reset-opname", {
            method: "POST",
        });

        const result = await response.json();
        console.log("Hasil reset:", result);

        if (!response.ok) throw new Error("Gagal reset!");

        alert("Stock opname berhasil di-reset. Semua aset akan muncul kembali.");
        loadAsetData(); // Refresh list setelah reset

    } catch (error) {
        console.error("Error saat reset:", error);
        alert("Terjadi kesalahan saat reset. Coba lagi nanti.");
    }
});

// **Simpan Perubahan Status & Tambah ke History**
async function simpanOpname(kode, nama, keterangan, pemegang, tanggal_pinjam, status_awal) {
    const statusAkhir = document.getElementById(`status-${kode}`).value;
    const addketerangan = document.getElementById(`addketerangan-${kode}`).value.trim();

    const data = { 
        kode, 
        nama, 
        pemegang: pemegang || "-", 
        tanggal_pinjam: tanggal_pinjam || "-", 
        keterangan: keterangan || "-", 
        status_awal, 
        status_akhir: statusAkhir, 
        addketerangan: addketerangan || "-" 
    };

    console.log("Data dikirim ke backend:", data); // Debugging

    try {
        const response = await fetch("http://asm-hcd.tail18f09f.ts.net:3000/api/stock-opname", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
        });

        const result = await response.json();
        console.log("Response dari server:", result);

        if (!response.ok) throw new Error(`Gagal menyimpan data! Status: ${response.status}`);

        alert("Stock Opname berhasil disimpan!");

    } catch (error) {
        console.error("Error saat simpanOpname:", error);
        alert("Terjadi kesalahan, coba lagi!");
    } finally {
        Swal.close(); // Tutup loading
        // Delay sebentar untuk memastikan backend selesai update, lalu refresh data aset
        await new Promise(resolve => setTimeout(resolve, 300));
        loadAsetData(); // reload tabel agar aset yang sudah disimpan hilang
    }
}

//search aset Opname
function searchAset() {
    let input = document.getElementById("searchAset").value.toLowerCase();
    let table = document.getElementById("asetTable");
    let rows = table.getElementsByTagName("tr");

    for (let i = 0; i < rows.length; i++) {
        let rowData = rows[i].textContent.toLowerCase();
        if (rowData.includes(input)) {
            rows[i].style.display = "";
        } else {
            rows[i].style.display = "none";
        }
    }
}
