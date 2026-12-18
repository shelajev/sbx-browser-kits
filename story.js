'use strict';
const byId=id=>document.getElementById(id);
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const layers=[...document.querySelectorAll('[data-depth]')];
let scheduled=false;
function paint() {
  scheduled=false;
  for (const layer of layers) {
    const rect=layer.parentElement.getBoundingClientRect();
    const distance=Math.max(-1,Math.min(1,-rect.top/Math.max(rect.height,1)));
    const shift=reduce.matches ? 0 : distance * Number(layer.dataset.depth) * Math.min(innerWidth/1260,1.3);
    layer.style.setProperty('--shift',shift+'px');
  }
}
function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(paint);}}
addEventListener('scroll',schedule,{passive:true});
addEventListener('resize',schedule);
reduce.addEventListener('change',schedule);
paint();
// Older shared links used the homepage catalog before it became a separate page.
function routeCatalog() {
  if (location.hash === '#catalog' && !document.getElementById('catalog')) {
    location.replace('marketplace.html');
  }
}
addEventListener('hashchange', routeCatalog);
routeCatalog();
