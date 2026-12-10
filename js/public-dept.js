import { supabase } from "./supabase.js";
const $ = id => document.getElementById(id);
const photoUrl = path => path ? supabase.storage.from("foto-staf").getPublicUrl(path).data.publicUrl : "";
async function init() {
  const [d, s, j] = await Promise.all([
    supabase.from("divisi").select("*").eq("is_active", true).order("urutan"),
    supabase.from("staff").select("*").eq("is_active", true).eq("is_published", true).order("urutan"),
    supabase.from("jabatan").select("*").eq("is_active", true).order("urutan")
  ]);
  if (d.error || s.error || j.error) { console.error(d.error || s.error || j.error); return; }
  const root = document.querySelector(".content-section"); root.innerHTML = "";
  (d.data || []).forEach(dept => {
    const panel = document.createElement("article"); panel.className = "department-panel";
    const h = document.createElement("h2"); h.className = "subheading"; h.textContent = dept.nama_divisi;
    const desc = document.createElement("p"); desc.textContent = dept.deskripsi || "";
    const grid = document.createElement("div"); grid.className = "staff-grid";
    (s.data || []).filter(x => x.divisi_id === dept.id).forEach(person => {
      const card = document.createElement("article"); card.className = "staff-card";
      const frame = document.createElement("div"); frame.className = "staff-card__image";
      if (person.foto_path) { const img = document.createElement("img"); img.src = photoUrl(person.foto_path); img.alt = person.nama_lengkap; img.loading = "lazy"; frame.append(img); }
      const name = document.createElement("h4"); name.textContent = person.nama_lengkap;
      const role = document.createElement("p"); role.className = "profile-card__role"; role.textContent = (j.data || []).find(x => x.id === person.jabatan_id)?.nama_jabatan || "Staff";
      const meta = document.createElement("p"); meta.className = "profile-card__meta"; meta.textContent = [person.fakultas, person.angkatan].filter(Boolean).join(" • ");
      card.append(frame, name, role, meta); grid.append(card);
    });
    if (!grid.children.length) { const p = document.createElement("p"); p.textContent = "Belum ada staff yang dipublikasikan."; grid.append(p); }
    panel.append(h, desc, grid); root.append(panel);
  });
  if (!(d.data || []).length) root.textContent = "Data departemen belum tersedia.";
}
init();
