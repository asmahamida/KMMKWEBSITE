
import { supabase } from "./supabase.js";

const $ = id => document.getElementById(id);

let divisiData = [];
let jabatanData = [];

function message(element, text) {
    $(element).textContent = text;
}

// Cek login
async function checkAdmin() {
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        window.location.href = "login.html";
        return false;
    }

    const { data: profile, error } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

    if (error || !profile ||
        !["admin", "super_admin"].includes(profile.role)) {
        await supabase.auth.signOut();
        window.location.href = "login.html";
        return false;
    }

    return true;
}

// Ambil divisi
async function loadDivisi() {
    const { data, error } = await supabase
        .from("divisi")
        .select("*")
        .order("urutan");

    if (error) {
        message("divisiMessage", error.message);
        return;
    }

    divisiData = data || [];
    renderDivisi();
    updateDivisiOptions();
}

// Tampilkan divisi
function renderDivisi() {
    $("divisiList").innerHTML = "";

    if (!divisiData.length) {
        $("divisiList").innerHTML =
            "<tr><td colspan='4'>Belum ada divisi.</td></tr>";
        return;
    }

    divisiData.forEach(item => {
        const row = document.createElement("tr");

        const name = document.createElement("td");
        name.textContent = item.nama_divisi;

        const description = document.createElement("td");
        description.textContent = item.deskripsi || "-";

        const status = document.createElement("td");
        status.textContent = item.is_active ? "Aktif" : "Tidak Aktif";

        const action = document.createElement("td");

        const edit = document.createElement("button");
        edit.textContent = "Edit";
        edit.onclick = () => editDivisi(item.id);

        const remove = document.createElement("button");
        remove.textContent = "Hapus";
        remove.onclick = () => deleteDivisi(item.id);

        action.append(edit, remove);
        row.append(name, description, status, action);

        $("divisiList").appendChild(row);
    });
}

// Dropdown divisi
function updateDivisiOptions() {
    const select = $("jabatanDivisi");
    select.innerHTML = '<option value="">Jabatan Umum</option>';

    divisiData.forEach(item => {
        const option = document.createElement("option");
        option.value = item.id;
        option.textContent = item.nama_divisi;
        select.appendChild(option);
    });
}

// Simpan divisi
$("divisiForm").addEventListener("submit", async event => {
    event.preventDefault();

    const id = $("divisiId").value;

    const payload = {
        nama_divisi: $("namaDivisi").value.trim(),
        deskripsi: $("deskripsiDivisi").value.trim(),
        urutan: Number($("urutanDivisi").value) || 0,
        is_active: $("divisiAktif").checked
    };

    const result = id
        ? await supabase.from("divisi").update(payload).eq("id", id)
        : await supabase.from("divisi").insert([payload]);

    if (result.error) {
        message("divisiMessage", "Gagal: " + result.error.message);
        return;
    }

    message("divisiMessage", "Divisi berhasil disimpan!");
    $("divisiForm").reset();
    $("divisiId").value = "";
    $("divisiAktif").checked = true;

    await loadDivisi();
});

// Edit divisi
function editDivisi(id) {
    const item = divisiData.find(d => d.id === id);
    if (!item) return;

    $("divisiId").value = item.id;
    $("namaDivisi").value = item.nama_divisi;
    $("deskripsiDivisi").value = item.deskripsi || "";
    $("urutanDivisi").value = item.urutan || 0;
    $("divisiAktif").checked = item.is_active;
    window.scrollTo({ top: 0, behavior: "smooth" });
}

// Hapus divisi
async function deleteDivisi(id) {
    const item = divisiData.find(d => d.id === id);

    if (!confirm(`Hapus divisi ${item.nama_divisi}?`)) return;

    const { error } = await supabase
        .from("divisi")
        .delete()
        .eq("id", id);

    if (error) {
        message("divisiMessage", "Gagal menghapus: " + error.message);
        return;
    }

    message("divisiMessage", "Divisi berhasil dihapus.");
    await loadDivisi();
}

