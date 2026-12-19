import RAPIER from '@dimforge/rapier3d-compat';
import { clamp, lerp } from '../world/math.js';
import { WORLD } from '../world/layout.js';
import { STEP } from './physics.js';

// On low-gravity maps the car is pressed to the ground while its wheels touch, so it still corners well.
const PRESS = Math.max(0, 16 - WORLD.gravity) * 10 * 0.55 * STEP;
export const WHEELS = [[0.86, 1.18], [-0.86, 1.18], [0.86, -1.12], [-0.86, -1.12]]; // x, z (front first)
export const WHEEL_R = 0.46;
const CONNECT_Y = -0.02, REST = 0.42;

export class Vehicle {
  constructor(world, spawn) {
    this.world = world;
    const b = this.body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(spawn[0], 1.6, spawn[1]).setCanSleep(false).setCcdEnabled(true).setAngularDamping(0.5));
    // Low centre of mass keeps it on its wheels; the cabin collider makes it roll when flipped.
    world.createCollider(RAPIER.ColliderDesc.cuboid(0.82, 0.3, 1.65).setTranslation(0, 0.12, 0).setDensity(0).setFriction(0.15), b);
    world.createCollider(RAPIER.ColliderDesc.roundCuboid(0.5, 0.2, 0.65, 0.18).setTranslation(0, 0.78, -0.25).setDensity(0).setFriction(0.15), b);
    b.setAdditionalMassProperties(10, { x: 0, y: -0.28, z: 0 }, { x: 9, y: 10, z: 4.5 }, { x: 0, y: 0, z: 0, w: 1 }, true);
    const c = this.ctrl = world.createVehicleController(b);
    c.indexUpAxis = 1; c.setIndexForwardAxis = 2;
    WHEELS.forEach(([x, z], i) => {
      c.addWheel({ x, y: CONNECT_Y, z }, { x: 0, y: -1, z: 0 }, { x: -1, y: 0, z: 0 }, REST, WHEEL_R);
      c.setWheelSuspensionStiffness(i, 34);
      c.setWheelSuspensionCompression(i, 2.6);
      c.setWheelSuspensionRelaxation(i, 3.4);
      c.setWheelMaxSuspensionTravel(i, 0.34);
      c.setWheelMaxSuspensionForce(i, 900);
      c.setWheelFrictionSlip(i, 2.2);
      c.setWheelSideFrictionStiffness(i, 1);
    });
    this.steer = 0; this.speed = 0; this.grounded = 0; this.airTime = 0; this.jumpCool = 0; this.flipped = 0; this.turbo = 0;
    this.susp = [REST, REST, REST, REST];
    this.spin = 0; this.slip = 0;
    this.place(spawn[0], 1.2, spawn[1], spawn[2] || 0);
  }
  place(x, y, z, yaw) {
    const b = this.body;
    b.setTranslation({ x, y, z }, true); b.setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, true);
    b.setLinvel({ x: 0, y: 0, z: 0 }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.p0 = { x, y, z }; this.q0 = { ...b.rotation() }; this.steer = 0; this.flipped = 0;
  }
  axis(x, y, z) { // local direction to world
    const q = this.body.rotation();
    const ix = q.w * x + q.y * z - q.z * y, iy = q.w * y + q.z * x - q.x * z, iz = q.w * z + q.x * y - q.y * x, iw = -q.x * x - q.y * y - q.z * z;
    return { x: ix * q.w + iw * -q.x + iy * -q.z - iz * -q.y, y: iy * q.w + iw * -q.y + iz * -q.x - ix * -q.z, z: iz * q.w + iw * -q.z + ix * -q.y - iy * -q.x };
  }
  jump() {
    if (this.jumpCool > 0) return false;
    const up = this.axis(0, 1, 0), b = this.body;
    if (this.grounded >= 2) { b.applyImpulse({ x: 0, y: 72, z: 0 }, true); this.jumpCool = 0.5; return true; }
    if (up.y < 0.5 && this.airTime > 0.3) { // self-right
      b.applyImpulse({ x: 0, y: 66, z: 0 }, true);
      const f = this.axis(0, 0, 1), side = this.axis(1, 0, 0).y > 0 ? -1 : 1;
      b.applyTorqueImpulse({ x: f.x * 17 * side, y: 0, z: f.z * 17 * side }, true);
      this.jumpCool = 1; return true;
    }
    return false;
  }
  // input: throttle -1..1, steer -1..1 (positive = left), brake, boost
  step(input) {
    const c = this.ctrl, b = this.body, v = b.linvel(), f = this.axis(0, 0, 1);
    this.p0 = { ...b.translation() }; this.q0 = { ...b.rotation() };
    const speed = this.speed = v.x * f.x + v.y * f.y + v.z * f.z;
    this.jumpCool -= STEP; this.turbo = Math.max(0, this.turbo - STEP);
    const boosting = input.boost && input.throttle > 0;
    const top = (boosting ? 25 : 14.5) * (this.turbo > 0 ? 1.25 : 1);
    const back = input.throttle < 0;
    let force = 0, brake = 0.12;
    if (input.throttle) {
      if (back && speed > 1.5) brake = 2.2;
      else if (!back && speed < -1.5) brake = 2.2;
      else force = input.throttle * (boosting ? 120 : 78) * (this.turbo > 0 ? 1.3 : 1) * clamp((back ? 1 - -speed / 7.5 : 1 - speed / top) * 2.2, 0, 1);
    } else brake = 0.42;
    if (input.brake) { brake = 3; force = 0; }
    const maxSteer = lerp(0.62, 0.2, clamp(Math.abs(speed) / 22));
    this.steer = lerp(this.steer, input.steer * maxSteer, 0.16);
    for (let i = 0; i < 4; i++) {
      c.setWheelSteering(i, i < 2 ? this.steer : 0);
      c.setWheelEngineForce(i, force / 4);
      c.setWheelBrake(i, input.brake && i < 2 ? brake * 0.5 : brake);
      c.setWheelFrictionSlip(i, input.brake && i > 1 ? 1.1 : 2.2);
    }
    c.updateVehicle(STEP, undefined, undefined, (col) => !col.isSensor());
    this.grounded = 0;
    for (let i = 0; i < 4; i++) {
      if (c.wheelIsInContact(i)) this.grounded++;
      this.susp[i] = c.wheelSuspensionLength(i) ?? REST;
    }
    this.airTime = this.grounded ? 0 : this.airTime + STEP;
    this.spin += (this.grounded ? speed : force ? Math.sign(force) * 14 : speed) * STEP / WHEEL_R;
    const s = this.axis(1, 0, 0);
    this.slip = Math.abs(v.x * s.x + v.z * s.z);
    if (this.grounded) b.applyImpulse({ x: 0, y: -Math.abs(speed) * 0.05 - (this.jumpCool > 0.3 ? 0 : PRESS), z: 0 }, true); // downforce
    const up = this.axis(0, 1, 0);
    if (!this.grounded && up.y > 0.2 && this.airTime > 0.1) { // gentle air levelling
      const cr = { x: up.z, z: -up.x };
      b.applyTorqueImpulse({ x: -cr.x * 0.22, y: 0, z: -cr.z * 0.22 }, true);
    }
    this.flipped = up.y < 0.35 && Math.hypot(v.x, v.y, v.z) < 2 ? this.flipped + STEP : 0;
  }
  wheelY(i) { return CONNECT_Y - this.susp[i]; }
}
