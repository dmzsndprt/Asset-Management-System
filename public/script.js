// Buat elemen modal di HTML
const overlay = document.createElement("div");
overlay.id = "modalOverlay";
const modal = document.createElement("div");
modal.id = "editModal";
modal.style.display = "none";
modal.innerHTML = `
<h2>Edit Aset</h2>
<div class="form-container">
  <!-- Kolom Kiri -->
  <div class="form-group">
    <label for="editNama">Nama Barang:</label>
    <input type="text" id="editNama">
  </div>
  <div class="form-group">
    <label for="editKode">Kode Barang:</label>
    <input type="text" id="editKode">
  </div>
  <div class="form-group">
    <label for="editPemegang">Pemegang:</label>
    <input type="text" id="editPemegang">
  </div>
  <div class="form-group">
    <label for="editKeterangan_status">Keterangan/Status:</label>
    <input type="text" id="editKeterangan_status">
  </div>

  <!-- Kolom Kanan -->
  <div class="form-group">
    <label for="editStatus">Status:</label>
    <select id="editStatus">
      <option value="Tersedia">Tersedia</option>
      <option value="Dipinjam">Dipinjam</option>
      <option value="Rusak">Rusak</option>
      <option value="Hilang">Hilang</option>
      <option value="Tidak Tersedia">Tidak Tersedia</option>
    </select>
  </div>
  <div class="form-group">
    <label for="editTanggalPinjam">Tanggal Pinjam:</label>
    <input type="date" id="editTanggalPinjam">
  </div>
  <div class="form-group">
    <label for="editTanggalKembali">Tanggal Kembali:</label>
    <input type="date" id="editTanggalKembali">
  </div>
  <div class="form-group">
    <label for="editKeterangan">Kategori:</label>
    <input type="text" id="editKeterangan">
  </div>
</div>

<!-- Modal Footer -->
<div class="modal-footer">
  <button type="submit" class="modal-button submit" onclick="simpanEdit()">Simpan</button>
  <button type="button" class="modal-button cancel" onclick="tutupModal()">Batal</button>
</div>

`;
document.body.appendChild(modal);
document.body.appendChild(overlay);

let editId = null; // Simpan ID aset yang sedang diedit

function editAset(id) {
    editId = id;
    const modal = document.getElementById("editModal");
    const overlay = document.getElementById("modalOverlay");

    // Reset kelas biar animasi jalan terus
    modal.classList.remove("show", "hide");
    overlay.classList.remove("show", "hide");

    void modal.offsetWidth; // ⬅️ Trigger reflow biar animasi ke-reset

    // Tambahin class show setelah reset
    modal.classList.add("show");
    overlay.classList.add("show");

    modal.style.display = "block";
    overlay.style.display = "block";

    fetch(`http://asm-hcd.tail18f09f.ts.net:3000/api/aset/${id}`)
        .then(response => response.json())
        .then(aset => {
            document.getElementById("editNama").value = aset.nama;
            document.getElementById("editKode").value = aset.kode;
            document.getElementById("editPemegang").value = aset.pemegang || "";
            document.getElementById("editStatus").value = aset.status;
            document.getElementById("editTanggalPinjam").value = aset.tanggal_pinjam || "";
            document.getElementById("editTanggalKembali").value = aset.tanggal_estimasi_kembali || "";
            document.getElementById("editKeterangan").value = aset.keterangan || "";
            document.getElementById("editKeterangan_status").value = aset.keterangan_status || "";
        })
        .catch(error => console.error("Gagal mengambil data aset:", error));
}



