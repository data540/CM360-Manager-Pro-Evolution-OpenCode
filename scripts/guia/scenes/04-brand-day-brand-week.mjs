// Traficar desde carpeta · Brand day y brand week.
// One function per «Voz» line of docs/guia/08-traficar-desde-carpeta/brand-day-brand-week.md.
const FOLDER = 'https://drive.google.com/drive/folders/1lrW1U73CD5M-EuspQlTLgQTeAPe13hls'; // Ocaso Seguros · Hogar Primavera 2027 (BD El País izq/dch 456x1000)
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
    // 1. Lee la carpeta y elige la campaña
    async (h) => {
      await h.click(menu(h, 'Traficar desde carpeta'));
      await h.paste(h.page.getByPlaceholder('https://drive.google.com/drive/folders/…'), FOLDER);
      await h.click(h.page.getByRole('button', { name: 'Leer carpeta' }));
      await h.page.getByText('Modo de tráfico').waitFor({ timeout: 20000 });
      await h.wait(300);
      await h.click(h.page.getByRole('button', { name: /Completar Ads y Default Ads/ }).first());
      // The two halves in the folder.
      await h.highlight(block(h).locator('tr').filter({ hasText: '_BD_' }).first().locator('xpath=..'), 1800);
      const picker = block(h).locator('input[placeholder^="Buscar campaña"]').first();
      await h.type(picker, 'hogar-primavera');
      await h.wait(600);
      await h.click(h.page.getByRole('option').filter({ hasText: 'hogar-primavera' }).first());
      await block(h).getByText('Sites', { exact: true }).first().waitFor({ timeout: 20000 });
    },
    // 2. Comprueba el emparejamiento
    async (h) => {
      const plan = block(h).locator('table').filter({ hasText: 'Default Ad' }).last();
      const rows = plan.locator('tbody tr').filter({ hasText: /BD · (Izq|Dcha)/ });
      const n = await rows.count();
      for (let i = 0; i < Math.min(n, 2); i++) await h.highlight(rows.nth(i), 2200, 2);
    },
    // 3. Trafica
    async (h) => {
      const b = block(h);
      await h.click(b.getByRole('button', { name: /Completar en CM360/ }));
      await h.wait(500);
      await h.click(b.getByRole('button', { name: 'Confirmar y ejecutar' }));
      await b.getByText('Terminado.').waitFor({ timeout: 90000 });
      await h.highlight(b.getByText('Terminado.').locator('..'), 2000);
    },
  ],
};
