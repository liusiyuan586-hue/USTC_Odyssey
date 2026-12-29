varying vec2 coord;
uniform sampler2D source,depthMap,bloomMap;
uniform vec2 pixel,planes;
uniform float exposure,strength,saturation;
uniform bool aa,ao;
float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float z(vec2 p){
 float r=texture2D(depthMap,p).r;
 return planes.x*planes.y/mix(planes.y,planes.x,r);
}
void main(){
 vec3 c=texture2D(source,coord).rgb;
 if(aa){
  vec2 x=vec2(pixel.x,0.),y=vec2(0.,pixel.y);
  vec3 a=texture2D(source,coord-x).rgb,b=texture2D(source,coord+x).rgb;
  vec3 d=texture2D(source,coord-y).rgb,e=texture2D(source,coord+y).rgb;
  vec2 g=abs(vec2(luma(a-b),luma(d-e)));
  float contrast=max(g.x,g.y);
  vec3 along=g.x>g.y?d+e:a+b;
  c=mix(c,(a+b+d+e+along*2.)*.125,.56*smoothstep(.028,.24,contrast));
 }
 if(ao){
  float center=z(coord),occ=0.;
  for(int i=0;i<8;i++){
   float t=float(i)*.785398;
   float delta=center-z(coord+pixel*vec2(cos(t),sin(t))*clamp(96./center,2.,14.));
   occ+=smoothstep(.025,.24,delta)*(1.-smoothstep(.55,2.,delta));
  }
  c*=1.-occ*.045;
 }
 if(strength>0.)c+=texture2D(bloomMap,coord).rgb*strength;
 c=max(vec3(0.),mix(vec3(luma(c)),c,saturation)*exposure);
 // Hue-preserving shoulder with a gentle highlight desaturation.
 float peak=max(c.r,max(c.g,c.b));
 if(peak>.69){
  float shoulder=1.-.0961/(peak-.38);
  c=mix(c*(shoulder/peak),vec3(shoulder),1.-1./(1.+.12*(peak-shoulder)));
 }
 c+=vec3(.002,.003,.008)*(1.-smoothstep(0.,.17,luma(c)));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5)/255.;
}
