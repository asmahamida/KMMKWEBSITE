
import { supabase } from "./supabase.js";

const $ = id => document.getElementById(id);
let programs = [];
let divisions = [];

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
    $("programMessage").textContent = text;
}

async function loadDivisions() {
    const { data, error } = await supabase
        .from("divisi")
        .select("id, nama_divisi")
        .order("urutan");

    if (error) throw error;

    divisions = data || [];
    $("programDivisi").innerHTML = '<option value="">Pilih Divisi</option>';

    divisions.forEach(d => {
        const option = document.createElement("option");
        option.value = d.id;
        option.textContent = d.nama_divisi;
        $("programDivisi").appendChild(option);
    });
}

async function loadPrograms() {
    const { data, error } = await supabase
        .from("program_kerja")
        .select("*")
        .order("urutan")
        .order("created_at", { ascending: false });

    if (error) {
        show("Gagal memuat program: " + error.message);
        return;
    }

    programs = data || [];
    renderPrograms(programs);
}

function renderPrograms(items) {
    $("programList").innerHTML = "";

    if (!items.length) {
        $("programList").innerHTML =
            "<tr><td colspan='5'>Belum ada program kerja.</td></tr>";
        return;
    }

    items.forEach(item => {
        const division = divisions.find(d => d.id === item.divisi_id);
        const row = document.createElement("tr");

        const name = document.createElement("td");
        name.textContent = item.nama_program;

        const div = document.createElement("td");
        div.textContent = division?.nama_divisi || "-";

        const date = document.createElement("td");
        date.textContent =
            `${item.tanggal_mulai || "-"} s.d. ${item.tanggal_selesai || "-"}`;

        const status = document.createElement("td");
        status.textContent = item.status;

        const actions = document.createElement("td");

        const edit = document.createElement("button");
        edit.textContent = "Edit";
        edit.onclick = () => editProgram(item.id);

        const remove = document.createElement("button");
        remove.textContent = "Hapus";
        remove.onclick = () => deleteProgram(item.id);

        actions.append(edit, remove);
        row.append(name, div, date, status, actions);
        $("programList").appendChild(row);
    });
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
    const path = `program-${crypto.randomUUID()}.${ext}`;

    const { error } = await supabase.storage
        .from("dokumentasi")
        .upload(path, file, { contentType: file.type });

    if (error) throw error;
    return path;
}

$("programForm").addEventListener("submit", async event => {
    event.preventDefault();

    const id = $("programId").value;
    const old = programs.find(p => p.id === id);
    const file = $("fotoProgram")?.files?.[0];

    try {
        show("Menyimpan program...");

        let fotoPath = old?.foto_path || null;
        if (file) fotoPath = await uploadPhoto(file);

        const payload = {
            nama_program: $("namaProgram").value.trim(),
            divisi_id: $("programDivisi").value || null,
            deskripsi: $("deskripsiProgram").value.trim(),
            tujuan: $("tujuanProgram")?.value.trim() || null,
            tanggal_mulai: $("tanggalMulai").value || null,
            tanggal_selesai: $("tanggalSelesai").value || null,
            status: $("statusProgram").value,
            foto_path: fotoPath
        };

        const result = id
            ? await supabase.from("program_kerja").update(payload).eq("id", id)
            : await supabase.from("program_kerja").insert([payload]);

        if (result.error) throw result.error;

        if (file && old?.foto_path) {
            await supabase.storage.from("dokumentasi").remove([old.foto_path]);
        }

        show("Program kerja berhasil disimpan!");
        resetForm();
        await loadPrograms();
    } catch (error) {
        show("Gagal menyimpan: " + error.message);
    }
});

function editProgram(id) {
    const p = programs.find(item => item.id === id);
    if (!p) return;

    $("programId").value = p.id;
    $("namaProgram").value = p.nama_program || "";
    $("programDivisi").value = p.divisi_id || "";
    $("deskripsiProgram").value = p.deskripsi || "";
    if ($("tujuanProgram")) $("tujuanProgram").value = p.tujuan || "";
    $("tanggalMulai").value = p.tanggal_mulai || "";
    $("tanggalSelesai").value = p.tanggal_selesai || "";
    $("statusProgram").value = p.status || "rencana";
    window.scrollTo({ top: 0, behavior: "smooth" });
}

async function deleteProgram(id) {
    const p = programs.find(item => item.id === id);
    if (!p || !confirm(`Hapus program "${p.nama_program}"?`)) return;

    const { error } = await supabase
        .from("program_kerja")
        .delete()
        .eq("id", id);

    if (error) {
        show("Gagal menghapus: " + error.message);
        return;
    }

    if (p.foto_path) {
        await supabase.storage.from("dokumentasi").remove([p.foto_path]);
    }

    show("Program berhasil dihapus.");
    await loadPrograms();
}

function resetForm() {
    $("programForm").reset();
    $("programId").value = "";
}

$("cariProgram").addEventListener("input", () => {
    const q = $("cariProgram").value.toLowerCase();
    renderPrograms(programs.filter(p =>
        p.nama_program.toLowerCase().includes(q)
    ));
});

$("logoutButton").addEventListener("click", async () => {
    await supabase.auth.signOut();
    location.href = "login.html";
});

async function init() {
    if (!await checkAdmin()) return;

    try {
        await loadDivisions();
        await loadPrograms();
    } catch (error) {
        show("Gagal memuat data: " + error.message);
    }
}

init();
