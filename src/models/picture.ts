// The picture the whole film draws: one frame of a made-up game (a lone figure over a lake at sunset), ray-marched
// once in a shader when an act is built, then used as a texture and as a table of pixel colours.
import * as T from 'three';
import {GLSL_NOISE} from '../kit/realism/noise.ts';

export const PW = 960, PH = 540;
const FRAG = /* glsl */ `varying vec2 vUv; ${GLSL_NOISE}
  float n2(vec2 p){ return rzNoise(vec3(p,3.7)); }
  float hgt(vec2 p,int o){ float s=0.,a=1.,f=.16; mat2 m=mat2(.8,.6,-.6,.8); for(int i=0;i<o;i++){ float v=n2(p*f+float(i)*7.1); v=1.-abs(v*2.-1.); s+=a*v*v; a*=.46; f*=2.07; p=m*p; } float d=length((p*mat2(1.,0.,0.,1.)).xy); return s*3.6; }
  float terr(vec2 p,int o){ float valley=smoothstep(1.2,9.,abs(p.x+sin(p.y*.18)*1.6)); return hgt(p,o)*(.12+valley*1.15)-1.25+smoothstep(26.,44.,p.y)*2.2; }
  vec3 sunD=normalize(vec3(.10,.135,1.));
  vec3 sky(vec3 d){ float h=max(d.y,0.); vec3 c=mix(vec3(1.7,.62,.22),vec3(.42,.20,.52),smoothstep(0.,.28,h)); c=mix(c,vec3(.05,.10,.34),smoothstep(.18,.75,h));
    float s=max(dot(d,sunD),0.); c+=vec3(1.6,.75,.25)*pow(s,14.)*.42+vec3(3.,1.7,.8)*pow(s,220.); c=mix(c,vec3(4.2,2.7,1.4),smoothstep(.9958,.9968,s));
    vec2 q=d.xz/(d.y+.12)*1.1; float cl=0.,a=.5; vec2 k=q*vec2(.7,1.8); for(int i=0;i<5;i++){ cl+=a*n2(k); k=k*2.1+3.; a*=.5; } cl=smoothstep(.48,.78,cl)*smoothstep(.02,.16,h);
    c=mix(c,mix(vec3(.55,.18,.30),vec3(2.4,1.05,.5),pow(s,3.)),cl*.75);
    float st=step(.9985,rzHash(floor(vec3(d.xy*420.,1.))))*smoothstep(.35,.7,h); return c+st*.8; }
  float seg(vec2 p,vec2 a,vec2 b,float r0,float r1){ vec2 q=p-a,e=b-a; float h=clamp(dot(q,e)/dot(e,e),0.,1.); return length(q-e*h)-mix(r0,r1,h); }
  void main(){ vec2 p=(vUv*2.-1.)*vec2(16./9.,1.); vec3 ro=vec3(0.,1.15,-3.),rd=normalize(vec3(p.x*.62,p.y*.62+.06,1.));
    float t=.4,hit=0.; for(int i=0;i<190;i++){ vec3 q=ro+rd*t; float h=q.y-max(terr(q.xz,6),0.); if(h<.0012*t){hit=1.;break;} t+=max(.012,h*.36); if(t>70.)break; }
    vec3 c=sky(rd);
    if(hit>.5){ vec3 q=ro+rd*t; float th=terr(q.xz,8); vec3 fogc=sky(normalize(vec3(rd.x,.02,rd.z)))*.72; vec3 col;
      if(th<0.02){ vec2 w=q.xz*vec2(3.2,9.); vec3 n=normalize(vec3((n2(w)-.5)*.10,1.,(n2(w+9.)-.5)*.10)); vec3 r=reflect(rd,n); r.y=abs(r.y)+.01; float tt=.2,b=0.; for(int i=0;i<60;i++){ vec3 z=q+r*tt; if(z.y<terr(z.xz,5)){b=1.;break;} tt+=.08+tt*.07; if(tt>40.)break; }
        col=mix(sky(r),vec3(.045,.03,.075),b)*(.55+.35*pow(1.-max(0.,-rd.y),3.))+vec3(.005,.02,.045); }
      else { float e=.012*t*.3+.004; vec3 n=normalize(vec3(terr(q.xz-vec2(e,0.),8)-terr(q.xz+vec2(e,0.),8),2.*e,terr(q.xz-vec2(0.,e),8)-terr(q.xz+vec2(0.,e),8)));
        float sh=1.,tt=.05; for(int i=0;i<36;i++){ vec3 z=q+sunD*tt; float h=z.y-terr(z.xz,5); sh=min(sh,9.*h/tt); tt+=clamp(h*.6,.04,1.4); if(sh<.0||tt>18.)break; } sh=clamp(sh,0.,1.);
        float snow=smoothstep(.55,.8,n.y+.25*(q.y-2.2)); vec3 alb=mix(mix(vec3(.10,.075,.09),vec3(.07,.10,.05),smoothstep(.7,.9,n.y)*(1.-smoothstep(.4,1.5,q.y))),vec3(.75,.74,.86),snow*smoothstep(1.3,2.5,q.y));
        float df=max(0.,dot(n,sunD)); col=alb*(vec3(4.2,1.9,.85)*df*sh+vec3(.16,.17,.42)*(.55+.45*n.y)+vec3(.55,.2,.1)*max(0.,-n.z)*.35); }
      c=mix(col,fogc,1.-exp(-pow(t*.031,1.55))); }
    // foreground: a rock and a figure with a cape and a staff
    float rock=vUv.y-(.115+.20*exp(-pow((p.x+.62)*1.9,2.))+.028*(n2(vec2(p.x*7.,2.))-.5)+.012*(n2(vec2(p.x*31.,5.))-.5)); vec2 f=(p-vec2(-.60,-.36))/.27; float w=sin(f.y*4.)*.05;
    float d=min(length(f-vec2(0.,.96))-.105,min(seg(f,vec2(0.,.80),vec2(0.,.42),.13,.11),min(seg(f,vec2(-.04,.42),vec2(-.07,-.05),.075,.05),seg(f,vec2(.05,.42),vec2(.09,-.05),.075,.05))));
    d=min(d,max(seg(f,vec2(-.02,.78),vec2(-.40+w,.10),.12,.24),-(f.y-.02+.10*sin(f.x*9.)))); d=min(d,seg(f,vec2(.10,.72),vec2(.27,.60),.05,.04)); d=min(d,seg(f,vec2(.30,1.15),vec2(.26,-.05),.018,.018));
    float gl=length(f-vec2(.30,1.20)); float m=max(smoothstep(.012,-.012,d),smoothstep(.004,-.004,rock)); vec3 rim=vec3(2.2,.9,.4)*smoothstep(.035,.0,abs(d))*step(d,.0)*.35;
    c=mix(c,vec3(.014,.011,.022)+rim+vec3(.5,.2,.1)*smoothstep(.02,.0,-rock)*step(rock,0.)*.10,m); c+=vec3(2.,1.15,.42)*(exp(-gl*gl*190.)*2.0+exp(-gl*gl*7.)*.22);
    gl_FragColor=vec4(max(c,0.),1.); }`;

