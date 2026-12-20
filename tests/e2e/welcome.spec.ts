import { expect, test } from "@playwright/test";
import { Pool } from "pg";
import { signInAs } from "./helpers";

/**
 * D38: a co-op member's first portal sign-in creates their account with no
 * group yet. Here we make that account directly (the browser tests don't run
 * the portal) and sign in with an emailed link, which lands in the same state.
 */
test("a new co-op member finishes joining on the welcome page", async ({ page }, info) => {
  const email = `newcomer-${info.project.name}@example.test`;
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  await pool.query("INSERT INTO app_user (id, email, display_name, role, status) VALUES (gen_random_uuid(), $1, 'Rosa Diaz', 'member', 'active') ON CONFLICT (email) DO NOTHING", [email]);
  await pool.end();

  await signInAs(page, email);
  await expect(page).toHaveURL(/\/welcome/);
  await expect(page.getByRole("heading", { name: /^Welcome to/ })).toBeVisible();
  // Other pages send them back here until they've finished.
  await page.goto("/items");
  await expect(page).toHaveURL(/\/welcome/);

  await expect(page.getByLabel("Display name")).toHaveValue("Rosa Diaz");
  await page.getByRole("button", { name: "Finish joining" }).click();
  await expect(page).toHaveURL(/\/welcome/); // notices and area are required

  await page.getByLabel("General area").fill("Brewerytown");
  await page.getByLabel(/I've read these notices/).check();
  await page.getByRole("button", { name: "Finish joining" }).click();
  await expect(page.getByRole("heading", { name: /Welcome back, Rosa Diaz/ })).toBeVisible();
  await page.goto("/welcome");
  await expect(page).not.toHaveURL(/\/welcome/);
});
