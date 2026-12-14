// Offline equidistant cylindrical HDR dome baker for AFTER THE RAIN.
// Build instructions and encoding are documented in references/sky.md.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <vector>
using namespace std;
struct v {
    float x,y,z;
    v operator*(float a) const {return {x*a,y*a,z*a};}
    v operator*(v a) const {return {x*a.x,y*a.y,z*a.z};}
    v operator+(v a) const {return {x+a.x,y+a.y,z+a.z};}
    v operator-(v a) const {return {x-a.x,y-a.y,z-a.z};}
    float dot(v a) const {return x*a.x+y*a.y+z*a.z;}
    float norm2() const {return dot(*this);}
};
template<class T> T mix(T a,T b,float t) {return a+(b-a)*t;}
float sat(float x){ return min(1.f,max(0.f,x)); }
float smooth(float x){return x*x*(3-2*x);}
float mask(float a,float b,float t){return smooth(sat((t-a)/(b-a)));}
unsigned rng(unsigned& m){m=m*1664525u+1013904223u; return m;}
float randf(unsigned& m){return (rng(m)>>8)/16777216.f;}
const int N=128;
float field[N*N*N];
inline int index(int i,int j,int k){return ((i&127)<<14)|((j&127)<<7)|(k&127);}
float noise(v p){
    int x=floorf(p.x),y=floorf(p.y),z=floorf(p.z);
    float a=smooth(p.x-x),b=smooth(p.y-y),c=smooth(p.z-z);
    auto s=[&](int i,int j){return mix(field[index(i,j,z)],field[index(i,j,z+1)],c);};
    return mix(mix(s(x,y),s(x,y+1),b),mix(s(x+1,y),s(x+1,y+1),b),a);
}
v octave(v p){return {1.63f*p.x-1.24f*p.z,2.05f*p.y,1.24f*p.x+1.63f*p.z};}
float fbm(v p,int n=6){
   float f=0,a=.56;
   for(int i=0;i<n;i++){f+=a*noise(p);p=octave(p);a*=.53f;}
   return f;
}
float density(v p,int oct=6){
    if(p.y<.84f||p.y>5.6f)return 0;
    float d=1.24f-p.y+noise(p*.49f)*1.25f-2.f*mask(9.f,3.f,p.x*p.x+p.z*p.z);
    d-=mask(9.f,5.f,sqrtf(p.x*p.x+p.z*p.z))*1.2f;
    auto puff=[&](v b,float r){v q=p-b;d=max(d,(r*r-q.norm2())*(.5f/r));};
    puff({1.95,2.30,-9.2},1.13);
    puff({2.4,3.1,-9.55},1.2);
    puff({1.2,3.75,-9.25},.85);
    puff({.76,2.72,-9.2},.65);
    puff({3.5,2.7,-9.75},.98);
    puff({-.2,2.8,-11.2},.58);
    puff({-3.75,2.15,-8.8},.88);
    puff({-2.75,2.5,-8.95},.72);
    puff({-2.05,2.1,-9.25},.6);
    puff({-6,2.4,-8.4},1.45);
    puff({12,2.3,-6.4},1.65);
    puff({-2,2.8,7.4},1.60);
    puff({-3.5,2.2,7.2},1.18);
    if(d<-.9f)return 0;
    d+=1.02f*fbm(p*1.86f,oct);
    d=min(d,p.y-1.1f+.22f*noise(p*1.6f));
    return sat(d*4.5f);
}
const v sun={-.043f,.122f,-.997f};
v base(v dir){
    float y=max(0.f,dir.y),off=(dir-sun).norm2();
    float a=expf(-off*1.45f);
    v dome=mix(v{.064,.151,.363},v{.024,.062,.195},mask(.19,.9,y));
    dome=mix(v{.335,.298,.445},dome,mask(.00,.46,y));
    dome=dome+v{1.60,.31,.025}*(a*expf(-y*7.2f));
    dome=dome+v{.78,.32,.035}*expf(-y*18);
    dome=dome+v{1.84,.58,.05}*(.035f/(.007f+off));
    float wisps=fbm(v{dir.x,dir.y*4,dir.z}*(5.5f/(y+.15f)))+.07;
    dome=mix(dome,v{1.45,.52,.39}*(.15f+.85f*a)+v{.18,.18,.26},mask(.12,.67,wisps)*.48f*mask(.94,.2,y));
    return dome;
}
v march(v dir,float r){
    v bg=base(dir);
    float y=dir.y;
    if(y<.022f)return bg;
    float near=.84f/y,far=min(36.f,5.6f/y);
    float trans=1;
    v rgb={0,0,0};
    float strength=expf(-.89f*(dir-sun).norm2());
    for(float t=near+r*.10f;t<far&&trans>.007;t+=.045f+.0007f*t){
        v p=dir*t;
        float rho=density(p);
        if(rho<.001f)continue;
        float ext=expf(-rho*(.045f+.0007f*t)*6.3f);
        float occ=0;
        for(float k=.05f;k<2.8f;k=k*1.65f+.036f)occ+=density(p+sun*k,4)*(.036f+.52f*k);
        float bounce=1-.5f*(density(p+v{0,.42f,0},3)+density(p+v{0,1.1f,0},3));
        v color=mix(v{.037,.037,.105},v{.164,.125,.228},bounce);
        color=color+v{1.0,.30,.058}*((3.5f*expf(-occ*4.5f)+.44f*expf(-occ*1.2f))*(.33f+.77f*strength));
        color=color+v{.018,.004,.004}*strength;
        color=mix(color,bg,min(.82f, .025f+.011f*max(0.f,t-8.f)));
        rgb=rgb+color*(trans*(1-ext));
        trans*=ext;
    }
    return rgb+bg*trans;
}
int main(int argc,char**argv){
    int w=atoi(argv[1]),h=w/4;
    bool preview=argc>2;
    int width=preview?w/4:w;
    unsigned m=841u;
    for(float& f:field)f=randf(m)*2-1;
    vector<unsigned char> img(width*h*3);
    #pragma omp parallel for schedule(dynamic)
    for(int j=0;j<h;j++){
        unsigned seed=5726443u+j;
        for(int i=0;i<width;i++){
            float az=((i+.5f)-width*.5f)*6.2831853f/w;
            float el=(h-.5f-j)*1.5707963f/h;
            v dir={cosf(el)*sinf(az),sinf(el),-cosf(el)*cosf(az)};
            v rgb=march(dir,randf(seed));
            auto encode=[&](float a){
                if(preview)a=powf(sat((a*(2.51f*a+.03f))/(a*(2.43f*a+.59f)+.14f)),1/2.2f);
                else a=log2f(1.f+8.f*a)/7.f;
                return (unsigned char)(sat(a)*255+.5f);
            };
            int o=3*(j*width+i);
            img[o]=encode(rgb.x);img[o+1]=encode(rgb.y);img[o+2]=encode(rgb.z);
        }
    }
    printf("P6\n%d %d\n255\n",width,h);
    fwrite(img.data(),1,img.size(),stdout);
}
