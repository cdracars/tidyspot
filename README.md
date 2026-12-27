# Tidyspot

Choose room photos and work through one object at a time. Try the illustrated sample without a model.

## Run locally

Use Node 24 and a local Ollama installation. Run each command from the project directory.

    ollama pull qwen3.5:9b
    node server.mjs

Open http://127.0.0.1:3918/ on this computer. The server uses Ollama on loopback port 11434. Set VISION_PORT before launch for a different local port. Set CPU_ONLY=1 to request CPU inference. For a phone, proxy the app through a trusted private HTTPS network such as Tailscale Serve. The app has no login. Anyone with network access to it can request inference. Keep it off the public internet.

Photos are resized in the browser. IndexedDB stores the session on that device. The local server forwards JPEGs to local Ollama without writing them to disk. Clear session removes the browser record. Undo history lasts until reload. Each view has its own task list, so overlapping views can repeat objects.

Move marker and tap the object to correct a box. Skip rotates tasks. Update photo compares the same view against unfinished tasks. Confirm missing items individually. Kept items may need a marker correction. Choose photos to mark myself bypasses inference. Stop waiting cancels the browser request and keeps imported photos for manual tasks. An in-flight server request can still finish. Check suggestions before acting.

## Restart on Windows

For a dedicated CPU instance, run this in a fresh PowerShell process from the project directory.

    powershell.exe -NoProfile -File .\start.ps1 -Models "$HOME\.ollama\models"

Omit -Models to use the folder set by TIDYSPOT_MODELS, or the existing cache in %LOCALAPPDATA%\Tidyspot\models when that variable is unset. The launcher checks for the model on port 13918 and the app on port 3918 before starting missing processes. It leaves running services unchanged. It does not configure network sharing or sign-in startup.

## Local Strata vision

Start a Strata model with image reading enabled, then set `TIDYSPOT_VISION_URL` to its local HTTP chat completions endpoint (for example, `http://127.0.0.1:13920/v1/chat/completions`) and `TIDYSPOT_VISION_MODEL` to its model name before starting Tidyspot. The launcher skips starting Ollama when this endpoint is configured. Only loopback HTTP endpoints are accepted. Restart Tidyspot after changing these variables. Keep Strata running while using photo analysis.

## Checks

With the server running, run npm ci and node test.mjs. This uses installed Edge by default (set BROWSER to chrome for Chrome). It exercises a phone-sized touch viewport, two imports, marker movement, skip, undo, reload, follow-up and clearing using deterministic model responses. The scripted sequence checks known state transitions and confirmation dialogs directly. Random navigation and property fuzzing are deferred.

Run node vision.mjs separately for one real inference on the original illustration. Inspect the reported boxes on a 0-1000 scale. The mug is near (250,370), the shirt near (290,810), and the books near (720,770). An illustration cannot establish accuracy on real rooms.

