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

Use Node 24. Run npm run build from web to recover the pinned public assets and apply the learning module. Git deployments use this path automatically. The 724 original static files are verified against static-files.json before the build runs. The Vercel project must retain the original deployment for this recovery path. If an asset is missing or changed, the build stops before release. npm run dev and npm run build:legacy still refer to the older TypeScript app. Use npm run preview after npm run build to view the updated site locally.

For an offline build, supply the original prebuilt archive as course.tgz, or point COURSE_STATIC at a local copy of the original .vercel/output/static directory. Keep private deployment archives out of git. Run these commands in a fresh working directory with the learning folder present.

    node learning/build.mjs
    node learning/test.mjs

The preview recipe needs no npm packages. Run node learning/preview.mjs with VERCEL_TOKEN set in the local environment to create a preview in the existing project using its pinned, Vercel-hosted course archive. The script does not promote it. Check the preview and tests before promoting. A missing archive requires restoring the prebuilt static folder or reacquiring the original source, never falling back to the older TSX.

## Acceptance checks

Open Today, start a session, try a variation and save the answer. Verify the saved phrase in Review. Start a friend scene, reveal the meaning, try without recording, and leave after one turn. Resume at the next turn. Confirm the active course shows 73 activities. Exercise one natural alternate, one different item, one unrecognized utterance and a disputed transcript. Check the same browser and origin after a service worker update without clearing storage. Native speakers should review new teaching copy and the original examples.

## Beginner sessions

path.mjs sets the sequence and replaces selected scenarios in the original course. session.mjs prepares a stable list of new phrases before both branches, adds a pattern step to each lesson, selects up to three warm-ups, and records separate listening and speaking checks. A phrase needs listening success and independent speaking in two contexts on different local dates for mastery. A subsequent miss reopens it. Speech checks can be self-reported. The builder uses a constrained noun and verb grid, playback where available, and optional self-recording. This is not unrestricted translation.

The older progress store, including past completion, remains intact. New step offsets use session3 under the same storage prefix so a changed sequence never resumes at an unrelated turn. The vocabulary bank collects new practice only. Retired IDs are excluded from active decks and queues without erasing old data. The app can still recognize an unsolicited utterance. The Today tab offers one guided activity at a time, while Course and Speak allow independent exploration.
