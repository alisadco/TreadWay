FROM python:3.13-slim
WORKDIR /e2e
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
CMD ["pytest", "-v", "--tb=short", "--junitxml=TEST-browser.xml"]
