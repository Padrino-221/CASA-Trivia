# This workstation's local preview

The app is available at http://localhost:4317 while the preview is running. Player signup works immediately. No default quiz-master password is installed.

The ignored `.env` points to a separate, empty development database on localhost port 55432. This PostgreSQL cluster uses local trust authentication and listens only on 127.0.0.1; use it only for development.

To create your quiz-master account, open PowerShell in this project and run:

```powershell
$env:MASTER_USERNAME = 'quizmaster'
$env:MASTER_PASSWORD = Read-Host 'Choose your password (10–128 characters)'
npm run master:create
Remove-Item Env:MASTER_PASSWORD
```

Sign in through the app with those credentials. Public signup creates player accounts.

If you restart this workstation, start its development database before running the app:

```powershell
& 'C:/Program Files/PostgreSQL/17/bin/pg_ctl.exe' -D "$PWD/.local-postgres" -l "$PWD/.local-postgres/server.log" -o '-p 55432 -h 127.0.0.1' start
npm run dev
```

Stop the app with Ctrl+C. Stop this database when no longer needed:

```powershell
& 'C:/Program Files/PostgreSQL/17/bin/pg_ctl.exe' -D "$PWD/.local-postgres" stop
```

For a different computer or production deployment, follow README.md with your own PostgreSQL database and credentials.
