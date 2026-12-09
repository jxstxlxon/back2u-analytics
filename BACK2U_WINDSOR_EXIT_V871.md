# BACK2U V8.7.1 – Windsor.ai Exit / Official Source Migration

**Status: partially deployed. No old sources deleted. No paid subscription authorized.**

Installed in Cloudflare: official-source-first validation before each existing Windsor Instagram/YouTube scheduled fallback or owner-open recovery. Every source is independently assessed from private D1. Seven completed days for date-based reports are required before skipping; currently unavailable metrics remain unknown, not zero.

New protected endpoint: GET /api/source-continuity (admin only), with exactly five source readiness statuses, TikTok free-mode setting, and no credentials. Status is also visible in the dashboard's System tab.

Google Apps Script source file: scripts/BACK2U_Official_Source_Controller.gs. Uses existing direct YouTube and Meta scripts, rotates official API batches every four hours, preserves current Windsor exports. GitHub cannot install Apps Script functions or triggers; the existing private Google Apps Script project must have this file deployed and the installer called there once. No connection or permissions are silently invented.

**Critical measured gaps on Dec 9, 2026:** direct YouTube video catalog is updating; YouTube_Live day table last contains Dec 6; Instagram_Live contains Dec 8 but is an export (not proof of direct Meta); Instagram_API_All official video tab last updated Nov 15; TikTok_API_All is header-only. The Cloudflare D1-specific direct-source state remains to be verified via the new protected endpoint.

**Never auto-set BACK2U_WINDSOR_TIKTOK_ONLY=true**. The official reports must pass the readiness audit and at least seven days of real side-by-side parity, with complete source backups, before permanently cancelling Windsor access. The current Worker continues the TikTok Display API/TikTok Windsor importer and its legacy 30-minute cron unchanged.

No Auth, OAuth, D1 schema, subscriber totals, existing Sheets, cron schedule or secret configuration changed.