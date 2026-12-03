[CmdletBinding()]
param(
    [string]$Python,
    [string]$Weights,
    [ValidateRange(1024,65535)][int]$Port = 48795
)
$ErrorActionPreference = 'Stop'
if (-not $Python) {
    $cachedPython = Join-Path $env:USERPROFILE 'miniconda3/envs/SEAT5090/python.exe'
    if (Test-Path -LiteralPath $cachedPython) { $Python = $cachedPython }
    else { $Python = (Get-Command python -ErrorAction Stop).Source }
}
if (-not $Weights) {
    $modelCache = Join-Path $env:USERPROFILE '.cache/huggingface/hub/models--Qwen--Qwen3.5-9B'
    $refFile = Join-Path $modelCache 'refs/main'
    if (!(Test-Path -LiteralPath $refFile)) { throw 'Use -Weights to specify an installed Qwen3.5-9B snapshot.' }
    $revision = (Get-Content -Raw -LiteralPath $refFile).Trim()
    if ($revision -notmatch '^[0-9a-f]{40}$') { throw 'Invalid local model revision.' }
    $Weights = Join-Path $modelCache "snapshots/$revision"
}
if (!(Test-Path -LiteralPath (Join-Path $Weights 'model.safetensors.index.json'))) {
    throw 'Qwen model weights were not found at the supplied path.'
}
$gateway = Join-Path $PSScriptRoot 'gateway.py'
$priorOffline = $env:HF_HUB_OFFLINE
$priorTelemetry = $env:HF_HUB_DISABLE_TELEMETRY
try {
    $env:HF_HUB_OFFLINE = '1'
    $env:HF_HUB_DISABLE_TELEMETRY = '1'
    & $Python -u $gateway --port $Port --local-weights $Weights
    if ($LASTEXITCODE) {throw "Dialogue service exited with status $LASTEXITCODE."}
} finally {
    $env:HF_HUB_OFFLINE = $priorOffline
    $env:HF_HUB_DISABLE_TELEMETRY = $priorTelemetry
}
