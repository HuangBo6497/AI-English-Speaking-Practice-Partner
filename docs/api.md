# API

Base URL:

```txt
http://127.0.0.1:8080/api
```

## Health

```http
GET /health
```

Returns:

```json
{
  "status": "ok",
  "app": "ai-speaking-coach"
}
```

## List Scenarios

```http
GET /scenarios
```

Returns:

```json
{
  "items": []
}
```

## Create Session

```http
POST /sessions
Content-Type: application/json

{
  "scenarioId": "interview"
}
```

Returns a `PracticeSession`.

## List Sessions

```http
GET /sessions
```

Returns:

```json
{
  "items": []
}
```

## Get Session

```http
GET /sessions/{sessionId}
```

Returns a `PracticeSession`.

## Submit Turn

```http
POST /sessions/{sessionId}/turns
Content-Type: application/json

{
  "text": "I am agree we should discuss about the schedule."
}
```

Returns:

```json
{
  "turn": {},
  "session": {}
}
```

## Complete Session

```http
POST /sessions/{sessionId}/summary
```

Generates a summary, marks the session as completed, and returns the updated `PracticeSession`.

