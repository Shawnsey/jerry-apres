// No deep links in the demo. Expo's web version takes every message the page is sent
// for a new link and opens the page's own address, which is no screen of the app.
const addListener = () => ({ remove() {} });

export default {
  addListener,
  addEventListener: addListener,
  getInitialURL: async () => '/',
  getLinkingURL: () => '/',
  clearInitialURL() {},
};
