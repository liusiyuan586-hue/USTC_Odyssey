if(customLake){
vec3 dir=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
vec3 at=cameraPosition-dir*length(vViewPosition);
vec2 p=at.xz+flow*elapsed*.16;
float phase=elapsed*.72;
float warp=sin(p.x*.94+phase)+sin(p.y*1.7-phase);
p+=vec2(warp*.26,sin(p.x*2.7+warp)*.25);
vec2 smallWave=vec2(sin(dot(p,vec2(7.8,-2.3))-phase*1.3),sin(dot(p,vec2(4.,13.))+phase*.7));
vec2 slope=vec2(sin(dot(p,vec2(2.6,3.2))+phase),sin(dot(p,vec2(1.4,-5.2))+phase*.85))+.43*smallWave;
vec3 n=normalize(vec3(.024*ripples*slope.x,1.,.026*ripples*slope.y));
vec3 refl=reflect(-dir,n);
float f=clamp(fresnel*(.02+.98*pow(1.-clamp(abs(dot(dir,n)),0.,1.),5.)),0.,1.);
vec3 env=mix(edgeTint,skyTint,smoothstep(.01,.52,refl.y))*.68;
if(mirrored){
 vec4 proj=mirrorVP*vec4(at,1.);
 vec2 tc=.5+.5*proj.xy/max(.0001,proj.w)+n.xz*vec2(.18,.37);
 vec2 border=min(tc,1.-tc);
 env=mix(env,texture2D(mirrorMap,tc).rgb*.85,smoothstep(.0,.052,min(border.x,border.y)));
}
float glint=pow(max(0.,dot(refl,beam)),310.);
float shore=(1.-texture2D(shoreMap,(at.xz*2.+vec2(250.,350.))/672.).r)*(1.-smoothstep(4.,34.,length(vViewPosition)));
vec3 body=outgoingLight*vec3(.58,.74,.66)+shore*edgeTint*vec3(.09,.16,.1);
outgoingLight=mix(body,env*(.91+.044*slope.y),.19+.68*f);
outgoingLight+=beamTint*beamPower*(glint*.78+.11*pow(max(0.,dot(refl,beam)),24.));
}
