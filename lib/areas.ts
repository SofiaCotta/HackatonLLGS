// Area di insegnamento ricavata dal nome della materia (il database ha solo "subject").
// Per aggiungere una materia a un'area basta aggiungere una parola chiave qui.
const AREAS: { name: string; keywords: string[] }[] = [
  {
    name: "Matematica e statistica",
    keywords: ["analisi", "algebra", "geometria", "matematic", "statistic", "probabilit", "calcolo", "ricerca operativa", "ottimizzazion", "teoria dei giochi"],
  },
  {
    name: "Fisica",
    keywords: ["fisica", "meccanica", "elettromagnet", "termodinamic", "ottica"],
  },
  {
    name: "Informatica e ingegneria",
    keywords: ["informatic", "programmazion", "algoritm", "basi di dati", "database", "reti", "ingegneri", "elettronic", "sistemi operativi", "java", "python", "machine learning", "elettrotecnic", "automatic", "impianti", "simulazion", "tecnologi", "processi produttivi"],
  },
  {
    name: "Chimica, biologia e medicina",
    keywords: ["chimic", "biolog", "biochimic", "anatomi", "fisiolog", "genetic", "medicin", "farmac"],
  },
  {
    name: "Economia e diritto",
    keywords: ["economi", "diritto", "ragioneri", "finanz", "marketing", "contabilit", "aziendal", "management"],
  },
  {
    name: "Lettere, lingue e filosofia",
    keywords: ["letteratur", "italiano", "latino", "greco", "inglese", "francese", "spagnolo", "tedesco", "storia", "filosofi", "linguistic", "filolog"],
  },
  {
    name: "Psicologia e scienze sociali",
    keywords: ["psicolog", "sociolog", "scienze politiche", "comunicazion", "pedagog"],
  },
];

export const OTHER_AREA = "Altre materie";

export function areaOf(subject: string): string {
  const s = subject.toLowerCase();
  return AREAS.find((a) => a.keywords.some((k) => s.includes(k)))?.name ?? OTHER_AREA;
}

// Ordine fisso delle aree, "Altre materie" in fondo
export function areaOrder(area: string) {
  const i = AREAS.findIndex((a) => a.name === area);
  return i === -1 ? AREAS.length : i;
}
