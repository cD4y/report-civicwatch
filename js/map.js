'use strict';
// Peta ubin OpenStreetMap ringan tanpa pustaka luar. Butuh internet untuk ubin peta.
const HOME=[-5.4108,105.2637]
const clamp=(x,l,r)=>Math.min(r,Math.max(l,x))
function xy([lat,lon],z){
  const n=256*2**z
  return [(lon+180)/360*n,(1-Math.asinh(Math.tan(clamp(lat,-85,85)*Math.PI/180))/Math.PI)/2*n]
}
function geo([x,y],z){
  const n=256*2**z
  return [clamp(Math.atan(Math.sinh(Math.PI*(1-2*y/n)))*180/Math.PI,-85,85),clamp(x/n*360-180,-180,180)]
}
