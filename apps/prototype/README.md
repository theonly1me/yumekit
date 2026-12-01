# @yumekit/prototype

This package is the approved design direction of the editor. It is a mock with fake data. It is not the product.

The real editor is in `apps/editor`. The editor follows this prototype. If the editor and the prototype disagree on a screen, change the editor, or change the prototype first in its own pull request.

## Open it on your computer

1. Run `pnpm install` at the root of the repository.
2. Run `pnpm --filter @yumekit/prototype start`.
3. Open `http://127.0.0.1:4173/`. It opens the studio, the seventh pass.

To use a different port, set `PORT`, for example `PORT=5000 pnpm --filter @yumekit/prototype start`.

The page is plain HTML, CSS, and JavaScript modules. It has no build step and no dependency.

## The seventh pass

`studio/` is the seventh pass. It replaces takes with one board and one cut:

- The **Board** lists the chapters of the story. Each chapter page shows its story, its shots, and its media. Every version of a shot sits under the shot name, with pins, quick tags, and words, as in takes. Pictures come first, then cheap draft clips, then the final. An approved shot is locked against the lead.
- The film name, the chapter names, the chapter text, the shot names, and the version names change in place.
- The **Cut** is a timeline editor with video, overlay, caption, voice, music, and sound tracks. It splits, trims, moves, deletes, crops, and reframes clips for each platform. It can focus on one chapter.
- **Notes** sit on a moment, a range, a pin on the picture, or a shot. The lead changes the same cut, and only what each note names.
- The lead's changes come back in one of three styles: Highlights, Compare, or Suggestions. The picker at the bottom of the cut switches between them (keys 1 to 3).
- **Settings** holds the same groups as the editor on `main`: the AI app and its model and effort, what the lead may do (with the folders it may read and the rules you allowed), the limits for every project (with other limits for this project), the platforms, and the theme. Under More settings are the video options (how the video is made, the look, and the change between scenes), a service for each kind of media, the media gateway, the keys for each tool, and an agent in your own terminal.
- **History** keeps every version of the cut. The media of each chapter lists every file from every round, with Keep, Discard, and Restore.

The studio is at `/studio/`, and `/` opens it. The sixth pass, with takes, is at `/sixth.html` for comparison.

## Deploy it

The owner deploys this folder as a static site on Vercel. The Vercel project settings stay outside the repository.

`middleware.js` asks for a user name and a password before it shows the site. Set these environment variables in the Vercel project:

| Variable          | Value                        |
| ----------------- | ---------------------------- |
| `REVIEW_USER`     | The user name for the review |
| `REVIEW_PASSWORD` | The password for the review  |

If one of the two is not set, the site refuses each request.
