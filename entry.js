if(location.hash==='#model'){
  document.querySelector('main').remove()
  document.querySelector('nav').hidden=false
  document.getElementById('return').hidden=false
  import('./scene.js')
}else import('./tour.js')
window.addEventListener('hashchange',()=>location.reload())
