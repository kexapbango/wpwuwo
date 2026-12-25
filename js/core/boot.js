// Last script. The old Adventure sets the street, the title and the hero itself; this does the same when its files are not loaded.
if (typeof setMode !== 'function') {
  const a = arcNow(); $('stageName').textContent = (a + 1) + '. ' + stage(a).name; Scene.setArc(a % STAGES.length, stage(a).theme);
  Scene.setCamp(false); Scene.setWalking(false); Scene.setGround(T.GROUND_IDLE);
  (function glue() { $('panel').style.top = (Scene.ground * 100) + '%'; requestAnimationFrame(glue); })();
  applyHero();
}
