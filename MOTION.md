# Motion principles

- Motion should explain a state change, show spatial relationships, give interaction feedback, or improve perceived responsiveness.
- Prefer short, restrained transitions. Never make users wait for decoration.
- Respect `prefers-reduced-motion`; remove or simplify nonessential movement.
- Do not animate every component or add motion where static feedback is clearer.
- Reuse existing CSS transitions, Radix state animations, and project patterns. Use the installed Motion library only when a meaningful interaction cannot be expressed cleanly with CSS.

## Existing baseline

- The app uses Tailwind and `tw-animate-css` for component transitions and Radix open/close states.
- The handshake loader has a continuous 1.4 second loop in `src/styles.css`.
- Confetti already respects reduced-motion preferences. Check reduced-motion behavior when touching other ongoing or nonessential animations.

Record user-approved motion decisions here so future features stay consistent.
