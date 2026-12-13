$ErrorActionPreference = "Stop"

$port = 8000
$baseDir = (Resolve-Path "$PSScriptRoot\..").Path
$dataDir = Join-Path $baseDir "Data"
$usersFile = Join-Path $dataDir "users.json"
$catsFile = Join-Path $dataDir "categories.json"

if (-not (Test-Path $dataDir)) { New-Item -ItemType Directory -Force -Path $dataDir | Out-Null }
if (-not (Test-Path $usersFile)) { [System.IO.File]::WriteAllText($usersFile, "{}", [System.Text.Encoding]::UTF8) }
if (-not (Test-Path $catsFile)) { [System.IO.File]::WriteAllText($catsFile, "[]", [System.Text.Encoding]::UTF8) }

function Send-Json($response, $status, $obj) {
    $json = $obj | ConvertTo-Json -Depth 30 -Compress
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
    $response.StatusCode = $status
    $response.ContentType = "application/json; charset=utf-8"
    $response.ContentLength64 = $bytes.Length
    $response.OutputStream.Write($bytes, 0, $bytes.Length)
    $response.Close()
}

function Read-Body($request) {
    $reader = New-Object System.IO.StreamReader($request.InputStream, [System.Text.Encoding]::UTF8)
    try { return $reader.ReadToEnd() } finally { $reader.Close() }
}

function Get-Hash($text) {
    $sha = [System.Security.Cryptography.SHA256]::Create()
    try {
        $bytes = [System.Text.Encoding]::UTF8.GetBytes([string]$text)
        return ([BitConverter]::ToString($sha.ComputeHash($bytes))).Replace("-", "").ToLowerInvariant()
    } finally { $sha.Dispose() }
}

function New-Token() {
    return [Guid]::NewGuid().ToString("N") + [Guid]::NewGuid().ToString("N")
}

function Safe-Name($name) {
    if ($null -eq $name) { return "" }
    return ([string]$name -replace '[\\/:*?"<>|]', '_').Trim()
}

function Is-ValidId($id) {
    if ([string]::IsNullOrWhiteSpace($id)) { return $false }
    return ([string]$id -match '^[A-Za-z0-9_-]+$')
}

function Require-Auth($request) {
    $token = $request.Headers["X-Auth-Token"]
    if ([string]::IsNullOrWhiteSpace($token)) { return $null }
    if ($sessions.ContainsKey($token)) { return $sessions[$token] }
    return $null
}

# In-memory sessions are intentional for this offline/local application.
$sessions = @{}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$port/")
$listener.Start()

Write-Host "TARKAKOSHA running on http://localhost:$port/" -ForegroundColor Green
Start-Process "http://localhost:$port/"

