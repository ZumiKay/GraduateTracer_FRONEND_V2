/**
 * Reloads the current page. Kept in its own module so tests can mock it:
 * jsdom does not allow replacing or spying on window.location.reload.
 */
export const reloadPage = (): void => {
  window.location.reload();
};
