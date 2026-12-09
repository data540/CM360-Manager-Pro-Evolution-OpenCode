// Creatives. One function per «Voz» line of docs/guia/04-creatives/creatives.md.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chooseAdvertiser, chooseCampaign, login, menu } from './_comun.mjs';

// Standard banners of the demo's Ocaso Hogar Primavera folder (the brand day halves are left out).
const BANNERS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)),
  '../../../../cm360-demo/samples/ocaso/Ocaso Seguros · Hogar Primavera 2027/España');
const banners = () => fs.readdirSync(BANNERS_DIR).filter((f) => !/_BD_/i.test(f)).map((f) => path.join(BANNERS_DIR, f));

const table = (h) => h.page.locator('table').filter({ has: h.page.locator('tbody input[type=checkbox]') }).first();
const rowBoxes = (h) => table(h).locator('tbody tr input[type=checkbox]');
/** "Cargar" pulses while the filters have changes, so Playwright never sees it as stable: force the click. */
const load = async (h) => {
  const button = h.page.getByRole('button', { name: 'Cargar', exact: true }).first();
  await h.move(button);
  await button.click({ force: true });
};
const filter = (h, name) => h.page.getByRole('button', { name, exact: true }).first();

/** Opens a filter dropdown (Campaign, Site…) and ticks the option containing `text`. */
const pickFilter = async (h, name, text) => {
  await h.click(filter(h, name));
  const option = h.page.locator('label, button, div[role=option]').filter({ hasText: text }).filter({ has: h.page.locator('input[type=checkbox]') }).first();
  const box = option.locator('input[type=checkbox]').first();
  if (await box.isChecked().catch(() => false)) await h.highlight(option, 1200, 2);
  else await h.click(option);
  await filter(h, name).click({ force: true }); // closes the dropdown
  await h.wait(400);
};

export default {
  async setup(h, demo) {
    h.page.on('dialog', (d) => d.accept()); // Unassign asks for confirmation
    await login(h, demo);
    await chooseAdvertiser(h, 'Ocaso');
    await chooseCampaign(h, 'hogar-invierno');
  },
  scenes: [
    // Escena 1 — Cargar creatividades
    async (h) => {
      await h.click(menu(h, 'Creatives'));
      await h.wait(1200);
      await pickFilter(h, 'Campaign', 'hogar-invierno');
      await h.highlight(filter(h, 'Site'), 1000);
      await load(h);
      const loaded = h.page.getByText(/creatividades cargadas/).first();
      await loaded.waitFor({ timeout: 30000 });
      await h.highlight(loaded.locator('..'), 2000);
    },
    // Escena 2 — Batch Upload
    async (h) => {
      await h.move(h.page.getByRole('button', { name: 'Batch Upload' }).first());
      await h.page.locator('#batch-upload-input').setInputFiles(banners());
      const dest = h.page.getByText('Destination Context').first();
      await dest.waitFor({ timeout: 15000 });
      await h.highlight(dest.locator('..'), 2000);
      const naming = h.page.getByText('Naming Convention').first();
      await h.type(naming.locator('xpath=..').getByPlaceholder('Prefix text...'), 'OC_');
      await h.highlight(naming.locator('..'), 1800);
      await h.highlight(h.page.getByRole('button', { name: /Auto-match by size/ }).first(), 1500);
      const mode = h.page.locator('select').filter({ hasText: 'Add (keep existing creatives)' }).first();
      if (await mode.count()) { await h.select(mode, 'add'); await h.highlight(mode, 1200); }
    },
    // Escena 3 — Informe de subida
    async (h) => {
      await h.click(h.page.getByRole('button', { name: /Start Batch|Confirm & Upload/ }).first());
      const next = h.page.getByRole('button', { name: 'Continuar con la subida' });
      if (await next.isVisible({ timeout: 4000 }).catch(() => false)) await h.click(next);
      const report = h.page.getByText('Batch Upload Report').first();
      await report.waitFor({ timeout: 120000 });
      await h.wait(500);
      await h.highlight(report.locator('xpath=ancestor::div[contains(@class,"rounded")][1]'), 3000);
      const close = report.locator('xpath=ancestor::div[contains(@class,"rounded")][1]').getByRole('button', { name: /Close|Cerrar|Done|OK/i }).first();
      if (await close.count()) await h.click(close); else await h.page.keyboard.press('Escape');
      await h.wait(600);
    },
    // Escena 4 — Editar en masa
    async (h) => {
      for (let i = 0; i < 3; i++) await h.click(rowBoxes(h).nth(i));
      await h.click(h.page.getByRole('button', { name: /^Edit/ }).first());
      const name = h.page.locator('label').filter({ has: h.page.locator('input[type=checkbox]') }).filter({ hasText: /^\s*Name\s*$/ }).first();
      await h.click(name.locator('input[type=checkbox]'));
      const section = name.locator('xpath=ancestor::div[contains(@class,"rounded")][1]');
      const inputs = section.locator('input[type=text], input:not([type])');
      await h.type(inputs.nth(0), '2026');
      await h.type(inputs.nth(1), '2027');
      await h.highlight(section, 1800);
      await h.click(h.page.getByRole('button', { name: /^Apply to \d+ rows/ }));
      await h.wait(600);
      await h.click(h.page.getByRole('button', { name: /^Publish \d+ to CM360/ }));
      await h.wait(2500);
      await h.page.keyboard.press('Escape');
      await h.wait(500);
    },
    // Escena 5 — Unassign
    async (h) => {
      // Show where the Site filter is (not applied: the demo's Ads also serve other sites).
      await h.click(filter(h, 'Site'));
      await h.wait(1200);
      await filter(h, 'Site').click({ force: true });
      await h.wait(400);
      await load(h); // reload so the creatives uploaded in this video show up
      await h.page.getByText(/creatividades cargadas/).first().waitFor({ timeout: 30000 });
      const uploaded = table(h).locator('tbody tr').filter({ hasText: 'OC_Ocaso' });
      for (let i = 0; i < 2; i++) await h.click(uploaded.nth(i).locator('input[type=checkbox]').first());
      await h.click(h.page.getByRole('button', { name: /^Unassign/ }).first());
      const done = h.page.getByText(/unassigned/i).first();
      await done.waitFor({ timeout: 30000 });
      await h.highlight(done.locator('..'), 2200);
    },
  ],
};
