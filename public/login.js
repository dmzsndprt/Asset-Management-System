
//BUAT LOGINNN
async function login() {
    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;

    try {
        const response = await fetch("http://asm-hcd.tail18f09f.ts.net:3000/api/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password }),
        });

        const data = await response.json();

        if (data.success) {
            localStorage.setItem("isLoggedIn", "true"); // Simpan status login
            window.location.href = "index.html"; // Redirect ke halaman admin
        } else {
            alert("Username atau password salah!");
        }
    } catch (error) {
        console.error("Login error:", error);
        alert("Gagal terhubung ke server!");
    }
}