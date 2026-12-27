# abhinav343.github.io

My portfolio: physics, data and films, with error bars. Live at <https://abhinav343.github.io/>.

It is a static site. `index.html`, one stylesheet and a few scripts are served exactly as they are in this repo by GitHub Pages, with no build step.

![The props department section, with the builder looking at the cursor](docs/figurine/after.webp)

## Run it

```
npm start
```

Then open <http://localhost:5510>. This needs Python; any other static server works too. Opening `index.html` straight from disk does not, because the figurine uses JavaScript modules.

The tests and tools need Node 22 or newer:

```
npm install
npm test               # pointer maths and motion limits, no browser needed
npm run test:browser   # the real page in Chrome, about 40 seconds
npm run vendor         # rebuilds the small three.js bundle after an upgrade
npm run still          # re-renders the fallback picture (needs npm start running)
```

## The figurine

Between the projects and the gallery there is a small 3D toy: a curious builder who is one bolt away from finishing a star. The antenna on the cap is an error bar, and the visor has a ± on it.

There is no model file. Every part is made in code from a few shapes (a rounded box, a soft tube, a padded patch of cloth), about 55,000 triangles in 21 draw calls.

![Four poses](docs/figurine/poses.webp)

| File | What it does |
| --- | --- |
| `assets/js/figurine/motion.js` | How it moves. Plain numbers, no 3D and no page, so it can be tested on its own |
| `assets/js/figurine/shapes.js` | The geometry helpers |
| `assets/js/figurine/builder.js` | The character |
| `assets/js/figurine/stage.js` | Camera, lights, backdrop |
| `assets/js/figurine/index.js` | Loading, pointer, touch, keyboard, resizing, cleaning up |
| `assets/img/figurine/still.webp` | The picture shown when the 3D version is not |

### What it reacts to

- **Mouse and trackpad.** The eyes go first, the head follows, and the shoulders lean a little. Each has a limit it approaches gently, so a cursor racing round the corners of the window never makes it snap. When the cursor leaves, or rests for six seconds, it goes back to checking its star.
- **Touch.** It looks at the last place you tapped, a bit more gently, then returns after about two seconds. Swiping over it scrolls the page as usual.
- **Keyboard.** It looks at whichever button or link in the section has focus.
- **Nobody.** It breathes, blinks, and glances at the star.

The canvas ignores the pointer completely, so it cannot block scrolling, links or text selection.

### Accessibility

- With `prefers-reduced-motion` (or a data-saver setting) you get the still picture, and the 3D code is not downloaded. The "Hold still" button is already on; switching it off is a choice.
- "Hold still" stops all of the figurine's movement for anyone. It is a normal toggle button with a pressed state.
- The picture has a text description. The canvas is hidden from screen readers.
- Without WebGL or without JavaScript the still picture stays, and nothing on the page mentions movement.

### Keeping it light

- three.js is cut down to the parts in use (147 KB gzipped) and is only fetched when the section is about 600 px from the screen.
- Nothing is drawn while the section is off screen or the tab is hidden. Idle movement runs at about 30 frames a second, following at full speed.
- The pixel ratio is capped at 2, and drops by itself on a slow machine.

### Design choices

- It has its own unnumbered section, so the nine chapters stay nine.
- The colours come from the rest of the site. The overalls are green, on a pink set, so the figure stands out from its background by lightness as well as hue.
- It is a painted toy rather than a portrait of anyone.
- A reflection map looked slightly better, but took about two seconds to prepare on a laptop with integrated graphics, so it was dropped.

### Limits

- Tested in Chrome on Windows, including its phone emulation. Not yet tried on a real phone, or in Safari or Firefox.
- It needs WebGL 2. If the browser would have to fall back to slow software rendering, it shows the picture instead.
- After changing the character, run `npm run still` so the picture matches.

## Credits

[three.js](https://threejs.org) 0.188.0, MIT licence, in `assets/vendor/three/`. No other outside assets are used for the figurine.
