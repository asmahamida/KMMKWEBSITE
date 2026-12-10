
import { supabase } from "./supabase.js";

async function loadPublicProfile() {
    const deskripsi = document.getElementById("publicDeskripsi");
    const visi = document.getElementById("publicVisi");
    const misi = document.getElementById("publicMisi");

    try {
        deskripsi.textContent = "Menghubungkan ke database...";

        const { data, error } = await supabase
            .from("profil_organisasi")
            .select("*")
            .eq("is_published", true)
            .limit(1)
            .maybeSingle();

        if (error) throw error;

        if (!data) {
            deskripsi.textContent =
                "Data profil tidak ditemukan atau belum dipublikasikan.";
            return;
        }

        document.getElementById("publicNama").textContent =
            data.nama_organisasi || "Tentang KMMK";

        deskripsi.textContent = data.deskripsi || "";

        const sejarah = document.getElementById("publicSejarah");
        sejarah.textContent = data.sejarah || "";
        sejarah.hidden = !data.sejarah;

        visi.textContent = data.visi || "Visi belum tersedia.";

        misi.innerHTML = "";

        const daftarMisi = Array.isArray(data.misi) ? data.misi : [];

        daftarMisi.forEach(item => {
            const li = document.createElement("li");
            li.textContent = item;
            misi.appendChild(li);
        });

        if (daftarMisi.length === 0) {
            misi.textContent = "Misi belum tersedia.";
        }

    } catch (error) {
        console.error("PUBLIC PROFILE ERROR:", error);

        deskripsi.textContent =
            "ERROR DATABASE: " + error.message;
    }
}

loadPublicProfile();
