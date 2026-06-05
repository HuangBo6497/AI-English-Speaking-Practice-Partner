# Architecture

## Goal

Build a local-first English speaking practice product that can evolve from a runnable foundation into a full realtime AI speaking coach.

## System Shape

```txt
React web app
  -> HTTP API
Go local service
  -> scenario engine
  -> session store
  -> coach provider
  -> speech provider
  -> realtime provider
Local data
  -> scenarios
  -> sessions
```

## Frontend

`apps/web` owns the user-facing workflow:

- Scenario selection
- Practice room
- Browser speech recognition
- Browser text-to-speech playback
- Live feedback panel
- Summary page
- History page

The frontend talks to the backend through `src/services/api.ts`. Page components do not call `fetch` directly.

## Backend

`apps/server` is a local Go service.

Key packages:

- `internal/api`: HTTP routes, request parsing, response encoding
- `internal/scenario`: scenario configuration loading
- `internal/session`: practice session domain models
- `internal/coach`: coach response, corrections, scoring, summary
- `internal/storage`: local session persistence
- `internal/speech`: speech provider contract
- `internal/realtime`: realtime event contract
- `internal/config`: local service configuration

The first implementation uses a rule-based coach to keep the app runnable without external credentials. Later PRs can add provider implementations.

## Data Model

Main entities:

- `Scenario`
- `PracticeSession`
- `DialogueTurn`
- `Correction`
- `ExpressionTip`
- `PronunciationAssessment`
- `AggregateMetrics`
- `SessionSummary`

TypeScript contracts live in `packages/shared`. Go contracts live in the backend domain packages and use matching JSON fields.

## Provider Strategy

Speech and AI features should be added as replaceable providers:

```txt
SpeechProvider
  Browser speech recognition
  Local mock provider
  Cloud ASR/TTS provider
  Pronunciation assessment provider

CoachProvider
  Rule-based local coach
  Cloud LLM coach
  Scenario-specific coach
```

This keeps the first version usable while preserving a clean path to low-latency, high-quality realtime conversation.

## Realtime Plan

The current PR uses HTTP endpoints for a stable foundation. The `internal/realtime` package defines the event shape for the next step.

Expected event types:

- `session.started`
- `speech.partial_transcript`
- `speech.final_transcript`
- `coach.reply`
- `coach.correction`
- `pronunciation.score`
- `session.completed`
- `session.error`

## Local Storage

Sessions are stored under `data/sessions/sessions.json`. The storage package can later be replaced with SQLite without changing frontend routes or API contracts.

