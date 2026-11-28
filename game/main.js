// main.js — entry point: find the canvas and boot the game.
(function () {
  const canvas = document.getElementById("game");
  if (!canvas) throw new Error("Turkey Escape: no #game canvas found");
  window.TE_GAME = TE.game.boot(canvas);
})();
