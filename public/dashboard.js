document.addEventListener("DOMContentLoaded", async function () {
    console.log("Dashboard.js Loaded!");
    try {
        const response = await fetch("http://asm-hcd.tail18f09f.ts.net:3000/api/dashboard-data", {
            mode: "cors" // Pastikan mode CORS benar
        });

        if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);

        console.log("Fetching data from API...");
        const data = await response.json();
        console.log("Data dari API:", data);

        // 🟢 1️⃣ Update Tabel Peminjam Aktif
        const tableBody = document.querySelector("#tabelPeminjamAktif tbody");
        if (!tableBody) {
            console.error("Elemen tbody tidak ditemukan!");
            return;
        }

        tableBody.innerHTML = data.peminjamAktif.length === 0 ?
            `<tr><td colspan="4">Tidak ada peminjam aktif</td></tr>` :
            data.peminjamAktif.map((row, index) => 
            `<tr>
                <td>${index + 1}</td>
                <td>${row.nama_peminjam}</td>
                <td>
                   <ul>
                    ${row.aset.split(",").map(aset => `<li>${aset.trim()}</li>`).join("")}
                   </ul>
                </td>          
                <td>${row.tanggal_pinjam || "-"}</td>
            </tr>`).join("");

            
 // 🟢 2️⃣ Update Data Summary
 const totalAset = document.getElementById("totalAset");
 const asetTersedia = document.getElementById("asetTersedia");
 const asetDipinjam = document.getElementById("asetDipinjam");
 const asetRusak = document.getElementById("asetRusak");
 const asetHilang = document.getElementById("asetHilang"); // Tambahkan elemen untuk aset hilang
 const jumlahPeminjamanBulanIni = document.getElementById("jumlahPeminjamanBulanIni");

 if (
     totalAset && asetTersedia && asetDipinjam &&
     asetRusak && asetHilang && jumlahPeminjamanBulanIni // Pastikan elemen aset hilang ada
 ) {
     totalAset.textContent = data.jumlahAset.reduce((sum, row) => sum + row.jumlah, 0);
     asetTersedia.textContent = data.jumlahAset.find(row => row.status.toLowerCase() === "tersedia")?.jumlah || 0;
     asetDipinjam.textContent = data.jumlahAset.find(row => row.status.toLowerCase() === "dipinjam")?.jumlah || 0;
     asetRusak.textContent = data.jumlahAset.find(row => row.status.toLowerCase() === "rusak")?.jumlah || 0;
     asetHilang.textContent = data.jumlahAset.find(row => row.status.toLowerCase() === "hilang")?.jumlah || 0; // Update untuk aset hilang
     jumlahPeminjamanBulanIni.textContent = data.jumlahPeminjamanBulanIni || 0;
 } else {
     console.error("Elemen summary tidak lengkap ditemukan!");
 }

 
        // 🟢 4️⃣ Update Grafik Peminjaman
        const chartPeminjaman = document.getElementById("chartPeminjaman");
        const chartStatusAset = document.getElementById("chartStatusAset");

        if (!chartPeminjaman || !chartStatusAset) {
            console.error("Canvas tidak ditemukan! Pastikan ID canvas benar.");
            return;
        }

        if (chartPeminjaman) {
            const ctx1 = chartPeminjaman.getContext("2d");
            new Chart(ctx1, {
                type: "bar",
                data: {
                    labels: data.statistikPeminjaman.map(row => row.hari),
                    datasets: [{
                        label: "Jumlah Peminjaman",
                        data: data.statistikPeminjaman.map(row => row.jumlah),
                        backgroundColor: "rgba(54, 162, 235, 0.6)",
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        x: { title: { display: true, text: "Hari" } },
                        y: { title: { display: true, text: "Jumlah Peminjaman" }, beginAtZero: true }
                    }
                }
            });
        }

        // 🟢 5️⃣ Update Grafik Status Aset
        if (chartStatusAset) {
            const ctx2 = chartStatusAset.getContext("2d");
            new Chart(ctx2, {
                type: "doughnut",
                data: {
                    labels: ["Tersedia", "Dipinjam", "Rusak", "Lainnya"],
                    datasets: [{
                        data: [
                            data.jumlahAset.find(row => row.status.toLowerCase() === "tersedia")?.jumlah || 0,
                            data.jumlahAset.find(row => row.status.toLowerCase() === "dipinjam")?.jumlah || 0,
                            data.jumlahAset.find(row => row.status.toLowerCase() === "rusak")?.jumlah || 0,
                            data.jumlahAset.filter(row => !["tersedia", "dipinjam", "rusak"].includes(row.status.toLowerCase()))
                                .reduce((total, row) => total + row.jumlah, 0)
                        ],
                        backgroundColor: ["#28a745", "#dc3545", "#ffc107", "#6c757d"]
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { position: "right" } }
                }
            });
        }

    } catch (error) {
        console.error("Gagal mengambil data aset:", error);
    }
});
