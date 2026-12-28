import * as T from "three";
import { buildModels } from "./models";
import { makeTakdirGate } from "./takdir-gate";

// Camera x, height, distance, horizontal and vertical focus, opening of the entrance.
type Pose = [number,number,number,number,number,number];
const entrance:Pose=[0,1.6,12.6,0,1.21,0];
const wide:Pose=[0,1.39,4.35,0,.99,1];
const shots:Record<string,Pose>={
  walk:[0,1.41,8.53,0,1.18,1],welcome:[0,1.41,8.53,0,1.18,1],
  verse:[-.18,1.47,5.88,0,1.23,1],names:wide,together:wide,
  promise:[.41,1.52,4.88,0,1.14,1],
  bride:[-.81,1.48,2.27,-.31,1.21,1],
  groom:[.81,1.52,2.27,.31,1.31,1],
  ceremony:[.19,1.41,5.66,0,1.12,1],
  reception:[-.24,1.53,7.32,0,1.3,1],
  blessing:[-.31,1.56,4.8,0,1.12,1],
  etiquette:[.24,1.43,5.75,0,1.2,1], manners:[.24,1.43,5.75,0,1.2,1],
  farewell:wide, prayer:[0,1.36,3.82,0,1,1], return:[0,1.6,12,0,1.29,1],
};

const courtyard: Record<string, Pose> = {
  gate: entrance, devotion: entrance,
  roses: [0,1.4,8.2,0,1.23,1],
  aisle: [0,1.39,5.49,0,1.05,1],
  together: wide, bride: shots.groom, groom: shots.bride,
  banquet: [.12,1.35,2.12,3.01,.61,1],
  blessing: [0,1.33,4.63,0,1,1],
  dome: [0,1.51,5.9,0,3.7,1],
  makkah: wide, farewell: wide,
};

const album: Record<string, Pose> = {
  sunset: entrance, family: entrance, devotion: entrance,
  steps: [0,1.49,10.55,0,1.35,1],
  entrance: [0,1.43,7.64,0,1.30,1],
  aisle: [0,1.4,5.44,0,1.15,1],
  together: wide,
  groom: [-.64,1.5,2.31,-.27,1.32,1],
  bride: [.63,1.48,2.31,.27,1.22,1],
  farewell: [0,1.35,3.73,0,1.04,1],
  retreat: [0,1.42,8.87,0,1.35,1],
  makkah: entrance, arrival: entrance,
};

