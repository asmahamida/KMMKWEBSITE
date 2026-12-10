
import { supabase } from "./supabase.js";

async function loadPublicProfile() {
    const { data, error } = await supabase
        .from("profil_organisasi")
        .select(`
            nama_organisasi,
            deskripsi,
            visi,
            misi,
            sejarah
        `)
        .eq("is_published", true)
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();

    if (error) {
        console.error("Gagal memuat profil:", error.message);
        return;
    }

    if (!data) {
        console.warn("Profil organisasi belum dipublikasikan.");
        return;
    }

    // Nama organisasi
    const nama = document.getElementById("publicNama");
    if (nama) {
        nama.textContent = data.nama_organisasi || "Tentang KMMK";
    }

    // Deskripsi
    const deskripsi = document.getElementById("publicDeskripsi");
    if (deskripsi) {
        deskripsi.textContent = data.deskripsi || "";
    }

    // Sejarah
    const sejarah = document.getElementById("publicSejarah");
    if (sejarah) {
        sejarah.textContent = data.sejarah || "";
        sejarah.hidden = !data.sejarah;
    }

    // Visi
    const visi = document.getElementById("publicVisi");
    if (visi) {
        visi.textContent = data.visi || "Visi belum tersedia.";
    }

    // Misi
    const misi = document.getElementById("publicMisi");
    if (misi) {
        misi.innerHTML = "";

        const daftarMisi = Array.isArray(data.misi)
            ? data.misi
            : [];

        if (daftarMisi.length === 0) {
            const li = document.createElement("li");
            li.textContent = "Misi belum tersedia.";
            misi.appendChild(li);
        } else {
            daftarMisi.forEach((isi) => {
                const li = document.createElement("li");
                li.textContent = isi;
                misi.appendChild(li);
            });
        }
    }
}

loadPublicProfile();
