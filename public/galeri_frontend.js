//TAMPILIN ASET
document.addEventListener("DOMContentLoaded", () => {
  Promise.all([
    fetch("http://asm-hcd.tail18f09f.ts.net:3000/api/aset").then(res => res.json()),
    fetch("http://asm-hcd.tail18f09f.ts.net:3000/api/galeri_aset").then(res => res.json())
  ])
  .then(([asetData, galeriData]) => {
    const tableBody = document.getElementById("galeriTableBody");

    asetData.forEach((aset, index) => {
      const galeriEntry = galeriData.find(g => g.kode === aset.kode);

      const tr = document.createElement("tr");

      tr.innerHTML = `
        <td>${index + 1}</td>
        <td>${aset.keterangan || "-"}</td>
        <td>${aset.nama}</td>
        <td>${aset.kode}</td>
        <td>
          ${galeriEntry ? `<img src="${galeriEntry.foto}" width="100"/>` : "Belum ada foto"}
        </td>
        <td>${aset.status}</td>
        <td>
          <input type="file" accept="image/*" onchange="uploadFoto(event, '${aset.kode}')">
        </td>
      `;

      tableBody.appendChild(tr);
    });
  })
  .catch(err => console.error("Gagal load galeri:", err));
});

//UPLOAD FOTO
 // Global variabel untuk simpan filter & galeri
 let currentFilterKategori = "";
 let currentSearchKeyword = "";
 let galeriData = [];
 let asetData = []; // Tambahkan global var ini
 
 function uploadFoto(event, kode) {
   const file = event.target.files[0];
   if (!file) return;
 
   const formData = new FormData();
   formData.append("foto", file);
   formData.append("kode", kode);
 
   fetch("http://asm-hcd.tail18f09f.ts.net:3000/api/galeri_aset/upload", {
     method: "POST",
     body: formData
   })
     .then(res => res.json())
     .then(result => {
       alert("Foto berhasil diupload!");
 
       // Fetch ulang data galeri setelah upload
       return fetch("http://asm-hcd.tail18f09f.ts.net:3000/api/galeri_aset");
     })
     .then(res => res.json())
     .then(newGaleri => {
       galeriData = newGaleri;
 
       // ⛳ RENDER ULANG PAKAI FILTER YANG SAMA
       renderTabel(currentFilterKategori, currentSearchKeyword);
     })
     .catch(err => {
       console.error("Upload gagal:", err);
       alert("Upload gagal.");
     });
 }
 
 document.addEventListener("DOMContentLoaded", () => {
   Promise.all([
     fetch("http://asm-hcd.tail18f09f.ts.net:3000/api/aset").then(res => res.json()),
     fetch("http://asm-hcd.tail18f09f.ts.net:3000/api/galeri_aset").then(res => res.json())
   ])
     .then(([asetRes, galeriRes]) => {
       asetData = asetRes; // Simpan ke global
       galeriData = galeriRes;
 
       const tableBody = document.getElementById("galeriTableBody");
       const kategoriDropdown = document.getElementById("filterKategori");
       const searchInput = document.getElementById("search");
       const table = document.querySelector("table");
 
       // --- ISI DROPDOWN KATEGORI ---
       const kategoriUnik = [...new Set(asetData.map(a => a.keterangan || "-"))];
       kategoriUnik.sort().forEach(kat => {
         const option = document.createElement("option");
         option.value = kat;
         option.textContent = kat;
         kategoriDropdown.appendChild(option);
       });
 
       // --- RENDER TABEL ---
       function renderTabel(filterKategori = "", keyword = "") {
         currentFilterKategori = filterKategori;
         currentSearchKeyword = keyword;
 
         const keywordLower = keyword.toLowerCase();
         let nomor = 1;
         tableBody.innerHTML = "";
 
         asetData.forEach(aset => {
           const galeriEntry = galeriData.find(g => g.kode === aset.kode);
           const kategori = aset.keterangan || "-";
 
           const cocokKategori = filterKategori === "" || kategori === filterKategori;
           const cocokSearch =
             kategori.toLowerCase().includes(keywordLower) ||
             aset.nama.toLowerCase().includes(keywordLower) ||
             aset.kode.toLowerCase().includes(keywordLower);
 
           if (cocokKategori && cocokSearch) {
             const tr = document.createElement("tr");
             tr.innerHTML = `
               <td style="text-align:center;">${nomor++}</td>
               <td>${kategori}</td>
               <td>${aset.nama}</td>
               <td>${aset.kode}</td>
               <td>${galeriEntry ? `<img src="${galeriEntry.foto}" width="100"/>` : "Belum ada foto"}</td>
               <td>${aset.status}</td>
               <td><input type="file" accept="image/*" onchange="uploadFoto(event, '${aset.kode}')"></td>
             `;
             tableBody.appendChild(tr);
           }
         });
 
         if (keyword.trim() !== "" || filterKategori !== "") {
           table.classList.add("filtered-layout");
         } else {
           table.classList.remove("filtered-layout");
         }
       }
 
       // Expose biar bisa dipanggil ulang
       window.renderTabel = renderTabel;
 
       // Event listener: kategori
       kategoriDropdown.addEventListener("change", () => {
         renderTabel(kategoriDropdown.value, searchInput.value);
       });
 
       // Event listener: search dengan debounce
       let debounceTimeout;
       searchInput.addEventListener("input", function () {
         clearTimeout(debounceTimeout);
         debounceTimeout = setTimeout(() => {
           renderTabel(kategoriDropdown.value, this.value);
         }, 300);
       });
 
       // Render awal
       renderTabel();
     })
     .catch(err => console.error("Gagal load galeri:", err));
 });
 
 //banyak foto

 function updateGaleriDanRender(filterKategori, keyword) {
  Promise.all([
    fetch("http://asm-hcd.tail18f09f.ts.net:3000/api/aset").then(res => res.json()),
    fetch("http://asm-hcd.tail18f09f.ts.net:3000/api/galeri_aset").then(res => res.json())
  ])
  .then(([newAsetData, newGaleriData]) => {
    asetData = newAsetData;
    galeriData = newGaleriData;
    renderTabel(filterKategori, keyword);
  })
  .catch(err => {
    console.error("Gagal update galeri:", err);
    alert("Gagal memperbarui galeri.");
  });
}

 function uploadBanyakFoto(event) {
  const files = event.target.files;
  if (!files || files.length === 0) return;

  const formData = new FormData();
  for (const file of files) {
    formData.append("fotos", file); // banyak file, key-nya "fotos"
  }

  fetch("http://asm-hcd.tail18f09f.ts.net:3000/api/galeri_aset/upload-batch", {
    method: "POST",
    body: formData
  })
    .then(res => res.json())
    .then(result => {
      alert("Batch upload selesai!");
      updateGaleriDanRender(
        document.getElementById("filterKategori").value,
        document.getElementById("search").value
      );      
    })
    .catch(err => {
      console.error("Upload gagal:", err);
      alert("Upload gagal.");
    });
}

