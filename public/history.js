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

    document.addEventListener("DOMContentLoaded", function() {
        loadHistory();
        document.getElementById("filterMonth").addEventListener("change", filterHistory);
    });

    function loadHistory(year = "", month = "") {
        let url = "http://asm-hcd.tail18f09f.ts.net:3000/api/history";

    if (year && month) {
    url += `?year=${year}&month=${month}`;
    }

    console.log("Fetching data from:", url); // Debugging URL

    fetch(url, { cache: "no-store" }) // Mencegah cache browser
    .then(response => {
        console.log("Response status:", response.status); // Debugging status
        return response.json();
    })
    .then(data => {
        console.log("Data received:", data); // Debugging data
        const tableBody = document.getElementById("historyTable");
        tableBody.innerHTML = "";

        if (data.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="10">Tidak ada data untuk bulan ini.</td></tr>`;
            return;
        }

        data.forEach((row, index) => {
            console.log(row); // Debugging tiap baris
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td>${index + 1}</td>
                <td>${row.transaksi_id}</td>
                <td>${row.pemegang}</td>
                <td>${row.nama_event || "-"}</td>
                <td>
                    <ol class="daftar-aset">
                        ${row.daftar_aset ? row.daftar_aset.split(", ").map(item => `<li>${item}</li>`).join("") : "-"}
                    </ol>
                </td>
                <td>${row.tanggal_pinjam || "-"}</td>
                <td>${row.tanggal_pengembalian || "-"}</td>
                <td>${row.tanda_tangan ? `<img src="${row.tanda_tangan}" width="80">` : "-"}</td>
                <td>${row.nama_pengembali || "-"}</td>
                <td>${row.tanda_tangan_pengembalian ? `<img src="${row.tanda_tangan_pengembalian}" width="80">` : "-"}</td>
                <td>${row.nama_pic || "-"}</td>
                <td>${row.tanda_tangan_pic ? `<img src="${row.tanda_tangan_pic}" width="80">` : "-"}</td>
                <td><button class="hapus-btn" onclick="deleteHistory('${row.transaksi_id}')">Hapus</button></td>
            `;
            tableBody.appendChild(tr);
        });
    })
    .catch(error => console.error("Gagal mengambil history:", error));
    }


    function filterHistory() {
        const selectedMonth = document.getElementById("filterMonth").value;
        if (selectedMonth) {
            const [year, month] = selectedMonth.split("-");
            loadHistory(year, month);
        } else {
            loadHistory();
        }
    }

    function deleteHistory(transaksiId) {
        if (!transaksiId) {
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: 'ID transaksi tidak valid!',
            });
            return;
        }
    
        Swal.fire({
            title: `Apakah Anda yakin ingin menghapus history dengan ID ${transaksiId}?`,
            text: "Ini tidak bisa dibatalkan!",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#3085d6',
            cancelButtonColor: '#d33',
            confirmButtonText: 'Ya, hapus!',
            cancelButtonText: 'Batal',
            customClass: {
                title: 'swal-title',  // Menambahkan kelas kustom untuk title
                content: 'swal-content'  // Menambahkan kelas kustom untuk content
            }
        }).then((result) => {
            if (result.isConfirmed) {
                // Proses hapus data
                fetch(`http://asm-hcd.tail18f09f.ts.net:3000/api/history/${transaksiId}`, {
                    method: "DELETE",
                    headers: { "Content-Type": "application/json" }
                })
                .then(response => response.json())
                .then(result => {
                    Swal.fire({
                        icon: 'success',
                        title: 'Berhasil!',
                        text: result.message
                    });
                    filterHistory(); // Update data history
                })
                .catch(error => {
                    console.error("Gagal menghapus history:", error);
                    Swal.fire({
                        icon: 'error',
                        title: 'Gagal!',
                        text: 'Terjadi kesalahan saat menghapus data.'
                    });
                });
            }
        });
    }
    
    
    // FUNGSI DOWNLOAD HISTORY
    // npm install jspdf html2canvas (jika pakai Node.js)
    function downloadHistoryPDF(filterType = 'all') {
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation: "landscape", format: "a4" });

    let table = document.getElementById("historyTable").parentElement; 
    let rows = Array.from(table.querySelectorAll("tbody tr"));
    let data = [];

    let headers = Array.from(document.querySelector("thead").querySelectorAll("th"))
    .map(th => th.innerText)
    .slice(0, -1); // Hapus "Aksi" dari header

    let title = "History Peminjaman Aset"; // Default title

    if (filterType !== 'all') {
    const selectedMonth = document.getElementById("monthFilter").value;
    if (selectedMonth) {
        const [year, month] = selectedMonth.split("-");
        const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
        title += ` bulan ${monthNames[parseInt(month) - 1]} ${year}`;
    }

    rows = rows.filter(row => {
        let dateCell = row.cells[6];
        return dateCell && dateCell.innerText.startsWith(selectedMonth);
    });
    }

    function getBase64Image(imgElement) {
    return new Promise((resolve, reject) => {
        if (!imgElement || !imgElement.src) {
            resolve(""); 
            return;
        }
        let img = new Image();
        img.crossOrigin = "Anonymous";
        img.src = imgElement.src;
        img.onload = function () {
            let canvas = document.createElement("canvas");
            canvas.width = img.width;
            canvas.height = img.height;
            let ctx = canvas.getContext("2d");
            ctx.drawImage(img, 0, 0);
            resolve(canvas.toDataURL("image/png"));
        };
        img.onerror = reject;
    });
    }

    let imagePositions = [];

    let promises = rows.map(async (row, rowIndex) => {
    let cols = row.getElementsByTagName("td");
    let rowData = [];

    for (let i = 0; i < cols.length - 1; i++) {
    let cell = cols[i];
    let img = cell.querySelector("img");

    if (img) {
        let base64 = await getBase64Image(img);
        rowData.push(" "); // placeholder untuk gambar
        imagePositions.push({ row: rowIndex, col: i, img: base64 });
    } else {
        if (i === 4 && cell.innerText.trim() !== "-") {
            // Kolom daftar aset (nomorin isinya)
            let items = cell.innerText.split("\n").map((item, idx) => `${idx + 1}. ${item.trim()}`);
            rowData.push(items.join("\n"));
        } else {
            rowData.push(cell.innerText.trim() || "-");
        }
    }
    }

    return rowData;
    });


    Promise.all(promises).then((data) => {
    if (data.length === 0) {
        alert("Tidak ada data untuk didownload.");
        return;
    }

    pdf.text(title, 14, 10); // Judul
    let startY = 20;
    
    const headers = [
        "No",
        "ID Transaksi",
        "Peminjam - Inisial",
        "Event / Kegiatan",
        "Aset Dipinjam - Status",
        "Tgl\nPeminjaman",
        "Tgl\nPengembalian",
        "TTD\nPeminjam",
        "Returned By\n- Inisial",
        "TTD\nPengembalian",
        "PIC",
        "TTD\nPIC"
      ];
      
    pdf.autoTable({
      startY,
      head: [headers],
      body: data,
      theme: "grid",
      styles: {
        fontSize: 6,
        cellPadding: 2,
        minCellHeight: 9, 
        overflow: "hidden", // ⬅️ teks yang terlalu panjang akan dipotong
        cellWidth: "wrap",
        wordBreak: "keepAll", // ⬅️ ini penting
      },
      
      headStyles: {
        fillColor: [0, 123, 255],
        fontSize: 6,
        cellPadding: 3, // sedikit lebih gede
        halign: "center",
        valign: "middle",
        wordBreak: "keepAll",
        overflow: "hidden", // ⬅️ juga pastikan di sini
      },      
            
      bodyStyles: {
        valign: "top",
      },

      columnStyles: {
        0:  { cellWidth: 10 },  // No
        1:  { cellWidth: 22 },  // Transaksi ID
        2:  { cellWidth: 26 },  // Pemegang
        3:  { cellWidth: 28 },  // Nama Event
        4:  { cellWidth: 50 },  // Daftar Aset
        5:  { cellWidth: 20 },  // Tgl Pinjam
        6:  { cellWidth: 23 },  // Tgl Kembali
        7:  { cellWidth: 22 },  // TTD Peminjam
        8:  { cellWidth: 20 },  // Nama Pengembali
        9:  { cellWidth: 22 },  // TTD Pengembali
        10: { cellWidth: 15 },  // Nama PIC
        11: { cellWidth: 22 },  // TTD PIC
      },      
      
      tableWidth: "Fixed", // Tabel menyesuaikan lebar berdasarkan konten
      margin: { left: 10, right: 10, top: 20 }, // Lebih rapat ke tepi kertas
      rowPageBreak: "avoid", // Hindari baris terpotong
    
      didDrawCell: function (data) {
        if (data.row.section === "body") {
          const { column, row } = data;
          const pos = imagePositions.find(
            (p) => p.row === row.index && p.col === column.index
          );
    
          if (pos && pos.img) {
            const xPos = data.cell.x + 2;
            const yPos = data.cell.y + 2;
            const imgWidth = 15;
            const imgHeight = 8;
            pdf.addImage(pos.img, "PNG", xPos, yPos, imgWidth, imgHeight);
          }
        }
      },
    });
    pdf.save(`history_${filterType}.pdf`);
    });
    }

