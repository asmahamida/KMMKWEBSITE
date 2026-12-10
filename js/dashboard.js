
import { supabase } from "./supabase.js";

// Cek apakah user sudah login
async function loadDashboard() {
    const { data: { user }, error } = await supabase.auth.getUser();

    if (error || !user) {
        window.location.href = "login.html";
        return;
    }

    // Ambil profil dan role admin
    const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("full_name, role")
        .eq("id", user.id)
        .single();

    if (profileError || !profile ||
        !["admin", "super_admin"].includes(profile.role)) {
        await supabase.auth.signOut();
        window.location.href = "login.html";
        return;
    }

    document.getElementById("adminInfo").textContent =
        `${profile.full_name || user.email} (${profile.role})`;

    loadStatistics();
}

// Menghitung jumlah data
async function getCount(table) {
    const { count, error } = await supabase
        .from(table)
        .select("*", { count: "exact", head: true });

    if (error) {
        console.error(`Gagal mengambil ${table}:`, error.message);
        return "-";
    }

    return count;
}

async function loadStatistics() {
    document.getElementById("staffCount").textContent =
        await getCount("staff");

    document.getElementById("divisiCount").textContent =
        await getCount("divisi");

    document.getElementById("programCount").textContent =
        await getCount("program_kerja");

    document.getElementById("prestasiCount").textContent =
        await getCount("prestasi");
}

// Logout
document.getElementById("logoutButton").addEventListener("click", async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
        alert("Gagal logout: " + error.message);
        return;
    }

    window.location.href = "login.html";
});

loadDashboard();
