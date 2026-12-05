<?php
/* SmokyDuck — form settings. Edit these, then upload this file to public_html/api/ */
return [
  // Where application emails go. Earlier plan: Careers → production@, quotes → sales@.
  'notify' => [
    'Career application' => 'production@smokyduckstudio.com',
    'Quote'              => 'sales@smokyduckstudio.com',
  ],
  'notify_default' => 'hello@smokyduckstudio.com',
  // Sender for the notification. Must be a real mailbox on this domain (Hostinger mail) or mail may land in spam.
  'from' => 'hello@smokyduckstudio.com',

  // Where submissions are saved. The script tries these in order and uses the first it can write to.
  // 1) a folder NEXT TO public_html (not reachable from the web), 2) public_html/api/_data (blocked by .htaccess).
  'storage' => [dirname(__DIR__, 2) . '/smokyduck-submissions', __DIR__ . '/_data'],

  'max_upload_mb' => 5,
  'rate_limit' => 6,          // max submissions per IP per 10 minutes
];
