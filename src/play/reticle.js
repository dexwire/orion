// The circle on the foe that the hero is locked on to, from the Dungeon game.
import * as THREE from 'three';

const NOISE = `float h(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float n(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
  float fbm(vec3 p){ return .55*n(p)+.28*n(p*2.1+3.)+.17*n(p*4.3+9.); }`;

const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const HOLD = 0.55;      // seconds the look of an attack stays after it goes off

/**
 * The circle on the enemy he is aiming at. At rest it is a turning ward of silver and gold with four talons; it takes on the look of the attack in hand:
 * a ring of flame, a ring of lightning, half of each, or a purple void with lightning round its rim.
 */
export class Reticle {
  constructor(scene, noise = NOISE) {
    this.now = { fire: 0, bolt: 0, both: 0, power: 0 }; this.mark = null; this.pop = 0;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,      // so the void can darken as well as glow
      uniforms: { t: { value: 0 }, fire: { value: 0 }, bolt: { value: 0 }, both: { value: 0 }, power: { value: 0 }, pop: { value: 0 }, lock: { value: 0 } },
      vertexShader: 'varying vec2 u; void main(){ u=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 u; uniform float t,fire,bolt,both,power,pop,lock; ${noise}
        const float R=.68;
        float line(float d,float w,float px){ w=max(w,px); return smoothstep(w+px,w-px*.5,abs(d)); }
        // a jagged ring, struck anew many times a second
        float arc(float r,float a,float seed,float rough,float px,float w){ float k=floor(t*15.+seed*3.); vec2 c=vec2(cos(a),sin(a)); float j=(n(vec3(c*4.+seed,k))-.5)*.55+(n(vec3(c*13.+seed,k*1.7))-.5)*.3+(n(vec3(c*34.,k+seed))-.5)*.12;
          float d=abs(r-R-j*rough), gap=smoothstep(.22,.42,n(vec3(c*2.3+seed*5.,k*.5))); return (line(d,w,px)+.014/(d+.03)*smoothstep(.2,.0,d)*.55)*gap; }
        vec2 turn(vec2 p,float a){ float c=cos(a),s=sin(a); return vec2(p.x*c-p.y*s,p.x*s+p.y*c); }
        void main(){
          float r=length(u), a=atan(u.y,u.x), px=fwidth(r)*.9; if(r>1.29||r<.1) discard;
          float any=clamp(fire+bolt+both,0.,1.), rest=1.-any, edge=smoothstep(1.28,1.05,r); vec3 c=vec3(0.); float dark=0.;
          if(rest>.01){
            float g=a+t*.35, w=.006+.012*pow(abs(sin(g*1.5)),3.), cut=smoothstep(.05,.12,abs(sin(g*1.5+.4)));
            float ring=line(r-R,w,px)*cut, runes=line(r-.585,.013,px)*step(.55,fract((a-t*.5)*24./6.2832))*step(.3,fract((a-t*.5)*4./6.2832));
            vec2 q=turn(u,-t*.35+.26); float s=1.5708, b=atan(q.y,q.x); b=mod(b+s*.5,s)-s*.5; float along=(r-(.42-.04*lock))/.46;      // talons, curving in from outside the ring
            float bend=b*r-.17*(1.-along)*(1.-along)+.03, wide=.085*along*sqrt(max(0.,1.-along))*1.7; float claw=step(0.,along)*step(along,1.)*smoothstep(wide+px,wide-px,abs(bend));
            vec3 gold=vec3(1.05,.58,.13), silver=vec3(.42,.55,.95), violet=vec3(.62,.26,1.15); float sh=.5+.5*sin(a*2.-t*1.6);
            c+=rest*(mix(gold,silver,sh)*ring*.85+violet*runes*.8+mix(gold,vec3(1.15,.9,.5),1.-along)*claw+gold*.05*smoothstep(.13,0.,abs(r-R))); dark+=rest*.45*max(claw,smoothstep(.07,.0,abs(r-R))*.5);
          }
          float two=min(fire,bolt), wob=(n(vec3(u*3.,t*3.))-.5)*.16, left=mix(1.,smoothstep(.05,-.05,u.x+wob),two), right=mix(1.,smoothstep(-.05,.05,u.x+wob),two);
          if(fire*left>.01){
            float lick=fbm(vec3(cos(a)*2.6,sin(a)*2.6-t*2.4,r*2.2-t*2.6)), tall=.20+.20*power+.20*max(0.,u.y/max(r,.01)), out_=(r-R+.03)/tall;
            float body=smoothstep(1.,.0,out_+(.55-lick)*2.3)*smoothstep(-.35,.05,out_), core=line(r-R-(lick-.5)*.05,.016+.012*power,px);
            float ember=step(.93,n(vec3(a*9.,r*16.-t*7.,3.)))*smoothstep(.5,.1,r-R)*step(R,r);
            c+=fire*left*(mix(vec3(.85,.07,.005),vec3(1.35,.42,.05),clamp(body*1.2-out_*.6,0.,1.))*body*(.85+.35*power)+vec3(1.1,.62,.16)*core+vec3(1.6,.6,.1)*ember); dark+=fire*left*.5*body;
          }
          if(bolt*right>.01){
            float e=arc(r,a,1.,.34+.3*power,px,.012)+.7*arc(r,a,7.,.62+.45*power,px,.007)+.45*arc(r,a,13.,.2,px,.006);
            float k=floor(t*11.), spoke=0.; for(int i=0;i<4;i++){ float f=float(i), at=6.2832*fract(sin((k+f*7.)*12.9)*437.5), d=abs(sin((a-at)*.5))*2.*r+.05*(n(vec3(r*16.,k,f))-.5)*2.; spoke+=line(d,.007,px)*smoothstep(R-.06,R,r)*smoothstep(R+.16+.26*power,R+.05,r)*step(0.,cos(a-at)); }
            c+=bolt*right*(vec3(.14,.50,1.45)*e*(.85+.35*power)+vec3(.45,.8,1.2)*line(r-R,.005,px)*.5+vec3(.3,.75,1.5)*spoke); dark+=bolt*right*.3*smoothstep(.12,.0,abs(r-R));
          }
          if(both>.01){
            float sw=a+2.4/(r+.25)-t*1.9, f=fbm(vec3(cos(sw)*2.2,sin(sw)*2.2,r*3.2+t*.9)), hole=smoothstep(.22,.62,r)*smoothstep(1.02,.70,r);
            float veil=hole*smoothstep(.28,.66,f+.10*sin(sw*3.)); dark+=both*clamp(veil*1.1+.55*smoothstep(.2,.0,abs(r-R)),0.,.92);
            float wisp=pow(smoothstep(.0,1.,1.-abs(f-.5)*7.),2.)*smoothstep(.2,.6,r)*smoothstep(1.2,.75,r), e=arc(r,a,3.,.40,px,.013)+.8*arc(r,a,9.,.85,px,.007)+.5*arc(r*1.16,a,17.,.35,px,.006);
            c+=both*(vec3(.42,.05,.95)*wisp*.8+vec3(.70,.16,1.5)*e+vec3(.9,.45,1.4)*line(r-R,.006,px)*.6);
          }
          float ripple=line(r-R-.55*(1.-pop),.02,px)*pop; c+=ripple*mix(vec3(1.2,1.,.6),fire*vec3(2.,.8,.2)+bolt*vec3(.4,1.,2.)+both*vec3(1.2,.4,2.1),any);
          gl_FragColor=vec4(c*edge*1.3,clamp(dark,0.,1.)*edge); }`,
    }));
    this.mesh.renderOrder = 9; this.mesh.visible = false; scene.add(this.mesh);
  }

  /** Call each frame an attack is being wound up or let go. kind: fire, bolt, twin (half and half) or both (purple); power 0..1. */
  show(kind, power) { this.mark = { kind, power, left: HOLD }; }

  /** target: { pos, size }, size being how far the ring is from its middle, in metres. */
  update(dt, t, target, focused, camera) {
    const m = this.mark, w = this.now, u = this.mesh.material.uniforms, on = (k) => (m && (m.kind === k || (m.kind === 'twin' && k !== 'both')) ? 1 : 0);
    for (const k of ['fire', 'bolt', 'both']) u[k].value = w[k] = damp(w[k], on(k), 13, dt);
    w.power = damp(w.power, m?.power ?? 0, 10, dt); u.power.value = w.power; if (m && (m.left -= dt) <= 0) this.mark = null;
    if (target && (target !== this.last || (m?.kind === 'both' && this.kind !== 'both'))) this.pop = 1; this.last = target; this.kind = m?.kind;      // a ripple on a new target, and as it turns purple
    this.pop = Math.max(0, this.pop - dt * 3.2); u.pop.value = this.pop; u.lock.value = damp(u.lock.value, focused ? 1 : 0, 8, dt); u.t.value = t % 600;
    this.mesh.visible = !!target; if (!target) return;
    this.mesh.position.copy(target.pos); this.mesh.scale.setScalar((target.size / 0.68) * (focused ? 1.08 : 1) * (1 - 0.10 * w.power + 0.25 * this.pop * this.pop)); this.mesh.quaternion.copy(camera.quaternion);
  }
}
