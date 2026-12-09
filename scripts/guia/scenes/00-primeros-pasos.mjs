// Primeros pasos: login, advertiser, menu tour. One function per «Voz» line of docs/guia/00-inicio/primeros-pasos.md.
const menu = (h, name) => h.page.locator('aside button, nav button').filter({ hasText: name }).first();

export default {
  async setup(h, demo) {
    await h.page.goto(demo, { waitUntil: 'networkidle' });
  },
  scenes: [
    // 1. Inicia sesión con Google
    async (h) => {
      await h.wait(1200);
      await h.highlight(h.page.getByRole('button', { name: /Sign in with Google/i }).first(), 1500);
      await h.click(h.page.getByRole('button', { name: /Sign in with Google/i }).first());
      await h.page.getByPlaceholder('Find advertisers...').waitFor();
      await h.wait(800);
    },
    // 2. Elige el anunciante
    async (h) => {
      const search = h.page.getByPlaceholder('Find advertisers...');
      await h.type(search, 'Ocaso');
      const select = h.page.locator('select').filter({ has: h.page.locator('option', { hasText: 'Select Advertiser' }) }).first();
      const value = await select.locator('option', { hasText: 'Ocaso' }).first().getAttribute('value');
      await h.select(select, value);
      await h.highlight(select, 1500);
    },
    // 3. Conoce el menú
    async (h) => {
      for (const name of ['Campaigns', 'Placements', 'Ads', 'Creatives']) await h.move(menu(h, name));
      await h.highlight(menu(h, 'Audit DV360'), 900);
      await h.highlight(menu(h, 'Audit Quantcast'), 900);
      await h.highlight(menu(h, 'Traficar desde carpeta'), 1100);
      await h.highlight(menu(h, 'Quantcast Nativa'), 1100);
      const guia = menu(h, 'Guía');
      if (await guia.count()) await h.highlight(guia, 1100);
    },
  ],
};