try {
    while ($listener.IsListening) {
        $context = $listener.GetContext()
        $request = $context.Request
        $response = $context.Response

        try {
            $urlPath = $request.Url.LocalPath

            # Never expose account credentials or arbitrary server files.
            if ($urlPath -match '(?i)(^|/)users\.json$' -or $urlPath -match '(?i)\.\.') {
                Send-Json $response 403 @{success=$false; message="Forbidden."}
                continue
            }

            if ($urlPath -eq "/api/data" -and $request.HttpMethod -eq "GET") {
                $cats = @()
                if (Test-Path $catsFile) {
                    $parsedCats = ConvertFrom-Json ([System.IO.File]::ReadAllText($catsFile, [System.Text.Encoding]::UTF8))
                    if ($null -ne $parsedCats) {
                        if ($parsedCats -is [array]) { $cats = @($parsedCats) } else { $cats = @($parsedCats) }
                    }
                }

                $granthas = @()
                $jsonFiles = Get-ChildItem -Path $dataDir -Filter "*.json" -Recurse -File |
                    Where-Object { $_.FullName -ne $usersFile -and $_.FullName -ne $catsFile }

                foreach ($f in $jsonFiles) {
                    try {
                        $obj = ConvertFrom-Json ([System.IO.File]::ReadAllText($f.FullName, [System.Text.Encoding]::UTF8))
                        if ($null -ne $obj) { $granthas += $obj }
                    } catch {
                        Write-Warning "Skipping invalid JSON: $($f.FullName)"
                    }
                }
                Send-Json $response 200 @{categories=$cats; granthas=$granthas}
                continue
            }

            if ($urlPath -eq "/api/auth" -and $request.HttpMethod -eq "POST") {
                $payload = ConvertFrom-Json (Read-Body $request)
                $usersObj = ConvertFrom-Json ([System.IO.File]::ReadAllText($usersFile, [System.Text.Encoding]::UTF8))
                if ($null -eq $usersObj) { $usersObj = [pscustomobject]@{} }

                $uid = ([string]$payload.uid).Trim()
                $pwd = [string]$payload.pwd
                $email = ([string]$payload.email).Trim()
                $res = @{success=$false; message="Action failed."}

                if ($uid -notmatch '^[A-Za-z0-9_-]{2,64}$') {
                    $res.message = "Invalid User ID. Use 2-64 letters, numbers, _ or -."
                    Send-Json $response 400 $res
                    continue
                }

                if ($payload.action -eq "register") {
                    if ($pwd.Length -lt 4) {
                        $res.message = "Password must contain at least 4 characters."
                    } elseif ([string]::IsNullOrWhiteSpace($email) -or $email -notmatch '^[^@\s]+@[^@\s]+\.[^@\s]+$') {
                        $res.message = "Valid email is required."
                    } elseif ($usersObj.PSObject.Properties.Name -contains $uid) {
                        $res.message = "User ID already exists."
                    } else {
                        $usersObj | Add-Member -NotePropertyName $uid -NotePropertyValue @{
                            pwd_hash = Get-Hash $pwd
                            email = $email
                        }
                        [System.IO.File]::WriteAllText($usersFile, ($usersObj | ConvertTo-Json -Depth 5), [System.Text.Encoding]::UTF8)
                        $token = New-Token
                        $sessions[$token] = $uid
                        $res = @{success=$true; message="पञ्जीकरणं सफलम्!"; token=$token}
                    }
                }
                elseif ($payload.action -eq "login") {
                    if ($usersObj.PSObject.Properties.Name -contains $uid) {
                        $user = $usersObj.PSObject.Properties[$uid].Value
                        $valid = $false
                        if ($null -ne $user.pwd_hash) {
                            $valid = ((Get-Hash $pwd) -eq [string]$user.pwd_hash)
                        } elseif ($null -ne $user.pwd) {
                            # Backward compatibility for the existing local users.json.
                            $valid = ([string]$user.pwd -eq $pwd)
                            if ($valid) {
                                $user | Add-Member -NotePropertyName pwd_hash -NotePropertyValue (Get-Hash $pwd) -Force
                                $user.PSObject.Properties.Remove("pwd")
                                [System.IO.File]::WriteAllText($usersFile, ($usersObj | ConvertTo-Json -Depth 5), [System.Text.Encoding]::UTF8)
                            }
                        }
                        if ($valid) {
                            $token = New-Token
                            $sessions[$token] = $uid
                            $res = @{success=$true; message="प्रवेशः सफलः!"; token=$token}
                        } else { $res.message = "Invalid credentials." }
                    } else { $res.message = "Invalid credentials." }
                }
                elseif ($payload.action -eq "reset") {
                    if ($pwd.Length -lt 4) {
                        $res.message = "New password must contain at least 4 characters."
                    } elseif ($usersObj.PSObject.Properties.Name -contains $uid) {
                        $user = $usersObj.PSObject.Properties[$uid].Value
                        if ([string]$user.email -eq $email) {
                            $user | Add-Member -NotePropertyName pwd_hash -NotePropertyValue (Get-Hash $pwd) -Force
                            if ($user.PSObject.Properties.Name -contains "pwd") { $user.PSObject.Properties.Remove("pwd") }
                            [System.IO.File]::WriteAllText($usersFile, ($usersObj | ConvertTo-Json -Depth 5), [System.Text.Encoding]::UTF8)
                            $token = New-Token
                            $sessions[$token] = $uid
                            $res = @{success=$true; message="गुप्तशब्दः सफलतया परिवर्तितः।"; token=$token}
                        } else { $res.message = "User ID and Email do not match." }
                    } else { $res.message = "User ID and Email do not match." }
                } else {
                    $res.message = "Unknown authentication action."
                }

                Send-Json $response 200 $res
                continue
            }

            if ($urlPath -eq "/api/add_category" -and $request.HttpMethod -eq "POST") {
                if (-not (Require-Auth $request)) {
                    Send-Json $response 401 @{success=$false; message="सम्पादनाय प्रवेशः आवश्यकः।"}
                    continue
                }
                $payload = ConvertFrom-Json (Read-Body $request)
                $newId = Safe-Name $payload.id
                $name = ([string]$payload.name_sa).Trim()

                if (-not (Is-ValidId $newId) -or [string]::IsNullOrWhiteSpace($name)) {
                    Send-Json $response 400 @{success=$false; message="Invalid category."}
                    continue
                }

                $cats = @()
                $parsed = ConvertFrom-Json ([System.IO.File]::ReadAllText($catsFile, [System.Text.Encoding]::UTF8))
                if ($null -ne $parsed) { if ($parsed -is [array]) {$cats=@($parsed)} else {$cats=@($parsed)} }

                if ($cats | Where-Object { $_.id -eq $newId -or $_.name_sa -eq $name }) {
                    Send-Json $response 409 @{success=$false; message="This category already exists."}
                    continue
                }

                New-Item -ItemType Directory -Force -Path (Join-Path $dataDir $newId) | Out-Null
                $cats += [pscustomobject]@{id=$newId; name_sa=$name}
                $tmp = "$catsFile.tmp"
                [System.IO.File]::WriteAllText($tmp, ($cats | ConvertTo-Json -Depth 10), [System.Text.Encoding]::UTF8)
                Move-Item -Force $tmp $catsFile
                Send-Json $response 200 @{success=$true; message="विभागरचना सफला!"}
                continue
            }

            if ($urlPath -eq "/api/delete_node" -and $request.HttpMethod -eq "POST") {
                if (-not (Require-Auth $request)) { Send-Json $response 401 @{success=$false; message="सम्पादनाय प्रवेशः आवश्यकः।"}; continue }
                $payload = ConvertFrom-Json (Read-Body $request)
                $catId = Safe-Name $payload.category_id; $granthaId = Safe-Name $payload.id
                if (-not (Is-ValidId $catId) -or -not (Is-ValidId $granthaId)) { Send-Json $response 400 @{success=$false; message="Invalid grantha."}; continue }
                $path = @($payload.path | ForEach-Object { ([string]$_).Trim() } | Where-Object { $_ -ne "" })
                $filePath = Join-Path $dataDir "$catId\$granthaId\$granthaId.json"
                if (-not (Test-Path $filePath)) { Send-Json $response 404 @{success=$false; message="Grantha not found."}; continue }
                $g = ConvertFrom-Json ([System.IO.File]::ReadAllText($filePath,[System.Text.Encoding]::UTF8))
                $oldNodes = @($g.nodes)
                $keep = @()
                foreach ($n in $oldNodes) {
                    $np = @($n.path)
                    $isDescendant = $false
                    if ($np.Count -ge $path.Count) {
                        $same = $true
                        for ($i=0; $i -lt $path.Count; $i++) { if ([string]$np[$i] -ne [string]$path[$i]) { $same=$false; break } }
                        $isDescendant = $same
                    }
                    if (-not $isDescendant) { $keep += $n }
                }
                $g.nodes = $keep
                if ($keep.Count -eq 0) {
                    Remove-Item -Force $filePath
                    $dir = Split-Path $filePath -Parent
                    if (Test-Path $dir) { Remove-Item -Force $dir -Recurse }
                } else {
                    $tmp="$filePath.tmp"; [System.IO.File]::WriteAllText($tmp,($g|ConvertTo-Json -Depth 30),[System.Text.Encoding]::UTF8); Move-Item -Force $tmp $filePath
                }
                Send-Json $response 200 @{success=$true; message="ಹಂತ ಮತ್ತು ಅದರ ಉಪಹಂತಗಳು ಅಳಿಸಲ್ಪಟ್ಟವು."}; continue
            }

            if ($urlPath -eq "/api/delete_grantha" -and $request.HttpMethod -eq "POST") {
                if (-not (Require-Auth $request)) { Send-Json $response 401 @{success=$false; message="सम्पादनाय प्रवेशः आवश्यकः।"}; continue }
                $payload=ConvertFrom-Json (Read-Body $request); $catId=Safe-Name $payload.category_id; $granthaId=Safe-Name $payload.id
                if (-not (Is-ValidId $catId) -or -not (Is-ValidId $granthaId)) { Send-Json $response 400 @{success=$false; message="Invalid grantha."}; continue }
                $dir=Join-Path $dataDir "$catId\$granthaId"; $file=Join-Path $dir "$granthaId.json"
                if (-not (Test-Path $file)) { Send-Json $response 404 @{success=$false; message="Grantha not found."}; continue }
                Remove-Item -Force $dir -Recurse
                Send-Json $response 200 @{success=$true; message="ग्रन्थः सफलतया अऴಿಸಲ್ಪಟ್ಟನು."}; continue
            }

            if ($urlPath -eq "/api/save" -and $request.HttpMethod -eq "POST") {
                if (-not (Require-Auth $request)) {
                    Send-Json $response 401 @{success=$false; message="सम्पादनाय प्रवेशः आवश्यकः।"}
                    continue
                }

                $payload = ConvertFrom-Json (Read-Body $request)
                $catId = Safe-Name $payload.category_id
                $granthaId = Safe-Name $payload.id

                if (-not (Is-ValidId $catId) -or -not (Is-ValidId $granthaId)) {
                    Send-Json $response 400 @{success=$false; message="Invalid category or grantha ID."}
                    continue
                }
                if ([string]::IsNullOrWhiteSpace([string]$payload.name_sa)) {
                    Send-Json $response 400 @{success=$false; message="Grantha name is required."}
                    continue
                }

                $edit = $payload._edit
                if ($null -ne $edit) {
                    $oldCat = Safe-Name $edit.old_category_id
                    $oldId = Safe-Name $edit.old_id
                    if (Is-ValidId $oldCat -and Is-ValidId $oldId) {
                        $oldFile = Join-Path $dataDir "$oldCat\$oldId\$oldId.json"
                        $targetFile = Join-Path $dataDir "$catId\$granthaId\$granthaId.json"
                        if ($oldFile -ne $targetFile -and (Test-Path $oldFile)) {
                            Remove-Item -Force $oldFile
                            $oldDir = Split-Path $oldFile -Parent
                            if (Test-Path $oldDir) {
                                $left = @(Get-ChildItem $oldDir -Force)
                                if ($left.Count -eq 0) { Remove-Item -Force $oldDir }
                            }
                        }
                    }
                    $payload.PSObject.Properties.Remove("_edit")
                }

                $targetDir = Join-Path $dataDir "$catId\$granthaId"
                New-Item -ItemType Directory -Force -Path $targetDir | Out-Null
                $filePath = Join-Path $targetDir "$granthaId.json"
                $rawJson = $payload | ConvertTo-Json -Depth 30
                $tmp = "$filePath.tmp"
                [System.IO.File]::WriteAllText($tmp, $rawJson, [System.Text.Encoding]::UTF8)
                Move-Item -Force $tmp $filePath

                Send-Json $response 200 @{success=$true; message="सफलतापूर्वकं रक्षितम्!"}
                continue
            }

            if ($request.HttpMethod -ne "GET") {
                Send-Json $response 405 @{success=$false; message="Method not allowed."}
                continue
            }

            if ($urlPath -eq "/") { $urlPath = "/index.html" }
            $relative = $urlPath.TrimStart("/") -replace '/', '\'
            $localFilePath = [System.IO.Path]::GetFullPath((Join-Path $baseDir $relative))
            $baseFull = [System.IO.Path]::GetFullPath($baseDir).TrimEnd('\') + '\'

            if (-not $localFilePath.StartsWith($baseFull, [System.StringComparison]::OrdinalIgnoreCase)) {
                Send-Json $response 403 @{success=$false; message="Forbidden."}
                continue
            }
            if ($localFilePath -match '(?i)\\users\.json$') {
                Send-Json $response 403 @{success=$false; message="Forbidden."}
                continue
            }

            if (Test-Path $localFilePath -PathType Leaf) {
                $ext = [System.IO.Path]::GetExtension($localFilePath).ToLowerInvariant()
                $mime = switch ($ext) {
                    ".html" { "text/html; charset=utf-8" }
                    ".css"  { "text/css; charset=utf-8" }
                    ".js"   { "application/javascript; charset=utf-8" }
                    ".json" { "application/json; charset=utf-8" }
                    default { "application/octet-stream" }
                }
                $response.StatusCode = 200
                $response.ContentType = $mime
                $bytes = [System.IO.File]::ReadAllBytes($localFilePath)
                $response.ContentLength64 = $bytes.Length
                $response.OutputStream.Write($bytes, 0, $bytes.Length)
            } else {
                $response.StatusCode = 404
            }
            $response.Close()
        } catch {
            Write-Warning "Request error: $($_.Exception.Message)"
            try { Send-Json $response 500 @{success=$false; message="Internal server error."} } catch {}
        }
    }
} finally {
    if ($listener.IsListening) { $listener.Stop() }
}
