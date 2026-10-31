# Lang Buddy marketing video

A short film (about 36 seconds) built in code with [Remotion](https://www.remotion.dev). The UI is recreated as React components using the app's tokens, and the cast avatars are copied from `components/learn/avatar`. This project has its own `package.json`, and the app's build, lint and type-check ignore it.

## Commands

```bash
npm install
npm run studio   # preview and scrub in Remotion Studio
npm run stills   # one PNG per scene to out/stills/
npm run render   # out/lang-buddy.mp4, a poster PNG and an .srt
```

## Editing

- **Words, timings, scene order:** everything is in `src/script.ts`, including all on-screen German and its English, and the URL on the end card.
- **Music:** replace `public/music.mp3`. The film still renders if the file is missing. The current track is "Happy Beats: Business Moves Vol. 11" by Sascha Ende (ende.app), CC BY 4.0. Credit it when you post.
- **Sounds:** `public/sfx/*.ogg`.
- **Cast:** if the avatars change in the app, copy `components/learn/avatar/*` again (the only change needed is the `cn` import in `Avatar.tsx`).

## Licence

Remotion is free for individuals and for companies of up to 3 people. Larger teams need a company licence (remotion.pro).
