// Shared steps for the scene files (not a video: the recorder only loads scenes/<id>.mjs).
export const menu = (h, name) => h.page.locator('aside button, nav button').filter({ hasText: name }).first();

/** Opens the demo and signs in (not recorded). */
export const login = async (h, demo) => {
  await h.page.goto(demo, { waitUntil: 'networkidle' });
  await h.page.getByRole('button', { name: /Sign in with Google/i }).first().click();
  await h.page.getByPlaceholder('Find advertisers...').waitFor();
  await h.wait(800);
};

/** Picks an option of the sidebar select that contains `placeholder`, typing `text` in its search box first. */
const pick = async (h, { search, placeholder, text, visible }) => {
  const box = h.page.getByPlaceholder(search);
  await box.fill('');
  if (visible) await h.type(box, text); else await box.fill(text);
  const select = h.page.locator('select').filter({ hasText: placeholder }).first();
  const value = await select.locator('option').filter({ hasText: text }).first().getAttribute('value');
  if (visible) await h.select(select, value); else await select.selectOption(value);
  await h.wait(1500);
};

export const chooseAdvertiser = (h, text, visible = false) =>
  pick(h, { search: 'Find advertisers...', placeholder: 'Select Advertiser', text, visible });

export const chooseCampaign = (h, text, visible = false) =>
  pick(h, { search: 'Find campaigns...', placeholder: 'Select Campaign', text, visible });
