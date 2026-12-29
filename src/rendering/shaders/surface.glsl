if(enhanced){
 vec3 w=cameraPosition-inverseTransformDirection(normalize(vViewPosition),viewMatrix)*length(vViewPosition);
 vec3 face=abs(normalize(cross(dFdx(w),dFdy(w))));
 vec2 st=face.y>.55?w.xz:vec2(face.x>.55?w.z:w.x,w.y);
 float nearDetail=1.-smoothstep(24.,94.,length(vViewPosition));
 float grit=texture2D(grain,st*.16).r-.5;
 #if SURFACE==1
 float patchiness=texture2D(grain,st*.00048).r+.55*texture2D(grain,st*.0023).b+.24*texture2D(grain,st*.012).g;
 diffuseColor.rgb=mix(vec3(.105,.205,.085),vec3(.41,.51,.168),smoothstep(.14,1.68,patchiness))*(.88+.4*grit);
 #elif SURFACE==2
 diffuseColor.rgb*=.89+.39*grit+.1*texture2D(grain,st*.002).g;
 #else
 #if SURFACE==3
 vec2 tile=st/vec2(1.2,.65);
 #elif SURFACE==4
 vec2 tile=st/vec2(.48,.16);
 tile.x+=.5*mod(floor(tile.y),2.);
 #else
 vec2 tile=st/vec2(1.5,.78);
 #endif
 vec2 edge=abs(fract(tile+.5)-.5),aa=max(fwidth(tile),vec2(.0001));
 vec2 line=1.-smoothstep(vec2(0.),aa+.014,edge);
 float mortar=max(line.x,line.y)*(1.-smoothstep(.045,.35,max(aa.x,aa.y)));
 float tone=texture2D(grain,(floor(tile)+.5)/256.).r;
 diffuseColor.rgb*=(.934+.115*tone+.13*grit-.31*mortar*nearDetail);
 #if SURFACE>=4
 diffuseColor.rgb*=mix(.65,1.,smoothstep(-.05,1.65,w.y));
 #endif
 #endif
}
