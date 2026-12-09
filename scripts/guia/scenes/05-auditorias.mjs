// Audit DV360 + Audit Quantcast. One function per «Voz» line of docs/guia/05-audit-dv360/audit-dv360.md.
import { chooseAdvertiser, login, menu } from './_comun.mjs';

const CAMPAIGN = /black-friday_dis$/;
const issues = (h) => h.page.getByText(/^\s*Incidencias \(\d+\)/i).first().locator('xpath=following-sibling::*[1]');

/** Ticks the campaign, runs the audit and waits for the incident list. */
const runAudit = async (h) => {
  await h.click(h.page.getByRole('button', { name: CAMPAIGN }).first());
  await h.click(h.page.getByRole('button', { name: 'Ejecutar revisión' }));
  await h.page.getByText(/^\s*Incidencias \(\d+\)/i).first().waitFor({ timeout: 60000 });
  await h.wait(600);
};

export default {
  async setup(h, demo) {
    await login(h, demo);
    await chooseAdvertiser(h, 'Aero Estelar ES');
  },
  scenes: [
    // Escena 1 — Qué hace
    async (h) => {
      await h.click(menu(h, 'Audit DV360'));
      await h.wait(1000);
      await h.highlight(h.page.getByText(/Solo lectura: no modifica nada/).first(), 2500);
    },
    // Escena 2 — Lanzar la revisión en DV360
    async (h) => {
      await runAudit(h);
    },
    // Escena 3 — Leer las incidencias
    async (h) => {
      for (const text of [/está archivado en CM360 pero sigue asignado/, /^Dispositivo distinto/, /no está asignado en ningún line item/]) {
        await h.highlight(h.page.getByText(text).first().locator('..'), 2200, 4);
      }
    },
    // Escena 4 — Quantcast
    async (h) => {
      await h.click(menu(h, 'Audit Quantcast'));
      await h.wait(1000);
      await runAudit(h);
      await h.highlight(issues(h), 2500);
    },
  ],
};
