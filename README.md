# Abdessamad Bouabbadi, portfolio

A full stack, taken apart: a 3D watch that opens layer by layer as you scroll, from React down to C.

## What reacts to you

- Change the direction of the mouse sharply and the watch is kicked that way, its rim lights up and strokes fly from the pointer.
- Shake the mouse to change the finish (orange, green, yellow). The three buttons at the top do the same.
- The eyes on the watch follow the pointer, blink when you click, show the key you press and fall asleep when you stop.
- The letters of the name grow near the pointer and lean with its speed.
- Cub3D is a playable raycaster, Minishell is a small working shell, and Webserv walks through a request.

With "reduce motion" turned on in the system settings, the kicks, leans and strokes are off.

## Run it

```sh
npm install
npm run dev
```

## Where things are

| File | Role |
| --- | --- |
| `src/data.js` | All the text, links and skills. Edit this first. |
| `src/signals.js` | Watches pointer, touch and keyboard, and detects turns and shakes. |
| `src/device.js`, `src/face.js` | The 3D watch (three.js) and what its screen shows. |
| `src/finish.js`, `src/styles.css` | The three colour finishes, defined in both. |
| `src/work/` | One file per project. |
| `public/` | The CV and the icon. |

## Go live

In the repository, open Settings, then Pages, and set Source to "GitHub Actions". Every push to the default branch then builds and publishes the site.
