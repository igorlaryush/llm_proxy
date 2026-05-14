@echo off
chcp 65001 >nul
echo ===================================================
echo 🚀 Начинаем деплой LLM Proxy в Google Cloud Run...
echo ===================================================

gcloud run deploy llm-proxy ^
  --source . ^
  --region europe-west1 ^
  --project ghost-assistant-mvp-2026 ^
  --quiet

echo.
echo ===================================================
echo ✅ Деплой успешно завершен!
echo 🌐 Ваше приложение доступно по адресу: 
echo https://llm-proxy-212096550247.europe-west1.run.app
echo ===================================================
pause
