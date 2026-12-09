// Traficar desde carpeta · Crear desde cero.
// One function per «Voz» line of docs/guia/08-traficar-desde-carpeta/crear-desde-cero.md.
const FOLDER = 'https://drive.google.com/drive/folders/1DAN-gh98l4AMxUOsINPpdi6XCZKkTS4r'; // Ocaso Seguros · Decesos Primavera 2027
const NAMES = [
  'oc-es_kpi360_decesos-primavera_2027_dis_prs_dv360_desktop_gen_728x90',
  'oc-es_kpi360_decesos-primavera_2027_dis_prs_dv360_desktop_gen_300x250',
  'oc-es_kpi360_decesos-primavera_2027_dis_prs_dv360_desktop_gen_300x600',
  'oc-es_kpi360_decesos-primavera_2027_dis_prs_dv360_desktop_gen_970x250',
  'oc-es_kpi360_decesos-primavera_2027_dis_prs_dv360_mobile_gen_320x50',
  'oc-es_kpi360_decesos-primavera_2027_dis_prs_quantcast_desktop_gen_300x250',
  'oc-es_kpi360_decesos-primavera_2027_dis_prs_seedtag_mobile_gen_300x250',
].join('\n');
const menu = (h, name) => h.page.locator('aside button, nav button').filter({ hasText: name }).first();
const block = (h) => h.page.locator('section').filter({ has: h.page.getByText('España', { exact: true }) }).first();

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
      await h.click(h.page.getByRole('button', { name: /Crear desde cero/ }).first());
    },
    // 2. Elige la campaña
    async (h) => {
      const picker = block(h).locator('input[placeholder^="Buscar campaña"]').first();
      await h.type(picker, 'decesos-primavera');
      await h.wait(600);
      await h.click(h.page.getByRole('option').filter({ hasText: 'decesos-primavera' }).first());
      await block(h).getByText('Nombres de placements a crear').waitFor({ timeout: 20000 });
    },
    // 3. Pega los nombres de los placements
    async (h) => {
      await h.paste(block(h).locator('textarea').first(), NAMES);
      await h.wait(500);
      await h.highlight(block(h).getByText(/placements? detectados?/).first(), 2200);
    },
    // 4. Decide los Default Ads
    async (h) => {
      await h.highlight(block(h).getByText('Crear Default Ads', { exact: true }).first(), 1600);
      await h.highlight(block(h).getByText('Crear Default Ad solo para los sites:').locator('..'), 2500);
    },
    // 5. Revisa el plan
    async (h) => {
      const cards = block(h).getByText('Placements a crear').first().locator('xpath=ancestor::div[contains(@class,"grid")][1]');
      if (await cards.count()) await h.highlight(cards, 1800);
      const table = block(h).locator('table').first();
      await h.highlight(table, 3000);
      const missing = table.locator('tr').filter({ hasText: 'Sin archivo' }).first();
      if (await missing.count()) await h.highlight(missing, 2000, 2);
    },
    // 6. Crea
    async (h) => {
      const b = block(h);
      await h.click(b.getByRole('button', { name: /Crear en CM360 desde cero/ }));
      await h.wait(500);
      await h.click(b.getByRole('button', { name: 'Confirmar y ejecutar' }));
      await b.getByText('Terminado.').waitFor({ timeout: 90000 });
      await h.highlight(b.getByText('Terminado.').locator('..'), 2000);
    },
  ],
};