export function mountStory(canvas:HTMLCanvasElement,variant:string,fail:()=>void,ready:()=>void) {
  const garden=variant==="melati";
  const safa=variant==="safa";
  const takdir=variant==="takdir";
  const context=canvas.getContext("webgl2",{alpha:false,antialias:true});
  if(!context) return fail();
  const renderer=new T.WebGLRenderer({canvas,context,antialias:true});
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(42,1,.045,45);
  const light=new T.DirectionalLight(0xfff0d6,2.12);
  light.position.set(-4,6,3);
  const rim=new T.DirectionalLight(0xffe6ba,1.65);
  rim.position.set(3,3,-3);
  scene.add(light,rim,new T.HemisphereLight(0xfffaff,0xf4cdaf,1.54));
  scene.fog=new T.FogExp2(garden?0xf7f6dc:0xffebcc,.037);
  scene.background=new T.Color(garden?0xe3edcf:0xfce7ca);
  const {people,doors,curtains}=buildModels(scene,variant);
  const poses=takdir?album:safa?courtyard:shots;
  const expectedTextures=takdir?1:2;
  const textures=new Set<T.Texture>();
  let disposed=false,loaded=0;
  const loader=new T.TextureLoader();
  function texture(name:string) {
    const map=loader.load("/themes/"+name+".webp",()=>{
      if(disposed) return;
      if(++loaded===expectedTextures) wake();
    },undefined,()=>{if(!disposed) fail()});
    map.colorSpace=T.SRGBColorSpace;
    textures.add(map);
    return map;
  }
  const gate=takdir?makeTakdirGate(texture("takdir-langkah")):null;
  if(gate)scene.add(gate.mesh);
  function panel(name:string,width:number,height:number,y:number,z:number) {
    const map=texture(name);
    const mesh=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map,alphaTest:.4}));
    mesh.position.set(0,y,z);
    scene.add(mesh);
    return mesh;
  }
  // Frame the canopy behind the heads. The lower half of each photo is a path.
  if(safa){
    panel("safa-kubah",9,12,4.4,-4);
    const side=panel("safa-kubah",9,11,3.9,.2);
    side.position.x=4;
    side.rotation.y=-Math.PI/2;
  }else if(!takdir){
    panel(garden?"melati-garden":"serambi-hall",11,16,garden?-2.1:-2.7,-4);
    const arch=panel(garden?"melati-gate":"serambi-arch",3.5,4.12,2,2.36);
    const other=arch.clone();
    other.position.z=6.48;
    scene.add(other);
  }
  const shade=document.createElement("canvas");
  shade.width=shade.height=128;
  const paint=shade.getContext("2d")!;
  const gradient=paint.createRadialGradient(64,64,0,64,64,64);
  gradient.addColorStop(0,"rgba(51,30,15,.54)");
  gradient.addColorStop(1,"rgba(51,30,15,0)");
  paint.fillStyle=gradient;
  paint.fillRect(0,0,128,128);
  const shadow=new T.CanvasTexture(shade);
  textures.add(shadow);
  const mat=new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false});
  const floor=new T.PlaneGeometry(1,1);
  for(const side of [-1,1])for(const z of [0,2,6]){
    const spot=new T.Mesh(floor,mat);
    spot.rotation.x=-Math.PI/2;
    spot.position.set(side*(z?1.2:.32),.009,z);
    spot.scale.set(1.4,.82,1);
    scene.add(spot);
  }

  let frame=0,previous=0,time=0,elapsed=0,duration=0,visible=false,shown=false;
  let paused=false,shot="",pointer=0,offset=0,greeting=-10;
  let pose=entrance,from=entrance,target=entrance;
  let velocity: number[]=entrance.map(()=>0), tangent=velocity;
  let stepping=false;
  let exitSpeed=0;
  const host=canvas.parentElement!;
  function wake(){
    if(!disposed&&visible&&loaded===expectedTextures&&!frame)frame=requestAnimationFrame(draw);
  }
  function draw(now:number){
    frame=0;
    if(!visible||disposed)return;
    // Ignore time spent offscreen, compiling shaders or waiting for a frame.
    const dt=previous ? Math.min(.05,(now-previous)/1000) : 0;
    previous=now;
    if(!paused)time+=dt;
    if(!paused || stepping)elapsed+=dt;
    const t=duration?Math.min(1,elapsed/duration):1;
    // Carry the current camera velocity into an interrupted move, then coast to rest.
    const ease=t*t*t*(10+t*(6*t-15));
    const carry=t*(1-t)**3;
    const old=pose;
    // For the long dolly, match the entry and exit velocities at chapter
    // boundaries. Other shots retain their original ease to rest.
    pose=from.map((v,i)=>{
      if(gate && i===2 && (exitSpeed || shot==="together")){
        const blend=t*t*(3-2*t);
        // The CSS chapter event may arrive a frame later than the renderer.
        // Ease out only if it stalls, without stopping at the chapter boundary.
        const overrun=Math.max(0,elapsed-duration);
        const drift=.35 * -Math.expm1(-overrun/.35);
        return T.MathUtils.lerp(v,target[i],blend)+tangent[i]*t*(1-t)**2
          +exitSpeed*(drift-duration*t*t*(1-t));
      }
      return T.MathUtils.lerp(v,target[i],ease)+tangent[i]*carry;
    }) as Pose;
    if(dt>0)velocity=pose.map((v,i)=>(v-old[i])/dt);
    if(t===1)stepping=false;
    const [x,y,z,tx,ty,open]=pose;
    gate?.update(z,camera.aspect);
    const amount=T.MathUtils.smoothstep(open,0,1);
    doors.forEach((door,i)=>door.rotation.y=(i?-1:1)*amount*1.49);
    curtains.forEach((curtain,i)=>{
      curtain.scale.x=1-amount*.74;
      curtain.rotation.y=(i?-1:1)*(.06*Math.sin(time*1.5)+amount*.63);
    });
    if(!paused)offset+=(pointer-offset)*(1-Math.exp(-dt*3));
    const alignment=gate ? 1-T.MathUtils.smoothstep(z,6.2,10.5) : 1;
    const orbit=(.041*Math.sin(time*.58)+offset*.18)*Math.min(1,4.5/z)*alignment;
    const focusDistance=Math.hypot(z,x-tx);
    camera.position.set(x+Math.sin(orbit)*focusDistance,y+.023*Math.sin(time*.75),z*Math.cos(orbit));
    camera.lookAt(tx,ty,0);
    light.position.x=-4+Math.sin(time*.45)*1.3;
    people.forEach(({head,chest},i)=>{
      const phase=time+i*1.5;
      const bow=Math.sin(Math.PI*T.MathUtils.clamp((time-greeting-i*.13)/1.86,0,1))**2;
      chest.rotation.x=.125*bow+.012*Math.sin(phase*1.55);
      head.rotation.y=.094*Math.sin(phase*.81)+offset*.14;
      head.rotation.x=.144*bow+.033*Math.sin(phase*1.17);
      head.rotation.z=.023*Math.cos(phase*.74);
    });
    renderer.render(scene,camera);
    if(!shown){shown=true;ready()}
    if(stepping || (!paused && !(takdir && target===entrance && t===1)))wake();
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    renderer.setPixelRatio(Math.min(1.65,devicePixelRatio,1350/h));
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.fov=T.MathUtils.clamp(42*.49/camera.aspect,39,56);
    camera.updateProjectionMatrix();
    wake();
  }
  function pan(e:PointerEvent){
    if((e.target as Element).closest("button,nav")){reset();return}
    const rect=host.getBoundingClientRect();
    pointer=T.MathUtils.clamp((e.clientX-rect.left)/rect.width*2-1,-1,1);
  }
  function reset(){pointer=0}
  function greet(e:MouseEvent){
    if(!(e.target as Element).closest("button,a"))greeting=time;
  }
  const resizeObserver=new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;previous=0;wake()});
  observer.observe(canvas);
  host.addEventListener("pointermove",pan);
  host.addEventListener("pointerleave",reset);
  host.addEventListener("pointerup",reset);
  host.addEventListener("click",greet);
  canvas.addEventListener("webglcontextlost",fail);
  return {
    update(next:string,freeze:boolean,seconds:number){
      if(shot!==next){
        from=pose;
        target=poses[next]??wide;
        stepping=freeze;
        duration=freeze?1.35:Math.min(5.8,3.9+Math.abs(from[2]-target[2])*.35);
        exitSpeed=0;
        if(gate && !freeze && seconds>0 && target[2]<from[2]){
          const speeds:Record<string,number>={steps:-.46,entrance:-.4,aisle:-.25,together:0};
          if(Object.hasOwn(speeds,next)){
            duration=seconds;
            exitSpeed=Math.max(speeds[next],(target[2]-from[2])*1.6/duration);
          }
        }
        tangent=velocity.map((speed,i)=>{
          const limit=Math.abs(target[i]-from[i])*1.5;
          return T.MathUtils.clamp(speed*duration,-limit,limit);
        });
        elapsed=0;
        shot=next;
        if(next==="names"||next==="together"||next==="prayer"||next==="farewell") greeting=time+duration-.72;
      }
      if(paused!==freeze) previous=0;
      paused=freeze;
      wake();
    },
    dispose(){
      disposed=true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      observer.disconnect();
      host.removeEventListener("pointermove",pan);
      host.removeEventListener("pointerleave",reset);
      host.removeEventListener("pointerup",reset);
      host.removeEventListener("click",greet);
      canvas.removeEventListener("webglcontextlost",fail);
      scene.traverse(obj=>{
        if(obj instanceof T.Mesh){
          obj.geometry.dispose();
          obj.material.dispose();
          if(obj instanceof T.InstancedMesh)obj.dispose();
        }
      });
      textures.forEach(texture=>texture.dispose());
      renderer.dispose();
    },
  };
}
