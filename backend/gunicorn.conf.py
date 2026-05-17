import os

bind = "127.0.0.1:8000"
workers = 1
worker_class = "uvicorn.workers.UvicornWorker"
timeout = 300
keepalive = 65
max_requests = 100
max_requests_jitter = 10
accesslog = "-"
errorlog = "-"
loglevel = "info"