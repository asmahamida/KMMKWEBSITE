
import { supabase } from "./supabase.js";

const form = document.getElementById("staffForm");
const staffList = document.getElementById("staffList");
const message = document.getElementById("message");
const searchInput = document.getElementById("searchStaff");

let allStaff = [];
let allDivisi = [];
let allJabatan = [];

// ==============================
// 1. CEK LOGIN DAN ROLE ADMIN
// ==============================

async function checkAdmin() {
    const { data: { user }, error } = await supabase.auth.getUser();

    if (error || !user) {
        window.location.href = "login.html";
        return false;
    }

    const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

    if (
        profileError ||
        !profile ||
        !["admin", "super_admin"].includes(profile.role)
    ) {
        await supabase.auth.signOut();
        window.location.href = "login.html";
        return false;
    }

    return true;
}

// ==============================
// 2. AMBIL DATA DIVISI
// ==============================

async function loadDivisi() {
    const { data, error } = await supabase
        .from("divisi")
        .select("*")
        .eq("is_active", true)
        .order("urutan");

    if (error) {
        showMessage("Gagal mengambil divisi: " + error.message);
        return;
    }

    allDivisi = data || [];

    const select = document.getElementById("divisi");
    select.innerHTML = '<option value="">Pilih Divisi</option>';

    allDivisi.forEach(divisi => {
        const option = document.createElement("option");
        option.value = divisi.id;
        option.textContent = divisi.nama_divisi;
        select.appendChild(option);
    });
}

// ==============================
// 3. AMBIL DATA JABATAN
// ==============================

async function loadJabatan() {
    const { data, error } = await supabase
        .from("jabatan")
        .select("*")
        .eq("is_active", true)
        .order("urutan");

    if (error) {
        showMessage("Gagal mengambil jabatan: " + error.message);
        return;
    }

    allJabatan = data || [];
    renderJabatan();
}

function renderJabatan() {
    const select = document.getElementById("jabatan");
    const divisiId = document.getElementById("divisi").value;

    select.innerHTML = '<option value="">Pilih Jabatan</option>';

    allJabatan
        .filter(jabatan => !jabatan.divisi_id || jabatan.divisi_id === divisiId)
        .forEach(jabatan => {
            const option = document.createElement("option");
            option.value = jabatan.id;
            option.textContent = jabatan.nama_jabatan;
            select.appendChild(option);
        });
}

document.getElementById("divisi").addEventListener("change", renderJabatan);

// ==============================
// 4. TAMPILKAN DATA STAFF
// ==============================

