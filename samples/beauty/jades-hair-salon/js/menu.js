/* ==========================================================================
   MENU
   The mobile menu is a native popover, so it opens and closes without
   this script. This only closes it once a link inside has been chosen,
   so the visitor lands on the section instead of staying in the menu.

   Expects in the page:
     #menu   the [popover] element
   ========================================================================== */

(function () {
  'use strict';

  var menu = document.getElementById('menu');
  if (!(menu && typeof menu.hidePopover === 'function')) return;

  menu.addEventListener('click', function (e) {
    var link = e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (link) menu.hidePopover();
  });
})();
