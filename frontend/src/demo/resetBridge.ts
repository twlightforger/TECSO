// Normal builds never load the mock API, so resetting is a no-op there.
export const resetDemo = () => {
  try { localStorage.removeItem("tecso_demo_v1"); } catch { /* ignore */ }
};
