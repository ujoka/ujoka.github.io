# Adding your media

- **CAD:** put `.stl` / `.obj` files in `assets/models/`, then list them in the `MODELS` array at the top of `script.js`.
- **Hero / project backgrounds:** put an `.mp4` in `assets/video/` and set `data-video="assets/video/yourfile.mp4"` on the `<section>` in `index.html` (or `data-image=` for a still).
- **Detail pages:** on any `<figure class="media-slot">`, add `data-src="../assets/models/arm.stl"` (or `.mp4`, `.jpg`, `.png`). The placeholder is replaced automatically: STL/OBJ becomes an interactive 3D viewer, video gets player controls, images load lazily. Optional: `data-label="Rover arm"` and `data-poster="..."` for video.

Tips: keep videos under ~10 MB (H.264 .mp4, muted for backgrounds) and STLs under ~20 MB (GitHub Pages file limit is 100 MB, but big files load slowly). Binary STL is far smaller than ASCII STL.
