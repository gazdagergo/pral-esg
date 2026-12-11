# Puts the Claude API key into .env without it ever appearing in a chat or on screen.
# Run in PowerShell from the app folder:  powershell -File scripts\set-key.ps1
# It asks for the key with hidden input; paste it and press Enter.
$secure = Read-Host "Claude API key (hidden)" -AsSecureString
$key = [Runtime.InteropServices.Marshal]::PtrToStringAuto(
  [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
if (-not $key.StartsWith("sk-ant-")) { Write-Host "That does not look like a Claude key. Nothing saved."; exit 1 }
$envFile = Join-Path (Split-Path $PSScriptRoot -Parent) ".env"
$lines = @()
if (Test-Path $envFile) { $lines = Get-Content $envFile | Where-Object { $_ -notmatch '^ANTHROPIC_API_KEY=' } }
$lines += "ANTHROPIC_API_KEY=$key"
Set-Content -Path $envFile -Value $lines -Encoding ascii
Write-Host "Saved to .env (git ignores this file). Restart 'bun run dev' to use it."
