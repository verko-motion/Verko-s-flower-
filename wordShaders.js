export const vert = /* glsl */ `
attribute vec3 iPos0; attribute vec3 iPos1; attribute vec3 iTan0; attribute vec3 iTan1; attribute vec3 iNrm0; attribute vec3 iNrm1; attribute vec3 iHinge;
attribute vec4 iUV; attribute vec4 iShape; attribute vec4 iFrom; attribute vec4 iColor; attribute vec4 iMeta;
uniform float uTime, uGrow, uAssemble, uBudScale, uBloom, uLeaf, uLeafOpen, uSway; uniform vec3 uHeadBase;
varying vec2 vUv; varying vec4 vUV; varying vec3 vCol; varying vec3 vNeon; varying float vFly; varying float vElec;
vec3 bez(float t){ vec3 a=vec3(0.,0.,0.),b=vec3(.75,2.2,-.4),c=vec3(-.6,4.25,.4),d=vec3(.05,6.,.12); float u=1.-t; return u*u*u*a+3.*u*u*t*b+3.*u*t*t*c+t*t*t*d; }
float ez(float x){ x=clamp(x,0.,1.); return x*x*(3.-2.*x); }
void main(){
  float comp=iMeta.x, open=iMeta.y, sway=iMeta.z, aux=iMeta.w;
  bool head = comp>1.5; float x, uo=0.;
  if(comp<.5){ x=(uGrow-aux*.92)/.08; }
  else if(comp<1.5){ x=(uLeaf-aux*.6)/.4; uo=ez((uLeafOpen-open)/.6); }
  else { x=(uAssemble-aux*.8-iFrom.w*.04)/.15; uo=ez((uBloom-open)/.5); }
  float local=ez(x);
  vElec = x>0. ? exp(-max(x-1.,0.)*3.5) : 0.;
  if(x<=0.){ gl_Position=vec4(2.,2.,2.,1.); return; }
  // unfold about the hinge, preserving radial distance
  vec3 d0=iPos0-iHinge, d1=iPos1-iHinge;
  vec3 dir=normalize(mix(normalize(d0+vec3(1e-5)),normalize(d1+vec3(1e-5)),uo));
  vec3 tp=iHinge+dir*mix(length(d0),length(d1),uo);
  float sc=1.;
  if(head){ tp=bez(uGrow)+uBudScale*(tp-uHeadBase); sc=uBudScale; }
  vec3 T=normalize(mix(iTan0,iTan1,uo)), N=normalize(mix(iNrm0,iNrm1,uo)), Y=normalize(cross(N,T));
  // swirling flight in from the dark
  vec3 o=tp+iFrom.xyz; o.y=max(o.y,.2);
  vec3 c=(o+tp)*.5+vec3(-(o.z-tp.z),.6,(o.x-tp.x))*.35;
  vec3 pos=mix(mix(o,c,local),mix(c,tp,local),local);
  // billboard while flying, surface-hugging on arrival
  vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), U=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
  float s=smoothstep(.55,1.,local);
  vec3 Tt=normalize(mix(R,T,s)), Yt=normalize(mix(U,Y,s));
  float len=iShape.x*sc, hh=iShape.y*sc, xl=position.x*len, g=mix(.6,1.,local);
  vec3 wp=pos+Tt*xl*g+Yt*position.y*hh*g+N*(.5*(iShape.z/sc)*xl*xl)*s;
  float yy=max(tp.y,0.)/6.;
  wp.x+=sin(uTime*.9+tp.y*.7)*.12*uSway*sway*yy*yy; wp.z+=cos(uTime*.7+tp.y*.5)*.1*uSway*sway*yy*yy;
  if(wp.y<0.){ gl_Position=vec4(2.,2.,2.,1.); return; }
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
  vec3 V=normalize(cameraPosition-wp); float nl=abs(dot(N,normalize(vec3(.4,.8,.5)))), rim=pow(1.-abs(dot(N,V)),2.);
  vCol=iColor.rgb*(.55+.6*nl)+rim*vec3(1.,.85,.62)*.22;
  vNeon = comp<1.5 ? vec3(.18,1.,.42) : mix(vec3(1.,.1,.5),vec3(1.,.28,.78),iColor.a);
  vFly=1.-local; vUv=uv; vUV=iUV;
}`
const frag = (glow) => /* glsl */ `
uniform sampler2D uMap; uniform vec2 uAtlas;
varying vec2 vUv; varying vec4 vUV; varying vec3 vCol; varying vec3 vNeon; varying float vFly; varying float vElec;
void main(){
  vec2 uv=vUv; if(!gl_FrontFacing) uv.x=1.-uv.x;
  vec2 t=mix(vUV.xy,vUV.zw,uv);
  ${glow ? `
  float a=texture2D(uMap,t,2.5).a*max(vFly*.35,vElec*.5);
  if(a<.004) discard;
  gl_FragColor=vec4(mix(vCol,vNeon,.6)*1.2,a);` : `
  float a=texture2D(uMap,t).a;
  vec2 dx=dFdx(t*uAtlas), dy=dFdy(t*uAtlas);
  float lod=.5*log2(max(max(dot(dx,dx),dot(dy,dy)),1e-6));
  a=clamp(a*(1.+.35*clamp(lod,0.,4.)),0.,1.);
  a=smoothstep(.12,.62,a);
  if(a<.02) discard;
  vec3 col=mix(vCol,vNeon*1.45,vElec*.92)*(1.+vFly*.5);
  gl_FragColor=vec4(col,a);`}
}`
export const solidFrag = frag(false)
export const glowFrag = frag(true)
