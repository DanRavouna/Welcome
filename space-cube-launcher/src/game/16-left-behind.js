  // =========================================================
  //  LEFT BEHIND: when we warp, everything flying around us slides back past us at our extra speed
  //  (the same speed the dots stream by), and is gone once it's well behind. Nothing new arrives mid-warp.
  // =========================================================
  const lbFwd = new THREE.Vector3(),
    lbD = new THREE.Vector3();
  // Driving with the throttle is not a warp: the ships keep coming, so you can shoot while moving (Dan, 2026-12-10). They still slide back
  // past you at the dots' extra speed (leaveBehind), so at a low throttle you slowly gain on a ship ahead, at a high one you pass them.
  const cruising = () => drive.owning && !travel && !deepJump;
  const warping = () => !!(travel || deepJump) || (warp > 1.5 && !cruising());
  function dropWhale() {
    shipLayer.remove(whale.g);
    whale.g.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
    whale = null;
  }
  function leaveBehind(dt) {
    const extra = ourSpeed() * (warp - 1);
    if (Math.abs(extra) < 0.01) return;
    lbFwd.set(0, 0, -1).applyQuaternion(spaceRig.quaternion.clone().invert());
    lbD.copy(lbFwd).multiplyScalar(-extra * dt);
    shipLayer.children.forEach(o => {
      if (!o.userData.pathLine) o.position.add(lbD);
    });
    ships.forEach(sh => {
      if (sh.from) sh.from.add(lbD);
      if (sh.prev) sh.prev.add(lbD);
    });
    if (squad) squad.start.add(lbD);
    jumpFx.forEach(fx => {
      if (fx.from) fx.from.add(lbD);
      if (fx.to) fx.to.add(lbD);
    });
    for (let i = ships.length - 1; i >= 0; i--) {
      const sh = ships[i];
      if (sh.g.position.dot(lbFwd) > -40) continue;
      if (sh.trail)
        sh.trail.forEach(m => {
          shipLayer.remove(m);
          m.material.dispose();
        });
      disposeShip(sh.g);
      ships.splice(i, 1);
    }
    if (whale && whale.g.position.dot(lbFwd) < -140) dropWhale();
  }
