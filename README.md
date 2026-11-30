# The Cellar: a 404 page

**World:** Haunted

Every missing address leads to a dark cellar under the website. The only light is a match. It burns
out, but you can always strike another. Real disappearances are pinned to the wall, and now and then
the light catches someone standing there.

## How to use it

| Action | Mouse or touch | Keyboard |
|---|---|---|
| Strike a match | Tap the room or press the button | Space or Enter |
| Look around | Move or drag | Arrow keys |
| Turn to another wall | Move the flame to the edge, or Turn buttons | Q and E, or hold an arrow to the edge |
| Sound (off at first) | Sound button | Tab to it, then Enter |
| Read a paper | Tap it to step closer, tap again to step back | Enter with the flame on it, Escape to step back |
| Carve a message | Carve a message button, then drag to scratch | Tab to the button, type your words, then Enter |
| Leave | The chalked "upstairs, to safety" link | Tab to it, then Enter |

## Stack

Plain HTML, CSS and JavaScript. Canvas for the room and light, Web Audio API for all sound.
No libraries, build step or trackers. A visit count, the wrong addresses you tried and your carvings are kept in your browser's local storage only.

## Run locally

```
node dev-server.js
```

Open http://localhost:3000/any/missing/page

## 404 routing

The host serves `404.html` for every missing address with status 404. Asset links start with `/`,
so nested addresses work. `dev-server.js` does the same job locally.

## Accessibility

Keyboard controls, screen reader announcements for what the light finds, a text list of the wall
clippings, and a steady light with no grain or flicker when reduced motion is requested.

## AI tools used

- Claude (Claude Code): planning, code, generated sound design, wall clipping text and this README.
- Google Gemini: all images in `images/` (cellar walls, hands, paper and figure poses).

## Asset credits

No third-party code, fonts or audio. Wall clippings summarise historical events in our own words;
the scrawled words refer to those events.
