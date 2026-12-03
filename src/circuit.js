import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {length} from './race.js';
export async function loadCircuit(base,level=0){
 const names=['forest','wonderland','factory','candy'];
 const loader=new GLTFLoader();
 const prefix=base.replace(/\/$/,'')+'/assets/';
 const [track,car]=await Promise.all([loader.loadAsync(prefix+names[level]+'.glb'),loader.loadAsync(prefix+'car.glb')]);
 const points=[];track.scene.traverse(o=>{if(/^Waypoint_\d+$/.test(o.name))points.push(o);if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
 points.sort((a,b)=>Number(a.name.split('_')[1])-Number(b.name.split('_')[1]));
 if(points.length<4)throw Error('Circuit needs at least four numbered Waypoint nodes.');
 track.scene.updateMatrixWorld(true);
 const curve=new THREE.CatmullRomCurve3(points.map(o=>o.getWorldPosition(new THREE.Vector3())),true,'centripetal');curve.arcLengthDivisions=2000;curve.updateArcLengths();
 const vehicles=Array.from({length:6},()=>{const root=new THREE.Group();const mesh=clone(car.scene);root.add(mesh);mesh.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});const mixer=new THREE.AnimationMixer(mesh);for(const clip of car.animations.filter(c=>/drive|idle/i.test(c.name)))mixer.clipAction(clip).play();return {root,mixer};});
 return {world:track.scene,curve,vehicles};
}
const colors=[[0xc52235,0x1849a5],[0xf2f4f6,0x174789],[0x681c36,0xc4a154],[0x141414,0xb56b38]];
export function paint(vehicle,team){vehicle.root.traverse(o=>{if(!o.isMesh)return;o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();for(const m of [].concat(o.material)){if(!m.color)continue;if(/livery.primary|paint.primary/i.test(m.name))m.color.setHex(colors[team][0]);if(/livery.secondary|paint.secondary/i.test(m.name))m.color.setHex(colors[team][1]);}});}
export function pose(circuit,vehicle,distance,lateral,dt){const u=((distance/length)%1+1)%1;const p=circuit.curve.getPointAt(u),t=circuit.curve.getTangentAt(u).normalize(),side=new THREE.Vector3().crossVectors(t,new THREE.Vector3(0,1,0)).normalize();vehicle.root.position.copy(p).addScaledVector(side,lateral);vehicle.root.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),t);vehicle.mixer.update(dt);return t;}
export function chase(camera,vehicle,tangent,dt){const target=vehicle.root.position.clone().addScaledVector(tangent,-8).add(new THREE.Vector3(0,3.6,0));camera.position.lerp(target,1-Math.exp(-dt*7));camera.lookAt(vehicle.root.position.clone().addScaledVector(tangent,12).add(new THREE.Vector3(0,1.2,0)));}