// Simpan hasil edit ke database
function simpanEdit() {
    const status = document.getElementById("editStatus").value;

    const updatedData = {
        nama: document.getElementById("editNama").value,
        kode: document.getElementById("editKode").value,
        pemegang: status === "Dipinjam" ? document.getElementById("editPemegang").value : "",  
        status: status,
        tanggal_pinjam: status === "Dipinjam" ? document.getElementById("editTanggalPinjam").value : "",
        tanggal_estimasi_kembali: status === "Dipinjam" ? document.getElementById("editTanggalKembali").value : "",
        keterangan_status: document.getElementById("editKeterangan_status").value || "",
        keterangan: document.getElementById("editKeterangan").value,
        tanda_tangan: status === "Tersedia" ? null : undefined,
    };

    fetch(`http://asm-hcd.tail18f09f.ts.net:3000/api/aset/${editId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedData)
    })
    .then(response => response.json())
    .then(() => {
        tutupModal();
        refreshSetelahEdit(); // ✅ ini yang penting
    })
    .catch(error => console.error("Gagal mengedit aset:", error));
}

function tutupModal() {
    const modal = document.getElementById("editModal");
    const overlay = document.getElementById("modalOverlay");

    modal.classList.remove("show");
    modal.classList.add("hide");

    overlay.classList.remove("show");
    overlay.classList.add("hide");

    setTimeout(() => {
        modal.style.display = "none";
        overlay.style.display = "none";
    }, 300); // Sesuai durasi animasi
}

//FUNGSI UTAMA
function formatTanggal(tanggalStr) {
    if (!tanggalStr) return "-";
    const tanggal = new Date(tanggalStr);
    const tgl = tanggal.getDate();
    const bln = tanggal.getMonth() + 1;
    const thn = tanggal.getFullYear().toString().slice(-2);
    return `${tgl}/${bln}/${thn}`;
}
    document.addEventListener("DOMContentLoaded", () => {
      let data = [];
      let currentKategori = "";
      let currentStatus = "";
      let currentKeyword = "";
  
      const tableBody = document.getElementById("asetList");
      const kategoriDropdown = document.getElementById("filterKategori");
      const statusDropdown = document.getElementById("filterStatus");
      const searchInput = document.getElementById("search");
  
      function isiDropdown() {
        // Isi Kategori
        const kategoriUnik = [...new Set(data.map(a => a.keterangan || "-"))];
        kategoriDropdown.innerHTML = `<option value="">-Filter by Kategori-</option>`;
        kategoriUnik.sort().forEach(kat => {
          const option = document.createElement("option");
          option.value = kat;
          option.textContent = kat;
          kategoriDropdown.appendChild(option);
        });
  
        // Isi Status
        const statusUnik = [...new Set(data.map(a => a.status || "-"))];
        statusDropdown.innerHTML = `<option value="">-Filter by Status-</option>`;
        statusUnik.sort().forEach(sts => {
          const option = document.createElement("option");
          option.value = sts;
          option.textContent = sts;
          statusDropdown.appendChild(option);
        });
  
        // Set dropdown ke value terakhir
        kategoriDropdown.value = currentKategori;
        statusDropdown.value = currentStatus;
      }
  
      function renderTabel(filterKategori = currentKategori, filterStatus = currentStatus, keyword = currentKeyword) {
        currentKategori = filterKategori;
        currentStatus = filterStatus;
        currentKeyword = keyword;
    
        const keywordLower = keyword.toLowerCase();
        let nomor = 1;
        tableBody.innerHTML = "";
    
        data.forEach(aset => {
            const kategori = aset.keterangan || "-";
            const status = aset.status?.toLowerCase() || "";
            const cocokKategori = !filterKategori || kategori === filterKategori;
            const cocokStatus = !filterStatus || status === filterStatus.toLowerCase();
            const cocokKeyword =
                kategori.toLowerCase().includes(keywordLower) ||
                aset.nama.toLowerCase().includes(keywordLower) ||
                aset.kode.toLowerCase().includes(keywordLower) ||
                (aset.pemegang || "").toLowerCase().includes(keywordLower) ||
                (aset.nama_event || "").toLowerCase().includes(keywordLower) ||
                (aset.tanggal_pinjam || "").toLowerCase().includes(keywordLower);
    
            if (cocokKategori && cocokStatus && cocokKeyword) {
                // Cek apakah aset ini overdue
                const tanggalKembali = new Date(aset.tanggal_estimasi_kembali);
                const hariIni = new Date();
                // Buang jam dari kedua tanggal biar fair
                tanggalKembali.setHours(0, 0, 0, 0);
                hariIni.setHours(0, 0, 0, 0);
                const isOverdue = aset.status === "Dipinjam" && tanggalKembali < hariIni;
                const tr = document.createElement("tr");
                tr.innerHTML = `
                    <td>${nomor++}</td>
                    <td>${aset.transaksi_id || "-"}</td>
                    <td>${aset.keterangan || ""}</td>
                    <td>${aset.nama}</td>
                    <td>${aset.kode}</td>
                    <td>${aset.pemegang || ""}</td>
                    <td>${aset.status}</td>
                    <td>${aset.keterangan_status || "-"}</td>
                    <td>${aset.nama_event || "-"}</td>
                    <td>${aset.tanggal_pinjam ? `${formatTanggal(aset.tanggal_pinjam)} s/d ${formatTanggal(aset.tanggal_estimasi_kembali)}` : "-"}</td>
                    <td>${aset.tanda_tangan ? `<img src="${aset.tanda_tangan}" width=100>` : "-"}</td>
                    <td class="aksi">
                        <button class="edit-btn" onclick="editAset(${aset.id})">Edit</button>
                        <button class="hapus-btn" onclick="hapusAset(${aset.id})">Hapus</button>
                        <button class="kembali-btn" onclick="kembalikanAset('${aset.transaksi_id}')">Kembalikan</button>
                    </td>
                `;
    
                // Kalau overdue, beri class 'overdue' ke tr
                if (isOverdue) {
                    tr.classList.add('overdue');
                }
    
                // Tambahkan atribut data-kode pada <tr>
                tr.setAttribute("data-kode", aset.kode);
    
                // Setelah itu append ke tableBody
                tableBody.appendChild(tr);
            }
        });
    }
    

// Fungsi untuk scroll otomatis berdasarkan kode aset
function scrollToAset(kodeAset) {
    const row = document.querySelector(`tr[data-kode="${kodeAset}"]`);
    if (row) {
        console.log("✅ Scroll ke:", kodeAset);
        row.scrollIntoView({ behavior: "smooth", block: "center" });
        row.classList.add("highlight-aset"); // opsional buat nampilin animasi
    } else {
        console.warn("❌ Gagal nemu kode:", kodeAset);
        console.log("Semua data-kode yg tersedia:");
        document.querySelectorAll("tr[data-kode]").forEach(tr => {
            console.log(tr.getAttribute("data-kode"));
        });
    }
}

// ✅ 1. Fungsi untuk cek overdue
function cekAsetOverdue(data) {
    const hariIni = new Date();
    // Buang jam dari hariIni → jadi jam 00:00:00
    hariIni.setHours(0, 0, 0, 0);  

    const overdueList = data.filter(aset => {
        if (!aset.tanggal_estimasi_kembali || aset.status !== 'Dipinjam') return false;
        const tglKembali = new Date(aset.tanggal_estimasi_kembali);
        tglKembali.setHours(0, 0, 0, 0);  // Samain format jamnya biar fair

        return tglKembali < hariIni;
    });

    if (overdueList.length > 0) {
        Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'warning',
            title: `⚠️ ${overdueList.length} aset melewati batas pengembalian!`,
            showConfirmButton: true,
            confirmButtonText: 'Lihat',
            timer: 8000,
            timerProgressBar: true,
        }).then(result => {
            if (result.isConfirmed) {
                const overdueKode = overdueList[0].kode.trim();
                requestAnimationFrame(() => {
                    setTimeout(() => {
                        scrollToAset(overdueKode);
                    }, 200);
                });
            }
        });

        overdueList.forEach(aset => {
            const row = document.querySelector(`tr[data-kode="${aset.kode}"]`);
            if (row) {
                row.classList.add('overdue');
            }
        });
    }
}

// ✅ 2. Fungsi loadData
function loadData() {
    fetch("http://asm-hcd.tail18f09f.ts.net:3000/api/aset")
        .then(res => res.json())
        .then(json => {
            data = json;
            isiDropdown();
            renderTabel(); 

            // Pindahin scroll-nya ke dalam cekAsetOverdue (biar timing-nya pas)
            setTimeout(() => {
                cekAsetOverdue(data);
            }, 300);
        })
        .catch(err => console.error("Gagal load data:", err));
}

      // Inisialisasi
      loadData();
  
      // Event listeners
      kategoriDropdown.addEventListener("change", () => {
        renderTabel(kategoriDropdown.value, statusDropdown.value, searchInput.value);
      });
  
      statusDropdown.addEventListener("change", () => {
        renderTabel(kategoriDropdown.value, statusDropdown.value, searchInput.value);
      });
  
      let debounceTimeout;
      searchInput.addEventListener("input", function () {
        clearTimeout(debounceTimeout);
        debounceTimeout = setTimeout(() => {
          renderTabel(kategoriDropdown.value, statusDropdown.value, this.value);
        }, 300);
      });
  
      // GLOBAL FUNCTION buat dipanggil habis edit
      window.refreshSetelahEdit = function () {
        loadData(); 
        closeModal();
      };
    });

//cek Login 
document.addEventListener("DOMContentLoaded", function () {
    if (localStorage.getItem("isLoggedIn") !== "true") {
        alert("Anda harus login terlebih dahulu!");
        window.location.href = "dashboard.html"; // Redirect ke halaman guest
    }
});
//Cek Logout
document.getElementById("logoutBtn").addEventListener("click", function () {
    localStorage.removeItem("isLoggedIn"); // Hapus status login
    window.location.href = "dashboard.html"; // Kembali ke halaman awal
});

document.addEventListener("DOMContentLoaded", function () {
    const modal = document.getElementById("modalAset");
    const form = document.getElementById("asetForm");
    const btnTambahAset = document.getElementById("btnTambahAset");

    // Fungsi buka modal
    function openModal() {
        modal.style.display = "block";
        setTimeout(() => modal.classList.add("show"), 10);
    }

    // Fungsi tutup modal
    function closeModal() {
        modal.classList.remove("show");
        setTimeout(() => {
            modal.style.display = "none";
        }, 300);
    }

    // Event klik luar modal untuk menutup
    window.onclick = function (event) {
        if (event.target === modal) {
            closeModal();
        }
    };

    // Event tombol tambah aset
    btnTambahAset.addEventListener("click", openModal);

    // Tombol batal
    document.querySelector("#modalAset button[type='button']").addEventListener("click", closeModal);

    // Submit form
    form.addEventListener("submit", async function (event) {
        event.preventDefault();

        const nama = document.getElementById("nama").value.trim();
        const kode = document.getElementById("kode").value.trim();
        const keterangan = document.getElementById("keterangan").value.trim();

        if (!nama || !kode) {
            Swal.fire({
                icon: 'warning',
                title: 'Oops!',
                text: 'Nama dan Kode Barang wajib diisi!',
            });
            return;
        }

        // Cek kode duplikat (pastikan data udah ke-load sebelumnya)
       // Cek kode duplikat
let dataAset = [];
try {
    const res = await fetch("http://asm-hcd.tail18f09f.ts.net:3000/api/aset");
    dataAset = await res.json();
} catch (e) {
    console.error("Gagal mengambil data aset:", e);
}

const sudahAda = dataAset.some(aset => aset.kode === kode);
if (sudahAda) {
    Swal.fire({
        icon: 'error',
        title: 'Kode Duplikat!',
        text: `Kode "${kode}" sudah terdaftar. Gunakan kode lain.`,
    });
    return;
}

        try {
            const apiUrl = "http://asm-hcd.tail18f09f.ts.net:3000/api/aset";
            const response = await fetch(apiUrl, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ nama, kode, keterangan, status: "Tersedia", pemegang: null }),
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Gagal menambahkan aset! ${errorText}`);
            }

            Swal.fire({
                icon: 'success',
                title: 'Berhasil!',
                text: 'Aset berhasil ditambahkan!',
            });

            form.reset();
            closeModal();
            window.refreshSetelahEdit(); // Panggil fungsi global untuk reload
        } catch (error) {
            console.error("Error:", error);
            Swal.fire({
                icon: 'error',
                title: 'Terjadi Kesalahan!',
                text: 'Coba lagi nanti.\n' + error.message,
            });
        }
    });

    // Kalau nanti mau pakai fitur pencarian dengan debounce
    let debounceTimeout;
});


