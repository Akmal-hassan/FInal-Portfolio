// The surface is a deformed sphere with rounded, independently moving peaks.
// Rasterize a small mesh locally so the sculpture also works without WebGL.
(()=>{
  const canvas=document.querySelector('.orb');
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const {sin,cos,sqrt,PI,max,min,exp}=Math;
  const size=canvas.width=canvas.height=360;
  const frame=ctx.createImageData(size,size);
  const pixels=new Uint32Array(frame.data.buffer);
  const depth=new Float32Array(size*size);
  const cols=116, rows=72, n=cols*(rows+1);
  const floats=()=>new Float32Array(n);
  const x=floats(),y=floats(),z=floats(),u=floats(),v=floats();
  const dx=floats(),dy=floats(),dz=floats(),base=floats(),phaseX=floats(),phaseY=floats();
  const peaks=32;
  for(let j=0;j<=rows;j++){
    const a=PI*(j/rows-.5);
    for(let k=0;k<cols;k++){
      const i=j*cols+k, b=k*2*PI/cols;
      dx[i]=cos(a)*cos(b); dy[i]=sin(a); dz[i]=cos(a)*sin(b);
      base[i]=.62;
      for(let m=0;m<peaks;m++){
        const h=2*(m+.5)/peaks-1, w=sqrt(1-h*h),angle=m*2.4+.08*sin(m*4);
        const distance=1-dy[i]*h-w*(dx[i]*cos(angle)+dz[i]*sin(angle));
        const bump=exp(-distance*(34+7*cos(m)))*(.32+.07*sin(m*7));
        base[i]+=bump;
        phaseX[i]+=bump*.33*cos(m*23);
        phaseY[i]+=bump*.33*sin(m*23);
      }
    }
  }
  // A reflection texture with soft studio lights, a cobalt body and a bright rim.
  const env=new Uint32Array(256*256);
  const channel=t=>min(255,max(0,t))|0;
  for(let i=0;i<env.length;i++){
    const a=((i&255)-127.5)/127.5, b=((i>>8)-127.5)/127.5;
    const c=sqrt(max(0,1-a*a-b*b)), light=max(0,-.36*a-.74*b+.54*c);
    const rim=(1-c)**3, shine=exp(-90*((a+.32)**2+(b+.48)**2))+
       .65*exp(-180*((a-.65)**2+.12*(b+.29)**2))+.3*exp(-100*((b-.64)**2+.12*(a+.15)**2));
    const glow=light**2+.4*rim;
    env[i]=0xff000000 | (channel(104+146*light+90*rim+110*shine)<<16) |
      (channel(19+100*glow+53*rim+160*shine)<<8) | channel(4+13*glow+34*rim+195*shine);
  }
  function triangle(a,b,c){
    const ax=x[a],ay=y[a],bx=x[b],by=y[b],cx=x[c],cy=y[c];
    const det=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);
    if(det>=-.001)return;
    const l=max(0,Math.ceil(min(ax,bx,cx))), r=min(size-1,max(ax,bx,cx));
    const t=max(0,Math.ceil(min(ay,by,cy))), end=min(size-1,max(ay,by,cy));
    const sx=(cy-ay)/det,sy=(ax-cx)/det,tx=(ay-by)/det,ty=(bx-ax)/det;
    for(let py=t;py<=end;py++){
      let s=(l-ax)*sx+(py-ay)*sy, q=(l-ax)*tx+(py-ay)*ty;
      for(let px=l,id=py*size+l;px<=r;px++,id++,s+=sx,q+=tx){
        const f=1-s-q;
        if(s<-.00001||q<-.00001||f<-.00001)continue;
        const d=z[a]*f+z[b]*s+z[c]*q;
        if(depth[id]>=d)continue;
        depth[id]=d;
        const U=(u[a]*f+u[b]*s+u[c]*q)|0,V=(v[a]*f+v[b]*s+v[c]*q)|0;
        pixels[id]=env[U+V*256];
      }
    }
  }
  let tilt=0, turn=0,targetTilt=0,targetTurn=0;
  function draw(t){
    depth.fill(-2);pixels.fill(0);
    tilt+=(targetTilt-tilt)*.075;turn+=(targetTurn-turn)*.075;
    const a=.41*t+turn,b=.29*t+tilt+.5,sa=sin(a),ca=cos(a),sb=sin(b),cb=cos(b);
    const p=sin(t*1.68),q=cos(t*1.68),scale=size*.427;
    for(let i=0;i<n;i++){
      const radius=base[i]+phaseX[i]*p+phaseY[i]*q;
      const side=dz[i]*ca-dx[i]*sa;
      x[i]=size/2+scale*radius*(dx[i]*ca+dz[i]*sa);
      y[i]=size/2+scale*radius*(dy[i]*cb-side*sb);
      z[i]=radius*(dy[i]*sb+side*cb);
    }
    for(let i=cols;i<n-cols;i++){
      const l=i%cols===0?i+cols-1:i-1,r=(i+1)%cols===0?i-cols+1:i+1;
      const X=x[r]-x[l],Y=y[r]-y[l],Z=scale*(z[r]-z[l]);
      const A=x[i+cols]-x[i-cols],B=y[i+cols]-y[i-cols],C=scale*(z[i+cols]-z[i-cols]);
      const nx=Y*C-Z*B,ny=Z*A-X*C,nz=X*B-Y*A;
      const unit=-127/sqrt(nx*nx+ny*ny+nz*nz);
      u[i]=127.5+nx*unit;v[i]=127.5+ny*unit;
    }
    for(let i=0;i<cols;i++){
      u[i]=u[cols+i];v[i]=v[cols+i];
      u[n-1-i]=u[n-cols-1-i];v[n-1-i]=v[n-cols-1-i];
    }
    for(let i=0;i<n-cols;i++){
      const j=(i+1)%cols===0?i-cols+1:i+1;
      triangle(i,j,i+cols);triangle(j,j+cols,i+cols);
    }
    ctx.putImageData(frame,0,0);
  }
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  let visible=false,request=0,last=0;
  function animate(now){
    if(now-last>=30){draw(now*.001);last=now}
    request=requestAnimationFrame(animate);
  }
  function update(){
    cancelAnimationFrame(request);
    if(visible&&!document.hidden&&!still.matches)request=requestAnimationFrame(animate);
  }
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()}).observe(canvas);
  document.addEventListener('visibilitychange',update);
  still.addEventListener('change',update);
  document.querySelector('.hero').addEventListener('pointermove',e=>{
    if(e.pointerType!=='touch'){
      targetTurn=(e.clientX/innerWidth-.5)*1.2;
      targetTilt=(e.clientY/innerHeight-.5)*.88;
    }
  });
  draw(0);
})();
