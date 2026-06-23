// filepath: lib/mock-data.ts
import type { RawLead } from "@/types/lead";
import { createId } from "@/lib/utils";
import { normalizeBrazilianPhone } from "@/services/phone";

const nichePresets: Record<string, string[]> = {
  pizzaria: [
    "Fornella Pizzaria Artesanal",
    "Bella Massa Pizzaria",
    "Napoli Forno & Pizza",
    "Pizzaria Dona Lenha",
    "Casa da Pizza Pouso Alegre",
    "La Brasa Pizza Bar",
    "Pizza Nobre Delivery",
    "Cantina do Forno",
    "Mamma Mia Pizzas",
    "Villa Itália Pizzaria",
    "Pizzaria San Marco",
    "Ponto da Pizza",
  ],
  barbearia: [
    "Barbearia Navalha Fina",
    "Studio Barba & Corte",
    "Barbearia Dom Clássico",
    "The Barber Club",
    "Barbearia Santo Corte",
    "Barba Nobre Pouso Alegre",
    "Barbearia Prime Style",
    "Corte Real Barber Shop",
    "Barbearia Vila Homem",
    "Old School Barbearia",
    "Barbearia Elite",
    "Sr. Bigode Barber",
  ],
  estetica: [
    "Vinícius Nério Estética Avançada",
    "DoArma Concept Clinic",
    "Clínica Conceitus",
    "Slim Clinic Transplante Capilar",
    "Amanda Libras Clínica Integrada",
    "Bella Forma Estética",
    "Instituto Pele & Saúde",
    "Espaço Renova Beauty",
    "Studio Corpo Leve",
    "Essenza Clínica Estética",
    "Harmonia Odontologia e Estética",
    "Vitalité Centro de Beleza",
  ],
  restaurante: [
    "Restaurante Sabor da Casa",
    "Bistrô Avenida",
    "Cantina San Pietro",
    "Casa Mineira Restaurante",
    "Empório do Chef",
    "Villa Gourmet",
    "Restaurante Tempero Fino",
    "Mesa Nobre",
    "Sabor & Brasa",
    "Quintal Gastronômico",
  ],
  odontologia: [
    "Odonto Prime Clinic",
    "Sorriso Nobre Odontologia",
    "Clínica Dental Vida",
    "Implante & Estética Oral",
    "Odontologia Centro Sul",
    "Dra. Marina Dental Care",
  ],
};

function resolvePreset(niche: string) {
  const normalized = niche.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (/pizza|pizzaria|massa|forno/.test(normalized)) return nichePresets.pizzaria;
  if (/barba|barbearia|barber|corte masculino/.test(normalized)) return nichePresets.barbearia;
  if (/estetica|beleza|clinica|saude|harmonizacao|skin|spa/.test(normalized)) return nichePresets.estetica;
  if (/restaurante|lanchonete|hamburguer|comida|bistro/.test(normalized)) return nichePresets.restaurante;
  if (/odonto|dentista|odontologia/.test(normalized)) return nichePresets.odontologia;

  return Array.from({ length: 12 }, (_, index) => `${titleCase(niche)} ${index + 1} ${["Prime", "Studio", "Center", "Express", "Premium", "Digital"][index % 6]}`);
}

export function createDemoLeads(niche: string, city: string, limit: number): RawLead[] {
  const names = resolvePreset(niche);

  return names.slice(0, limit).map((name, index) => {
    const phone = index % 3 === 0 ? undefined : index % 4 === 0 ? "0800 359 9999" : `(35) 9${9932 + index}-${String(5695 + index).padStart(4, "0")}`;
    const normalized = normalizeBrazilianPhone(phone);
    const hasWebsite = index % 4 === 0;
    const usesLinktree = index % 5 === 0;

    return {
      id: createId("lead"),
      name,
      category: niche,
      city,
      phone,
      normalizedPhone: normalized.normalized,
      whatsappQuality: normalized.quality,
      address: `Rua Comercial ${100 + index}, ${city}`,
      rating: Number((4 + (index % 9) / 10).toFixed(1)),
      reviewsCount: 12 + index * 7,
      website: hasWebsite ? `https://www.${slugify(name).slice(0, 18)}.com.br` : usesLinktree ? `https://linktr.ee/${slugify(name).slice(0, 14)}` : undefined,
      instagramUrl: index % 2 === 0 ? `https://instagram.com/${slugify(name).slice(0, 18)}` : undefined,
      mapsUrl: `https://www.google.com/maps/search/${encodeURIComponent(`${name} ${city}`)}`,
      source: "demo",
      collectionStatus: "completed",
      collectionMessage: `Lead demonstrativo gerado para o nicho "${niche}" em "${city}". Use SCRAPER_MODE=live para coleta real.`,
      createdAt: new Date().toISOString(),
    };
  });
}

function slugify(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "").slice(0, 40);
}

function titleCase(value: string) {
  return value
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}
