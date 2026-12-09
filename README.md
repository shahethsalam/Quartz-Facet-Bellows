# Quartz-Facet Bellows

A browser-based 2D forge-management puzzle built with HTML, CSS, and vanilla JavaScript.

## Objective

Keep the forge temperature above 70% while maintaining enough air and a balanced splitter flow. Complete all eight chambers.

## Controls

- **Compress Air:** Press and hold to feed the bellows. Air is consumed while the button is held.
- **Left / Right:** Adjust the splitter balance between the two chutes.
- **Restart Level:** Reset the current chamber after a failed attempt.

The compression control uses pointer capture so a touch or mouse press is released reliably, including when the pointer is cancelled or moves away from the button.

## Gameplay feedback and progress

- The progress meter shows how close the current chamber is to completion.
- The **Pause** button or **P** key pauses and resumes the simulation.
- The highest chamber reached is saved locally in the browser when storage is available.

## Run locally

1. Clone or download this repository.
2. Open the project folder.
3. Open `index.html` in a modern browser.

No build tools or external JavaScript libraries are required.

## Project files

| File | Purpose |
| --- | --- |
| `index.html` | Game layout, status display, and controls |
| `style.css` | Responsive game styling |
| `game.js` | Forge simulation, level progression, controls, and canvas rendering |

## Technology

- HTML5
- CSS3
- Vanilla JavaScript
- HTML Canvas API
