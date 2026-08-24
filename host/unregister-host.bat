@echo off
echo Unregistering Firefox Native Messaging Host: local_ai_context_manager...
reg delete "HKCU\Software\Mozilla\NativeMessagingHosts\local_ai_context_manager" /f
if %ERRORLEVEL% equ 0 (
    echo Unregistration successful.
) else (
    echo Host was not registered or failed to unregister.
)
pause

