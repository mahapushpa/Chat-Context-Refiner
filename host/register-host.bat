@echo off
echo Registering Firefox Native Messaging Host: local_ai_context_manager...
reg add "HKCU\Software\Mozilla\NativeMessagingHosts\local_ai_context_manager" /ve /t REG_SZ /d "%~dp0local_ai_context_manager.json" /f
if %ERRORLEVEL% equ 0 (
    echo Registration successful.
) else (
    echo Registration failed.
)
pause

