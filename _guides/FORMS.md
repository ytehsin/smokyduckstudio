# Website forms: where submissions go

Careers and Contact use `assets/js/steps.js` (one question at a time) and post to `api/submit.php` on the Hostinger hosting.

## What happens on submit
1. `api/submit.php` checks the answers, blocks bots (hidden field, same-site check, 6 tries per IP per 10 min).
2. Saves everything on the hosting, in the first folder it can write to:
   - `smokyduck-submissions/` **next to** `public_html` (not reachable from the web), or
   - `public_html/api/_data/` (blocked from the web by `api/.htaccess`).
   Inside: `careers.csv`, `quotes.csv` (one row each, opens in Excel), `json/<id>.json`, `files/<id>-resume.pdf`.
3. Emails a copy (address set in `api/config.php`: Careers → production@, client quotes → sales@, kept separate). Saving does not depend on the email.

## Deploy
Upload the `api/` folder into `public_html/api/` with FileZilla along with the rest. To read submissions, download `careers.csv` and `files/` with FileZilla.
Test once after upload: send a test application and check the CSV and the inbox.
