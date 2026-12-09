// Traficar desde carpeta · Reutilizar placements existentes.
// One function per «Voz» line of docs/guia/08-traficar-desde-carpeta/reutilizar-placements.md.
const FOLDER = 'https://drive.google.com/drive/folders/1AeEstelarBannersNavidad2026';
const menu = (h, name) => h.page.locator('aside button, nav button').filter({ hasText: name }).first();
const block = (h, country) => h.page.locator('section').filter({ has: h.page.getByText(country, { exact: true }) }).first();

export default {
  async setup(h, demo) {
    await h.page.goto(demo, { waitUntil: 'networkidle' });
    await h.page.getByRole('button', { name: /Sign in with Google/i }).first().click();
    await h.page.getByPlaceholder('Find advertisers...').waitFor();
    await h.wait(800);
  },
  scenes: [
    // 1. Pega el enlace de la carpeta
    async (h) => {
      await h.click(menu(h, 'Traficar desde carpeta'));
      await h.paste(h.page.getByPlaceholder('https://drive.google.com/drive/folders/…'), FOLDER);
      await h.click(h.page.getByRole('button', { name: 'Leer carpeta' }));
      await h.page.getByText('Modo de tráfico').waitFor({ timeout: 20000 });
    },
    // 2. Revisa los países detectados
    async (h) => {
      await h.wait(500);
      await h.highlight(block(h, 'Alemania').locator('div').first(), 2000);
      await h.highlight(block(h, 'España').locator('div').first(), 2000);
    },
    // 3. Elige el modo «Reutilizar placements existentes»
    async (h) => {
      await h.highlight(h.page.getByRole('button', { name: 'Reutilizar placements existentes' }), 1800);
      await h.highlight(h.page.getByText('Incluir Default Ads'), 1500);
      await h.highlight(h.page.getByText('Creatividades nuevas:').locator('..'), 2200);
    },
    // 4. Elige la campaña de cada país
    async (h) => {
      const picker = h.page.getByPlaceholder('Buscar campaña de Aero Estelar ES…');
      await h.type(picker, 'navidad');
      await h.wait(600);
      await h.click(h.page.getByRole('option').filter({ hasText: 'navidad-canarias' }).first());
      await h.page.getByText('Creatividades a subir').first().waitFor({ timeout: 20000 });
      await h.wait(600);
    },
    // 5. Revisa el plan
    async (h) => {
      const es = block(h, 'España');
      const cards = es.getByText('Creatividades a subir').first().locator('xpath=ancestor::div[contains(@class,"grid")][1]');
      await h.highlight(cards, 2500);
      await h.highlight(es.locator('table').first(), 2500);
      const placementsWithout = es.getByText('Placements sin creatividad').first().locator('..');
      await h.highlight(placementsWithout, 2000);
      const warnings = es.getByRole('button', { name: /aviso/ });
      if (await warnings.count()) await h.click(warnings.first());
    },
    // 6. Trafica
    async (h) => {
      const es = block(h, 'España');
      await h.click(es.getByRole('button', { name: /Traficar en CM360/ }));
      await h.highlight(es.getByText(/Vas a modificar CM360/).locator('..'), 2500);
      await h.click(es.getByRole('button', { name: 'Confirmar y ejecutar' }));
      await es.getByText('Terminado.').waitFor({ timeout: 60000 });
      await h.highlight(es.getByText('Terminado.').locator('..'), 2000);
    },
  ],
};
