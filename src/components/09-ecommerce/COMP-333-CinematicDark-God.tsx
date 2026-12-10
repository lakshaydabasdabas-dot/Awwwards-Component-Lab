import {
  useState,
  useCallback,
  useEffect,
  useRef,
  type KeyboardEventHandler,
} from "react";
import { Watch, RefreshCw, AlertCircle, CheckCircle, Loader2, Zap, Droplets } from "lucide-react";
import * as THREE from "three";
import { useSpring2D, useMagneticLoop } from "../../motion/hooks";

/**
 * COMP-145 · 09-ecommerce · Cinematic Dark Interfaces — GOD-LEVEL
 * Luxury cinematic product configurator. Deep noir void, gold/amber accents,
 * cinematic spotlight, bespoke Three.js vertex-displacement shader mesh,
 * reactive magnetic spotlight cursor, asymmetric serif typography.
 * States: idle / loading / empty / error. Keyboard: arrows cycle, Enter/Space confirm, Esc dismiss.
 * Honours prefers-reduced-motion (instant snap). Zero props — mounts standalone.
 */

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const VERT = `
varying vec2 vUv; varying vec3 vNormal; varying vec3 vViewPos; varying float vElev;
uniform float uTime; uniform float uDisp;
void main(){
  vUv=uv;
  float n=sin(position.x*2.4+uTime)*cos(position.z*2.4+uTime*0.6);
  vec3 d=position+normal*n*uDisp*0.07;
  vElev=n;
  vec4 mvPos=modelViewMatrix*vec4(d,1.0);
  vNormal=normalize(normalMatrix*normal);
  vViewPos=-mvPos.xyz;
  gl_Position=projectionMatrix*mvPos;
}`;
// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const FRAG = `
varying vec2 vUv; varying vec3 vNormal; varying vec3 vViewPos; varying float vElev;
uniform vec3 uA; uniform vec3 uB; uniform vec3 uSpec; uniform float uTime; uniform float uGlow;
void main(){
  vec3 nrm=normalize(vNormal);
  vec3 viewDir=normalize(vViewPos);
  vec3 lightDir=normalize(vec3(sin(uTime*0.45)*0.8, 0.9, 1.2));
  float diff=max(dot(nrm, lightDir), 0.0);
  vec3 halfDir=normalize(lightDir+viewDir);
  float spec=pow(max(dot(nrm, halfDir), 0.0), 28.0);
  float rim=pow(1.0-clamp(abs(dot(nrm, viewDir)), 0.0, 1.0), 2.0);
  float band=sin(vUv.x*10.0+uTime*0.8)*cos(vUv.y*8.0-uTime*0.5)*0.5+0.5;
  vec3 base=mix(uA, uB, 0.35+band*0.45+diff*0.45);
  vec3 col=base*(0.55+diff*0.75+vElev*0.18)+uSpec*(spec*0.95+rim*0.75)*uGlow;
  gl_FragColor=vec4(col, 1.0);
}`;

type Mk="titanium"|"ceramic"|"gold"; type Fk="brushed"|"polished"|"matte"; type Sk="leather"|"steel"|"rubber"; type St="idle"|"loading"|"empty"|"error";
// <----INSERT YOUR FORM INPUTS----->
const MAT:Record<Mk,{label:string;price:number;a:string;b:string;spec:string}>={
  titanium:{label:"Titanium",price:1200,a:"#1e293b",b:"#94a3b8",spec:"#ffd27a"},
  ceramic:{label:"Ceramic",price:1500,a:"#1e1b4b",b:"#cbd5e1",spec:"#f8fafc"},
  gold:{label:"Gold",price:2800,a:"#451a03",b:"#d97706",spec:"#fde68a"}};
const FIN:Record<Fk,{label:string}>={
  brushed:{label:"Brushed"},polished:{label:"Polished"},matte:{label:"Matte"}};
const STR:Record<Sk,{label:string}>={
  leather:{label:"Leather"},steel:{label:"Steel"},rubber:{label:"Rubber"}};
const REDUCED=typeof matchMedia!="undefined"&&matchMedia("(prefers-reduced-motion: reduce)").matches;

function cycle(rec:any,cur:any,dir:1|-1):any{const k=Object.keys(rec);const i=k.indexOf(cur);return k[(i+dir+k.length)%k.length];}

export default function Comp145CinematicDark(){
  const [status,setStatus]=useState<St>("idle");
  const [material,setMaterial]=useState<Mk>("titanium");
  const [finish,setFinish]=useState<Fk>("brushed");
  const [strap,setStrap]=useState<Sk>("leather");
  const [qty,setQty]=useState(1);
  const [inCart,setInCart]=useState(false);
  const [error,setError]=useState<string|null>(null);
  const canvasRef=useRef<HTMLCanvasElement>(null);
  const stageRef=useRef<HTMLDivElement>(null);
  const rafRef=useRef<number|null>(null);
  const dispRef=useRef(0.15); const glowRef=useRef(1.0);
  const m=MAT[material]; const total=m.price*qty;
  const matRef=useRef(m);
  matRef.current=m;

  useEffect(()=>{
    const c=canvasRef.current; if(!c) return;
    const w=c.clientWidth||520; const h=c.clientHeight||440;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene=new THREE.Scene(); scene.background=new THREE.Color(0x07070b);
    const cam=new THREE.PerspectiveCamera(45,w/h,0.1,100);
    cam.position.set(0,0,3.1);
    const ren=new THREE.WebGLRenderer({canvas:c,antialias:true,alpha:true,powerPreference:"high-performance"});
    ren.setSize(w,h,false); ren.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    ren.toneMapping=THREE.ACESFilmicToneMapping;
    const geo=new THREE.TorusKnotGeometry(0.62,0.22,110,32);
    const cur=matRef.current;
    const mat=new THREE.ShaderMaterial({
      uniforms:{
        uTime:{value:0},
        uDisp:{value:0.15},
        uA:{value:new THREE.Color(cur.a)},
        uB:{value:new THREE.Color(cur.b)},
        uSpec:{value:new THREE.Color(cur.spec)},
        uGlow:{value:1.0},
      },
      vertexShader:VERT,fragmentShader:FRAG});
    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh=new THREE.Mesh(geo,mat); scene.add(mesh);
    const clk=new THREE.Clock();
    let disposed=false;
    const render=()=>{
      if(disposed||ren.getContext().isContextLost()) return;
      const t=REDUCED?0.8:clk.getElapsedTime();
      mesh.rotation.x=t*0.18; mesh.rotation.y=t*0.26; mesh.rotation.z=t*0.12;
      mat.uniforms.uTime.value=t; mat.uniforms.uDisp.value=dispRef.current;
      mat.uniforms.uA.value.set(matRef.current.a);
      mat.uniforms.uB.value.set(matRef.current.b);
      mat.uniforms.uSpec.value.set(matRef.current.spec);
      mat.uniforms.uGlow.value=glowRef.current;
      ren.render(scene,cam);
      if(!REDUCED) rafRef.current=requestAnimationFrame(render);
    }; render();
    const onResize=()=>{
      if(!c||disposed)return;
      const nw=c.clientWidth||520; const nh=c.clientHeight||440;
      cam.aspect=nw/nh; cam.updateProjectionMatrix(); ren.setSize(nw,nh,false);
      if(REDUCED) ren.render(scene,cam);
    };
    window.addEventListener("resize",onResize);
    return()=>{
      disposed=true;
      if(rafRef.current)cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize",onResize);
      geo.dispose(); mat.dispose(); ren.dispose();
    };
  },[]);

  const [cursor,setTarget]=useMagneticLoop({x:260,y:220},{stiffness:0.18,damping:0.12});
  useEffect(()=>{
    const el=stageRef.current; if(!el) return;
    const onMove=(e:MouseEvent)=>{
      const rect=el.getBoundingClientRect();
      setTarget({x:e.clientX-rect.left,y:e.clientY-rect.top});
      dispRef.current=0.35; glowRef.current=1.35;
    };
    const onLeave=()=>{dispRef.current=0.15; glowRef.current=1.0;};
    el.addEventListener("mousemove",onMove); el.addEventListener("mouseleave",onLeave);
    return()=>{el.removeEventListener("mousemove",onMove); el.removeEventListener("mouseleave",onLeave);};
  },[setTarget]);

  const addToCart=useCallback(async()=>{
    setStatus("loading"); setError(null);
    try{ await new Promise(r=>setTimeout(r,900)); setInCart(true); setStatus("idle"); }
    catch{ setStatus("error"); setError("Unable to add to cart. Please try again."); }
  },[]);
  const remove=useCallback(()=>{setInCart(false);setStatus("idle");},[]);
  const onKey:KeyboardEventHandler<HTMLButtonElement>=useCallback((e)=>{
    if(e.key==="ArrowRight"){e.preventDefault();setMaterial(x=>cycle(MAT,x,1));}
    else if(e.key==="ArrowLeft"){e.preventDefault();setMaterial(x=>cycle(MAT,x,-1));}
    else if(e.key==="ArrowUp"){e.preventDefault();setFinish(x=>cycle(FIN,x,1));}
    else if(e.key==="ArrowDown"){e.preventDefault();setFinish(x=>cycle(FIN,x,-1));}
    else if(e.key==="Enter"||e.key===" "){e.preventDefault();addToCart();}
    else if(e.key==="Escape"){setError(null);setStatus("idle");}
  },[addToCart]);
  const rm=REDUCED;

  return(
    <section className="relative w-full min-h-[700px] bg-[#060609] text-white overflow-hidden" role="region" aria-label="Cinematic dark product configurator">
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-[600px] h-[600px] rounded-full blur-[120px] bg-amber-900/20 animate-pulse" style={{animationDuration:rm?"0.01ms":"8s",opacity:rm?0.15:1}}></div>
        <div className="absolute bottom-1/5 right-1/5 w-[500px] h-[500px] rounded-full blur-[100px] bg-[#16213e]/25" style={{animationDuration:rm?"0.01ms":"10s",opacity:rm?0.12:1}}></div>
      </div>
      <div className="relative z-10 mx-auto max-w-7xl px-6 py-10 md:py-12">
        <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="inline-block px-3 py-1 rounded text-xs font-bold tracking-widest uppercase text-amber-400 border border-amber-500/30 bg-amber-500/10 backdrop-blur-sm">Atelier Nocturne · Configurator</span>
            <h1 className="mt-3 text-4xl md:text-6xl font-[Playfair_Display,serif] font-bold tracking-tighter leading-none text-white italic select-none" style={{transform:rm?"none":"skewX(-4deg)"}}>
              LUMINAR<span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-rose-400"> X</span>
            </h1>
          </div>
          <p className="text-sm text-[#cbd5e1] tracking-wide max-w-sm">Precision-engineered noir. Magnetic spotlight. Shader-displaced surface.</p>
        </header>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 relative group">
            <div ref={stageRef} className="relative aspect-[5/4] lg:aspect-[1/1] w-full max-w-[640px] mx-auto rounded-2xl bg-[#07070b] border border-white/10 shadow-2xl overflow-hidden">
              <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block"/>
              <div className="absolute -translate-x-1/2 -translate-y-1/2 w-56 h-56 rounded-full bg-amber-300/12 blur-[48px] pointer-events-none" style={{left:`${cursor.x}px`,top:`${cursor.y}px`,opacity:rm?0.25:0.75}} aria-hidden="true"></div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none"></div>
              <div className="absolute inset-0 border border-white/10 pointer-events-none" style={{boxShadow:rm?"none":"inset 0 0 40px rgba(255,255,255,0.06), 0 0 60px rgba(255,210,122,0.10)"}}></div>
            </div>
            <div className="mt-4 flex items-center gap-3 text-xs text-[#9ca3af]">
              <span className="flex -space-x-px">{[0,1,2,3].map(i=>(
                <div key={i} className="w-6 h-6 rounded-full border border-white/20 bg-white/5 flex items-center justify-center text-[10px] text-white/80">{i+1}</div>
              ))}</span>
              <span className="ml-2">Shader-displaced surface · {m.label} · {finish}</span>
            </div>
          </div>
          <div className="lg:col-span-5 flex flex-col gap-6">
            {status==="loading"&&(
              <div className="rounded-xl border border-amber-500/30 bg-amber-900/10 p-4 flex items-center gap-3 animate-pulse" style={{animationDuration:rm?"0.01ms":undefined}}>
                <Loader2 className="w-5 h-5 text-amber-400 animate-spin"/><span className="text-sm text-amber-200">Preparing configuration…</span>
              </div>
            )}
            {status==="empty"&&(
              <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-center">
                <AlertCircle className="mx-auto w-6 h-6 text-[#9ca3af]" /><p className="mt-2 text-sm text-[#9ca3af]">No configuration available.</p>
              </div>
            )}
            {status==="error"&&error&&(
              <div className="rounded-xl border border-rose-500/30 bg-rose-900/10 p-4 flex items-start gap-3">
                <AlertCircle className="mt-0.5 w-5 h-5 text-rose-400 flex-shrink-0"/>
                <div><p className="text-sm text-rose-200 font-medium">{error}</p>
                  <button onClick={()=>{setError(null);setStatus("idle");}} className="mt-2 inline text-xs text-rose-400 underline decoration-rose-500/30 hover:decoration-rose-400">Dismiss</button>
                </div>
              </div>
            )}
            <fieldset disabled={status==="loading"} className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-md shadow-xl">
              <legend className="mb-4 text-xs font-bold tracking-widest uppercase text-amber-400">Configure LUMINAR X</legend>
              <div className="space-y-5">
                <div>
                  <label className="flex items-center justify-between mb-2 text-sm font-medium text-white"><span>Material</span><span className="text-xs text-[#9ca3af]">← →</span></label>
                  <div className="flex gap-2">{Object.entries(MAT).map(([key,mm])=>(
                    <button key={key} onClick={()=>setMaterial(key as Mk)} aria-pressed={material===key}
                      className={`px-5 py-2.5 rounded-lg text-xs font-medium border transition-all duration-200 ${material===key?"border-amber-500 bg-amber-500/20 text-white shadow-[0_0_20px_rgba(250,204,21,0.25)]":"border-white/10 bg-white/5 text-[#9ca3af] hover:border-white/30 hover:text-white"} ${rm?"duration-0":""}`}
                    >{mm.label}</button>
                  ))}</div>
                  <p className="mt-1 text-xs text-[#9ca3af]">${m.price.toLocaleString()} per unit</p>
                </div>
                <div>
                  <label className="flex items-center justify-between mb-2 text-sm font-medium text-white"><span>Finish</span><span className="text-xs text-[#9ca3af]">↑ ↓</span></label>
                  <div className="flex gap-2">{Object.entries(FIN).map(([key,f])=>(
                    <button key={key} onClick={()=>setFinish(key as Fk)} aria-pressed={finish===key}
                      className={`px-5 py-2.5 rounded-lg text-xs font-medium border transition-all duration-200 ${finish===key?"border-amber-500 bg-amber-500/20 text-white":"border-white/10 bg-white/5 text-[#9ca3af] hover:border-white/30 hover:text-white"} ${rm?"duration-0":""}`}
                    >{f.label}</button>
                  ))}</div>
                </div>
                <div>
                  <label className="flex items-center justify-between mb-2 text-sm font-medium text-white"><span>Strap</span><span className="text-xs text-[#9ca3af]">Tap</span></label>
                  <div className="flex gap-2">{Object.entries(STR).map(([key,s])=>(
                    <button key={key} onClick={()=>setStrap(key as Sk)} aria-pressed={strap===key}
                      className={`px-5 py-2.5 rounded-lg text-xs font-medium border transition-all duration-200 ${strap===key?"border-amber-500 bg-amber-500/20 text-white":"border-white/10 bg-white/5 text-[#9ca3af] hover:border-white/30 hover:text-white"} ${rm?"duration-0":""}`}
                    >{s.label}</button>
                  ))}</div>
                </div>
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-white">Quantity</label>
                  <div className="flex items-center gap-2 border border-white/10 bg-white/5 rounded-xl p-1">
                    <button onClick={()=>setQty(q=>Math.max(1,q-1))} disabled={qty===1||status==="loading"}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-white/60 hover:text-white transition-colors disabled:opacity-40" aria-label="Decrease quantity"><Zap className="w-4 h-4"/></button>
                    <span className="w-8 text-center text-sm font-mono text-white">{qty}</span>
                    <button onClick={()=>setQty(q=>q+1)} disabled={status==="loading"}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-white/60 hover:text-white transition-colors disabled:opacity-40" aria-label="Increase quantity"><Zap className="w-4 h-4" style={{transform:"rotate(180deg)"}}/></button>
                  </div>
                </div>
              </div>
            </fieldset>
            <div className="mt-2 flex flex-col gap-3">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[#9ca3af] text-sm">Total</span>
                <span className="text-3xl font-[Playfair_Display,serif] font-bold text-white tracking-tight italic">${total.toLocaleString()}</span>
              </div>
              <button onClick={addToCart} disabled={status==="loading"||inCart} onKeyDown={onKey}
                className={`w-full py-5 rounded-xl font-bold text-lg tracking-widest uppercase transition-all duration-300 flex items-center justify-center gap-2 shadow-lg ${inCart?"bg-[#9ca3af] text-black cursor-default":status==="loading"?"bg-white/10 text-white/50 cursor-not-allowed":"bg-white text-black hover:bg-amber-400 hover:shadow-[0_0_40px_rgba(250,204,21,0.4)] active:scale-95"} ${rm?"duration-0":""}`}
              >
                {inCart?(<><CheckCircle className="w-6 h-6"/> Added to cart</>):status==="loading"?(<><Loader2 className="w-5 h-5 animate-spin"/> Configuring…</>):(<><Watch className="w-5 h-5"/> Reserve LUMINAR X</>)}
              </button>
              <p className="text-xs text-[#6b7280] text-center">Secure checkout · 30-day return · Shader-preview in browser</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
