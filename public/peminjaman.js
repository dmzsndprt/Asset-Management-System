//filter Olahraga
function checkAllGrupAset(grupId) {
  const asetCheckboxes = document.querySelectorAll('.aset-item');
  asetCheckboxes.forEach(aset => {
    const asetGrup = aset.getAttribute('data-grup-id');
    const checkbox = aset.querySelector('input[type="checkbox"]');
    if (grupId && asetGrup == grupId) {
      checkbox.checked = true;
    } else {
      checkbox.checked = false; // optionally uncheck others
    }
  });
}

const grupMapping = {
  "PNM Football Club": 1,
  "PNM Badminton Club": 2,
  "PNM MMA Club": 3
}; //Tambahin List Club disini

function filterByGrup() {
  const selectedGrup = document.getElementById('grupAset').value;
  const grupId = grupMapping[selectedGrup] || null;
  const asetCheckboxes = document.querySelectorAll('.aset-item');

  asetCheckboxes.forEach(aset => {
    const asetGrup = aset.getAttribute('data-grup-id');
    if (!grupId || asetGrup == grupId) {
      aset.style.display = '';
    } else {
      aset.style.display = 'none';
    }
  });

  checkAllGrupAset(grupId);
}

    function openModalTambahAset() {
        document.getElementById("modalTambahAset").style.display = "block";
        loadTransaksiAktif();
        fetchAsetTersedia();
    }

    function closeModalTambahAset() {
        document.getElementById("modalTambahAset").style.display = "none";
    }

    async function loadTransaksiAktif() {
        try {
            const response = await fetch("http://asm-hcd.tail18f09f.ts.net:3000/api/transaksi-aktif");
            const data = await response.json();
            
            const select = document.getElementById("selectTransaksi");
            select.innerHTML = '<option value="">-- Pilih Transaksi --</option>';
            
            if (data.success && Array.isArray(data.transaksi)) {
                data.transaksi.forEach(trx => {
                    const option = document.createElement("option");
                    option.value = trx.transaksi_id;
                    option.textContent = `${trx.transaksi_id} - ${trx.pemegang} (${trx.tanggal_pinjam})`;
                    select.appendChild(option);
                });
            }
        } catch (error) {
            console.error("Error loading transaksi aktif:", error);
        }
    }

    function fetchAsetTersedia() {
    fetch('http://asm-hcd.tail18f09f.ts.net:3000/api/aset-tersedia')
        .then(response => response.json())
        .then(data => {
            console.log("Response Aset Tersedia:", data); // Debugging

            if (!data.success || !Array.isArray(data.aset)) {
                console.error("Data aset tidak valid:", data);
                return;
            }

            const asetListDiv = document.getElementById('asetListTersedia');
            asetListDiv.innerHTML = ""; // Kosongkan dulu sebelum menambahkan aset baru

            data.aset.forEach(aset => {
                const div = document.createElement("div");
                div.classList.add("aset-item"); // Tambahkan class untuk filtering
                div.style.display = "flex"; // Supaya checkbox tetap sejajar
                div.style.alignItems = "center";
                div.style.marginBottom = "5px";

                const checkbox = document.createElement("input");
                checkbox.type = "checkbox";
                checkbox.value = aset.kode;
                checkbox.id = "aset-" + aset.kode;

                const label = document.createElement("label");
                label.htmlFor = checkbox.id;
                label.textContent = `${aset.kode} - ${aset.nama}`; // Format KODE - NAMA
                label.style.marginLeft = "8px";

                div.appendChild(checkbox);
                div.appendChild(label);

                asetListDiv.appendChild(div);
            });
        })
        .catch(error => console.error("Gagal memuat aset:", error));
}

