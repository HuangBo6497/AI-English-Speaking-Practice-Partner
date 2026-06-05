# PR Plan

Each PR should do one thing and keep the main branch runnable.

## PR 1: Initialize Runnable Product Foundation

Feature description:

- Add Go + React project structure.
- Add local API server.
- Add scenario selection, practice room, summary, and history pages.
- Add local rule-based coach and JSON session storage.

Implementation:

- React + TypeScript + Vite for the frontend.
- Go standard library HTTP server for the backend.
- Scenario data loaded from `data/scenarios`.
- Sessions persisted to `data/sessions/sessions.json`.

Test:

- `npm run test:server`
- `npm run check`
- `npm run dev`
- Open `http://127.0.0.1:5173`

## PR 2: Add WebSocket Realtime Session Channel

Feature description:

- Add realtime event channel for session turns, partial transcripts, coach replies, corrections, and scoring events.

Implementation:

- Introduce WebSocket transport in `internal/realtime`.
- Keep HTTP routes for session creation and history.

Test:

- Verify connection lifecycle.
- Verify reconnect behavior.
- Verify practice room receives streamed events.

## PR 3: Improve Browser Speech Workflow

Feature description:

- Improve microphone states, partial transcript rendering, permission errors, and turn submission timing.

Implementation:

- Extend frontend speech feature module.
- Add clear state transitions around listening, processing, and replying.

Test:

- Manual browser speech recognition flow.
- Text fallback flow.

## PR 4: Add LLM Coach Provider

Feature description:

- Add provider-based AI conversation, correction, and summary generation.

Implementation:

- Keep `RuleBasedCoach` as local fallback.
- Add provider interface and environment-based selection.

Test:

- Unit test provider fallback.
- Manual practice flow with configured provider.

## PR 5: Add Pronunciation Assessment Provider

Feature description:

- Add real pronunciation and fluency assessment.

Implementation:

- Implement `speech.Provider`.
- Store assessment results on each dialogue turn.

Test:

- Validate score shape.
- Verify summary uses pronunciation metrics.

## PR 6: Add SQLite Storage

Feature description:

- Replace JSON session persistence with SQLite while preserving API contracts.

Implementation:

- Add storage interface tests.
- Add migration/bootstrap logic.

Test:

- Create, list, complete, and reload sessions.

