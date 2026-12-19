@echo off
chcp 65001 >nul
setlocal
set "ROOT=%~dp0"
set "PROJ=%ROOT%LinghaiGrove\Linghai.uproject"
set "UE=%UE_EDITOR%"
if not defined UE if exist "E:\ue5\UE_5.8\Engine\Binaries\Win64\UnrealEditor.exe" set "UE=E:\ue5\UE_5.8\Engine\Binaries\Win64\UnrealEditor.exe"
if not defined UE if exist "C:\Program Files\Epic Games\UE_5.8\Engine\Binaries\Win64\UnrealEditor.exe" set "UE=C:\Program Files\Epic Games\UE_5.8\Engine\Binaries\Win64\UnrealEditor.exe"
if not defined UE (
  echo 未找到 Unreal Engine 5.8 的 UnrealEditor.exe。
  echo 请安装 UE 5.8，或设置环境变量 UE_EDITOR 指向 UnrealEditor.exe；
  echo 也可以右键 LinghaiGrove\Linghai.uproject，选择用 UE 5.8 打开。
  pause
  exit /b 1
)
start "" "%UE%" "%PROJ%" -game -dx12 -windowed -ResX=1440 -ResY=810 -DDC=InstalledNoZenLocalFallback -nosplash -NoLiveCoding
