import { test, expect } from "@playwright/test";

test("la page d'accueil française affiche son contenu principal", async ({ page }) => {
  await page.goto("/fr");

  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Aidez Batack à ouvrir son dispensaire",
  );
  await expect(page.getByRole("link", { name: "Faire un don" }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Les projets en cours" })).toBeVisible();
});

test("le sélecteur de langue passe de la page française à la page anglaise", async ({ page }) => {
  await page.goto("/fr/don");

  await page.getByRole("button", { name: /FR/ }).click();
  await page.getByRole("link", { name: "English" }).click();
  await expect(page.getByRole("dialog")).toContainText("Welcome to the English pages");
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page).toHaveURL(/\/en\/don$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Donate");
});

test("le formulaire de don valide les coordonnées puis accepte un don anonyme", async ({ page }) => {
  await page.goto("/fr/don");

  await page.getByRole("button", { name: "Suivant" }).click();
  await expect(page.getByRole("group", { name: "Mes coordonnées" })).toBeVisible();
  await page.getByRole("button", { name: "Suivant" }).click();
  await expect(page.getByText("Indiquez votre nom de famille.")).toBeVisible();
  await expect(page.getByText("Indiquez une adresse e-mail valide.")).toBeVisible();

  await page.getByRole("checkbox", { name: /Faire un don anonyme/ }).check();
  await page.getByRole("button", { name: "Suivant" }).click();
  await expect(
    page.getByRole("group", { name: "Dépôt sur le compte du COVIDEBA et envoi du reçu" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Confirmer mon don" }).click();
  await expect(page.getByText("Indiquez la référence du reçu ou de la transaction.")).toBeVisible();
  await expect(page.getByText("Joignez la photo ou le PDF du reçu de dépôt.")).toBeVisible();
});