async function loadStaff() {
    const { data, error } = await supabase
        .from("staff")
        .select("*")
        .order("urutan")
        .order("nama_lengkap");

    if (error) {
        showMessage("Gagal mengambil staff: " + error.message);
        return;
    }

    allStaff = data || [];
    renderStaff(allStaff);
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function renderStaff(data) {
    staffList.innerHTML = "";

    if (data.length === 0) {
        staffList.innerHTML = `
            <tr>
                <td colspan="6">Belum ada data staff.</td>
            </tr>
        `;
        return;
    }

    data.forEach(staff => {
        const divisi = allDivisi.find(d => d.id === staff.divisi_id);
        const jabatan = allJabatan.find(j => j.id === staff.jabatan_id);

        const fotoUrl = staff.foto_path
            ? supabase.storage.from("foto-staf").getPublicUrl(staff.foto_path).data.publicUrl
            : "";

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>
                ${fotoUrl
                    ? `<img src="${escapeHTML(fotoUrl)}" alt="Foto staff"
                        width="50" height="50" style="object-fit:cover;border-radius:50%">`
                    : "Belum ada foto"}
            </td>
            <td>${escapeHTML(staff.nama_lengkap)}</td>
            <td>${escapeHTML(divisi?.nama_divisi || "-")}</td>
            <td>${escapeHTML(jabatan?.nama_jabatan || "-")}</td>
            <td>${staff.is_active ? "Aktif" : "Tidak Aktif"}</td>
            <td>
                <button type="button" class="edit-button">Edit</button>
                <button type="button" class="delete-button">Hapus</button>
            </td>
        `;

        row.querySelector(".edit-button").addEventListener("click", () => {
            editStaff(staff.id);
        });

        row.querySelector(".delete-button").addEventListener("click", () => {
            deleteStaff(staff.id);
        });

        staffList.appendChild(row);
    });
}

// ==============================
// 5. UPLOAD FOTO
// ==============================

async function uploadFoto(file) {
    if (!file) return null;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
        throw new Error("Format foto harus JPG, PNG, atau WebP.");
    }

    if (file.size > 10 * 1024 * 1024) {
        throw new Error("Ukuran foto maksimal 10 MB.");
    }

    const extension = file.name.split(".").pop().toLowerCase();
    const filePath = `${crypto.randomUUID()}.${extension}`;

    const { error } = await supabase.storage
        .from("foto-staf")
        .upload(filePath, file, {
            contentType: file.type,
            upsert: false
        });

    if (error) throw error;

    return filePath;
}

// ==============================
// 6. TAMBAH DAN EDIT STAFF
// ==============================

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const id = document.getElementById("staffId").value;
    const fotoFile = document.getElementById("foto").files[0];

    const oldStaff = id
        ? allStaff.find(staff => staff.id === id)
        : null;

    try {
        showMessage("Sedang menyimpan data...");

        let fotoPath = oldStaff?.foto_path || null;

        if (fotoFile) {
            fotoPath = await uploadFoto(fotoFile);
        }

        const staffData = {
            nama_lengkap: document.getElementById("nama").value.trim(),
            divisi_id: document.getElementById("divisi").value || null,
            jabatan_id: document.getElementById("jabatan").value || null,
            fakultas: document.getElementById("fakultas").value.trim(),
            program_studi: document.getElementById("prodi").value.trim(),
            angkatan: document.getElementById("angkatan").value.trim(),
            email: document.getElementById("email").value.trim(),
            instagram: document.getElementById("instagram").value.trim(),
            deskripsi: document.getElementById("deskripsi").value.trim(),
            foto_path: fotoPath,
            urutan: Number(document.getElementById("urutan").value) || 0,
            is_active: document.getElementById("aktif").checked,
            is_published: document.getElementById("publikasi").checked
        };

        let error;

        if (id) {
            ({ error } = await supabase
                .from("staff")
                .update(staffData)
                .eq("id", id));
        } else {
            ({ error } = await supabase
                .from("staff")
                .insert([staffData]));
        }

        if (error) throw error;

        // Hapus foto lama setelah foto baru berhasil disimpan.
        if (fotoFile && oldStaff?.foto_path) {
            await supabase.storage
                .from("foto-staf")
                .remove([oldStaff.foto_path]);
        }

        showMessage(id ? "Data staff berhasil diperbarui!" : "Staff berhasil ditambahkan!");

        resetForm();
        await loadStaff();

    } catch (error) {
        showMessage("Gagal menyimpan: " + error.message);
    }
});

// ==============================
// 7. EDIT STAFF
// ==============================

function editStaff(id) {
    const staff = allStaff.find(item => item.id === id);

    if (!staff) return;

    document.getElementById("staffId").value = staff.id;
    document.getElementById("nama").value = staff.nama_lengkap || "";
    document.getElementById("divisi").value = staff.divisi_id || "";

    renderJabatan();

    document.getElementById("jabatan").value = staff.jabatan_id || "";
    document.getElementById("fakultas").value = staff.fakultas || "";
    document.getElementById("prodi").value = staff.program_studi || "";
    document.getElementById("angkatan").value = staff.angkatan || "";
    document.getElementById("email").value = staff.email || "";
    document.getElementById("instagram").value = staff.instagram || "";
    document.getElementById("deskripsi").value = staff.deskripsi || "";
    document.getElementById("urutan").value = staff.urutan || 0;
    document.getElementById("aktif").checked = staff.is_active;
    document.getElementById("publikasi").checked = staff.is_published;

    document.getElementById("submitButton").textContent = "Perbarui Staff";

    window.scrollTo({ top: 0, behavior: "smooth" });
}

// ==============================
// 8. HAPUS STAFF
// ==============================

async function deleteStaff(id) {
    const staff = allStaff.find(item => item.id === id);

    if (!staff) return;

    const confirmation = confirm(
        `Yakin ingin menghapus data ${staff.nama_lengkap}?`
    );

    if (!confirmation) return;

    const { error } = await supabase
        .from("staff")
        .delete()
        .eq("id", id);

    if (error) {
        showMessage("Gagal menghapus: " + error.message);
        return;
    }

    if (staff.foto_path) {
        await supabase.storage
            .from("foto-staf")
            .remove([staff.foto_path]);
    }

    showMessage("Data staff berhasil dihapus!");
    await loadStaff();
}

// ==============================
// 9. PENCARIAN STAFF
// ==============================

searchInput.addEventListener("input", () => {
    const keyword = searchInput.value.toLowerCase();

    const filtered = allStaff.filter(staff =>
        staff.nama_lengkap.toLowerCase().includes(keyword)
    );

    renderStaff(filtered);
});

// ==============================
// 10. RESET FORM
// ==============================

function resetForm() {
    form.reset();

    document.getElementById("staffId").value = "";
    document.getElementById("submitButton").textContent = "Simpan Staff";
    document.getElementById("urutan").value = 0;
    document.getElementById("aktif").checked = true;
    document.getElementById("publikasi").checked = true;

    renderJabatan();
}

document.getElementById("cancelButton").addEventListener("click", resetForm);

// ==============================
// 11. LOGOUT
// ==============================

document.getElementById("logoutButton").addEventListener("click", async () => {
    await supabase.auth.signOut();
    window.location.href = "login.html";
});

// ==============================
// 12. PESAN
// ==============================

function showMessage(text) {
    message.textContent = text;
}

// ==============================
// 13. JALANKAN CMS
// ==============================

async function init() {
    const allowed = await checkAdmin();

    if (!allowed) return;

    await loadDivisi();
    await loadJabatan();
    await loadStaff();
}

init();