let cache: {gl: T.WebGLRenderer; tex: T.Texture; px: Float32Array} | null = null;
// tex: linear light, may exceed 1. at(u, v): colour at 0..1 across, 0..1 up.
export const picture = (gl: T.WebGLRenderer) => {
  if (cache?.gl !== gl) {
    const rt = new T.WebGLRenderTarget(PW, PH, {type: T.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, anisotropy: 8});
    const s = new T.Scene(), m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: FRAG, depthTest: false, toneMapped: false})); m.frustumCulled = false; s.add(m);
    const old = gl.getRenderTarget(); gl.setRenderTarget(rt); gl.render(s, new T.OrthographicCamera(-1, 1, 1, -1, 0, 1));
    const h = new Uint16Array(PW * PH * 4); gl.readRenderTargetPixels(rt, 0, 0, PW, PH, h); gl.setRenderTarget(old);
    cache = {gl, tex: rt.texture, px: Float32Array.from(h, (v) => T.DataUtils.fromHalfFloat(v))};
  }
  const {tex, px} = cache!;
  const at = (u: number, v: number, c = new T.Color()) => { const i = (Math.min(PH - 1, Math.max(0, Math.floor(v * PH))) * PW + Math.min(PW - 1, Math.max(0, Math.floor(u * PW)))) * 4; return c.setRGB(px[i], px[i + 1], px[i + 2]); };
  return {tex, at};
};
