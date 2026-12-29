# Spoken course on telugu-app.vercel.app

The December production site had 60 activities and several hundred audio files. Its Vercel deployment contained only prebuilt static files. The older React project in web/src predates that course. Running its Vite build alone would revert the curriculum.

This directory extends that exact production build. The adapter runs at build time. There is no second app, iframe, new account, client-side code download from the previous deployment or migration to another origin. Keep the previous archive and this release available until the original TSX can be recovered.

## Editing

- coaching.mjs holds the small explanations and optional spoken Hindi cues.
- swaps.mjs connects contrasting situations to existing model audio and highlights the part that changes.
- exchanges.mjs sets the order of the 12 units and adds a new transfer conversation to each. Keep stable IDs even if the order changes.
- practice.mjs contains friend prompts, audio examples, independent checks, saved phrases, and per-lesson resume state.
- feedback.mjs matches known speech and supported variants, renders English letters and explains meaning. Unknown replies offer individual word clues and are ungraded. The browser recognizer is not a phoneme assessor.
- hub.mjs and learning.css provide the four destinations while retaining the course map and player.
- build.mjs validates the exact JS input, binds these components to the live React runtime, and revises the Workbox manifest. Its narrow replacements fail closed if integration points change.

## Build and test

Use Node 24. In web, supply the original prebuilt archive as course.tgz, or point COURSE_STATIC at a local copy of the original .vercel/output/static directory. Keep private deployment archives out of git. Run these commands in a fresh working directory with the learning folder present.

    node learning/build.mjs
    node learning/test.mjs

The preview recipe needs no npm packages. Run node learning/preview.mjs with VERCEL_TOKEN set in the local environment to create a preview in the existing project using its pinned, Vercel-hosted course archive. The script does not promote it. Check the preview and tests before promoting. A missing archive requires restoring the prebuilt static folder or reacquiring the original source, never falling back to the older TSX.

## Acceptance checks

Open Today, try a variation and save the answer. Verify the saved phrase in Review. Start a friend scene, reveal the meaning, try without recording, and leave after one turn. Resume at the next turn. Confirm the active course shows 72 activities. Exercise one natural alternate, one different item, one unrecognized utterance and a disputed transcript. Check the same browser and origin after a service worker update without clearing storage. Native speakers should review new teaching copy and the original examples.
