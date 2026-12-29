varying vec2 coord;
uniform sampler2D source;
uniform vec2 axis;
uniform bool extract;
void main(){
 vec3 sum=vec3(0.);
 for(int i=-4;i<=4;i++){
  float x=float(i);
  vec3 c=texture2D(source,coord+axis*x*1.35).rgb;
  if(extract)c*=smoothstep(.86,1.56,max(c.r,max(c.b,c.g)));
  sum+=min(c,vec3(4.))*exp(-.125*x*x);
 }
 gl_FragColor=vec4(sum/4.898,1.);
}
