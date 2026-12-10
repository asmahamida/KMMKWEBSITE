import { supabase } from "./supabase.js";
const $ = id => document.getElementById(id);
const imgUrl = path => path ? supabase.storage.from("foto-staf").getPublicUrl(path).data.publicUrl : "";
function card(staff, jabatan) {
  const article = document.createElement("article"); article.className = "profile-card";
  const frame = document.createElement("div"); frame.className = "profile-card__image";
  if (staff.foto_path) { const img = document.createElement("img"); img.src = imgUrl(staff.foto_path); img.alt = staff.nama_lengkap; img.loading = "lazy"; frame.append(img); }
  else { const placeholder = document.createElement("div"); placeholder.className = "media-placeholder"; placeholder.textContent = staff.nama_lengkap; frame.append(placeholder); }
  const name = document.createElement("h3"); name.textContent = staff.nama_lengkap;
  const role = document.createElement("p"); role.className = "profile-card__role"; role.textContent = jabatan?.nama_jabatan || "Staff";
  const meta = document.createElement("p"); meta.className = "profile-card__meta"; meta.textContent = [staff.fakultas, staff.angkatan].filter(Boolean).join(" • ");
  article.append(frame, name, role, meta); return article;
}
async function init() {
  const [staffRes, divRes, jabRes] = await Promise.all([
    supabase.from("staff").select("*").eq("is_active", true).eq("is_published", true).order("urutan"),
    supabase.from("divisi").select("*").eq("is_active", true).order("urutan"),
    supabase.from("jabatan").select("*").eq("is_active", true).order("urutan")
  ]);
  const error = staffRes.error || divRes.error || jabRes.error;
  if (error) { console.error("Gagal memuat struktur organisasi:", error.message); return; }
  const staff = staffRes.data || [], divisi = divRes.data || [], jabatan = jabRes.data || [];
  const core = document.querySelector(".profile-grid"); if (core) {
    core.innerHTML = "";
    const coreMembers = staff.filter(s => { const j = jabatan.find(x => x.id === s.jabatan_id); return !s.divisi_id && (!j || !j.divisi_id); });
    coreMembers.forEach(s => core.append(card(s, jabatan.find(j => j.id === s.jabatan_id))));
    if (!coreMembers.length) core.textContent = "Data pengurus inti belum tersedia.";
  }
  let list = document.getElementById("departmentList");
  if (!list) {
    const sections = document.querySelectorAll(".content-section > section");
    const oldSection = sections[1];
    list = document.createElement("div"); list.id = "departmentList";
    if (oldSection) oldSection.replaceWith(list); else document.querySelector(".content-section")?.append(list);
  }
  if (list) {
    list.innerHTML = "";
    divisi.forEach(d => {
      const panel = document.createElement("article"); panel.className = "department-panel";
      const intro = document.createElement("div"); intro.className = "department-intro";
      const text = document.createElement("div"); const heading = document.createElement("h3"); heading.textContent = d.nama_divisi;
      const desc = document.createElement("p"); desc.textContent = d.deskripsi || ""; text.append(heading, desc); intro.append(text);
      const members = staff.filter(s => s.divisi_id === d.id); const grid = document.createElement("div"); grid.className = "staff-grid";
      members.forEach(s => grid.append(card(s, jabatan.find(j => j.id === s.jabatan_id))));
      if (!members.length) { const empty = document.createElement("p"); empty.textContent = "Belum ada staff yang dipublikasikan."; grid.append(empty); }
      panel.append(intro, grid); list.append(panel);
    });
    if (!divisi.length) list.textContent = "Data divisi belum tersedia.";
  }
}
init();
