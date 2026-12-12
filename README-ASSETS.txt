TECHNORA 4.0 cinematic frontend update

Replace the existing root files:
- index.html
- style.css
- script.js

Keep the existing car at:
assets/models/jdm-tuner-sports-car.glb

Expected new assets:
assets/environment/grasslands_sunset_2k.exr
assets/textures/asphalt_01_diff_2k.jpg
assets/textures/concrete_floor_01_diff_2k.jpg
assets/textures/sparse_grass_diff_2k.jpg

Desktop-only detail maps used by this build:
- asphalt_01_nor_gl_2k.exr
- asphalt_01_rough_2k.exr
- concrete_floor_01_nor_gl_2k.exr
- concrete_floor_01_rough_2k.jpg
- sparse_grass_nor_gl_2k.exr
- sparse_grass_rough_2k.exr

Performance note:
This build loads diffuse JPGs on all devices. The large EXR environment is loaded on desktop only; mobile uses the procedural Three.js sky and simpler lighting. This reduces mobile GPU memory use. Performance still depends on the phone/browser and GLB model size.

Audio:
Optional files can be placed at assets/audio/ambient.mp3 and assets/audio/engine.mp3.
The sound toggle works, but audio is silent until those files are supplied.

Registration:
The form validates locally and shows a preview message. It does not send or store personal data. Connect a backend/database before accepting real registrations.
