import { supabase } from "./supabase.js";
const $ = id => document.getElementById(id);
let kegiatanData = [];

async function checkAdmin() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) { location.href = "login.html"; return false; }
  const { data: profile, error } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (error || !profile || !["admin", "super_admin"].includes(profile.role)) {
    await supabase.auth.signOut(); location.href = "login.html"; return false;
  }
  return true;
}
function show(message) { $("kegiatanMessage").textContent = message; }
async function uploadCover(file) {
  if (!file) return null;
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Foto harus JPG, PNG, atau WebP.");
  if (file.size > 10 * 1024 * 1024) throw new Error("Ukuran foto maksimal 10 MB.");
  const ext = file.name.split(".").pop().toLowerCase();
  const path = `kegiatan/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("dokumentasi").upload(path, file, { contentType: file.type });
  if (error) throw error;
  return path;
}
function publicImage(path) {
  if (!path) return "";
  return supabase.storage.from("dokumentasi").getPublicUrl(path).data.publicUrl;
}
async function loadKegiatan() {
  const { data, error } = await supabase.from("kegiatan").select("*").order("tanggal_kegiatan", { ascending: false });
  if (error) { show("Gagal memuat kegiatan: " + error.message); return; }
  kegiatanData = data || []; renderKegiatan(kegiatanData);
}
function renderKegiatan(items) {
  const tbody = $("kegiatanList"); tbody.innerHTML = "";
  if (!items.length) { tbody.innerHTML = "<tr><td colspan='5'>Belum ada kegiatan.</td></tr>"; return; }
  items.forEach(item => {
    const tr = document.createElement("tr");
    const photo = document.createElement("td");
    if (item.cover_path) { const img = document.createElement("img"); img.src = publicImage(item.cover_path); img.alt = "Sampul kegiatan"; img.width = 64; img.loading = "lazy"; photo.append(img); } else photo.textContent = "-";
    const name = document.createElement("td"); name.textContent = item.nama_kegiatan;
    const date = document.createElement("td"); date.textContent = item.tanggal_kegiatan || "-";
    const place = document.createElement("td"); place.textContent = item.lokasi || "-";
    const actions = document.createElement("td");
    const edit = document.createElement("button"); edit.type = "button"; edit.textContent = "Edit"; edit.onclick = () => editKegiatan(item.id);
    const del = document.createElement("button"); del.type = "button"; del.textContent = "Hapus"; del.onclick = () => deleteKegiatan(item.id);
    actions.append(edit, document.createTextNode(" "), del); tr.append(photo, name, date, place, actions); tbody.append(tr);
  });
}
$("kegiatanForm").addEventListener("submit", async event => {
  event.preventDefault(); const id = $("kegiatanId").value; const old = kegiatanData.find(x => x.id === id); const file = $("fotoKegiatan").files[0];
  try {
    show("Menyimpan kegiatan..."); let coverPath = old?.cover_path || null; if (file) coverPath = await uploadCover(file);
    const payload = { nama_kegiatan: $("namaKegiatan").value.trim(), deskripsi: $("deskripsiKegiatan").value.trim(), tanggal_kegiatan: $("tanggalKegiatan").value || null, lokasi: $("lokasiKegiatan").value.trim(), cover_path: coverPath, status: $("kegiatanPublikasi").checked ? "published" : "draft" };
    const result = id ? await supabase.from("kegiatan").update(payload).eq("id", id) : await supabase.from("kegiatan").insert([payload]);
    if (result.error) throw result.error;
    if (file && old?.cover_path) await supabase.storage.from("dokumentasi").remove([old.cover_path]);
    show("Kegiatan berhasil disimpan."); resetForm(); await loadKegiatan();
  } catch (error) { show("Gagal menyimpan: " + error.message); }
});
function editKegiatan(id) {
  const item = kegiatanData.find(x => x.id === id); if (!item) return;
  $("kegiatanId").value = item.id; $("namaKegiatan").value = item.nama_kegiatan || ""; $("deskripsiKegiatan").value = item.deskripsi || "";
  $("tanggalKegiatan").value = item.tanggal_kegiatan || ""; $("lokasiKegiatan").value = item.lokasi || ""; $("kegiatanPublikasi").checked = item.status === "published";
  window.scrollTo({ top: 0, behavior: "smooth" });
}
async function deleteKegiatan(id) {
  const item = kegiatanData.find(x => x.id === id); if (!item || !confirm(`Hapus kegiatan "${item.nama_kegiatan}"?`)) return;
  const { error } = await supabase.from("kegiatan").delete().eq("id", id);
  if (error) { show("Gagal menghapus: " + error.message); return; }
  if (item.cover_path) await supabase.storage.from("dokumentasi").remove([item.cover_path]);
  show("Kegiatan berhasil dihapus."); await loadKegiatan();
}
function resetForm() { $("kegiatanForm").reset(); $("kegiatanId").value = ""; $("kegiatanPublikasi").checked = true; }
$("cariKegiatan").addEventListener("input", () => { const q = $("cariKegiatan").value.toLowerCase(); renderKegiatan(kegiatanData.filter(x => `${x.nama_kegiatan} ${x.lokasi || ""}`.toLowerCase().includes(q))); });
$("logoutButton").addEventListener("click", async () => { await supabase.auth.signOut(); location.href = "login.html"; });
(async () => { if (await checkAdmin()) await loadKegiatan(); })();
