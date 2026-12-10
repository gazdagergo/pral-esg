# Hackathon: puts the Claude API key on the Hetzner server without it appearing anywhere else.
# The key is typed hidden, sent over SSH stdin, saved to /opt/hackathon/app.env (only root can
# read it), then the live app restarts with it.  Run:  powershell -File scripts\set-server-key.ps1
$sec = Read-Host "Claude API kulcs (sk-ant-...)" -AsSecureString
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
try { $key = [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr) }
finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }
if (-not $key.StartsWith("sk-ant-")) { Write-Host "Ez nem Claude API kulcsnak tunik."; exit 1 }
$key | ssh -o BatchMode=yes hetzner-eva /opt/hackathon/set-key.sh
$key = $null
