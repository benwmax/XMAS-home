# Christmas on Briarbend

Open index.html in a WebGL 2 browser. It contains both tours, including five locations in five weather presets, the 3D model and textures. It works offline.

## Home Screen app

Open [Briarbend](https://benwmax.github.io/XMAS-home/) in Safari. Choose Share → Add to Home Screen, enable Open as Web App if offered, then tap Add. Launch the new icon for the interactive tour without Safari's address bar. The web app needs a connection to load. The standalone index.html also works from disk for the interactive experience.

## AirPlay video

Turn off Screen Mirroring. Select the AirPlay icon in the tour or open the [TV player](https://benwmax.github.io/XMAS-home/tv.html) directly. Press play, then select your receiver with the AirPlay button in Safari. Choose a different weather preset to start a new video. The receiver needs network access to GitHub Pages.

The player defaults to **4K UHD** (3840 × 2160 HEVC) when the browser reports HEVC support. Select **HD** (1536 × 864 H.264) if your receiver has trouble with UHD. The receiving device and network determine actual playback resolution. For 4K, the renderer enlarges the original 1536 × 1024 PNGs with a Lanczos filter and mild sharpening, then renders the water, precipitation and transitions at 3840 × 2160.

Each 100-second loop runs at 24 fps and contains five stops with 2.5-second dissolves. The tour selects the matching season, with separate videos for stopped precipitation, normal snow or rain, and storms at 80% or more. Use the interactive tour for exact intensity, zoom and navigation.

Run node check-airplay.cjs to verify local playback and preset handoff in Edge. Run node check-videos.cjs to inspect both sets of files with FFprobe. A physical receiver is needed to test AirPlay. To regenerate all videos, run node render-tv.cjs with Edge, 4K H.264 WebCodecs encoding, NVIDIA HEVC NVENC and FFmpeg available. Pass individual presets to rebuild only those files, for example node render-tv.cjs winter rainy.

## Interactive screen mirroring

Open [the tour](https://benwmax.github.io/XMAS-home/). On your Apple device, choose Screen Mirroring in Control Center and select the TV. Turn a phone sideways and tap the TV icon in the upper right. TV mode requests fullscreen and keeps the screen awake where supported. Controls fade after a few seconds. Tap or move the pointer to bring them back. Tap the TV icon again to exit.

Mirroring preserves the source screen's proportions. Some TVs show side bars with phones or tablets. For edge-to-edge framing, use a 16:9 display. Run node check-tv.cjs to check the layout in Edge.

In the photo tour, select Autoplay beside the TV button to loop through Front yard, Porch, Side gate, Pool and Patio starting at the current view. Each stop lasts 18 seconds followed by a 2.5-second dissolve, shortened if you prefer reduced motion. Your weather, intensity and precipitation pause setting stay in effect. You can change them or jump to a different stop during playback. Tap the square stop icon to stay on the current view. Run node check-autoplay.cjs to test a full loop in a downpour.

## Weather

Open the upper-left weather menu to switch between Spring, Summer, Fall, Winter and Rainy. The last preset and two independent intensity settings stay with the tab as you switch between the tour and orbit. Winter starts with Christmas lights and snow. Rainy uses a wet evening scene. Choose Blizzard or Downpour to jump to full intensity. Select Winter or Rainy to restore the previous regular setting. Adjusting the slider sets a new regular intensity. Gusts, spray and visibility respond to intensity. Rain creates expanding ripples and tiny splashes in the pool and spa. At 0%, precipitation and impacts stop while the ground remains snowy or wet. Pause freezes precipitation and impacts while the underlying water keeps moving.

All 25 views use individual 1536 × 1024 images. The winter originals are in tour/. The full-size source PNGs are in seasons/spring/, seasons/summer/, seasons/fall/ and seasons/rainy/. The build packages these 20 additional views as high-quality JPEGs at the original resolution. The viewer caches four recent textures. Run node check-frames.cjs to verify all 25 WebGL uploads. The overlays and 3D precipitation are in weather.js. Run node check-weather.cjs to exercise both modes, slider memory and phone layout. Run node check-storms.cjs to exercise the two storm shortcuts and capture previews.

## Photo tour

Use the markers, bottom navigation or left and right arrow keys to visit the front yard, porch, side gate, pool and patio. Drag to look around. Use a wheel, pinch or double click to zoom. Press 0 to reset or Space to pause or resume precipitation. Move the mouse or tap to reveal controls. Select 3D orbit for unrestricted exterior angles. Select Photo tour to return.

The five photographic scenes are AI-generated interpretations based on public [listing photos](https://www.redfin.com/TX/Dallas/4108-Briarbend-Rd-75287/home/32016262). Each has a limited field of view, a projected ground surface and live 3D precipitation. Small architectural and decoration details can differ between stops. The separate orbit model approximates hidden dimensions and rooflines. The visible interior decor and woodland setting are artistic additions.

## Editing

The pool and spa animation uses water.js. Run node check-water.cjs to check motion in both modes. The photo tour uses tour.js and the images in tour/ and seasons/. The free-orbit exterior model, plants and materials are in scene.js. Both modes use shell.html and entry.js. Run npm ci and npm run build to regenerate index.html. On Windows with Edge installed, npm test exercises the navigation, snow controls, zoom and mobile layout, then captures previews.

## Materials

[Red Brick 03](https://polyhaven.com/a/red_brick_03), [Bark Willow](https://polyhaven.com/a/bark_willow) and [Snow 02](https://polyhaven.com/a/snow_02) are from Poly Haven under CC0. The viewer uses Three.js.
