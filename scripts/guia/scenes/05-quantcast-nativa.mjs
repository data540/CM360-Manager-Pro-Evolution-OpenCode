// Quantcast Nativa.
// One function per «Voz» line of docs/guia/09-quantcast-nativa/quantcast-nativa.md.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FOLDER = 'https://drive.google.com/drive/folders/1AeEstelarNativaBlackFriday2026';
const SHEET = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../cm360-demo/samples/nativa-black-friday-ES.csv');
const menu = (h, name) => h.page.locator('aside button, nav button').filter({ hasText: name }).first();
const run = (h) => h.page.locator('section').filter({ hasText: /Ejecución .*·/ }).last();

export default {
  async setup(h, demo) {
    h.page.on('dialog', (d) => d.accept()); // window.confirm before uploading
    await h.page.goto(demo, { waitUntil: 'networkidle' });
    await h.page.getByRole('button', { name: /Sign in with Google/i }).first().click();
    await h.page.getByPlaceholder('Find advertisers...').waitFor();
    await h.wait(800);
  },
  scenes: [
    // 1. Conecta con Quantcast
    async (h) => {
      await h.click(menu(h, 'Quantcast Nativa'));
      await h.wait(1500);
      // The demo starts already connected ("Renovar sesión"); a real first visit shows "Conectar con Quantcast".
      const connect = h.page.getByRole('button', { name: /Conectar con Quantcast|Renovar sesión/ }).first();
      if (await connect.isVisible().catch(() => false)) await h.move(connect);
      const ok = h.page.getByText(/Conectado a Quantcast|Sesión de Quantcast guardada/).first();
      await ok.waitFor({ timeout: 30000 });
      await h.highlight(ok.locator('..'), 2500);
    },
    // 2. Elige «Subir nuevas creatividades»
    async (h) => {
      const mode = h.page.getByRole('button', { name: /Subir nuevas creatividades/ }).first();
      await h.click(mode);
      await h.highlight(mode.locator('..'), 1800);
    },
    // 3. Carga el archivo de tags
    async (h) => {
      const input = h.page.locator('input[type=file]').first();
      await h.move(input.locator('xpath=..'));
      await input.setInputFiles(SHEET);
      const rows = h.page.getByText(/fila\(s\)/).first();
      await rows.waitFor({ timeout: 15000 });
      await h.highlight(rows.locator('..'), 2200);
    },
    // 4. Lee las imágenes de Drive
    async (h) => {
      await h.paste(h.page.getByPlaceholder('Enlace de la carpeta de Drive'), FOLDER);
      await h.click(h.page.getByRole('button', { name: 'Leer', exact: true }));
      await h.wait(2500);
      const list = h.page.getByText(/1000x600/).first();
      if (await list.count()) await h.highlight(list.locator('xpath=ancestor::div[2]'), 2200);
    },
    // 5. Busca las campañas y revisa el plan
    async (h) => {
      await h.click(h.page.getByRole('button', { name: /Buscar campañas en Quantcast/ }).first());
      const auto = h.page.getByText('auto · revisa').first();
      await auto.waitFor({ timeout: 30000 });
      await h.wait(600);
      await h.highlight(auto.locator('xpath=ancestor::td[1]'), 2200, 2);
      const table = auto.locator('xpath=ancestor::table[1]');
      await h.highlight(table, 2500);
    },
    // 6. Haz una prueba
    async (h) => {
      await h.click(h.page.getByRole('button', { name: /Prueba \(rellena sin guardar\)/ }));
      await run(h).getByText(/Ejecución .*· terminada/).waitFor({ timeout: 90000 });
      const shot = run(h).getByRole('button', { name: 'captura' }).first();
      if (await shot.count()) {
        await h.click(shot);
        await h.wait(2200);
        await h.page.keyboard.press('Escape');
        await h.wait(300);
        const img = h.page.locator('img[src*="screenshot"], img[src^="data:"]').first();
        if (await img.isVisible().catch(() => false)) await h.page.mouse.click(30, 1050);
      }
    },
    // 7. Sube y asocia
    async (h) => {
      await h.click(h.page.getByRole('button', { name: /Subir y asociar en Quantcast/ }));
      const done = h.page.getByText(/Ejecución\s+· terminada/).first();
      await done.waitFor({ timeout: 120000 });
      await h.highlight(run(h), 2500);
    },
    // Actualizar creatividades existentes
    async (h) => {
      await h.click(h.page.getByRole('button', { name: /Actualizar existentes/ }).first());
      await h.wait(1500);
      const table = h.page.getByText('Ahora en Quantcast').first().locator('xpath=ancestor::table[1]');
      if (await table.count()) await h.highlight(table, 3000);
    },
  ],
};
