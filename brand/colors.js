// Jerry Après brand colors: the one place they are defined.
// Load before avatar/avatar.js in the browser.
(function (root) {
  const colors = {
    magenta: '#ff2e93',
    teal: '#00d9c0',
    purple: '#6b2fd9',
    yellow: '#ffd60a',
    blue: '#2d7dff',
    offWhite: '#fff4e0',
    ink: '#1e1a2b', // dark background
  };
  if (typeof module !== 'undefined') module.exports = colors;
  else root.BrandColors = colors;
})(this);
