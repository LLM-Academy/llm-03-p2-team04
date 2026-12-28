# 매일 아침 7시에 통제 확인 에이전트를 실행하도록 윈도우 작업 스케줄러에 등록한다.
# 지우기: Unregister-ScheduledTask -TaskName "BussanTrailCheck"
$ErrorActionPreference = "Stop"
$node = (Get-Command node).Source
$run = "& '$node' agent.mjs *>> '결과\실행기록.log'"
$action = New-ScheduledTaskAction -Execute "powershell.exe" -WorkingDirectory $PSScriptRoot -Argument "-NoProfile -WindowStyle Hidden -Command `"$run`""
$trigger = New-ScheduledTaskTrigger -Daily -At "07:00"
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 30)
Register-ScheduledTask -TaskName "BussanTrailCheck" -Action $action -Trigger $trigger -Settings $settings -Description "부싼 등산로 통제 확인" | Out-Null
Write-Output "등록했습니다. 매일 07:00에 실행합니다(컴퓨터가 꺼져 있었다면 켠 뒤에 실행)."
