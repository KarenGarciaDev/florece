@echo off
setlocal
set "service=%~dp0services\intelligence"
"%service%\.venv\Scripts\python.exe" "%service%\src\collect_tiktok.py" %*
