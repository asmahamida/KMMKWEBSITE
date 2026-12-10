
import { supabase } from "./supabase.js";

const loginForm = document.getElementById("loginForm");
const message = document.getElementById("message");

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    message.textContent = "Sedang masuk...";

    const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
    });

    if (error) {
        message.textContent = "Login gagal: " + error.message;
        return;
    }

    const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();

    if (profileError || !profile) {
        await supabase.auth.signOut();
        message.textContent = "Profil admin tidak ditemukan.";
        return;
    }

    if (!["admin", "super_admin"].includes(profile.role)) {
        await supabase.auth.signOut();
        message.textContent = "Akun tidak memiliki akses admin.";
        return;
    }

    window.location.href = "dashboard.html";
});
