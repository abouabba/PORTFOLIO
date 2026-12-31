# Abdessamad Bouabbadi, portfolio

My photo standing on a 3D stack. Scroll and the stack rises and opens layer by layer, from React down to C.

## What reacts to you

- Change the direction of the mouse sharply and the coloured silhouettes behind me are thrown that way, the rim of the top layer lights up and strokes fly from the pointer.
- Shake the mouse to change the finish (orange, green, yellow). The three buttons at the top do the same.
- The light on the edge of the photo comes from where the pointer is. The photo itself is never changed.
- The letters of the name grow near the pointer and lean with its speed.
- Cub3D is a playable raycaster, Minishell is a small working shell, and Webserv walks through a request.

With "reduce motion" turned on in the system settings, the silhouettes, leans and strokes stay still.

## Run it

```sh
npm install
npm run dev
```

## Where things are

| File | Role |
| --- | --- |
| `src/data.js` | All the text, links and skills. Edit this first. |
| `src/signals.js` | Watches pointer and touch, and detects turns and shakes. |
| `src/scene.js`, `src/screen.js` | The 3D scene (three.js) and the live screen on its top layer. |
| `src/abdessamad.webp` | The cutout photo. To change it, use a transparent image and set its size in `scene.js`. |
| `src/finish.js`, `src/styles.css` | The three colour finishes, defined in both. |
| `src/work/` | One file per project. |
| `public/` | The CV and the icon. |

## Go live

In the repository, open Settings, then Pages, and set Source to "GitHub Actions". Every push to the default branch then builds and publishes the site.