function tambahAsetKeTransaksi() {
    const transaksi_id = document.getElementById("selectTransaksi").value;
    if (!transaksi_id) {
        Swal.fire({
            icon: 'warning',
            title: 'Oops!',
            text: 'Silakan pilih transaksi terlebih dahulu.',
        });
        return;
    }

    const checkboxList = document.querySelectorAll('#asetListTersedia input[type="checkbox"]:checked');
    const asetList = Array.from(checkboxList).map(cb => cb.value);

    if (asetList.length === 0) {
        Swal.fire({
            icon: 'warning',
            title: 'Tidak ada aset dipilih',
            text: 'Pilih minimal satu aset untuk ditambahkan.',
        });
        return;
    }
    
    Swal.fire({
        title: `Yakin ingin menambahkan ${asetList.length} aset ke transaksi ini?`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Ya, tambahkan',
        cancelButtonText: 'Batal',
        customClass: {
            title: 'swal-title-custom',
            confirmButton: 'btn-confirm-custom',
            cancelButton: 'btn-cancel-custom'
        },
        buttonsStyling: false // penting biar class custom-nya aktif
    }).then((result) => {
        if (result.isConfirmed) {
            // Lanjutkan fetch setelah konfirmasi
            fetch("http://asm-hcd.tail18f09f.ts.net:3000/api/tambah-aset-transaksi", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ transaksi_id, asetList })
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    Swal.fire({
                        icon: 'success',
                        title: 'Berhasil!',
                        text: 'Aset berhasil ditambahkan ke transaksi.',
                    });
                    document.getElementById("selectTransaksi").value = "";
                    document.getElementById("asetListTersedia").innerHTML = "";
                    closeModalTambahAset();
                } else {
                    Swal.fire({
                        icon: 'error',
                        title: 'Gagal!',
                        text: 'Gagal menambahkan aset: ' + data.message,
                    });
                }
            })
            .catch(err => {
                console.error("Gagal submit:", err);
                Swal.fire({
                    icon: 'error',
                    title: 'Error',
                    text: 'Terjadi kesalahan saat menyimpan data.',
                });
            });
        }
    });
}

function cariAset() {
    let input = document.getElementById("searchAsetModal").value.toLowerCase();
    let asetItems = document.querySelectorAll("#asetListTersedia .aset-item");

    asetItems.forEach(item => {
        let text = item.textContent.toLowerCase();
        item.style.display = text.includes(input) ? "flex" : "none";
    });
}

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
    fetch("http://asm-hcd.tail18f09f.ts.net:3000/api/aset")
        .then(response => response.json())
        .then(data => {
            const asetList = document.getElementById("asetList");
            data.forEach(aset => {
                if (aset.status === "Tersedia") {
                    const wrapper = document.createElement("div");
                    wrapper.className = "aset-item";
                    wrapper.setAttribute("data-grup-id", aset.grup_id || ""); // Tambahkan grup_id di sini

                    const label = document.createElement("label");
                    const checkbox = document.createElement("input");
                    checkbox.type = "checkbox";
                    checkbox.value = aset.id; // Gunakan ID aset
                    checkbox.name = "aset"; // optional

                    label.appendChild(checkbox);
                    label.appendChild(document.createTextNode(` ${aset.kode} - ${aset.nama}`));
                    wrapper.appendChild(label);
                    asetList.appendChild(wrapper);
                }
            });
        })
        .catch(error => console.error("Gagal memuat aset:", error));
});

const canvas = document.getElementById("signaturePad");
const ctx = canvas.getContext("2d");
let isSigned = false;
let drawing = false;
let placeholderShown = false;

// Sesuaikan ukuran canvas
canvas.width = canvas.offsetWidth;
canvas.height = canvas.offsetHeight;

// Gambar placeholder
function drawPlaceholder() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = "16px sans-serif";
    ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
    ctx.textAlign = "center";
    ctx.fillText("[ Tanda Tangan ]", canvas.width / 2, canvas.height / 2 + 5);
    placeholderShown = true;
}

// Mulai menggambar
function startDrawing(event) {
    event.preventDefault();
    drawing = true;

    // Hapus placeholder saat mulai tanda tangan
    if (placeholderShown) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        placeholderShown = false;
    }

    isSigned = true;
    const pos = getPosition(event);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
}

// Gambar garis
function draw(event) {
    if (!drawing) return;
    const pos = getPosition(event);
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#000";
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
}

// Selesai gambar
function stopDrawing() {
    drawing = false;
    ctx.beginPath();
}

// Dapatkan posisi
function getPosition(event) {
    const rect = canvas.getBoundingClientRect();
    if (event.touches) {
        return {
            x: event.touches[0].clientX - rect.left,
            y: event.touches[0].clientY - rect.top
        };
    } else {
        return {
            x: event.offsetX,
            y: event.offsetY
        };
    }
}

// Event listener mouse
canvas.addEventListener("mousedown", startDrawing);
canvas.addEventListener("mousemove", draw);
canvas.addEventListener("mouseup", stopDrawing);
canvas.addEventListener("mouseleave", stopDrawing);

// Event listener touch
canvas.addEventListener("touchstart", startDrawing);
canvas.addEventListener("touchmove", draw);
canvas.addEventListener("touchend", stopDrawing);

// Hapus tanda tangan
window.clearSignature = function () {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    isSigned = false;
    drawPlaceholder(); // Gambar ulang placeholder
};

