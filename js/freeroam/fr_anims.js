// Extra Forest_Ranger animations packed from Animations.scml for the Free Roam prototype.
// Kept separate from js/scene/rigs_heroes.js so the test branch stays isolated and easy to remove.
(function () {
  if (typeof RIGS === "undefined" || typeof Rig === "undefined") return;
  const EXTRA = {"slide":{"len":200,"tn":["Body","Head","Right Arm","Right Hand","Left Arm","Left Hand","Right Leg","Left Leg","Face 01","Bow","Arrow","bone_000","bone_001","bone_002","bone_003","bone_004","bone_005","bone_006","bone_007"],"ml":[{"t":0,"b":[[0,-1,11,0],[1,0,12,0],[2,0,13,0],[3,2,14,0],[4,0,15,0],[5,4,16,0],[6,-1,17,0],[7,-1,18,0]],"o":[[0,5,9,0,0],[1,5,5,0,1],[2,4,4,0,2],[3,6,7,0,3],[4,7,6,0,4],[5,0,0,0,5],[6,1,1,0,6],[7,3,10,0,7],[8,3,3,0,8],[9,2,2,0,9],[10,1,8,0,10]]},{"t":100,"b":[[0,-1,11,1],[1,0,12,1],[2,0,13,1],[3,2,14,1],[4,0,15,1],[5,4,16,1],[6,-1,17,1],[7,-1,18,1]],"o":[[0,5,9,1,0],[1,5,5,1,1],[2,4,4,1,2],[3,6,7,1,3],[4,7,6,1,4],[5,0,0,1,5],[6,1,1,1,6],[7,3,10,1,7],[8,3,3,1,8],[9,2,2,1,9],[10,1,8,1,10]]}],"tl":[[[0,0,0,216.33,172.81,269.69,1,1,1,0,null,null],[100,0,0,216.33,172.81,269.69,1,1,1,0,null,null]],[[0,0,0,483.44,343.49,271.97,1,1,1,1,null,null],[100,0,0,483.44,343.49,271.97,1,1,1,1,null,null]],[[0,0,0,-35.44,-77.12,98.81,1,1,1,3,null,null],[100,0,0,-35.44,-77.12,98.81,1,1,1,3,null,null]],[[0,0,0,-37.96,-72.31,98.53,1,1,1,2,null,null],[100,0,0,-37.96,-72.31,98.53,1,1,1,2,null,null]],[[0,0,0,-55.4,-45.81,79.02,1,1,1,4,null,null],[100,0,0,-55.4,-45.81,79.02,1,1,1,4,null,null]],[[0,0,0,-55.82,-51.54,81.44,1,1,1,5,null,null],[100,0,0,-55.82,-51.54,81.44,1,1,1,5,null,null]],[[0,0,0,-40.38,-67.37,92.26,1,1,1,6,null,null],[100,0,0,-40.38,-67.37,92.26,1,1,1,6,null,null]],[[0,0,0,-48.94,-58.7,87.31,1,1,1,7,null,null],[100,0,0,-48.94,-58.7,87.31,1,1,1,7,null,null]],[[0,0,0,177.12,130.34,271.97,1,1,1,8,null,null],[100,0,0,177.12,130.34,271.97,1,1,1,8,null,null]],[[0,0,0,-88.83,158.54,3.33,1,1,0,9,null,null],[100,0,0,-88.83,158.54,3.33,1,1,0,9,null,null]],[[0,0,0,-26.32,59.81,11.27,1,1,0,10,null,null],[100,0,0,-26.32,59.81,11.27,1,1,0,10,null,null]],[[0,1,0,35.46,63.17,145.78,1,1,1,-1,null,null],[100,-1,0,35.46,63.17,148.28,1,1,1,-1,null,null]],[[0,-1,0,112.27,0,336.11,1,1,1,-1,null,null],[100,1,0,112.27,0,332.31,1,1,1,-1,null,null]],[[0,-1,0,107.7,77.96,70.07,1,1,1,-1,null,null],[100,1,0,110.41,77.87,61.74,1,1,1,-1,null,null]],[[0,0,0,57.02,0,0.28,1,1,1,-1,null,null],[100,0,0,57.02,0,0.28,1,1,1,-1,null,null]],[[0,-1,0,82.41,-57.99,193.32,1,1,1,-1,null,null],[100,1,0,82.41,-57.99,182.8,1,1,1,-1,null,null]],[[0,0,0,54.17,0,356.21,1,1,1,-1,null,null],[100,0,0,54.17,0,356.21,1,1,1,-1,null,null]],[[0,0,0,70.41,95.64,272.69,1,1,1,-1,null,null],[100,0,0,69.98,99.93,272.69,1,1,1,-1,null,null]],[[0,-1,0,29.09,24.96,1.86,1,1,1,-1,null,null],[100,1,0,45.51,28.61,355.92,1,1,1,-1,null,null]]]}};
  for (const id of ["ranger1", "ranger2"]) {
    if (!RIGS[id]) continue;
    for (const [k, an] of Object.entries(EXTRA)) {
      if (!RIGS[id].anims[k]) RIGS[id].anims[k] = an;
    }
  }
  for (const id of ["ranger3", "dark_oracle3", "mimic"]) {
    if (!RIGS[id] || !RIGS.ranger1) continue;
    if (!RIGS[id].anims.slide) Rig.retarget("ranger1", "slide", id, "slide", {});
  }
  // the Satyr caster swings his stick as the Oracle swings her staff; hold = the angle that leaves it pointing forward
  if (RIGS.satyr1 && RIGS.dark_oracle3) Rig.retarget("dark_oracle3", "attack", "satyr1", "orbcast", { hide: ["SlashFX"], weapon: "Sword", hold: 0 });
})();
