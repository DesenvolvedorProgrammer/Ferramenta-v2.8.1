// filepath: lib/brazil-locations.ts
export const NICHE_SUGGESTIONS = [
  "Academia",
  "Advogados",
  "Arquitetos",
  "Barbearia",
  "Buffet infantil",
  "Churrascaria",
  "Clínica de estética",
  "Clínica odontológica",
  "Clínica veterinária",
  "Concessionária",
  "Contabilidade",
  "Corretora de imóveis",
  "Dentista",
  "Dermatologista",
  "Escola de idiomas",
  "Estúdio de pilates",
  "Farmácia",
  "Fisioterapia",
  "Hamburgueria",
  "Imobiliária",
  "Loja de móveis",
  "Manicure",
  "Mecânica automotiva",
  "Nutricionista",
  "Oficina mecânica",
  "Ótica",
  "Pet shop",
  "Pizzaria",
  "Psicólogo",
  "Restaurante",
  "Salão de beleza",
  "Sorveteria",
  "Vidraçaria",
] as const;

export const BRAZIL_STATES = [
  { uf: "AC", name: "Acre" },
  { uf: "AL", name: "Alagoas" },
  { uf: "AP", name: "Amapá" },
  { uf: "AM", name: "Amazonas" },
  { uf: "BA", name: "Bahia" },
  { uf: "CE", name: "Ceará" },
  { uf: "DF", name: "Distrito Federal" },
  { uf: "ES", name: "Espírito Santo" },
  { uf: "GO", name: "Goiás" },
  { uf: "MA", name: "Maranhão" },
  { uf: "MT", name: "Mato Grosso" },
  { uf: "MS", name: "Mato Grosso do Sul" },
  { uf: "MG", name: "Minas Gerais" },
  { uf: "PA", name: "Pará" },
  { uf: "PB", name: "Paraíba" },
  { uf: "PR", name: "Paraná" },
  { uf: "PE", name: "Pernambuco" },
  { uf: "PI", name: "Piauí" },
  { uf: "RJ", name: "Rio de Janeiro" },
  { uf: "RN", name: "Rio Grande do Norte" },
  { uf: "RS", name: "Rio Grande do Sul" },
  { uf: "RO", name: "Rondônia" },
  { uf: "RR", name: "Roraima" },
  { uf: "SC", name: "Santa Catarina" },
  { uf: "SP", name: "São Paulo" },
  { uf: "SE", name: "Sergipe" },
  { uf: "TO", name: "Tocantins" },
] as const;

