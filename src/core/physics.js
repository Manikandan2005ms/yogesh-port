import RAPIER from '@dimforge/rapier3d-compat';
import { SIZE, SEG, WORLD } from '../world/layout.js';
import { heights } from '../world/terrain.js';

export const STEP = 1 / 60;

export async function createPhysics() {
  await RAPIER.init();
  const world = new RAPIER.World({ x: 0, y: -WORLD.gravity, z: 0 });
  world.timestep = STEP;
  const N = SEG + 1, col = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) col[j + i * N] = heights[j * N + i];
  world.createCollider(RAPIER.ColliderDesc.heightfield(SEG, SEG, col, { x: SIZE, y: 1, z: SIZE }).setFriction(0.9));

  const dynamics = [];
  const physics = {
    RAPIER, world, dynamics,
    /** Scripted body (traffic, rovers) that pushes things but is never pushed. */
    mover(hx, hy, hz) {
      const b = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -50, 0));
      world.createCollider(RAPIER.ColliderDesc.roundCuboid(hx - 0.15, hy - 0.15, hz - 0.15, 0.15).setFriction(0.2), b); return b;
    },
    // Static box, yaw in radians (or a full quaternion).
    box(x, y, z, hx, hy, hz, yaw = 0, quat) {
      const d = RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFriction(0.7);
      d.setRotation(quat || { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) });
      return world.createCollider(d);
    },
    cylinder(x, y, z, hh, r) {
      return world.createCollider(RAPIER.ColliderDesc.cylinder(hh, r).setTranslation(x, y, z).setFriction(0.5));
    },
    // Dynamic body following a mesh. Starts asleep so stacks stay put until hit.
    dynamic(mesh, colliders, { mass = 1, pos, yaw = 0, friction = 0.7, restitution = 0.1, damping = 0.2, kind = 'prop' } = {}) {
      const q = { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) };
      const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(...pos).setRotation(q)
        .setLinearDamping(damping).setAngularDamping(damping * 2).setCanSleep(true).setSleeping(true));
      for (const c of colliders) world.createCollider(c.setFriction(friction).setRestitution(restitution).setMass(mass / colliders.length), body);
      const item = { mesh, body, kind, home: { pos, q }, p0: { x: pos[0], y: pos[1], z: pos[2] }, q0: { ...q }, moved: false, live: true };
      mesh.position.set(...pos); mesh.quaternion.set(q.x, q.y, q.z, q.w);
      dynamics.push(item);
      return item;
    },
    reset() {
      for (const d of dynamics) {
        const [x, y, z] = d.home.pos;
        d.body.setTranslation({ x, y, z }, false); d.body.setRotation(d.home.q, false);
        d.body.setLinvel({ x: 0, y: 0, z: 0 }, false); d.body.setAngvel({ x: 0, y: 0, z: 0 }, false);
        d.body.sleep(); d.p0 = { x, y, z }; d.q0 = { ...d.home.q }; d.live = true; d.moved = false;
        d.onReset?.();
      }
    },
  };
  return physics;
}
