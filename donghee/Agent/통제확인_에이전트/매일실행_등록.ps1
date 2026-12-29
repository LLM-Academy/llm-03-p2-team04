# 매주 월요일 아침 9시에 확인할 때가 된 구청을 알려 주도록 윈도우 작업 스케줄러에 등록한다. 구청에는 접속하지 않는다.
# 파일 이름은 예전 그대로 두었다. 매일 확인은 하지 않는다(2026-12-29).
# 지우기: Unregister-ScheduledTask -TaskName "BussanTrailCheck"
$ErrorActionPreference = "Stop"
$node = (Get-Command node).Source
$run = "& '$node' agent.mjs 할일 *>> '결과\실행기록.log'; Start-Process notepad '결과\오늘의통제.md'"
$action = New-ScheduledTaskAction -Execute "powershell.exe" -WorkingDirectory $PSScriptRoot -Argument "-NoProfile -WindowStyle Hidden -Command `"$run`""
$trigger = New-ScheduledTaskTrigger -Weekly -DaysOfWeek Monday -At "09:00"
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 10)
Register-ScheduledTask -TaskName "BussanTrailCheck" -Action $action -Trigger $trigger -Settings $settings -Description "부싼 통제 고시 확인 알림" | Out-Null
Write-Output "등록했습니다. 매주 월요일 09:00에 할 일을 띄웁니다(컴퓨터가 꺼져 있었다면 켠 뒤에 실행)."
