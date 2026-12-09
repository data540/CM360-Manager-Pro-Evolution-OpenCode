// Placements. One function per «Voz» line of docs/guia/02-placements/placements.md.
import { chooseAdvertiser, chooseCampaign, login, menu } from './_comun.mjs';

const NAMES = [
  'oc-es_kpi360_decesos-primavera_2027_dis_prs_dv360_desktop_gen_728x90',
  'oc-es_kpi360_decesos-primavera_2027_dis_prs_dv360_desktop_gen_300x250',
  'oc-es_kpi360_decesos-primavera_2027_dis_prs_quantcast_desktop_gen_300x600',
].join('\n');
const rows = (h) => h.page.locator('tbody tr').filter({ has: h.page.locator('input[type=checkbox]') });

export default {
  async setup(h, demo) {
    await login(h, demo);
    await chooseAdvertiser(h, 'Ocaso');
    await chooseCampaign(h, 'hogar-invierno');
  },
  scenes: [
    // Escena 1 — La tabla
    async (h) => {
      await h.click(menu(h, 'Placements'));
      await h.wait(1200);
      await h.highlight(h.page.locator('select').filter({ hasText: 'Select Campaign' }).first(), 1500);
      await h.type(h.page.getByPlaceholder('Search placements in this campaign...'), '300x250');
      await h.wait(800);
      await h.select(h.page.locator('select').filter({ hasText: 'All sites' }).first(), { label: 'DV360' });
      await h.highlight(h.page.locator('table').first(), 1500);
      await h.page.getByPlaceholder('Search placements in this campaign...').fill('');
      await h.page.locator('select').filter({ hasText: 'All sites' }).first().selectOption({ index: 0 });
    },
    // Escena 2 — New Placement
    async (h) => {
      await chooseCampaign(h, 'decesos-primavera', true);
      await h.click(h.page.getByRole('button', { name: 'New Placement' }));
      await h.click(h.page.getByRole('button', { name: 'Plain Text Import' }));
      await h.paste(h.page.getByPlaceholder(/panama-institucional/), NAMES);
      await h.wait(600);
      await h.highlight(h.page.getByText(/size: .* · site:/).first().locator('xpath=ancestor::div[contains(@class,"space-y-2")][1]'), 2200);
      const preview = h.page.getByText('Naming Preview').first();
      if (await preview.isVisible().catch(() => false)) await h.highlight(preview.locator('xpath=ancestor::div[2]'), 1800);
    },
    // Escena 3 — Borrador y Push to CM360
    async (h) => {
      await h.click(h.page.getByRole('button', { name: /^Add \d+ Placements$/ }));
      await h.wait(1200);
      // The builder stays open listing "Created in this session": close it.
      const created = h.page.getByText('Created in this session', { exact: false }).first();
      if (await created.isVisible().catch(() => false)) await h.highlight(created.locator('..').locator('..'), 1400);
      const cancel = h.page.getByRole('button', { name: 'Cancel', exact: true });
      if (await cancel.isVisible().catch(() => false)) await h.click(cancel);
      await h.wait(800);
      await h.highlight(h.page.locator('table').first(), 1500);
      await h.click(h.page.locator('thead input[type=checkbox]').first());
      await h.click(h.page.getByRole('button', { name: /Push to CM360/ }));
      const ok = h.page.getByText(/Publish Successful/).first();
      await ok.waitFor({ timeout: 30000 });
      await h.highlight(ok.locator('..'), 2000);
    },
    // Escena 4 — Bulk actions
    async (h) => {
      await h.click(rows(h).nth(0).locator('input[type=checkbox]').first());
      await h.click(rows(h).nth(1).locator('input[type=checkbox]').first());
      await h.click(h.page.locator('button[title="Bulk actions"]').first());
      const panel = h.page.getByRole('button', { name: 'Bulk naming' }).locator('..');
      await h.highlight(panel, 1500);
      for (const name of ['Set status', 'Duplicate', 'Add placement ID', 'Bulk naming']) {
        const item = name === 'Set status' ? panel.getByText('Set status').locator('..') : panel.getByRole('button', { name });
        await h.highlight(item, 1100, 3);
      }
      await h.page.keyboard.press('Escape');
    },
  ],
};
