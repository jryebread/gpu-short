// The film's renderer: one three.js scene per act, posed as a pure function of a float frame.
// Averages sub-frame samples in linear light (motion blur + supersampling, after the cstack motion
// kit's Shutter), then screen-space ambient occlusion, depth of field, bloom, and one tone map.
import * as T from 'three';

export type Look = {
  samples?: number; // sub-frame samples (1 = none). Default 2
  shutter?: number; // fraction of the frame the shutter is open. Default 0.35
  exposure?: number; // default 1
  bloom?: number; // default 0.55
  bloomAt?: number; // linear-light threshold, default 1.1
  dof?: {focus: number; px: number; range?: number} | null; // focus distance (world), max blur radius in output px, how fast blur grows (default 1)
  ao?: {radius: number; strength?: number} | null; // radius in world units
  vignette?: number; // default 0.32
  fade?: number; // 0..1 to black
  flash?: number; // 0..1 to white-violet
};
export type Act = {scene: T.Scene; update: (fr: number) => void; look: (fr: number) => Look; dispose?: () => void};
export type Ctx = {gl: T.WebGLRenderer; camera: T.PerspectiveCamera; env: T.Texture};
export type BuildAct = (ctx: Ctx) => Act;

const VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const halton = (i: number, b: number) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const mat = (fragmentShader: string, uniforms: Record<string, T.IUniform>, extra: Partial<T.ShaderMaterialParameters> = {}) =>
  new T.ShaderMaterial({vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra});
const u = (value: unknown = null) => ({value});

