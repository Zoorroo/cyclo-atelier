import { z } from "zod";

import type { Pickup } from "@/lib/catalog/types";

const formSchema = z.object({
  email: z.email({ pattern: z.regexes.html5Email }),
  prenom: z.string().trim().min(1).max(80),
  nom: z.string().trim().min(1).max(80),
  telephone: z.string().trim().max(30).optional(),
  retrait: z.enum(["atelier", "livraison"]),
  adresse: z.string().trim().max(160).optional(),
  codePostal: z.string().trim().max(12).optional(),
  ville: z.string().trim().max(80).optional(),
  website: z.string().optional(),
});

export type CheckoutForm = {
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  fulfillment: Pickup;
  address?: { line1: string; postcode: string; city: string };
};

export type CheckoutParse =
  | { ok: true; data: CheckoutForm }
  | { ok: false; code: "email" | "adresse" | "validation" | "spam" };

function field(form: FormData, name: string): string | undefined {
  const value = form.get(name);
  return typeof value === "string" ? value : undefined;
}

export function parseCheckoutForm(form: FormData): CheckoutParse {
  const parsed = formSchema.safeParse({
    email: field(form, "email"),
    prenom: field(form, "prenom"),
    nom: field(form, "nom"),
    telephone: field(form, "telephone"),
    retrait: field(form, "retrait"),
    adresse: field(form, "adresse"),
    codePostal: field(form, "codePostal"),
    ville: field(form, "ville"),
    website: field(form, "website"),
  });
  if (!parsed.success) {
    const email = parsed.error.issues.some((issue) => issue.path[0] === "email");
    return { ok: false, code: email ? "email" : "validation" };
  }
  if (parsed.data.website?.trim()) return { ok: false, code: "spam" };
  if (parsed.data.retrait === "livraison") {
    const postcode = parsed.data.codePostal ?? "";
    if (!parsed.data.adresse || !parsed.data.ville || !/^\d{5}$/.test(postcode)) {
      return { ok: false, code: "adresse" };
    }
    return {
      ok: true,
      data: {
        email: parsed.data.email,
        firstName: parsed.data.prenom,
        lastName: parsed.data.nom,
        ...(parsed.data.telephone ? { phone: parsed.data.telephone } : {}),
        fulfillment: "livraison",
        address: { line1: parsed.data.adresse, postcode, city: parsed.data.ville },
      },
    };
  }
  return {
    ok: true,
    data: {
      email: parsed.data.email,
      firstName: parsed.data.prenom,
      lastName: parsed.data.nom,
      ...(parsed.data.telephone ? { phone: parsed.data.telephone } : {}),
      fulfillment: "atelier",
    },
  };
}
