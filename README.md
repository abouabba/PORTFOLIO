# Abdessamad Bouabbadi, portfolio

My photo standing on a server rack. Scroll and the servers slide out one by one, from React down to C.

## What reacts to you

- Change the direction of the mouse sharply and the coloured silhouettes behind me are thrown that way, the keycaps fly with them, the LED arrows on the servers follow, and strokes leave the pointer.
- Shake the mouse to change the finish (orange, green, yellow). The three buttons at the top do the same.
- Type a letter and it lands on a keycap. Nothing you type is stored or sent.
- The light on the edge of the photo comes from where the pointer is. The photo itself is never changed.
- The letters of the name grow near the pointer and lean with its speed.
- Cub3D is a playable raycaster, Minishell is a small working shell, and Webserv walks through a request.

With "reduce motion" turned on in the system settings, the silhouettes, keycaps, leans and strokes stay still.

## Run it

```sh
npm install
npm run dev
```

## Where things are

| File | Role |
| --- | --- |
| `src/data.js` | All the text, links and skills. Edit this first. |
| `src/signals.js` | Watches pointer, touch and keys, and detects turns and shakes. |
| `src/scene.js` | The 3D scene (three.js): photo, rack and servers. |
| `src/panel.js`, `src/keycaps.js` | The live server fronts, and the floating keys. |
| `src/abdessamad.webp` | The cutout photo. To change it, use a transparent image and set its size in `scene.js`. |
| `src/finish.js`, `src/styles.css` | The three colour finishes, defined in both. |
| `src/work/` | One file per project. |
| `public/` | The CV, the icons, the image shown when the link is shared, and the 404 page. |

## Go live

In the repository, open Settings, then Pages, and set Source to "GitHub Actions". Every push to the default branch then builds and publishes the site.