export class FilmRenderer {
  private quad: T.Mesh;
  private qs = new T.Scene();
  private qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private sample; private accum; private aoA; private aoB; private dofA; private dofB; private mips: T.WebGLRenderTarget[] = [];
  private mAdd; private mAo; private mAoBlur; private mCoc; private mGather; private mDown; private mUp; private mOut;
  constructor(private gl: T.WebGLRenderer, private W: number, private H: number) {
    const rt = (w: number, h: number, o: T.RenderTargetOptions = {}) => new T.WebGLRenderTarget(w, h, {type: T.HalfFloatType, depthBuffer: false, ...o});
    this.sample = rt(W, H, {depthBuffer: true, samples: 4, depthTexture: new T.DepthTexture(W, H, T.UnsignedIntType)});
    this.accum = rt(W, H);
    const hw = W >> 1, hh = H >> 1;
    this.aoA = rt(hw, hh, {type: T.UnsignedByteType}); this.aoB = rt(hw, hh, {type: T.UnsignedByteType});
    this.dofA = rt(hw, hh); this.dofB = rt(hw, hh);
    for (let i = 0, w = hw, h = hh; i < 7; i++) { this.mips.push(rt(w, h)); w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); }
    this.mAdd = mat(`uniform sampler2D t; uniform float k; varying vec2 vUv;
      void main(){ vec3 c=texture2D(t,vUv).rgb; if(any(isnan(c))||any(isinf(c))) c=vec3(0.); gl_FragColor=vec4(clamp(c,0.,300.)*k,k); }`,
      {t: u(), k: u(1)}, {blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor});
    const LIN = `uniform float near, far; float lin(float d){ return near*far/(far-d*(far-near)); }`;
    this.mAo = mat(`uniform sampler2D d; uniform vec2 px; uniform vec2 tanf; uniform float R; ${LIN} varying vec2 vUv;
      vec3 P(vec2 uv){ float z=lin(texture2D(d,uv).r); return vec3((uv*2.-1.)*tanf*z,-z); }
      float h(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
      void main(){ vec3 p=P(vUv); if(-p.z>far*.98){gl_FragColor=vec4(1.);return;}
        vec3 r=P(vUv+vec2(px.x,0.))-p,l=p-P(vUv-vec2(px.x,0.)),t=P(vUv+vec2(0.,px.y))-p,b=p-P(vUv-vec2(0.,px.y));
        vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
        float a=h(gl_FragCoord.xy)*6.2832, o=0.; vec2 s=R/(-p.z*tanf)*.5; s=min(s,vec2(.18));
        for(int i=0;i<12;i++){ float f=(float(i)+.5)/12., an=a+float(i)*2.39996; vec3 q=P(vUv+vec2(cos(an),sin(an))*s*sqrt(f))-p;
          float len=length(q); o+=max(0.,dot(n,q)/max(len,1e-6)-.12)*smoothstep(1.,.0,len/(R*1.6)); }
        gl_FragColor=vec4(vec3(clamp(1.-o/12.*2.6,0.,1.)),1.); }`,
      {d: u(this.sample.depthTexture), px: u(new T.Vector2(1 / hw, 1 / hh)), tanf: u(new T.Vector2()), R: u(1), near: u(0.1), far: u(100)});
    this.mAoBlur = mat(`uniform sampler2D t,d; uniform vec2 px; ${LIN} varying vec2 vUv; void main(){ float z=lin(texture2D(d,vUv).r),s=0.,w=0.;
      for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++){ vec2 q=vUv+vec2(x,y)*px; float k=exp(-abs(lin(texture2D(d,q).r)-z)/z*60.); s+=texture2D(t,q).r*k; w+=k; } gl_FragColor=vec4(vec3(s/w),1.); }`,
      {t: u(this.aoA.texture), d: u(this.sample.depthTexture), px: u(new T.Vector2(1 / hw, 1 / hh)), near: u(0.1), far: u(100)});
    this.mCoc = mat(`uniform sampler2D t,d,ao; uniform float focus,px,range,aoK; ${LIN} varying vec2 vUv;
      void main(){ float z=lin(texture2D(d,vUv).r); float c=clamp((z-focus)/z*range,-1.,1.);
        gl_FragColor=vec4(min(texture2D(t,vUv).rgb*mix(1.,texture2D(ao,vUv).r,aoK),vec3(40.)),c*px); }`,
      {t: u(this.accum.texture), d: u(this.sample.depthTexture), ao: u(this.aoB.texture), aoK: u(0), focus: u(1), px: u(0), range: u(1), near: u(0.1), far: u(100)});
    this.mGather = mat(`uniform sampler2D t; uniform vec2 px; uniform float maxr; varying vec2 vUv;
      float h(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
      void main(){ vec4 c=texture2D(t,vUv); float cc=abs(c.a); vec3 s=c.rgb; float w=1., near_=0.; float a0=h(gl_FragCoord.xy)*6.2832;
        for(int i=1;i<=40;i++){ float r=sqrt(float(i)/40.)*maxr, an=a0+float(i)*2.39996; vec4 q=texture2D(t,vUv+vec2(cos(an),sin(an))*r*px);
          float qc=q.a>c.a+.5?min(abs(q.a),max(cc,.0)*2.):abs(q.a); // things behind do not bleed over what is in focus
          float k=smoothstep(r-1.5,r+.5,qc); s+=q.rgb*k; w+=k; if(q.a<-.5) near_+=k; }
        gl_FragColor=vec4(s/w,max(clamp(cc/1.5-.4,0.,1.),clamp(near_/40.*3.,0.,1.))); }`,
      {t: u(this.dofA.texture), px: u(new T.Vector2(1 / hw, 1 / hh)), maxr: u(8)});
    this.mDown = mat(`uniform sampler2D t; uniform vec2 px; uniform float th; varying vec2 vUv; void main(){ vec3 c=texture2D(t,vUv).rgb*4.;
      c+=texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+px*vec2(1.,-1.)).rgb+texture2D(t,vUv+px*vec2(-1.,1.)).rgb; c/=8.;
      if(th>0.){ float m=max(c.r,max(c.g,c.b)); c*=max(0.,m-th)/max(m,1e-4); c=min(c,vec3(30.)); } gl_FragColor=vec4(c,1.); }`,
      {t: u(), px: u(new T.Vector2()), th: u(0)});
    this.mUp = mat(`uniform sampler2D t; uniform vec2 px; varying vec2 vUv; void main(){ vec3 c=vec3(0.);
      for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++) c+=texture2D(t,vUv+vec2(x,y)*px).rgb*float((2-abs(x))*(2-abs(y))); gl_FragColor=vec4(c/16.*.85,1.); }`,
      {t: u(), px: u(new T.Vector2())}, {blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor});
    this.mOut = mat(`uniform sampler2D t,b,dof,ao; uniform float bloom,vig,fade,flash,seed,dofOn,aoK; varying vec2 vUv;
      float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      void main(){ vec2 d=vUv-.5; vec2 ca=d*dot(d,d)*.0035;
        vec3 c=vec3(texture2D(t,vUv+ca).r,texture2D(t,vUv).g,texture2D(t,vUv-ca).b);
        c*=mix(1.,texture2D(ao,vUv).r,aoK);
        if(dofOn>.5){ vec4 q=texture2D(dof,vUv); c=mix(c,q.rgb,q.a); }
        c+=texture2D(b,vUv).rgb*bloom; c*=1.-vig*smoothstep(.18,.62,dot(d*vec2(.95,.8),d*vec2(.95,.8))*2.); c=mix(c,vec3(5.,4.2,9.),flash);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        vec3 g=gl_FragColor.rgb; g=mix(g,g*g*(3.-2.*g),.28); float l=dot(g,vec3(.3,.59,.11)); g=mix(vec3(l),g,1.12);
        g+=(h(gl_FragCoord.xy+seed*vec2(17.3,9.1))-.5)*.022; gl_FragColor.rgb=g*(1.-fade); }`,
      {t: u(this.accum.texture), b: u(this.mips[0].texture), dof: u(this.dofB.texture), ao: u(this.aoB.texture), bloom: u(0.5), vig: u(0.3), fade: u(0), flash: u(0), seed: u(0), dofOn: u(0), aoK: u(0)}, {toneMapped: true});
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), this.mAdd); this.quad.frustumCulled = false; this.qs.add(this.quad);
  }
  private pass(m: T.ShaderMaterial, target: T.WebGLRenderTarget | null) {
    const a = this.gl.autoClear; this.quad.material = m; this.gl.setRenderTarget(target); this.gl.autoClear = false; this.gl.render(this.qs, this.qc); this.gl.autoClear = a;
  }
  render(fr: number, act: Act, camera: T.PerspectiveCamera, quality = 1) {
    const {gl, W, H} = this, L = act.look(fr), n = Math.max(1, Math.round((L.samples ?? 2) * quality)), sh = L.shutter ?? 0.35;
    gl.shadowMap.autoUpdate = false;
    gl.setRenderTarget(this.accum); gl.setClearColor(0, 0); gl.clear();
    for (let i = 0; i < n; i++) {
      // the first sample sits at the frame centre so depth (focus, occlusion) belongs to the frame
      const k = n === 1 ? 0 : ((i + 0.5) / n - 0.5); act.update(fr + sh * k);
      if (i === 0) gl.shadowMap.needsUpdate = true;
      if (n > 1) camera.setViewOffset(W, H, halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5, W, H); else camera.clearViewOffset();
      gl.setClearColor(0, 1); gl.setRenderTarget(this.sample); gl.clear(); gl.render(act.scene, camera);
      this.mAdd.uniforms.t.value = this.sample.texture; this.mAdd.uniforms.k.value = 1 / n; this.pass(this.mAdd, this.accum);
    }
    camera.clearViewOffset();
    for (const m of [this.mAo, this.mAoBlur, this.mCoc]) { m.uniforms.near.value = camera.near; m.uniforms.far.value = camera.far; }
    const aoK = L.ao ? L.ao.strength ?? 0.85 : 0;
    if (L.ao) {
      const ty = Math.tan((camera.fov * Math.PI) / 360); this.mAo.uniforms.tanf.value.set(ty * camera.aspect, ty); this.mAo.uniforms.R.value = L.ao.radius;
      this.pass(this.mAo, this.aoA); this.pass(this.mAoBlur, this.aoB);
    }
    this.mCoc.uniforms.aoK.value = aoK; this.mOut.uniforms.aoK.value = aoK;
    const dof = L.dof && L.dof.px > 0.5 ? L.dof : null;
    if (dof) {
      this.mCoc.uniforms.focus.value = dof.focus; this.mCoc.uniforms.px.value = dof.px / 2; this.mCoc.uniforms.range.value = dof.range ?? 1;
      this.mGather.uniforms.maxr.value = dof.px / 2; this.pass(this.mCoc, this.dofA); this.pass(this.mGather, this.dofB);
    }
    this.mOut.uniforms.dofOn.value = dof ? 1 : 0;
    let src: T.Texture = this.accum.texture, sw = W, shh = H;
    this.mips.forEach((m, i) => { this.mDown.uniforms.t.value = src; this.mDown.uniforms.px.value.set(1 / sw, 1 / shh); this.mDown.uniforms.th.value = i ? 0 : L.bloomAt ?? 1.1; this.pass(this.mDown, m); src = m.texture; sw = m.width; shh = m.height; });
    for (let i = this.mips.length - 1; i > 0; i--) { const m = this.mips[i]; this.mUp.uniforms.t.value = m.texture; this.mUp.uniforms.px.value.set(1 / m.width, 1 / m.height); this.pass(this.mUp, this.mips[i - 1]); }
    const o = this.mOut.uniforms; o.bloom.value = (L.bloom ?? 0.55) * 0.35; o.vig.value = L.vignette ?? 0.32; o.fade.value = L.fade ?? 0; o.flash.value = L.flash ?? 0; o.seed.value = Math.round(fr) % 97;
    gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = L.exposure ?? 1;
    this.pass(this.mOut, null);
  }
}