//SCRIPT PENGEMBALIAN SCRIPT.js
// Tunggu hingga DOM selesai dimuat sebelum menjalankan kode
document.addEventListener("DOMContentLoaded", function () {
    let transaksiIdPengembalian = null; // Simpan transaksi_id sementara
    const canvasReturnPeminjam = document.getElementById("signaturePadReturnPeminjam");
    const canvasReturnPIC = document.getElementById("signaturePadReturnPIC");

    if (!canvasReturnPeminjam || !canvasReturnPIC) {
        console.error("Canvas tidak ditemukan! Pastikan ID canvas benar.");
        return;
    }

    const ctxReturnPeminjam = canvasReturnPeminjam.getContext("2d");
    const ctxReturnPIC = canvasReturnPIC.getContext("2d");
    let drawingReturnPeminjam = false;
    let drawingReturnPIC = false;

    // Pastikan ukuran canvas benar
    [canvasReturnPeminjam, canvasReturnPIC].forEach(canvas => {
        canvas.width = 300;
        canvas.height = 150;
    });

    ctxReturnPeminjam.lineWidth = 2;
    ctxReturnPeminjam.strokeStyle = "black";
    ctxReturnPIC.lineWidth = 2;
    ctxReturnPIC.strokeStyle = "black";

// Fungsi membuka modal tanda tangan
window.kembalikanAset = function (transaksi_id) {
    transaksiIdPengembalian = transaksi_id;

    const asetaja = document.getElementById("asetaja");
    const modal = document.getElementById("modalSignature");

    // Tampilkan container aset
    asetaja.style.display = "block";
    asetaja.style.visibility = "visible";

    // Ambil daftar aset berdasarkan transaksi_id
    fetch(`http://asm-hcd.tail18f09f.ts.net:3000/api/detail_peminjaman/${transaksi_id}`)
        .then(response => response.json())
        .then(data => {
            if (!data || !data.aset || data.aset.length === 0) {
                alert("Tidak ada aset yang dipinjam.");
                return;
            }

            asetaja.innerHTML = ""; // Kosongkan daftar dulu

            data.aset.forEach(aset => {
                const listItem = document.createElement("div");
                listItem.classList.add("aset-item");
                listItem.innerHTML = `
                    <div class="keterangan-aset">
                        <input type="checkbox" class="aset-checkbox" value="${aset.kode}" checked> 
                        ${aset.kode} - ${aset.nama} 
                    </div>
                    <select class="status-barang" data-kode="${aset.kode}">
                        <option value="Baik">Baik</option>
                        <option value="Rusak">Rusak</option>
                        <option value="Hilang">Hilang</option>
                    </select>
                `;
                asetaja.appendChild(listItem);
            });  

            // Tampilkan modal dengan class
            modal.classList.add("show");
        })
        .catch(error => console.error("Gagal mengambil daftar aset:", error));
};

// Fungsi menutup modal
window.closeModal = function () {
    const modal = document.getElementById("modalSignature");
    transaksiIdPengembalian = null;

    // Sembunyikan modal
    modal.classList.remove("show");
    clearSignature(); // Bersihkan tanda tangan
};


    // Fungsi untuk reset tanda tangan
    window.clearSignature = function () {
        ctxReturnPeminjam.clearRect(0, 0, canvasReturnPeminjam.width, canvasReturnPeminjam.height);
        ctxReturnPIC.clearRect(0, 0, canvasReturnPIC.width, canvasReturnPIC.height);
    };
    function getPosition(event, canvas) {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
    
        let clientX, clientY;
    
        if (event.touches && event.touches.length > 0) {
            clientX = event.touches[0].clientX;
            clientY = event.touches[0].clientY;
        } else {
            clientX = event.clientX;
            clientY = event.clientY;
        }
    
        return {
            x: (clientX - rect.left) * scaleX,
            y: (clientY - rect.top) * scaleY
        };
    }
    

    // Setup event menggambar untuk mouse & touchscreen
    function setupSignatureEvents(canvas, ctx, drawingFlag) {
        function startDrawing(event) {
            event.preventDefault(); // Mencegah geseran layar saat menggambar
            drawingFlag.value = true;
            const pos = getPosition(event, canvas);
            ctx.beginPath();
            ctx.moveTo(pos.x, pos.y);
        }

        function draw(event) {
            if (!drawingFlag.value) return;
            const pos = getPosition(event, canvas);
            ctx.lineTo(pos.x, pos.y);
            ctx.stroke();
        }

        function stopDrawing() {
            drawingFlag.value = false;
        }

        // Event listener untuk mouse
        canvas.addEventListener("mousedown", startDrawing);
        canvas.addEventListener("mousemove", draw);
        canvas.addEventListener("mouseup", stopDrawing);
        canvas.addEventListener("mouseleave", stopDrawing);

        // Event listener untuk touchscreen
        canvas.addEventListener("touchstart", startDrawing);
        canvas.addEventListener("touchmove", draw);
        canvas.addEventListener("touchend", stopDrawing);
    }

    // Gunakan objek untuk menyimpan status menggambar
    const drawingStatusPeminjam = { value: false };
    const drawingStatusPIC = { value: false };

    setupSignatureEvents(canvasReturnPeminjam, ctxReturnPeminjam, drawingStatusPeminjam);
    setupSignatureEvents(canvasReturnPIC, ctxReturnPIC, drawingStatusPIC);

    // Fungsi untuk mengecek apakah tanda tangan kosong
    function isSignatureEmpty(ctx, canvas) {
        const blank = document.createElement("canvas");
        blank.width = canvas.width;
        blank.height = canvas.height;
        return ctx.getImageData(0, 0, canvas.width, canvas.height).data.toString() === blank.getContext("2d").getImageData(0, 0, blank.width, blank.height).data.toString();
    }
    
// Fungsi konfirmasi pengembalian
window.confirmReturn = function () {
    if (!transaksiIdPengembalian) {
        Swal.fire({
            icon: 'error',
            title: 'Transaksi ID tidak valid!',
            text: 'Pastikan transaksi ID benar.',
        });
        return;
    }

    const tandaTanganPeminjam = canvasReturnPeminjam.toDataURL("image/png");
    const tandaTanganPIC = canvasReturnPIC.toDataURL("image/png");
    const tanggalSekarang = new Date().toISOString().split("T")[0];

    // Ambil nama pengembali dan nama PIC dari input
    const namaPengembali = document.getElementById("namaPengembali").value.trim();
    const namaPIC = document.getElementById("namaPIC").value.trim();

    if (!namaPengembali || !namaPIC) {
        Swal.fire({
            icon: 'warning',
            title: 'Data belum lengkap!',
            text: 'Harap isi nama pengembali dan nama PIC.',
        });
        return;
    }

    // Validasi tanda tangan
    if (isSignatureEmpty(ctxReturnPeminjam, canvasReturnPeminjam) || isSignatureEmpty(ctxReturnPIC, canvasReturnPIC)) {
        Swal.fire({
            icon: 'warning',
            title: 'Tanda tangan belum lengkap!',
            text: 'Harap isi kedua tanda tangan sebelum mengonfirmasi pengembalian.',
        });
        return;
    }

    // Ambil status aset berdasarkan checkbox dan dropdown
    const asetValidasi = {};
    document.querySelectorAll(".aset-checkbox").forEach(checkbox => {
        const kodeAset = checkbox.value;
        const dropdown = document.querySelector(`.status-barang[data-kode="${kodeAset}"]`);
        const statusKondisi = dropdown ? dropdown.value : "Baik";

        if (checkbox.checked) {
            asetValidasi[kodeAset] = statusKondisi;
        } else {
            asetValidasi[kodeAset] = `Masih Dipinjam (Update: ${tanggalSekarang})`;
        }
    });

    // Debugging
    console.log("Data dikirim:", {
        tanda_tangan_pengembalian: tandaTanganPeminjam,
        tanda_tangan_pic: tandaTanganPIC,
        nama_pengembali: namaPengembali,
        nama_pic: namaPIC,
        aset_validasi: asetValidasi
    });

    // Kirim ke server
    fetch(`http://asm-hcd.tail18f09f.ts.net:3000/api/pengembalian/${transaksiIdPengembalian}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            tanda_tangan_pengembalian: tandaTanganPeminjam,
            tanda_tangan_pic: tandaTanganPIC,
            nama_pengembali: namaPengembali,
            nama_pic: namaPIC,
            aset_validasi: asetValidasi
        })
    })
    .then(response => response.json())
    .then(data => {
        console.log("Respon dari server:", data);
        if (data.error) {
            Swal.fire({
                icon: 'error',
                title: 'Gagal mengembalikan aset!',
                text: data.error,
            });
            return;
        }

        closeModal();

        Swal.fire({
            icon: 'success',
            title: 'Pengembalian berhasil!',
            text: data.message,
        }).then(() => {
            ctxReturnPeminjam.clearRect(0, 0, canvasReturnPeminjam.width, canvasReturnPeminjam.height);
            ctxReturnPIC.clearRect(0, 0, canvasReturnPIC.width, canvasReturnPIC.height);
            document.querySelectorAll(".aset-checkbox").forEach(cb => cb.checked = true);
            document.getElementById("namaPengembali").value = "";
            document.getElementById("namaPIC").value = "";
            window.refreshSetelahEdit();
        });
    })
    .catch(error => {
        console.error("Gagal mengembalikan aset:", error);
        Swal.fire({
            icon: 'error',
            title: 'Terjadi kesalahan!',
            text: 'Ada masalah saat mengembalikan aset.',
        });
    });
};

});

// Fitur Hapus
function hapusAset(id) {
    Swal.fire({
        title: 'Apakah Anda yakin?',
        text: "Aset ini akan dihapus!",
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
    }).then((result) => {
        if (result.isConfirmed) {
            fetch(`http://asm-hcd.tail18f09f.ts.net:3000/api/aset/${id}`, { method: "DELETE" })
            .then(response => response.json())
            .then(() => {
                Swal.fire(
                    'Dihapus!',
                    'Aset berhasil dihapus.',
                    'success'
                );
                window.refreshSetelahEdit(); // Memanggil fungsi untuk refresh data setelah hapus
            })
            .catch(error => {
                console.error("Gagal menghapus aset:", error);
                Swal.fire('Gagal!', 'Terjadi kesalahan saat menghapus aset.', 'error');
            });
        }
    });
}

