varying vec3 ray;
uniform vec3 zenith, horizon, mist, sun, moon, cloud, eye;
uniform float seconds, cloudTime, coverage, halo, night, starScale, galaxyScale;
uniform sampler2D noiseMap;
float noise2(vec2 p){
 vec2 i=floor(p),f=fract(p);
 return texture2D(noiseMap,(i+f*f*(3.-2.*f)+.5)/256.).r;
}
float fbm(vec2 p){
 float s=0.,a=.52;
 for(int i=0;i<5;i++){
  s+=a*noise2(p);
  p=mat2(1.63,1.27,-1.27,1.63)*p+vec2(3.7,7.1);
  a*=.49;
 }
 return s;
}
vec3 hash3(vec3 p){
 p=fract(p*vec3(.1031,.1030,.0973));
 p+=dot(p,p.yxz+33.33);
 return fract((p.xxy+p.yxx)*p.zyx);
}
// A direction-space lattice avoids a longitude seam and pole stretching.
vec3 stars(vec3 d,float grid,float radius,float density){
 vec3 p=d*grid;
 vec3 h=hash3(floor(p));
 float r=length(fract(p)-.2-.6*h);
 float seed=fract(dot(h,vec3(13.71,97.52,41.77)));
 float l=exp(-r*r/(radius*radius));
 float pulse=1.+.18*sin(seconds*1.4+seed*130.)*step(.75,h.x);
 return mix(vec3(.52,.74,1.),vec3(1.,.85,.56),h.y*h.y)*l*step(1.-density,seed)*pulse;
}
vec3 milkyWay(vec3 d){
 vec3 axis=normalize(vec3(.35,.52,.78));
 vec2 uv=vec2(dot(d,normalize(cross(axis,vec3(0,1,0)))),d.y);
 float dust=fbm(uv*10.+5.);
 float x=dot(d,axis)+.15*(dust-.5);
 float streak=exp(-x*x*42.);
 float lane=fbm(uv*44.);
 vec3 gas=mix(vec3(.10,.20,.49),vec3(.49,.28,.52),dust);
 return streak*(gas*(.10+1.2*dust*dust)*lane*galaxyScale+
    stars(d,140.,.096,.72)*.48*starScale*galaxyScale);
}
void main(){
 vec3 d=normalize(ray);
 float y=max(0.,d.y);
 float mu=max(0.,dot(d,sun));
 float golden=1.-smoothstep(.14,.59,abs(sun.y));
 float daylight=smoothstep(-.15,.04,sun.y);
 float depth=1.-exp(-y*3.1);
 vec3 col=mix(horizon,zenith,pow(depth,.82));
 col+=vec3(.98,.35,.085)*golden*daylight*pow(mu,6.)*.73;
 col+=vec3(.11,.17,.24)*daylight*(1.-golden)*pow(mu,5.);
 if(night>.001){
  vec3 field=stars(d,58.,.064,.43)*1.4+stars(d,21.,.039,.42)*3.;
  col+=night*smoothstep(.025,.31,y)*(field*starScale+milkyWay(d));
 }
 float sunDist=length(d-sun),moonDist=length(d-moon);
 vec3 sunColor=mix(vec3(1.,.93,.73),vec3(1.,.58,.23),golden);
 col+=sunColor*daylight*(halo*(.98*exp(-sunDist*11.)+1.7*exp(-sunDist*45.))+
       6.*(1.-smoothstep(.019,.021,sunDist)));
 col+=vec3(.68,.85,1.)*night*(halo*(.27*exp(-moonDist*10.)+.45*exp(-moonDist*38.))+
      (1.-smoothstep(.022,.024,moonDist))*(2.+noise2(d.xy*180.)));
 if(y>.006&&coverage>.001){
  vec2 uv=d.xz/(y+.115);
  vec2 wind=vec2(.016,.005)*cloudTime;
  vec2 p=uv*1.62+eye.xz*.0012+wind+vec2(42.2,15.2);
  float high=fbm(uv*vec2(2.5,5.)-wind*.37+vec2(2.,18.));
  float veil=smoothstep(.54,.8,high)*.43;
  float n=fbm(p)+.065*(noise2(p*34.)-.5);
  float cutoff=.81-.53*coverage+.075*night;
  float mass=smoothstep(cutoff-.044,cutoff+.128,n);
  float border=exp(-abs(n-cutoff-.032)*18.);
  vec2 incoming=mix(sun.xz,moon.xz,night);
  float shade=fbm(p+incoming*.21+vec2(0.,.07));
  float light=clamp(.58+(n-shade)*2.3-(n-.56)*1.3,.04,1.);
  vec3 base=mix(zenith*.52+horizon*.15,vec3(.29,.165,.34),golden*daylight);
  vec3 body=mix(base,cloud,light);
  float rim=border*(.24+pow(mu,4.)*1.4);
  body+=rim*mix(vec3(.8,.82,.84),vec3(1.,.44,.14),golden)*daylight;
  body+=rim*vec3(.08,.13,.24)*night;
  float fade=smoothstep(.015,.15,y);
  col=mix(col,cloud,veil*fade*min(1.,coverage*3.));
  col=mix(col,body,mass*fade*(.91-.42*night));
 }
 col=mix(mix(mist,zenith,.65*smoothstep(.18,1.,-d.y)),col,smoothstep(-.045,.063,d.y));
 gl_FragColor=vec4(col,1.);
}
