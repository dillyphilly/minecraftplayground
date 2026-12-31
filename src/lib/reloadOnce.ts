/**
 * For code that loads on demand. After a new version ships, an open page asks for files
 * that are gone, so reload once to get the current ones, coming back to the same view.
 * If it still won't load, use `fallback`.
 */
export async function reloadOnce<T>(load: () => Promise<T>, view: string, fallback: T): Promise<T> {
  try {
    const loaded = await load();
    if (history.state?.reloaded) history.replaceState({ ...history.state, reloaded: false }, "");
    return loaded;
  } catch {
    if (history.state?.reloaded) return fallback;
    history.replaceState({ ...history.state, view, reloaded: true }, "");
    location.reload();
    // Stay on the loading message until the page goes.
    return new Promise<never>(() => {});
  }
}
