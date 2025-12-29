# Script to apply database migration for sleep factors
# Run this when your database connection is available

Write-Host "Checking database connection..." -ForegroundColor Cyan

# Test connection
$testResult = npx prisma db pull --force 2>&1

if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Database connection successful!" -ForegroundColor Green
    Write-Host "`nApplying migration..." -ForegroundColor Cyan
    
    npx prisma migrate dev --name add_sleep_factors
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "`n✓ Migration completed successfully!" -ForegroundColor Green
        Write-Host "Your database now includes sleep factor fields." -ForegroundColor Green
    } else {
        Write-Host "`n✗ Migration failed. Check the error above." -ForegroundColor Red
    }
} else {
    Write-Host "`n✗ Cannot connect to database." -ForegroundColor Red
    Write-Host "Please check:" -ForegroundColor Yellow
    Write-Host "  1. Your internet connection" -ForegroundColor Yellow
    Write-Host "  2. DATABASE_URL in .env file" -ForegroundColor Yellow
    Write-Host "  3. Neon database is not paused/suspended" -ForegroundColor Yellow
}

Write-Host "`nPress any key to exit..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
