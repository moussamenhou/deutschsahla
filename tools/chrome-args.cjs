/* chrome-args.cjs — the flags every browser check in this repo launches with.

   --enable-automation is not optional. Without it a browser driven over the debugging
   protocol reports navigator.webdriver === false, which makes it look like a visitor to
   anything on the page that asks. assets/js/metrics.js skips counting a driven browser
   for exactly that reason, so a check that launches without this flag quietly adds its
   own opens, exam starts and submissions to numbers a person is shown.

   Anything that starts a browser for a check requires this file instead of writing its
   own argument list, so the next harness carries the flag without anyone remembering. */
const CHROME_ARGS = [
  '--no-sandbox',
  '--disable-dev-shm-usage',
  '--hide-scrollbars',
  '--mute-audio',
  '--enable-automation',
];
module.exports = {CHROME_ARGS};
