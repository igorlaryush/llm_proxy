Write-Host "==================================================="
Write-Host "Deploying LLM Proxy..."
Write-Host "==================================================="

gcloud run deploy llm-proxy `
  --source . `
  --region europe-west1 `
  --project ghost-assistant-mvp-2026 `
  --quiet

Write-Host "==================================================="
Write-Host "Done! App is at https://llm-proxy-212096550247.europe-west1.run.app"
Write-Host "==================================================="
