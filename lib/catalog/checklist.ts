import type { Assistance, RevisionItem, RevisionStatus } from "@/lib/catalog/types";

interface ChecklistGroup {
  category: string;
  items: readonly string[];
}

const COMMON: readonly ChecklistGroup[] = [
  {
    category: "Cadre et fourche",
    items: [
      "Alignement du cadre",
      "Fissures et points de rouille",
      "Filetages et inserts",
      "Patte de dérailleur",
      "Absence de jeu dans la direction",
      "Fourche : fissures et oxydation",
      "Alignement de la fourche",
      "Douille et cônes",
      "Bouchon et ancrage de potence",
      "Passage de gaine dans le cadre",
      "Numéro de cadre relevé",
      "Protection de base et garde-chaîne",
    ],
  },
  {
    category: "Roues et pneumatiques",
    items: [
      "Voile et saut des roues",
      "Tension des rayons",
      "Têtes de rayon et fond de jante",
      "Jante : crevasses et piste de freinage",
      "Moyeux : jeu et étanchéité",
      "Roulements ou cônes graissés",
      "Pneus : fissures, hernies, usure",
      "Pression adaptée à l'usage",
      "Chambre à air ou fond de jante",
      "Blocages de roue ou axes",
    ],
  },
  {
    category: "Transmission",
    items: [
      "Usure de chaîne mesurée",
      "Cassette ou pignons",
      "Plateaux : usure et visserie",
      "Dérailleur arrière : chape et galets",
      "Butées et indexation",
      "Dérailleur avant ou guide-chaîne",
      "Manettes : crans et retours",
      "Gaines et câbles",
      "Ligne de chaîne",
      "Boîtier de pédalier",
      "Pédales : filetage et roulements",
      "Garde-chaîne",
    ],
  },
  {
    category: "Freinage",
    items: [
      "Patins ou plaquettes : épaisseur",
      "Jantes ou disques : usure",
      "Leviers : garde et retour",
      "Gaines ou durites",
      "Étriers : alignement",
      "Purge ou tension de câble",
      "Point de contact symétrique",
      "Vis de fixation freinées",
      "Frein avant efficace",
      "Essai d'arrêt appuyé",
    ],
  },
  {
    category: "Direction",
    items: [
      "Potence serrée au couple",
      "Cintre : fissures et jeu",
      "Poignées ou guidoline",
      "Bouchons de cintre",
      "Jeu de direction après serrage",
      "Entretoises et capot",
    ],
  },
  {
    category: "Pédalier",
    items: [
      "Jeu latéral des manivelles",
      "Filetage des manivelles",
      "Craquements du boîtier",
      "Étoile et plateaux vissés",
      "Axe : corrosion",
      "Filets de pédale graissés",
    ],
  },
  {
    category: "Poste de pilotage",
    items: [
      "Selle : rails et coque",
      "Profondeur minimale de tige de selle",
      "Collier de selle",
      "Hauteur et recul notés",
      "Poignées verrouillées",
      "Sonnette fixée et audible",
    ],
  },
  {
    category: "Éclairage et sécurité",
    items: [
      "Éclairage avant",
      "Éclairage arrière",
      "Catadioptres",
      "Garde-boue avant",
      "Garde-boue arrière",
      "Béquille",
      "Porte-bagages et œillets",
      "Bandes réfléchissantes",
    ],
  },
];

const ROAD_TEST: ChecklistGroup = {
  category: "Essai sur route",
  items: [
    "Départ et ligne droite",
    "Braquage lent",
    "Freinage avant dosé",
    "Freinage arrière",
    "Montée des vitesses",
    "Descente des vitesses",
    "Bruit de pédalage en charge",
    "Passage sur bande rugueuse",
    "Voile résiduel après l'essai",
    "Serrages revus après l'essai",
  ],
};

const ELECTRIC: ChecklistGroup = {
  category: "Assistance électrique",
  items: [
    "Diagnostic batterie : cycles et capacité",
    "Tenue de charge après essai",
    "Connecteurs et fusibles",
    "Capteur de pédalage ou de couple",
    "Niveaux d'assistance",
    "Coupure dès l'arrêt du pédalage",
    "Contacteur de frein",
    "Bruit moteur en charge",
    "Câblage : frottements et étanchéité",
    "Codes défaut au diagnostic",
  ],
};

export function checklistGroups(assistance: Assistance): readonly ChecklistGroup[] {
  return [...COMMON, assistance === "electrique" ? ELECTRIC : ROAD_TEST];
}

export function statusFor(productId: number, index: number): RevisionStatus {
  const bucket = Math.abs((productId * 17 + index * 13) % 10);
  if (bucket === 0) return "remplace";
  if (bucket < 3) return "regle";
  return "controle";
}

export function buildChecklist(input: { id: number; assistance: Assistance }): RevisionItem[] {
  const items = checklistGroups(input.assistance).flatMap((group) =>
    group.items.map((label) => ({ category: group.category, label })),
  );
  if (items.length !== 80) {
    throw new Error(`La checklist atelier doit compter 80 points, reçu ${items.length}.`);
  }
  return items.map((item, index) => ({
    ...item,
    status: statusFor(input.id, index),
  }));
}