// Ambil jabatan
async function loadJabatan() {
    const { data, error } = await supabase
        .from("jabatan")
        .select("*")
        .order("urutan");

    if (error) {
        message("jabatanMessage", error.message);
        return;
    }

    jabatanData = data || [];
    renderJabatan();
    updateJabatanOptions();
}

// Dropdown atasan
function updateJabatanOptions() {
    const select = $("atasanJabatan");
    select.innerHTML = '<option value="">Tidak ada</option>';

    jabatanData.forEach(item => {
        const option = document.createElement("option");
        option.value = item.id;
        option.textContent = item.nama_jabatan;
        select.appendChild(option);
    });
}

// Tampilkan jabatan
function renderJabatan() {
    $("jabatanList").innerHTML = "";

    if (!jabatanData.length) {
        $("jabatanList").innerHTML =
            "<tr><td colspan='4'>Belum ada jabatan.</td></tr>";
        return;
    }

    jabatanData.forEach(item => {
        const divisi = divisiData.find(d => d.id === item.divisi_id);
        const atasan = jabatanData.find(j => j.id === item.parent_jabatan_id);

        const row = document.createElement("tr");

        const name = document.createElement("td");
        name.textContent = item.nama_jabatan;

        const division = document.createElement("td");
        division.textContent = divisi?.nama_divisi || "Umum";

        const parent = document.createElement("td");
        parent.textContent = atasan?.nama_jabatan || "-";

        const action = document.createElement("td");

        const edit = document.createElement("button");
        edit.textContent = "Edit";
        edit.onclick = () => editJabatan(item.id);

        const remove = document.createElement("button");
        remove.textContent = "Hapus";
        remove.onclick = () => deleteJabatan(item.id);

        action.append(edit, remove);
        row.append(name, division, parent, action);

        $("jabatanList").appendChild(row);
    });
}

// Simpan jabatan
$("jabatanForm").addEventListener("submit", async event => {
    event.preventDefault();

    const id = $("jabatanId").value;

    const payload = {
        nama_jabatan: $("namaJabatan").value.trim(),
        divisi_id: $("jabatanDivisi").value || null,
        parent_jabatan_id: $("atasanJabatan").value || null,
        urutan: Number($("urutanJabatan").value) || 0,
        is_active: $("jabatanAktif").checked
    };

    if (id && payload.parent_jabatan_id === id) {
        message("jabatanMessage", "Jabatan tidak boleh menjadi atasannya sendiri.");
        return;
    }

    const result = id
        ? await supabase.from("jabatan").update(payload).eq("id", id)
        : await supabase.from("jabatan").insert([payload]);

    if (result.error) {
        message("jabatanMessage", "Gagal: " + result.error.message);
        return;
    }

    message("jabatanMessage", "Jabatan berhasil disimpan!");
    $("jabatanForm").reset();
    $("jabatanId").value = "";
    $("jabatanAktif").checked = true;

    await loadJabatan();
});

// Edit jabatan
function editJabatan(id) {
    const item = jabatanData.find(j => j.id === id);
    if (!item) return;

    $("jabatanId").value = item.id;
    $("namaJabatan").value = item.nama_jabatan;
    $("jabatanDivisi").value = item.divisi_id || "";
    $("atasanJabatan").value = item.parent_jabatan_id || "";
    $("urutanJabatan").value = item.urutan || 0;
    $("jabatanAktif").checked = item.is_active;

    window.scrollTo({ top: 0, behavior: "smooth" });
}

// Hapus jabatan
async function deleteJabatan(id) {
    const item = jabatanData.find(j => j.id === id);

    if (!confirm(`Hapus jabatan ${item.nama_jabatan}?`)) return;

    const { error } = await supabase
        .from("jabatan")
        .delete()
        .eq("id", id);

    if (error) {
        message("jabatanMessage", "Gagal menghapus: " + error.message);
        return;
    }

    message("jabatanMessage", "Jabatan berhasil dihapus.");
    await loadJabatan();
}

// Logout
$("logoutButton").addEventListener("click", async () => {
    await supabase.auth.signOut();
    window.location.href = "login.html";
});

// Jalankan
async function init() {
    if (!await checkAdmin()) return;

    await loadDivisi();
    await loadJabatan();
}

init();
