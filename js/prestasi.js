
import { supabase } from "./supabase.js";

const $ = id => document.getElementById(id);
let achievements = [];

async function checkAdmin() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
        location.href = "login.html";
        return false;
    }

    const { data, error } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

    if (error || !data || !["admin", "super_admin"].includes(data.role)) {
        await supabase.auth.signOut();
        location.href = "login.html";
        return false;
    }
    return true;
}

function show(text) {
    $("prestasiMessage").textContent = text;
}

async function uploadPhoto(file) {
    if (!file) return null;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        throw new Error("Foto harus JPG, PNG, atau WebP.");
    }
    if (file.size > 10 * 1024 * 1024) {
        throw new Error("Ukuran foto maksimal 10 MB.");
    }

    const ext = file.name.split(".").pop().toLowerCase();
    const path = `prestasi-${crypto.randomUUID()}.${ext}`;

    const { error } = await supabase.storage
        .from("dokumentasi")
        .upload(path, file, { contentType: file.type });

    if (error) throw error;
    return path;
}

async function loadAchievements() {
    const { data, error } = await supabase
        .from("prestasi")
        .select("*")
        .order("tahun", { ascending: false });

    if (error) {
        show("Gagal memuat prestasi: " + error.message);
        return;
    }

    achievements = data || [];
    renderAchievements(achievements);
}

function renderAchievements(items) {
    $("prestasiList").innerHTML = "";

    if (!items.length) {
        $("prestasiList").innerHTML =
            "<tr><td colspan='5'>Belum ada prestasi.</td></tr>";
        return;
    }

    items.forEach(item => {
        const row = document.createElement("tr");

        const name = document.createElement("td");
        name.textContent = item.nama_prestasi;

        const recipient = document.createElement("td");
        recipient.textContent = item.penerima || "-";

        const level = document.createElement("td");
        level.textContent = item.tingkat || "-";

        const year = document.createElement("td");
        year.textContent = item.tahun || "-";

        const actions = document.createElement("td");

        const edit = document.createElement("button");
        edit.textContent = "Edit";
        edit.onclick = () => editAchievement(item.id);

        const remove = document.createElement("button");
        remove.textContent = "Hapus";
        remove.onclick = () => deleteAchievement(item.id);

        actions.append(edit, remove);
        row.append(name, recipient, level, year, actions);
        $("prestasiList").appendChild(row);
    });
}

$("prestasiForm").addEventListener("submit", async event => {
    event.preventDefault();

    const id = $("prestasiId").value;
    const old = achievements.find(a => a.id === id);
    const file = $("fotoPrestasi").files[0];

    try {
        show("Menyimpan prestasi...");

        let fotoPath = old?.foto_path || null;
        if (file) fotoPath = await uploadPhoto(file);

        const dateValue = $("tanggalPrestasi").value;

        const payload = {
            nama_prestasi: $("namaPrestasi").value.trim(),
            penerima: $("penerimaPrestasi").value.trim(),
            penyelenggara: $("penyelenggaraPrestasi").value.trim(),
            tingkat: $("tingkatPrestasi").value || null,
            tahun: dateValue ? Number(dateValue.slice(0, 4)) : null,
            deskripsi: $("deskripsiPrestasi").value.trim(),
            foto_path: fotoPath,
            status: $("prestasiPublikasi").checked ? "published" : "draft"
        };

        const result = id
            ? await supabase.from("prestasi").update(payload).eq("id", id)
            : await supabase.from("prestasi").insert([payload]);

        if (result.error) throw result.error;

        if (file && old?.foto_path) {
            await supabase.storage.from("dokumentasi").remove([old.foto_path]);
        }

        show("Prestasi berhasil disimpan!");
        $("prestasiForm").reset();
        $("prestasiId").value = "";
        await loadAchievements();
    } catch (error) {
        show("Gagal menyimpan: " + error.message);
    }
});

function editAchievement(id) {
    const item = achievements.find(a => a.id === id);
    if (!item) return;

    $("prestasiId").value = item.id;
    $("namaPrestasi").value = item.nama_prestasi || "";
    $("penerimaPrestasi").value = item.penerima || "";
    $("penyelenggaraPrestasi").value = item.penyelenggara || "";
    $("tingkatPrestasi").value = item.tingkat || "";
    $("tanggalPrestasi").value = item.tahun
        ? `${item.tahun}-01-01`
        : "";
    $("deskripsiPrestasi").value = item.deskripsi || "";
    $("prestasiPublikasi").checked = item.status === "published";

    window.scrollTo({ top: 0, behavior: "smooth" });
}

async function deleteAchievement(id) {
    const item = achievements.find(a => a.id === id);
    if (!item || !confirm(`Hapus prestasi "${item.nama_prestasi}"?`)) return;

    const { error } = await supabase
        .from("prestasi")
        .delete()
        .eq("id", id);

    if (error) {
        show("Gagal menghapus: " + error.message);
        return;
    }

    if (item.foto_path) {
        await supabase.storage.from("dokumentasi").remove([item.foto_path]);
    }

    show("Prestasi berhasil dihapus.");
    await loadAchievements();
}

$("cariPrestasi").addEventListener("input", () => {
    const q = $("cariPrestasi").value.toLowerCase();
    renderAchievements(achievements.filter(a =>
        a.nama_prestasi.toLowerCase().includes(q)
    ));
});

$("logoutButton").addEventListener("click", async () => {
    await supabase.auth.signOut();
    location.href = "login.html";
});

async function init() {
    if (!await checkAdmin()) return;
    await loadAchievements();
}

init();
