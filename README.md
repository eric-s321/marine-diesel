# How a marine diesel works

Six videos and a 3D engine that explain a small marine diesel, from the big picture down to the parts.

| Where | What |
| --- | --- |
| `index.html` | The front page: every video, with every chapter as a link |
| `engine/` | The 3D engine, the map, and the breakdowns to practice on |
| `player/` | The video player, and `videos.js`, the list of videos and chapters |
| `videos/` | The videos, with their captions and covers |

There is no build step. Change a file, push it, and GitHub Pages serves the new version within a few minutes.

To run it on your own computer, serve the folder with any web server, such as `npx serve`. Opening `index.html` straight from the disk shows the videos but not the 3D engine.

**Links you can use**

- `#video-3-4m52` opens video 3 at 4:52.
- `engine/#injection-pump` opens a part in 3D, and `engine/#oil-line` a whole line.
- `engine/#belt-snaps` starts a breakdown, and `engine/#surprise-me` picks one without telling you.

The engine is made up, but typical of a three-cylinder sailboat diesel. Your own engine's manual has the last word on numbers and procedures.

The fonts and the 3D library belong to other people. See `LICENSES.txt`.