export const CITIES_BY_STATE: Record<string, string[]> = {
  AC: ["Acrelândia", "Assis Brasil", "Brasiléia", "Cruzeiro do Sul", "Epitaciolândia", "Feijó", "Jordão", "Mâncio Lima", "Manoel Urbano", "Marechal Thaumaturgo", "Plácido de Castro", "Rio Branco", "Sena Madureira", "Senador Guiomard", "Tarauacá", "Xapuri"],
  AL: ["Arapiraca", "Barra de Santo Antônio", "Delmiro Gouveia", "Maceió", "Maragogi", "Marechal Deodoro", "Palmeira dos Índios", "Penedo", "Rio Largo", "São Miguel dos Campos", "União dos Palmares"],
  AP: ["Amapá", "Calçoene", "Laranjal do Jari", "Macapá", "Mazagão", "Oiapoque", "Porto Grande", "Santana", "Serra do Navio", "Tartarugalzinho", "Vitória do Jari"],
  AM: ["Autazes", "Coari", "Humaitá", "Itacoatiara", "Manacapuru", "Manaus", "Maués", "Parintins", "Presidente Figueiredo", "Tabatinga", "Tefé"],
  BA: ["Alagoinhas", "Barreiras", "Camaçari", "Eunápolis", "Feira de Santana", "Ilhéus", "Itabuna", "Jequié", "Juazeiro", "Lauro de Freitas", "Porto Seguro", "Salvador", "Teixeira de Freitas", "Vitória da Conquista"],
  CE: ["Aquiraz", "Caucaia", "Crato", "Eusébio", "Fortaleza", "Iguatu", "Itapipoca", "Juazeiro do Norte", "Maracanaú", "Quixadá", "Sobral"],
  DF: ["Brasília", "Ceilândia", "Gama", "Guará", "Planaltina", "Recanto das Emas", "Samambaia", "Santa Maria", "Sobradinho", "Taguatinga"],
  ES: ["Aracruz", "Cachoeiro de Itapemirim", "Cariacica", "Colatina", "Guarapari", "Linhares", "São Mateus", "Serra", "Viana", "Vila Velha", "Vitória"],
  GO: ["Anápolis", "Aparecida de Goiânia", "Caldas Novas", "Catalão", "Formosa", "Goiânia", "Itumbiara", "Jataí", "Luziânia", "Rio Verde", "Trindade"],
  MA: ["Açailândia", "Bacabal", "Balsas", "Caxias", "Chapadinha", "Codó", "Imperatriz", "Paço do Lumiar", "Pinheiro", "São José de Ribamar", "São Luís", "Timon"],
  MT: ["Barra do Garças", "Cáceres", "Cuiabá", "Lucas do Rio Verde", "Primavera do Leste", "Rondonópolis", "Sinop", "Sorriso", "Tangará da Serra", "Várzea Grande"],
  MS: ["Aquidauana", "Campo Grande", "Corumbá", "Dourados", "Naviraí", "Nova Andradina", "Ponta Porã", "Sidrolândia", "Três Lagoas"],
  MG: ["Alfenas", "Araguari", "Barbacena", "Belo Horizonte", "Betim", "Contagem", "Divinópolis", "Governador Valadares", "Ipatinga", "Itajubá", "Juiz de Fora", "Lavras", "Lambari", "Montes Claros", "Passos", "Poços de Caldas", "Pouso Alegre", "Santa Rita do Sapucaí", "São Lourenço", "Sete Lagoas", "Uberaba", "Uberlândia", "Varginha"],
  PA: ["Altamira", "Ananindeua", "Barcarena", "Belém", "Bragança", "Cametá", "Castanhal", "Marabá", "Paragominas", "Parauapebas", "Redenção", "Santarém", "Tucuruí"],
  PB: ["Bayeux", "Cabedelo", "Cajazeiras", "Campina Grande", "Guarabira", "João Pessoa", "Patos", "Santa Rita", "Sousa"],
  PR: ["Apucarana", "Arapongas", "Campo Largo", "Cascavel", "Colombo", "Curitiba", "Foz do Iguaçu", "Guarapuava", "Londrina", "Maringá", "Paranaguá", "Pinhais", "Ponta Grossa", "São José dos Pinhais", "Toledo"],
  PE: ["Arcoverde", "Cabo de Santo Agostinho", "Caruaru", "Garanhuns", "Gravatá", "Igarassu", "Jaboatão dos Guararapes", "Olinda", "Paulista", "Petrolina", "Recife", "Vitória de Santo Antão"],
  PI: ["Campo Maior", "Floriano", "Parnaíba", "Picos", "Piripiri", "Teresina"],
  RJ: ["Angra dos Reis", "Barra Mansa", "Belford Roxo", "Cabo Frio", "Campos dos Goytacazes", "Duque de Caxias", "Itaboraí", "Macaé", "Niterói", "Nova Friburgo", "Nova Iguaçu", "Petrópolis", "Resende", "Rio de Janeiro", "São Gonçalo", "Teresópolis", "Volta Redonda"],
  RN: ["Caicó", "Ceará-Mirim", "Macaíba", "Mossoró", "Natal", "Parnamirim", "São Gonçalo do Amarante"],
  RS: ["Bento Gonçalves", "Cachoeirinha", "Canoas", "Caxias do Sul", "Gravataí", "Novo Hamburgo", "Passo Fundo", "Pelotas", "Porto Alegre", "Rio Grande", "Santa Cruz do Sul", "Santa Maria", "São Leopoldo", "Uruguaiana", "Viamão"],
  RO: ["Ariquemes", "Cacoal", "Guajará-Mirim", "Ji-Paraná", "Porto Velho", "Rolim de Moura", "Vilhena"],
  RR: ["Boa Vista", "Caracaraí", "Mucajaí", "Rorainópolis"],
  SC: ["Balneário Camboriú", "Blumenau", "Brusque", "Chapecó", "Criciúma", "Florianópolis", "Itajaí", "Jaraguá do Sul", "Joinville", "Lages", "Palhoça", "São José"],
  SP: ["Americana", "Araçatuba", "Araraquara", "Barueri", "Bauru", "Campinas", "Carapicuíba", "Cotia", "Diadema", "Franca", "Guarulhos", "Indaiatuba", "Itapevi", "Jundiaí", "Limeira", "Marília", "Mauá", "Mogi das Cruzes", "Osasco", "Paulínia", "Piracicaba", "Praia Grande", "Presidente Prudente", "Ribeirão Preto", "Santo André", "Santos", "São Bernardo do Campo", "São Caetano do Sul", "São Carlos", "São José do Rio Preto", "São José dos Campos", "São Paulo", "Sorocaba", "Suzano", "Taboão da Serra", "Taubaté"],
  SE: ["Aracaju", "Estância", "Itabaiana", "Lagarto", "Nossa Senhora do Socorro", "Propriá", "São Cristóvão"],
  TO: ["Araguaína", "Colinas do Tocantins", "Gurupi", "Palmas", "Paraíso do Tocantins", "Porto Nacional"],
};

export function getStateName(uf: string) {
  return BRAZIL_STATES.find((state) => state.uf === uf)?.name ?? uf;
}

export function getCitiesForState(uf: string, query = "") {
  const normalizedQuery = normalize(query);
  return (CITIES_BY_STATE[uf] ?? [])
    .filter((city) => !normalizedQuery || normalize(city).startsWith(normalizedQuery))
    .sort((a, b) => a.localeCompare(b, "pt-BR"));
}

function normalize(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}
