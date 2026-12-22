# Compile the editor target. Usage: powershell -File Tools/Build.ps1 [-Engine "D:\Epic\UE_5.8"]
param([string]$Engine = $(if ($env:UE_ROOT) { $env:UE_ROOT } else { "C:\Program Files\Epic Games\UE_5.8" }))
$project = Join-Path (Split-Path $PSScriptRoot -Parent) "Volya.uproject"
$bat = Join-Path $Engine "Engine\Build\BatchFiles\Build.bat"
if (-not (Test-Path $bat)) { Write-Error "Unreal 5.8 not found at $Engine. Set UE_ROOT or pass -Engine."; exit 1 }
& $bat VolyaEditor Win64 Development "-Project=$project" -WaitMutex
exit $LASTEXITCODE
