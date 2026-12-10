import { supabase } from "./supabase.js";

// Fitur impor CSV dan foto massal untuk halaman Data Staff.
const section = document.createElement("section");
section.className = "welcome";
section.innerHTML = `
  <h2>Impor Staff Massal</h2>
  <p>Unggah CSV dan kumpulan foto. Nama file pada kolom <b>foto</b> harus sama persis dengan nama file foto.</p>
  <label for="staffCsvFile">File CSV</label>
  <input type="file" id="staffCsvFile" accept=".csv,text/csv">
  <label for="staffPhotoFiles">Foto staff (boleh pilih banyak)</label>
  <input type="file" id="staffPhotoFiles" accept="image/jpeg,image/png,image/webp" multiple>
  <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px">
    <button type="button" id="downloadStaffCsvTemplate">Unduh Template CSV</button>
    <button type="button" id="runStaffCsvImport">Impor Data Staff</button>
  </div>
  <p id="staffBulkMessage" aria-live="polite"></p>
`;
document.querySelector(".main-content").insertBefore(section, document.querySelectorAll(".main-content .welcome")[1] || null);
const $ = id => document.getElementById(id);

function parseCSV(text) {
  const rows = []; let row = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i], next = text[i + 1];
    if (c === '"' && quoted && next === '"') { cell += '"'; i++; }
    else if (c === '"') quoted = !quoted;
    else if (c === "," && !quoted) { row.push(cell); cell = ""; }
    else if ((c === "\n" || c === "\r") && !quoted) {
      if (c === "\r" && next === "\n") i++;
      row.push(cell); if (row.some(v => v.trim() !== "")) rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  row.push(cell); if (row.some(v => v.trim() !== "")) rows.push(row);
  if (!rows.length) return [];
  const headers = rows.shift().map(h => h.trim().replace(/^\uFEFF/, "").toLowerCase());
  return rows.map(values => Object.fromEntries(headers.map((h, i) => [h, (values[i] || "").trim()])));
}
function message(text) { $("staffBulkMessage").textContent = text; }
function downloadTemplate() {
  const csv = 'nama_lengkap,nama_divisi,nama_jabatan,fakultas,program_studi,angkatan,email,instagram,deskripsi,urutan,is_active,is_published,foto\nContoh Nama,Departemen Syiar,Staff,Fakultas,Program Studi,2026,,,,0,true,true,contoh-nama.jpg';
  const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a"); a.href = url; a.download = "template-data-staff.csv"; a.click(); URL.revokeObjectURL(url);
}
$("downloadStaffCsvTemplate").addEventListener("click", downloadTemplate);
$("runStaffCsvImport").addEventListener("click", async () => {
  const csvFile = $("staffCsvFile").files[0];
  if (!csvFile) { message("Pilih file CSV terlebih dahulu."); return; }
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Sesi login berakhir. Silakan login kembali.");
    const { data: profile, error: profileError } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    if (profileError || !["admin", "super_admin"].includes(profile?.role)) throw new Error("Akun tidak memiliki akses admin.");
    const records = parseCSV(await csvFile.text());
    if (!records.length) throw new Error("CSV kosong atau formatnya tidak terbaca.");
    const required = ["nama_lengkap", "nama_divisi", "nama_jabatan"];
    for (const key of required) if (!(key in records[0])) throw new Error(`Kolom ${key} tidak ditemukan. Unduh template CSV untuk format yang benar.`);
    const [divRes, jabRes] = await Promise.all([supabase.from("divisi").select("id,nama_divisi"), supabase.from("jabatan").select("id,nama_jabatan,divisi_id")]);
    if (divRes.error || jabRes.error) throw (divRes.error || jabRes.error);
    const divisions = divRes.data || [], positions = jabRes.data || [];
    const files = Array.from($("staffPhotoFiles").files || []);
    const photoByName = new Map(files.map(file => [file.name.toLowerCase(), file]));
    const payload = [];
    let uploaded = 0;
    for (let i = 0; i < records.length; i++) {
      const r = records[i];
      if (!r.nama_lengkap) throw new Error(`Baris ${i + 2}: nama_lengkap wajib diisi.`);
      const div = divisions.find(x => x.nama_divisi.toLowerCase() === (r.nama_divisi || "").toLowerCase());
      const job = positions.find(x => x.nama_jabatan.toLowerCase() === (r.nama_jabatan || "").toLowerCase() && (!div || !x.divisi_id || x.divisi_id === div.id));
      if (r.nama_divisi && !div) throw new Error(`Baris ${i + 2}: divisi "${r.nama_divisi}" tidak ditemukan.`);
      if (r.nama_jabatan && !job) throw new Error(`Baris ${i + 2}: jabatan "${r.nama_jabatan}" tidak ditemukan.`);
      let foto_path = null;
      if (r.foto) {
        const file = photoByName.get(r.foto.toLowerCase());
        if (!file) throw new Error(`Foto "${r.foto}" tidak ditemukan pada kumpulan foto yang dipilih.`);
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error(`Format foto ${file.name} tidak didukung.`);
        if (file.size > 10 * 1024 * 1024) throw new Error(`Foto ${file.name} melebihi 10 MB.`);
        const ext = file.name.split(".").pop().toLowerCase(); foto_path = `bulk/${crypto.randomUUID()}.${ext}`;
        const { error } = await supabase.storage.from("foto-staf").upload(foto_path, file, { contentType: file.type });
        if (error) throw error; uploaded++;
      }
      payload.push({ nama_lengkap: r.nama_lengkap, divisi_id: div?.id || null, jabatan_id: job?.id || null, fakultas: r.fakultas || null, program_studi: r.program_studi || null, angkatan: r.angkatan || null, email: r.email || null, instagram: r.instagram || null, deskripsi: r.deskripsi || null, urutan: Number(r.urutan) || 0, is_active: r.is_active ? r.is_active.toLowerCase() !== "false" : true, is_published: r.is_published ? r.is_published.toLowerCase() !== "false" : true, foto_path });
      message(`Menyiapkan data ${i + 1}/${records.length}...`);
    }
    for (let i = 0; i < payload.length; i += 50) {
      const { error } = await supabase.from("staff").insert(payload.slice(i, i + 50));
      if (error) throw error;
    }
    message(`Berhasil mengimpor ${payload.length} staff dan ${uploaded} foto. Muat ulang halaman untuk melihat hasilnya.`);
  } catch (error) { message("Impor gagal: " + error.message); }
});
