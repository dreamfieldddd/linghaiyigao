const strideGLSL=`float satLH(float v){return clamp(v,0.,1.);}
attribute vec2 U0;
attribute vec2 U1;
attribute vec2 U2;
attribute vec2 U3;
attribute vec2 U4;
attribute vec2 U5;
attribute vec2 U6;
attribute vec2 U7;
vec3 strideOffset(float Seconds){
float speed=U3.x, stride=U3.y;
float scale=U6.x, seed=U6.y, side=sign(U5.x), joint=abs(U5.x);
float f=U4.x,z=U4.y,x=U5.y;
vec2 axis=U1, lateral=vec2(-axis.y,axis.x);
float span=U2.x+U2.y;
float leg=span+speed*.84;
float motionClock=Seconds*speed+U2.x;
float l=mod(motionClock,max(leg,1.));
float flip=mod(floor(motionClock/max(leg,1.)),2.);
float yaw=step(.01,speed)*(flip+smoothstep(span,leg+.001,l))*3.14159265;
float travel=mix(min(l,span)-U2.x,U2.y-min(l,span),flip);
float ramp=max(1.,speed*.23);float weight=step(.01,speed)*smoothstep(0.,ramp,l)*(1.-smoothstep(span-ramp,span,l));
float running=step(150.,speed);
float t=Seconds*(1.35+seed*.03)+seed;
float p=fract(motionClock/max(1.,stride)+seed);
float ph=p*6.2831853;

float lift=.25+weight*(-5.0+4.55*sin(ph)*sin(ph))+.18*sin(t*1.4);
float q=fract(p+step(side,0.)*.5);
float stance=.57-.19*running;
float swing=satLH((q-stance)/(1.-stance));
float reach=stride/scale*stance*.5;
float foot=weight*reach*(q<stance?1.-2.*q/stance:2.*smoothstep(0.,1.,swing)-1.);
float high=weight*(11.+running*18.)*pow(max(0.,sin(3.14159265*swing)),1.6);
vec2 pt=vec2(f,z);
if (joint==1. || joint==2. || joint==6.) {
 vec2 ankle=vec2(foot,9.+high);
 vec2 pelvis=vec2(0.,90.+lift);
 vec2 v=ankle-pelvis;
 vec2 knee=(ankle+pelvis)*.5+normalize(vec2(-v.y,v.x))*sqrt(max(4.,41.*41.-dot(v,v)*.25));
 vec2 pivot=joint==1.?pelvis:knee;
 vec2 dir=normalize(joint==1.?knee-pelvis:ankle-knee);
 vec2 offset=pt-vec2(0.,joint==1.?90.:46.);
 pt=pivot+vec2(-dir.y,dir.x)*offset.x-dir*offset.y*.976;
 if(joint==6.){
 float pitch=weight*(.12*sin(3.141593*swing)-.31*sin(swing*6.283185));
 pt=ankle+vec2(cos(pitch)*f-sin(pitch)*(z-9.),max(-9.-high, sin(pitch)*f+cos(pitch)*(z-9.)));
 }
} else {
 float lean=.025+running*.129*weight+.012*sin(t);
 float breathe=.42*sin(t*1.6);
 vec2 shoulder=vec2(lean*43.,133.+lift+breathe);
 if(joint==3.||joint==4.) {
  float a=weight*(-side*cos(ph)*(.32+.33*running))-.09-running*weight*.39+.045*sin(t+side);
  float fold=.28+running*1.13*weight+(1.-weight)*(.19+.76*step(0.,side*U7.x)*(.5+.5*sin(t*1.9)));
  vec2 elbow=shoulder+vec2(sin(a),-cos(a))*28.;
  float b=joint==3.?a:a+fold;
  vec2 d=pt-vec2(0.,joint==3.?133.:105.);
  pt=(joint==3.?shoulder:elbow)+vec2(cos(b),sin(b))*d.x+vec2(-sin(b),cos(b))*d.y;
 } else {
  if(joint==5. || joint==7.) {
   if(joint==7.)pt.y=mix(z,156.3,1.-smoothstep(.0,.026,abs(fract(Seconds*.255+seed)-.5)));
   float turn=.17*sin(t*.91)+.067*sin(t*2.12);
   float nod=.068*sin(t*1.78)+.026*cos(ph*2.)*weight;
   float tx=x*cos(turn)+f*sin(turn);
   pt.x=f*cos(turn)-x*sin(turn)+(z-145.)*nod;x=tx;
   pt.y-=f*nod;
  }
  pt+=vec2(lean*clamp(z-90.,0.,54.),lift+breathe*satLH((z-94.)*.03));
 }
}
float shoulderTwist=weight*(.081+.063*running)*sin(ph+.25)*smoothstep(85.,136.,z);
float rest=(1.-weight)*(.54*cos(.83*t)+.71*sin(.39*t));
if(joint==3. || joint==4.)shoulderTwist=weight*(.081+.063*running)*sin(ph+.25);
if(joint==5. || joint==7.)shoulderTwist*=.46;
float chest=x*cos(shoulderTwist)+pt.x*sin(shoulderTwist);
pt.x=pt.x*cos(shoulderTwist)-x*sin(shoulderTwist);
x=chest+(weight*1.31*sin(ph)+rest)*smoothstep(9.,84.,z);
vec2 local=scale*(pt.x*axis+x*lateral);
vec2 rotated=local*cos(yaw)+vec2(-local.y,local.x)*sin(yaw);
return vec3(rotated-U0+axis*travel,(pt.y-z)*scale);

}`;