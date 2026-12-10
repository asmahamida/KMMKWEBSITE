import { supabase } from "./supabase.js";
const $ = id => document.getElementById(id);
let programs = [], divisions = [];
async function checkAdmin() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) { location.href = "login.html"; return false; }
  const { data, error } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (error || !data || !["admin", "super_admin"].includes(data.role)) { await supabase.auth.signOut(); location.href = "login.html"; return false; }
  return true;
}
function show(t) { $("programMessage").textContent = t; }
async function uploadPhoto(file) {
  if (!file) return null;
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Foto harus JPG, PNG, atau WebP.");
  if (file.size > 10 * 1024 * 1024) throw new Error("Ukuran foto maksimal 10 MB.");
  const ext = file.name.split(".").pop().toLowerCase(), path = `program/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("dokumentasi").upload(path, file, { contentType: file.type });
  if (error) throw error; return path;
}
async function load() {
  const [d, p] = await Promise.all([supabase.from("divisi").select("id,nama_divisi").order("urutan"), supabase.from("program_kerja").select("*").order("urutan").order("created_at", { ascending: false })]);
  if (d.error || p.error) { show("Gagal memuat: " + (d.error || p.error).message); return; }
  divisions = d.data || []; programs = p.data || [];
  const select = $("programDivisi"); select.innerHTML = '<option value="">Pilih Divisi</option>';
  divisions.forEach(x => { const o = document.createElement("option"); o.value = x.id; o.textContent = x.nama_divisi; select.append(o); });
  render(programs);
}
function render(items) {
  const root = $("programList"); root.innerHTML = "";
  if (!items.length) { root.innerHTML = "<tr><td colspan='5'>Belum ada program kerja.</td></tr>"; return; }
  items.forEach(p => {
    const tr = document.createElement("tr"), vals = [p.nama_program, divisions.find(d => d.id === p.divisi_id)?.nama_divisi || "-", `${p.tanggal_mulai || "-"} s.d. ${p.tanggal_selesai || "-"}`, p.status || "-"];
    vals.forEach(v => { const td = document.createElement("td"); td.textContent = v; tr.append(td); });
    const actions = document.createElement("td"), edit = document.createElement("button"), del = document.createElement("button");
    edit.type = del.type = "button"; edit.textContent = "Edit"; del.textContent = "Hapus"; edit.onclick = () => editProgram(p.id); del.onclick = () => deleteProgram(p.id); actions.append(edit, document.createTextNode(" "), del); tr.append(actions); root.append(tr);
  });
}
$("programForm").addEventListener("submit", async e => {
  e.preventDefault(); const id = $("programId").value, old = programs.find(p => p.id === id), file = $("fotoProgram")?.files?.[0];
  try {
    show("Menyimpan program..."); let foto_path = old?.foto_path || null; if (file) foto_path = await uploadPhoto(file);
    const payload = { nama_program: $("namaProgram").value.trim(), divisi_id: $("programDivisi").value || null, deskripsi: $("deskripsiProgram").value.trim(), tujuan: $("tujuanProgram")?.value.trim() || null, tanggal_mulai: $("tanggalMulai").value || null, tanggal_selesai: $("tanggalSelesai").value || null, status: $("statusProgram").value, foto_path, is_published: $("programPublikasi") ? $("programPublikasi").checked : true };
    const result = id ? await supabase.from("program_kerja").update(payload).eq("id", id) : await supabase.from("program_kerja").insert([payload]);
    if (result.error) throw result.error;
    if (file && old?.foto_path) await supabase.storage.from("dokumentasi").remove([old.foto_path]);
    show("Program berhasil disimpan."); resetForm(); await load();
  } catch (err) { show("Gagal menyimpan: " + err.message); }
});
function editProgram(id) { const p = programs.find(x => x.id === id); if (!p) return; $("programId").value = p.id; $("namaProgram").value = p.nama_program || ""; $("programDivisi").value = p.divisi_id || ""; $("deskripsiProgram").value = p.deskripsi || ""; if ($("tujuanProgram")) $("tujuanProgram").value = p.tujuan || ""; $("tanggalMulai").value = p.tanggal_mulai || ""; $("tanggalSelesai").value = p.tanggal_selesai || ""; $("statusProgram").value = p.status || "rencana"; if ($("programPublikasi")) $("programPublikasi").checked = p.is_published !== false; window.scrollTo({ top: 0, behavior: "smooth" }); }
async function deleteProgram(id) { const p = programs.find(x => x.id === id); if (!p || !confirm(`Hapus program "${p.nama_program}"?`)) return; const { error } = await supabase.from("program_kerja").delete().eq("id", id); if (error) { show("Gagal menghapus: " + error.message); return; } if (p.foto_path) await supabase.storage.from("dokumentasi").remove([p.foto_path]); show("Program berhasil dihapus."); await load(); }
function resetForm() { $("programForm").reset(); $("programId").value = ""; }
$("cariProgram").addEventListener("input", () => { const q = $("cariProgram").value.toLowerCase(); render(programs.filter(p => `${p.nama_program} ${p.deskripsi || ""}`.toLowerCase().includes(q))); });
$("logoutButton").addEventListener("click", async () => { await supabase.auth.signOut(); location.href = "login.html"; });
(async () => { if (await checkAdmin()) await load(); })();