//Bulk Upload
document.getElementById("uploadForm").addEventListener("submit", async function(e) {
    e.preventDefault();
    const form = document.getElementById("uploadForm"); // <--- Tambahin ini
    const file = document.getElementById("fileInput").files[0];

    if (!file) {
        Swal.fire({
            icon: 'warning',
            title: 'Oops!',
            text: 'Pilih file terlebih dahulu!',
        });
        return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
        const response = await fetch("http://asm-hcd.tail18f09f.ts.net:3000/api/upload-aset", {
            method: "POST",
            body: formData
        });

        const result = await response.json();

        if (response.ok) {
            Swal.fire({
                icon: 'success',
                title: 'Upload Berhasil!',
                text: result.message || 'Data berhasil diunggah.',
            }).then(() => {
                closeModal(); // Tutup modal setelah user klik OK
                form.reset();
                window.refreshSetelahEdit(); // Refresh data
            });
        } else {
            throw new Error(result.error || "Upload gagal.");
        }
    } catch (err) {
        console.error("Error upload:", err);
        Swal.fire({
            icon: 'error',
            title: 'Upload Gagal!',
            text: err.message || 'Terjadi kesalahan saat upload.',
        });
    }
});

// Dashboard
document.addEventListener("DOMContentLoaded", async function () {
    console.log("Dashboard.js Loaded!");

    try {
        const response = await fetch("http://asm-hcd.tail18f09f.ts.net:3000/api/dashboard-data", {
            mode: "cors"
        });

        if (!response.ok) {
            throw new Error("Gagal mengambil data dashboard");
        }

        const data = await response.json();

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

    } catch (error) {
        console.error("Gagal memuat dashboard:", error);
    }
});

// Bulan Ini
document.addEventListener("DOMContentLoaded", async function () {
    const bulanSekarang = new Date().toLocaleString('id-ID', { month: 'long', year: 'numeric' });
    
    // Pilih elemen yang tepat
    const bulanLabel = document.querySelector('#jumlahPeminjamanBulanIni').previousElementSibling;

    if (bulanLabel) {
        bulanLabel.textContent = `Peminjaman - ${bulanSekarang}`;
    }
});



