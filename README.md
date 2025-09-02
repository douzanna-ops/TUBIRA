# TUBIRA

Simple web app that turns YouTube playlists into an interactive checklist and timeline.

## Running

```bash
node server/index.js
```

The server listens on port 3000 and serves the client at `http://localhost:3000`.
Set `YOUTUBE_API_KEY` in your environment to enable playlist fetching from YouTube.

## Testing

```bash
node server/test.js
```
