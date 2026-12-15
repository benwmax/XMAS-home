# Christmas on Briarbend

Open Briarbend.html in a WebGL 2 browser. It contains both tours, including all five night views, the 3D model and textures. It works offline.

## Photo tour

Use the markers, bottom navigation or left and right arrow keys to visit the front yard, porch, side gate, pool and patio. Drag to look around. Use a wheel, pinch or double click to zoom. Press 0 to reset or Space to toggle snowfall. Move the mouse or tap to reveal controls. Select 3D orbit for unrestricted exterior angles. Select Photo tour to return.

The five photographic scenes are AI-generated interpretations based on public [listing photos](https://www.redfin.com/TX/Dallas/4108-Briarbend-Rd-75287/home/32016262). Each has a limited field of view, a projected ground surface and live 3D snow. Small architectural and decoration details can differ between stops. The separate orbit model approximates hidden dimensions and rooflines. The visible interior decor and woodland setting are artistic additions.

## Editing

The pool and spa animation uses water.js. Run node check-water.cjs to check motion in both modes. The photo tour uses tour.js and the images in tour/. The free-orbit exterior model, plants and materials are in scene.js. Both modes use shell.html and entry.js. Run npm ci and npm run build to regenerate Briarbend.html. On Windows with Edge installed, npm test exercises the navigation, snow controls, zoom and mobile layout, then captures previews.

## Materials

[Red Brick 03](https://polyhaven.com/a/red_brick_03), [Bark Willow](https://polyhaven.com/a/bark_willow) and [Snow 02](https://polyhaven.com/a/snow_02) are from Poly Haven under CC0. The viewer uses Three.js.
