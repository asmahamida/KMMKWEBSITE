import { supabase } from "./supabase.js";
async function init() {
  const root = document.querySelector(".achievement-grid");
  const { data, error } = await supabase.from("prestasi").select("*").eq("status", "published").order("tahun", { ascending: false }).order("urutan");
  if (error) { console.error("Gagal memuat prestasi:", error.message); root.textContent = "Prestasi belum dapat dimuat."; return; }
  root.innerHTML = "";
  (data || []).forEach(item => {
    const card = document.createElement("article"); card.className = "achievement-card";
    if (item.tingkat) { const level = document.createElement("p"); level.className = "achievement-card__number"; level.textContent = item.tingkat.replaceAll("_", " "); card.append(level); }
    const title = document.createElement("h2"); title.textContent = item.nama_prestasi;
    const recipient = document.createElement("p"); recipient.textContent = item.penerima || "";
    const year = document.createElement("p"); year.textContent = item.tahun || "";
    const desc = document.createElement("p"); desc.textContent = item.deskripsi || "";
    card.append(title, recipient, year, desc); root.append(card);
  });
  if (!(data || []).length) root.textContent = "Belum ada prestasi yang dipublikasikan.";
}
init();
