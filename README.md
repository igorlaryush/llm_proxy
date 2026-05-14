# LLM Proxy Chatbot

Это прокси-сервер и веб-интерфейс для безопасного использования OpenRouter API без включения VPN.

## Структура
- `backend/` - FastAPI приложение (прокси)
- `frontend/` - React приложение (интерфейс чата)

## Локальный запуск

### Бэкенд
1. Перейдите в папку `backend`
2. Создайте файл `.env` и добавьте туда ваш ключ:
   ```env
   OPENROUTER_API_KEY=sk-or-v1-...
   PROXY_PASSWORD=your_secret_password
   ```
3. Установите зависимости: `pip install -r requirements.txt`
4. Запустите сервер: `uvicorn main:app --reload` (будет доступен на http://localhost:8000)

### Фронтенд
1. Перейдите в папку `frontend`
2. Установите зависимости: `npm install`
3. Запустите сервер: `npm run dev`

## Деплой в Google Cloud Run (Бэкенд)

1. Установите [Google Cloud SDK](https://cloud.google.com/sdk/docs/install)
2. Авторизуйтесь: `gcloud auth login`
3. Выберите проект: `gcloud config set project YOUR_PROJECT_ID`
4. Перейдите в папку `backend`
5. Запустите деплой:
   ```bash
   gcloud run deploy llm-proxy-backend \
     --source . \
     --region europe-west1 \
     --allow-unauthenticated \
     --set-env-vars="OPENROUTER_API_KEY=your_openrouter_key,PROXY_PASSWORD=your_secret_password"
   ```
   
*Примечание: Вы также можете использовать Google Cloud Secret Manager для более безопасного хранения ключей.*

## Деплой Фронтенда (Vercel / Netlify)

1. Загрузите код в GitHub репозиторий.
2. Подключите репозиторий в Vercel или Netlify.
3. Укажите `Root Directory` как `frontend`.
4. Добавьте переменную окружения `VITE_API_URL` со ссылкой на ваш развернутый бэкенд в Cloud Run (например, `https://llm-proxy-backend-xyz.a.run.app`).
