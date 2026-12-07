$port = 8080
$prefix = "http://localhost:$port/"
$webappDir = Join-Path $PSScriptRoot "src\main\webapp"

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($prefix)

try {
    $listener.Start()
    Write-Host "=========================================================="
    Write-Host " Weather App Local Server started successfully!"
    Write-Host " URL: http://localhost:$port/"
    Write-Host " Serving files from: $webappDir"
    Write-Host " Press Ctrl+C in this terminal to stop the server."
    Write-Host "=========================================================="
} catch {
    Write-Error "Failed to start listener on $prefix : $_"
    exit 1
}

function Get-WeatherCodeDescription($code) {
    switch ($code) {
        0 { return "Clear sky" }
        1 { return "Mainly clear" }
        2 { return "Partly cloudy" }
        3 { return "Overcast" }
        45 { return "Fog" }
        48 { return "Depositing rime fog" }
        51 { return "Light drizzle" }
        53 { return "Moderate drizzle" }
        55 { return "Dense drizzle" }
        61 { return "Slight rain" }
        63 { return "Moderate rain" }
        65 { return "Heavy rain" }
        71 { return "Slight snow" }
        80 { return "Rain showers" }
        95 { return "Thunderstorm" }
        default { return "Cloudy" }
    }
}

while ($listener.IsListening) {
    try {
        $context = $listener.GetContext()
        $request = $context.Request
        $response = $context.Response
        
        $urlPath = $request.Url.LocalPath
        if ($urlPath -eq "/" -or $urlPath -eq "") {
            $urlPath = "/index.html"
        }

        # Handle POST to MyServlet
        if ($urlPath -eq "/MyServlet" -and $request.HttpMethod -eq "POST") {
            $reader = New-Object System.IO.StreamReader($request.InputStream, $request.ContentEncoding)
            $postData = $reader.ReadToEnd()
            $reader.Close()

            $city = ""
            if ($postData -match 'city=([^&]*)') {
                $city = [System.Net.WebUtility]::UrlDecode($matches[1])
            }
            if ([string]::IsNullOrWhiteSpace($city)) {
                $city = "Delhi"
            }
            $city = $city.Trim()

            # Default values
            $temp = 28
            $humidity = 60
            $wind = 12.5
            $visibility = 10
            $cloud = 20
            $condition = "Sunny"
            $cityName = $city

            try {
                # Geocode Indian city using Open-Meteo
                $geoUrl = "https://geocoding-api.open-meteo.com/v1/search?name=$([System.Uri]::EscapeDataString($city))&country_code=IN&count=1"
                $geoResp = Invoke-RestMethod -Uri $geoUrl -Method Get -TimeoutSec 5
                
                if ($geoResp.results -and $geoResp.results.Count -gt 0) {
                    $res = $geoResp.results[0]
                    $lat = $res.latitude
                    $lon = $res.longitude
                    $cityName = "$($res.name), $($res.admin1)"

                    $weatherUrl = "https://api.open-meteo.com/v1/forecast?latitude=$lat&longitude=$lon&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,cloud_cover"
                    $weatherResp = Invoke-RestMethod -Uri $weatherUrl -Method Get -TimeoutSec 5

                    if ($weatherResp.current) {
                        $temp = [math]::Round($weatherResp.current.temperature_2m)
                        $humidity = $weatherResp.current.relative_humidity_2m
                        $wind = $weatherResp.current.wind_speed_10m
                        $cloud = $weatherResp.current.cloud_cover
                        $condition = Get-WeatherCodeDescription($weatherResp.current.weather_code)
                    }
                }
            } catch {
                Write-Host "Weather API lookup error: $_"
            }

            $currentDate = (Get-Date).ToString("ddd MMM dd yyyy")
            $currentTime = (Get-Date).ToString("HH:mm")

            $jspPath = Join-Path $webappDir "index.jsp"
            $jspContent = [System.IO.File]::ReadAllText($jspPath)

            # Strip JSP tags and headers <%@ ... %> and <% ... %>
            $jspContent = $jspContent -replace '(?s)<%.*?%>', ''
            $jspContent = $jspContent.Trim()

            # Replace JSP Expression Language variables
            $rendered = $jspContent `
                -replace '\$\{city\}', [System.Net.WebUtility]::HtmlEncode($cityName) `
                -replace '\$\{temperature\}', $temp `
                -replace '\$\{date\}', $currentDate `
                -replace '\$\{currentTime\}', $currentTime `
                -replace '\$\{weatherCondition\}', $condition `
                -replace '\$\{visibility\}', $visibility `
                -replace '\$\{windSpeed\}', $wind `
                -replace '\$\{cloudCover\}', $cloud

            $buffer = [System.Text.Encoding]::UTF8.GetBytes($rendered)
            $response.ContentType = "text/html; charset=utf-8"
            $response.ContentLength64 = $buffer.Length
            $response.OutputStream.Write($buffer, 0, $buffer.Length)
            $response.OutputStream.Close()
            continue
        }

        # Handle static files
        $relativeFilePath = $urlPath.TrimStart("/").Replace("/", "\")
        $filePath = Join-Path $webappDir $relativeFilePath

        if (Test-Path $filePath -PathType Leaf) {
            $ext = [System.IO.Path]::GetExtension($filePath).ToLower()
            $mime = switch ($ext) {
                ".html" { "text/html; charset=utf-8" }
                ".css"  { "text/css; charset=utf-8" }
                ".js"   { "application/javascript; charset=utf-8" }
                ".png"  { "image/png" }
                ".jpg"  { "image/jpeg" }
                ".jpeg" { "image/jpeg" }
                ".svg"  { "image/svg+xml" }
                default { "application/octet-stream" }
            }

            $bytes = [System.IO.File]::ReadAllBytes($filePath)
            $response.ContentType = $mime
            $response.ContentLength64 = $bytes.Length
            $response.OutputStream.Write($bytes, 0, $bytes.Length)
            $response.OutputStream.Close()
        } else {
            $response.StatusCode = 404
            $notFound = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
            $response.OutputStream.Write($notFound, 0, $notFound.Length)
            $response.OutputStream.Close()
        }
    } catch {
        Write-Host "Request error: $_"
    }
}
