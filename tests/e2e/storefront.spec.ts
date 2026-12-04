import { createHmac } from "node:crypto";

import { expect, test } from "@playwright/test";

test("parcourt l'accueil, filtre le catalogue et conseille une taille", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /reconditionnés/i })).toBeVisible();
  await page.getByRole("link", { name: "Trouver mon vélo" }).click();
  await expect(page).toHaveURL(/#trouver/);

  await page.goto("/catalogue?usage=gravel");
  await expect(page.getByRole("heading", { name: "Gravel aluminium" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Vélo de ville 7 vitesses" })).toHaveCount(0);

  await page.goto("/catalogue");
  await page.getByLabel("Votre taille en centimètres").fill("172");
  await page.getByRole("button", { name: "Afficher les vélos" }).click();
  await expect(page.getByRole("status")).toContainText("M (165–178 cm)");
  await expect(page.getByRole("heading", { name: "VAE trekking" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Route classique" })).toHaveCount(0);
});

test("ajoute au panier et confirme une commande de démonstration", async ({ page }) => {
  await page.goto("/produit/velo-de-ville-7-vitesses");
  await expect(page.getByRole("heading", { level: 1, name: "Vélo de ville 7 vitesses" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Contrôle des 80 points" })).toBeVisible();
  await page.getByRole("button", { name: "Ajouter au panier" }).click();
  await expect(page).toHaveURL(/\/panier/);
  await expect(page.getByRole("link", { name: "Vélo de ville 7 vitesses" })).toBeVisible();
  await page.getByRole("link", { name: "Passer au paiement" }).click();
  await page.getByLabel("E-mail").fill("ada@example.com");
  await page.getByLabel("Prénom").fill("Ada");
  await page.getByLabel("Nom", { exact: true }).fill("Lovelace");
  await page.getByRole("button", { name: /Confirmer la commande/ }).click();
  await expect(page).toHaveURL(/\/commande\/succes/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Merci");
  await expect(page.getByText(/CA-/)).toBeVisible();
});

test("explique l'architecture cible", async ({ page }) => {
  await page.goto("/architecture");
  await expect(page.getByRole("heading", { name: /architecture cible/i })).toBeVisible();
  await expect(page.getByRole("cell", { name: /2,5 s/ })).toBeVisible();
  await expect(page.getByText("WooCommerce reste le back-office").first()).toBeVisible();
});

test("accepte un webhook WooCommerce signé et refuse une signature fausse", async ({ request, page }) => {
  const secret = "demo-webhook-secret";
  const body = JSON.stringify({ id: 113, slug: "piste-atelier", stock_quantity: 2 });
  const bad = await request.post("/api/webhooks/woocommerce", {
    data: body,
    headers: {
      "content-type": "application/json",
      "x-wc-webhook-signature": "non",
      "x-wc-webhook-topic": "product.updated",
    },
  });
  expect(bad.status()).toBe(401);

  const signature = createHmac("sha256", secret).update(body).digest("base64");
  const ok = await request.post("/api/webhooks/woocommerce", {
    data: body,
    headers: {
      "content-type": "application/json",
      "x-wc-webhook-signature": signature,
      "x-wc-webhook-topic": "product.updated",
    },
  });
  expect(ok.status()).toBe(200);
  await page.goto("/produit/piste-atelier");
  await expect(page.getByText("2 exemplaires en atelier")).toBeVisible();
});
