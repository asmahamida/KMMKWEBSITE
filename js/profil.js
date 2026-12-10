
import { supabase } from "./supabase.js";

const $ = id => document.getElementById(id);
let profileId = null;
let oldLogoPath = null;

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
    $("profilMessage").textContent = text;
}

async function uploadLogo(file) {
    if (!file) return null;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        throw new Error("Logo harus JPG, PNG, atau WebP.");
    }
    if (file.size > 10 * 1024 * 1024) {
        throw new Error("Ukuran logo maksimal 10 MB.");
    }

    const ext = file.name.split(".").pop().toLowerCase();
    const path = `logo-${crypto.randomUUID()}.${ext}`;

    const { error } = await supabase.storage
        .from("foto-organisasi")
        .upload(path, file, { contentType: file.type });

    if (error) throw error;
    return path;
}

async function loadProfile() {
    const { data, error } = await supabase
        .from("profil_organisasi")
        .select("*")
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();

    if (error) {
        show("Gagal memuat profil: " + error.message);
        return;
    }

    if (!data) return;

    profileId = data.id;
    oldLogoPath = data.logo_path;

    $("namaOrganisasi").value = data.nama_organisasi || "";
    $("deskripsiOrganisasi").value = data.deskripsi || "";
    $("visiOrganisasi").value = data.visi || "";
    $("misiOrganisasi").value = Array.isArray(data.misi)
        ? data.misi.join("\n")
        : "";
    $("sejarahOrganisasi").value = data.sejarah || "";

    $("emailOrganisasi").value = data.email || "";
    $("instagramOrganisasi").value = data.instagram || "";
    $("alamatOrganisasi").value = data.alamat || "";
}

$("profilForm").addEventListener("submit", async event => {
    event.preventDefault();

    const file = $("logoOrganisasi").files[0];

    try {
        show("Menyimpan profil organisasi...");

        let logoPath = oldLogoPath;
        if (file) logoPath = await uploadLogo(file);

        const payload = {
            nama_organisasi: $("namaOrganisasi").value.trim(),
            deskripsi: $("deskripsiOrganisasi").value.trim(),
            visi: $("visiOrganisasi").value.trim(),
            misi: $("misiOrganisasi").value
                .split("\n")
                .map(item => item.trim())
                .filter(Boolean),
            logo_path: logoPath,
            alamat: $("alamatOrganisasi").value.trim(),
            email: $("emailOrganisasi").value.trim(),
            instagram: $("instagramOrganisasi").value.trim(),
            is_published: true
        };

        const result = profileId
            ? await supabase
                .from("profil_organisasi")
                .update(payload)
                .eq("id", profileId)
            : await supabase
                .from("profil_organisasi")
                .insert([payload])
                .select("id")
                .single();

        if (result.error) throw result.error;

        if (!profileId) profileId = result.data.id;

        if (file && oldLogoPath) {
            await supabase.storage
                .from("foto-organisasi")
                .remove([oldLogoPath]);
        }

        oldLogoPath = logoPath;
        show("Profil organisasi berhasil disimpan!");
    } catch (error) {
        show("Gagal menyimpan: " + error.message);
    }
});

$("logoutButton").addEventListener("click", async () => {
    await supabase.auth.signOut();
    location.href = "login.html";
});

async function init() {
    if (!await checkAdmin()) return;
    await loadProfile();
}

init();
