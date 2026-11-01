# Expo HAS CHANGED

Read the exact versioned docs at https://docs.expo.dev/versions/v57.0.0/ before writing any code.

## iPhone Duo adaptation brief

- **What:** When Duo is closed, keep Helix's normal phone layout and tabs. When open, keep the entire existing app and its navigation in a compact left pane; put the selected routine's video or slideshow in a persistent right pane. Before a routine is selected, show a quiet placeholder on the right.
- **Why:** Users can browse the plan, exercise details, and other Helix screens on the left while viewing the workout media on the right.
- **How:** Choose the two-pane layout from the current window width, support iOS 27.1 full-display resizing, and keep one media player across left-pane navigation. Start playback only after a tap. Pause when Duo closes, when rest begins, or when leaving workout media screens; retain playback position. Keep the set clock running while video plays during an active workout.
- **Screens:** Adjust the root layout and shared screen container, routine detail, player, active workout, and rest. All other existing screens and tabs stay in the left app pane; check onboarding and safe areas at both Duo sizes. On the player screen, show controls on the left and media only on the right while Duo is open.
- **Assets:** Reuse the existing Helix art and icons, saved user video or slides, and generated exercise stills. No new design assets are needed from the user. A sample import link and Duo device results help final testing; a standalone signed preview also needs the actual iOS RevenueCat configuration and hosted legal links.
- **Verification:** Run one consolidated syntax/type check after implementation, then check open, closed, and fold transitions, media position, workout values, and rest behavior in the Duo simulator or on a device.

## Required workflow for every task

- When the user asks for a summary, respond with a short bullet-point summary only. Do not repeat the full plan unless the user explicitly asks for it. All other project instructions continue to apply.
- After making a plan, and before editing any file, give the user a bullet-point summary of what will change, why it is needed, how it will be done, and which files and screens will be affected.
- In that summary, list any assets needed, explain how they will be obtained, and ask the user for help if an asset or other required input cannot be obtained independently.
- Follow the user's directions. Do not remove or change any existing feature or line without the user's explicit approval for that change.
- State the planned verification in the summary. Run verification at the end of the work, not after every move, and report the results.
