// World-space floor and mullion lines also divide the single-sheet curtain walls.
vec3 w=campusPosition;
vec3 wn=abs(inverseTransformDirection(normal,viewMatrix));
float across=wn.z>wn.x?w.x:w.z;
vec2 pane=vec2(across*.67,(w.y+.14)/3.15);
vec2 floorId=floor(pane/vec2(2.5,1.));
vec3 cell=vec3(floorId,floor((wn.z>wn.x?w.z:w.x)/8.));
vec3 seed=fract(cell*vec3(.1031,.11369,.13787)+.137);
seed+=dot(seed,seed.yzx+19.19);
float room=fract((seed.x+seed.y)*seed.z);
float dorm=step(w.x,-128.0);
float corridor=step(.86,fract(sin(dot(cell.yz,vec2(7.3,41.2)))*274.));
float chance=room+.16*dorm+.34*corridor+.23*nightIntensity;
float occupancy=smoothstep(.72,.88,chance);
vec2 uv=fract(pane);
float bars=smoothstep(.008,.038,min(uv.x,1.-uv.x))*smoothstep(.035,.125,min(uv.y,1.-uv.y));
float frame=mix(bars,.75,smoothstep(.16,.58,fwidth(pane.x)));
float foyer=(1.-smoothstep(8.,17.,abs(w.x)))*(1.-smoothstep(4.,9.,w.y))*(1.-smoothstep(9.,16.,abs(w.z+30.)));
float lit=max(foyer*.58,occupancy*(.27+.48*room*room))*frame*(.58+.42*uv.y);
vec3 tint=mix(vec3(1.,.44,.12),vec3(1.,.88,.64),fract(room*7.71));
totalEmissiveRadiance=tint*lit*nightIntensity*1.23;
if(glaze){
float cosine=abs(dot(normal,normalize(vViewPosition)));
vec3 bounce=reflect(-inverseTransformDirection(normalize(vViewPosition),viewMatrix),inverseTransformDirection(normal,viewMatrix));
float skyBand=smoothstep(-.16,.24,bounce.y);
totalEmissiveRadiance+=hue*(.06+.24*skyBand)*(.54+pow(1.-cosine,5.))*(.6+.4*frame);
}
totalEmissiveRadiance+=vec3(.031,.072,.105)*(.55+.55*frame)*(1.-.82*min(1.,nightIntensity));
