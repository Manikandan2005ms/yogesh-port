import { createPhysics, STEP } from '../src/core/physics.js';
import { Vehicle } from '../src/core/vehicle.js';
import { height, heights, coast } from '../src/world/terrain.js';
import { ZONES, BRIDGES, FORT } from '../src/world/layout.js';
const P = await createPhysics(); const { world, RAPIER } = P; world.step();
for (const [x,z] of [[0,8],[6,-62],[25,-55],[-29,22],[60,50],[-10,-60]]) {
  const hit = world.castRay(new RAPIER.Ray({x,y:50,z},{x:0,y:-1,z:0}),100,true);
  console.log('h',x,z,height(x,z).toFixed(2),(50-hit.timeOfImpact).toFixed(2));
}
for (const z of ZONES) console.log(z.id, 'coast', coast(z.x,z.z).toFixed(1),'spawn h',height(z.spawn[0],z.spawn[1]).toFixed(2));
const v = new Vehicle(world,[40,6,1.57]);
const run=(n,i,every=30)=>{for(let k=0;k<n;k++){v.step(i);world.step(); if(k%every==every-1){const p=v.body.translation(),u=v.axis(0,1,0);console.log(k+1,'p',p.x.toFixed(1),p.y.toFixed(2),p.z.toFixed(1),'v',v.speed.toFixed(1),'up',u.y.toFixed(2),'g',v.grounded,'s',v.susp.map(s=>s.toFixed(2)).join())}}};
const I=(t=0,s=0,b=false,o=false)=>({throttle:t,steer:s,brake:b,boost:o});
console.log('settle');run(60,I());console.log('drive');v.place(14,1,5.5,1.57);run(120,I(1));console.log('left at speed');run(60,I(1,1));console.log('brake');run(60,I(0,0,true));
console.log('jump');v.place(0,1,12,0);run(60,I());v.jump();run(60,I(),10);
console.log('reverse');run(90,I(-1));
console.log('flip');v.body.setRotation({x:0,y:0,z:1,w:0},true);v.body.setTranslation({x:0,y:2,z:12},true);run(90,I());console.log(v.jump());run(120,I());