// Fungsi untuk mengecek apakah canvas kosong (tidak ada tanda tangan user)
function isCanvasEmpty() {
    return !isSigned && placeholderShown;
}

// Tampilkan placeholder awal
drawPlaceholder();

// Tangani form submit tanpa reload
document.getElementById("peminjamanForm").addEventListener("submit", async function (e) {
    e.preventDefault();
    console.log("Submit form triggered");

    const submitButton = document.querySelector("#peminjamanForm button[type='submit']");

    if (submitButton.disabled) {
        console.warn("Submit button already disabled, preventing duplicate request.");
        return;
    }

    submitButton.disabled = true;

    const pemegang = document.getElementById("pemegang").value;
    const tanggalPinjam = document.getElementById("tanggalPinjam").value;
    const tanggalEstimasiKembali = document.getElementById("tanggalEstimasiKembali").value;
    const signatureData = canvas.toDataURL();
    const selectedAset = Array.from(document.querySelectorAll("#asetList input:checked"))
        .map(input => input.value);
    const transaksi_id = `${Date.now()}`;
    const namaEvent = document.getElementById("namaEvent").value;

    if (pemegang.trim() === "" || tanggalPinjam.trim() === "" || tanggalEstimasiKembali.trim() === "") {
        Swal.fire({
            icon: "warning",
            title: "Oops!",
            text: "Harap isi semua data peminjaman termasuk tanggal estimasi kembali!",
        });
        submitButton.disabled = false;
        return;
    }

    if (selectedAset.length === 0) {
        Swal.fire({
            icon: "warning",
            title: "Tidak Ada Aset Dipilih",
            text: "Pilih minimal satu aset sebelum melanjutkan!",
        });
        submitButton.disabled = false;
        return;
    }

    if (!isSigned || isCanvasEmpty()) {
        Swal.fire({
            icon: "warning",
            title: "Tanda Tangan Diperlukan",
            text: "Harap isi tanda tangan sebelum mengajukan peminjaman!",
        });
        submitButton.disabled = false;
        return;
    }

    const peminjamanData = {
        transaksi_id,
        pemegang,
        asetIds: selectedAset,
        tanggal_pinjam: tanggalPinjam,
        tanggal_estimasi_kembali: tanggalEstimasiKembali,
        tanda_tangan: signatureData,
        nama_event: namaEvent
    };

    console.log("Mengirim data peminjaman:", peminjamanData);

    try {
        const response = await fetch("http://asm-hcd.tail18f09f.ts.net:3000/api/peminjaman", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(peminjamanData)
        });

        const text = await response.text();
        console.log("Raw response:", text);

        let data;
        try {
            data = JSON.parse(text);
        } catch (jsonError) {
            console.error("Gagal parse JSON:", jsonError);
            Swal.fire({
                icon: "error",
                title: "Response Tidak Valid",
                text: "Terjadi kesalahan pada server (response tidak bisa dibaca)",
            });
            return;
        }

        if (response.ok && (data.success || data.message.includes("berhasil"))) {
            Swal.fire({
                icon: "success",
                title: "Peminjaman Berhasil!",
                text: data.message || "Aset berhasil dipinjam!",
            }).then(() => {
                // Kosongin manual field-field form
                document.getElementById("pemegang").value = "";
                document.getElementById("tanggalPinjam").value = "";
                document.getElementById("tanggalEstimasiKembali").value = "";
                document.getElementById("namaEvent").value = "";

                // Uncheck semua aset
                document.querySelectorAll("#asetList input:checked").forEach(input => input.checked = false);

                // Clear signature (jika ada fungsi clear-nya)
                if (typeof clearSignature === "function") clearSignature();

                window.location.reload(); // Refresh data biar update
            });
        } else {
            Swal.fire({
                icon: "error",
                title: "Gagal Meminjam!",
                text: data.message || "Terjadi kesalahan saat menyimpan peminjaman.",
            });
        }

    } catch (error) {
        console.error("Error saat mengirim data:", error);
        Swal.fire({
            icon: "error",
            title: "Koneksi Gagal!",
            text: error.message || "Tidak bisa terhubung ke server.",
        });
    } finally {
        submitButton.disabled = false;
    }
});


function filterAset() {
  const searchInput = document.getElementById('searchAset').value.toLowerCase();
  const asetItems = document.querySelectorAll('.aset-item');

  asetItems.forEach(item => {
    const text = item.textContent.toLowerCase();
    if (text.includes(searchInput)) {
      item.style.display = '';
    } else {
      item.style.display = 'none';
    }
  });
}
