/* ==========================================================================
   HERO VIDEO
   Starts the muted background film in the hero, and gives visitors a
   pause / play button (WCAG 2.2.2: moving content longer than 5s must be
   pausable).

   The film does not start (the poster image shows instead) when:
     - the visitor prefers reduced motion, or
     - the browser reports Data Saver is on.
   Those visitors can still press Play. It also pauses while the hero is
   off-screen or the tab is hidden, and resumes when it comes back, unless
   the visitor paused it.

   Without JavaScript the poster image shows and nothing downloads.

   Expects in the page:
     #hero-video     the <video> (muted, loop, playsinline, preload="none")
     #video-toggle   the button (hidden until this script runs)
   ========================================================================== */

(function () {
  'use strict';

  var video = document.getElementById('hero-video');
  var toggle = document.getElementById('video-toggle');
  if (!(video && toggle && typeof video.play === 'function')) return;

  var label = toggle.querySelector('.video-toggle-label');
  var motion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var saveData = !!(navigator.connection && navigator.connection.saveData);

  var wanted = !motion.matches && !saveData; // should the film be playing?
  var inView = true;

  var show = function (playing) {
    toggle.setAttribute('data-state', playing ? 'playing' : 'paused');
    if (label) label.textContent = playing ? 'Pause video' : 'Play video';
  };

  var sync = function () {
    if (wanted && inView && !document.hidden) {
      var p = video.play();
      if (p && typeof p.catch === 'function') {
        // Autoplay refused by the browser: leave the poster up, offer Play.
        p.catch(function () { wanted = false; show(false); });
      }
      show(true);
    } else {
      video.pause();
      show(wanted);
    }
  };

  toggle.hidden = false;
  toggle.addEventListener('click', function () {
    wanted = video.paused;
    sync();
  });

  // If the film can't load, drop the control and keep the poster.
  video.addEventListener('error', function () { toggle.hidden = true; }, true);

  if (window.IntersectionObserver) {
    new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
      sync();
    }).observe(video);
  }
  document.addEventListener('visibilitychange', sync);
  if (motion.addEventListener) {
    motion.addEventListener('change', function () { if (motion.matches) { wanted = false; sync(); } });
  }

  sync();
})();
