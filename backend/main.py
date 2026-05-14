import os
import json
from fastapi import FastAPI, Depends, HTTPException, Header, Request
from fastapi.responses import StreamingResponse, FileResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import httpx
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="LLM Proxy Chatbot")

# CORS setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configuration
OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY", "")
PROXY_PASSWORD = os.getenv("PROXY_PASSWORD", "secret123")
OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"

def verify_password(x_proxy_password: str = Header(None)):
    if not x_proxy_password or x_proxy_password != PROXY_PASSWORD:
        raise HTTPException(status_code=401, detail="Unauthorized: Invalid proxy password")
    return x_proxy_password

@app.post("/api/chat")
async def chat_proxy(request: Request, _=Depends(verify_password)):
    if not OPENROUTER_API_KEY:
        raise HTTPException(status_code=500, detail="OpenRouter API key is not configured")
        
    try:
        body = await request.json()
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid JSON body")
        
    # Ensure stream is true for SSE
    body["stream"] = True
    
    headers = {
        "Authorization": f"Bearer {OPENROUTER_API_KEY}",
        "Content-Type": "application/json",
        "HTTP-Referer": "https://github.com/llm-proxy", # OpenRouter recommends this
        "X-Title": "LLM Proxy Chatbot" # OpenRouter recommends this
    }
    
    async def stream_generator():
        async with httpx.AsyncClient() as client:
            try:
                async with client.stream("POST", OPENROUTER_URL, json=body, headers=headers, timeout=60.0) as response:
                    if response.status_code != 200:
                        error_detail = await response.aread()
                        yield f"data: {json.dumps({'error': f'OpenRouter API Error: {response.status_code}', 'details': error_detail.decode()})}\n\n"
                        return
                    
                    async for chunk in response.aiter_bytes():
                        yield chunk
            except Exception as e:
                yield f"data: {json.dumps({'error': 'Proxy Connection Error', 'details': str(e)})}\n\n"
                    
    return StreamingResponse(stream_generator(), media_type="text/event-stream")

# Serve static files for the frontend
static_dir = os.path.join(os.path.dirname(__file__), "static")
if os.path.exists(static_dir):
    app.mount("/", StaticFiles(directory=static_dir, html=True), name="static")
else:
    @app.get("/")
    def read_root():
        return {"status": "ok", "message": "LLM Proxy Chatbot API is running. Frontend not found."}

