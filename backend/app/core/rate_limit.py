import time
from typing import Dict, List
from fastapi import Request, Response
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from app.core.logging import logger

class RateLimiterMiddleware(BaseHTTPMiddleware):
    """
    In-memory sliding window rate limiting middleware.
    Tracks request timestamps per client IP.
    """
    def __init__(
        self, 
        app, 
        requests_per_minute: int = 100,
        exclude_paths: List[str] = None
    ):
        super().__init__(app)
        self.requests_per_minute = requests_per_minute
        self.exclude_paths = exclude_paths or ["/docs", "/openapi.json", "/redoc"]
        # Maps client IP to a list of request timestamps
        self.ip_records: Dict[str, List[float]] = {}

    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        # Check if route is excluded
        path = request.url.path
        if any(path.startswith(excluded) for excluded in self.exclude_paths) or path == "/":
            return await call_next(request)

        # Get client IP
        # Fallback to headers in case running behind proxy
        client_ip = request.headers.get("x-forwarded-for")
        if client_ip:
            client_ip = client_ip.split(",")[0].strip()
        else:
            client_ip = request.client.host if request.client else "unknown-ip"

        current_time = time.time()
        
        # Initialize or clean up history for IP
        if client_ip not in self.ip_records:
            self.ip_records[client_ip] = []
            
        # Filter out timestamps older than 60 seconds
        self.ip_records[client_ip] = [
            t for t in self.ip_records[client_ip] 
            if current_time - t < 60
        ]
        
        # Check rate limit
        if len(self.ip_records[client_ip]) >= self.requests_per_minute:
            logger.warning(f"Rate limit exceeded for client: {client_ip} on path: {path}")
            return JSONResponse(
                status_code=429,
                content={"detail": "Too many requests. Please try again after some time."}
            )
            
        # Record request timestamp
        self.ip_records[client_ip].append(current_time)
        return await call_next(request)
