// Traficar desde carpeta · Completar Ads y Default Ads.
// One function per «Voz» line of docs/guia/08-traficar-desde-carpeta/completar-ads.md.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FOLDER = 'https://drive.google.com/drive/folders/1lrW1U73CD5M-EuspQlTLgQTeAPe13hls'; // Ocaso Seguros · Hogar Primavera 2027
const TRACKING = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../cm360-demo/samples/tracking-demo-ES.xlsx');
const menu = (h, name) => h.page.locator('aside button, nav button').filter({ hasText: name }).first();
const block = (h) => h.page.locator('section').filter({ has: h.page.getByText('España', { exact: true }) }).first();
const gridOf = (loc) => loc.locator('xpath=ancestor::div[contains(@class,"grid")][1]');

export default {
  async setup(h, demo) {
    await h.page.goto(demo, { waitUntil: 'networkidle' });
    await h.page.getByRole('button', { name: /Sign in with Google/i }).first().click();
    await h.page.getByPlaceholder('Find advertisers...').waitFor();
    await h.wait(800);
  },
  scenes: [
    // 1. Lee la carpeta y elige el modo
    async (h) => {
      await h.click(menu(h, 'Traficar desde carpeta'));
      await h.paste(h.page.getByPlaceholder('https://drive.google.com/drive/folders/…'), FOLDER);
      await h.click(h.page.getByRole('button', { name: 'Leer carpeta' }));
      await h.page.getByText('Modo de tráfico').waitFor({ timeout: 20000 });
      await h.wait(400);
      await h.click(h.page.getByRole('button', { name: /Completar Ads y Default Ads/ }).first());
    },
    // 2. Configura los nombres y los Ads
    async (h) => {
      await h.type(h.page.getByPlaceholder('Prefix text...'), 'OC_');
      await h.highlight(h.page.getByText(/^Ejemplo:/).first(), 2000);
      await h.highlight(h.page.getByText('Ads estándar existentes').first().locator('..'), 2000);
      const asDefault = h.page.getByText('Poner como Default', { exact: true }).first();
      if (!(await asDefault.locator('input').isChecked().catch(() => true))) await h.click(asDefault);
      await h.highlight(asDefault, 1500);
      const missing = h.page.getByText('Crear Default Ads donde falten').first();
      if (!(await missing.locator('input').isChecked().catch(() => true))) await h.click(missing);
      await h.highlight(missing, 1500);
    },
    // 3. Sube los archivos de tracking (opcional)
    async (h) => {
      const upload = h.page.getByText('Subir archivos de tracking (.xlsx)').first();
      await h.move(upload);
      await upload.locator('input[type=file]').setInputFiles(TRACKING);
      const summary = h.page.getByText(/archivo · \d+ URL/).first();
      await summary.waitFor({ timeout: 15000 });
      await h.highlight(summary, 2500);
    },
    // 4. Elige la campaña, los sites y los placements
    async (h) => {
      const picker = block(h).locator('input[placeholder^="Buscar campaña"]').first();
      await h.type(picker, 'hogar-primavera');
      await h.wait(600);
      await h.click(h.page.getByRole('option').filter({ hasText: 'hogar-primavera' }).first());
      const sites = block(h).getByText('Sites', { exact: true }).first();
      await sites.waitFor({ timeout: 20000 });
      await h.highlight(sites.locator('..'), 2000);
      await h.click(block(h).getByRole('button', { name: 'Elegir placements' }).first());
      await h.type(block(h).getByPlaceholder('Buscar placement por nombre…'), '300x250');
      await h.wait(1200);
      const back = block(h).getByRole('button', { name: 'Volver a todos' });
      if (await back.count()) await h.click(back.first());
      const hide = block(h).getByRole('button', { name: 'Ocultar lista' });
      if (await hide.count()) await h.click(hide.first());
    },
    // 5. Pon fechas a las creatividades (opcional)
    async (h) => {
      const dates = block(h).getByText('Fechas de las creatividades').first();
      await h.move(dates);
      const row = dates.locator('xpath=ancestor::div[contains(@class,"space-y-2")][1]').locator('tbody tr').first();
      const end = row.locator('input[type=date]').nth(1);
      await h.click(end);
      await end.fill('2027-04-15');
      await h.wait(400);
      await h.highlight(row, 2200, 2);
    },
    // 6. Revisa el plan
    async (h) => {
      const cards = gridOf(block(h).getByText('Ads a crear').first());
      if (await cards.count()) await h.highlight(cards, 2500);
      const table = block(h).locator('table').filter({ hasText: 'Default Ad' }).last();
      await h.highlight(table.locator('thead'), 1800, 2);
      const update = table.locator('tbody tr').filter({ hasText: 'Actualizar' }).first();
      await h.highlight((await update.count()) ? update : table.locator('tbody tr').first(), 2500, 2);
    },
    // 7. Completa
    async (h) => {
      const b = block(h);
      await h.click(b.getByRole('button', { name: /Completar en CM360/ }));
      await h.wait(500);
      await h.highlight(b.getByRole('button', { name: 'Confirmar y ejecutar' }).locator('xpath=ancestor::div[2]'), 2200);
      await h.click(b.getByRole('button', { name: 'Confirmar y ejecutar' }));
      await b.getByText('Terminado.').waitFor({ timeout: 90000 });
      await h.highlight(b.getByText('Terminado.').locator('..'), 2000);
    },
  ],
};
