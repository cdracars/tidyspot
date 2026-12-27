# Start a private, CPU-only instance using an existing local Ollama model cache.
param(
  [string]$Models = $(if ($env:TIDYSPOT_MODELS) { $env:TIDYSPOT_MODELS } else { Join-Path $env:LOCALAPPDATA 'Tidyspot/models' }),
  [int]$VisionPort = 13918
)
$ErrorActionPreference = 'Stop'
function Test-Endpoint([string]$Uri, [string]$Expected) {
  try {
    $response = Invoke-WebRequest -UseBasicParsing -Uri $Uri -TimeoutSec 3
    return $response.Content -match $Expected
  } catch { return $false }
}
function Wait-Ready([string]$Uri, [string]$Expected, $Process) {
  for ($i=0; $i -lt 30; $i++) {
    if ($Process.HasExited) { throw "Service exited before $Uri was ready." }
    if (Test-Endpoint $Uri $Expected) { return }
    Start-Sleep -Seconds 1
  }
  throw "Timed out waiting for $Uri"
}
$api = "http://127.0.0.1:$VisionPort/api/tags"
$app = 'http://127.0.0.1:3918/'
if (!$env:TIDYSPOT_VISION_URL -and !(Test-Endpoint $api 'qwen3\.5:9b')) {
  if (Test-Endpoint $api 'models') { throw "Existing Ollama server lacks qwen3.5:9b." }
  if (!(Test-Path (Join-Path $Models 'manifests/registry.ollama.ai/library/qwen3.5/9b'))) {
    throw 'Pass -Models pointing to an Ollama models folder containing qwen3.5:9b.'
  }
  $env:OLLAMA_HOST = "127.0.0.1:$VisionPort"
  $env:OLLAMA_MODELS = (Resolve-Path $Models).Path
  $env:OLLAMA_NO_CLOUD = '1'
  $env:OLLAMA_VULKAN = '0'
  $env:HIP_VISIBLE_DEVICES = '-1'
  $env:ROCR_VISIBLE_DEVICES = '-1'
  $runner = Start-Process ollama -ArgumentList serve -WindowStyle Hidden -PassThru
  Wait-Ready $api 'qwen3\.5:9b' $runner
}
if (!(Test-Endpoint $app '<title>Tidyspot</title>')) {
  $env:VISION_PORT = "$VisionPort"
  $env:CPU_ONLY = '1'
  $web = Start-Process node -ArgumentList server.mjs -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -PassThru
  Wait-Ready $app '<title>Tidyspot</title>' $web
}
Write-Output "Tidyspot is ready at $app"
