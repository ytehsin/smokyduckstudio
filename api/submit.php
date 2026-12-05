<?php
/* SmokyDuck — saves every website form submission on the hosting, then emails a copy.
   Saved to <storage>/:
     careers.csv / quotes.csv     one row per submission (opens in Excel / Google Sheets)
     json/<id>.json               the full submission
     files/<id>-resume.pdf        uploaded resumes
   Called by assets/js/steps.js with a normal multipart POST. Answers JSON {ok, id} or {ok:false, error}. */
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function out(int $code, array $body): void { http_response_code($code); echo json_encode($body); exit; }
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') out(405, ['ok' => false, 'error' => 'Method not allowed.']);

$cfg = require __DIR__ . '/config.php';

/* same-site only (blocks other websites posting into the form) */
$host = $_SERVER['HTTP_HOST'] ?? '';
$origin = $_SERVER['HTTP_ORIGIN'] ?? ($_SERVER['HTTP_REFERER'] ?? '');
if ($origin !== '' && parse_url($origin, PHP_URL_HOST) !== $host) out(403, ['ok' => false, 'error' => 'Not allowed.']);

/* honeypot: bots fill the hidden field; pretend it worked */
if (!empty($_POST['website_hp'])) out(200, ['ok' => true, 'id' => 'x']);

/* storage folder */
$dir = null;
foreach ($cfg['storage'] as $d) {
  if ((is_dir($d) || @mkdir($d, 0750, true)) && is_writable($d)) { $dir = $d; break; }
}
if (!$dir) out(500, ['ok' => false, 'error' => 'We couldn\'t save that right now.']);
foreach (['json', 'files', 'rate'] as $sub) if (!is_dir("$dir/$sub")) @mkdir("$dir/$sub", 0750, true);
if (!file_exists("$dir/.htaccess")) @file_put_contents("$dir/.htaccess", "Require all denied\n");

/* simple rate limit per IP */
$ip = $_SERVER['REMOTE_ADDR'] ?? '0';
$rf = "$dir/rate/" . hash('sha256', $ip) . '.txt';
$now = time();
$hits = array_filter(array_map('intval', @file($rf, FILE_IGNORE_NEW_LINES) ?: []), fn($t) => $t > $now - 600);
if (count($hits) >= (int)$cfg['rate_limit']) out(429, ['ok' => false, 'error' => 'Too many tries. Please wait a few minutes.']);
$hits[] = $now; @file_put_contents($rf, implode("\n", $hits));

/* read fields (arrays like skills[] / languages are joined) */
function field(string $k, int $max = 2000): string {
  $v = $_POST[$k] ?? '';
  if (is_array($v)) $v = implode(', ', array_filter(array_map('trim', array_map('strval', $v))));
  $v = trim(str_replace("\0", '', (string)$v));
  return mb_substr($v, 0, $max);
}
$type = field('formType', 60) ?: 'Website form';
$known = ['Career application' => 'careers', 'Quote' => 'quotes'];
$slug = $known[$type] ?? 'other';

$schemas = [
  'careers' => ['joinAs', 'skills', 'languages', 'studio', 'experience', 'availability', 'availableFrom', 'unavailable', 'demoLink', 'message', 'company', 'name', 'email', 'phone', 'city', 'consent'],
  'quotes'  => ['need', 'services', 'mode', 'sourceLanguage', 'targetLanguages', 'length', 'deadline', 'link', 'message', 'company', 'name', 'email', 'phone', 'consent'],
  'other'   => ['name', 'email', 'message'],
];
$d = [];
foreach ($schemas[$slug] as $k) $d[$k] = field($k, $k === 'message' ? 5000 : 500);

/* validation */
$errs = [];
if ($d['name'] === '') $errs[] = 'name';
if (!filter_var($d['email'], FILTER_VALIDATE_EMAIL)) $errs[] = 'email';
if (isset($d['consent']) && $d['consent'] !== 'yes') $errs[] = 'consent';
if ($slug === 'careers') {
  if ($d['skills'] === '') $errs[] = 'skills';
  if ($d['languages'] === '') $errs[] = 'languages';
  if ($d['demoLink'] !== '' && !preg_match('~^https?://~i', $d['demoLink'])) $errs[] = 'demo link';
}
if ($slug === 'quotes') {
  if ($d['message'] === '') $errs[] = 'project details';
  if ($d['link'] !== '' && !preg_match('~^https?://~i', $d['link'])) $errs[] = 'link';
}
if ($errs) out(422, ['ok' => false, 'error' => 'Please check: ' . implode(', ', $errs) . '.']);

$id = date('Ymd-His') . '-' . bin2hex(random_bytes(3));

/* resume upload (careers) */
$resume = '';
if (!empty($_FILES['resume']) && ($_FILES['resume']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
  $f = $_FILES['resume'];
  if ($f['error'] !== UPLOAD_ERR_OK || $f['size'] > $cfg['max_upload_mb'] * 1048576) out(422, ['ok' => false, 'error' => 'The resume must be under ' . $cfg['max_upload_mb'] . ' MB.']);
  $ext = strtolower(pathinfo($f['name'], PATHINFO_EXTENSION));
  $mime = (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']);
  $okTypes = ['pdf' => ['application/pdf'], 'doc' => ['application/msword', 'application/octet-stream'], 'docx' => ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/zip', 'application/octet-stream']];
  if (!isset($okTypes[$ext]) || !in_array($mime, $okTypes[$ext], true)) out(422, ['ok' => false, 'error' => 'Please upload the resume as a PDF or Word file.']);
  $resume = "$id-resume.$ext";
  if (!move_uploaded_file($f['tmp_name'], "$dir/files/$resume")) out(500, ['ok' => false, 'error' => 'We couldn\'t save the resume.']);
  @chmod("$dir/files/$resume", 0640);
}

$row = ['id' => $id, 'submittedAt' => date('c'), 'formType' => $type] + $d + ($slug === 'careers' ? ['resumeFile' => $resume] : []) + ['page' => field('page', 200), 'ip' => $ip];

/* save: full JSON + one CSV row */
file_put_contents("$dir/json/$id.json", json_encode($row, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), LOCK_EX);
$csv = "$dir/$slug.csv";
$new = !file_exists($csv);
$fh = fopen($csv, 'a');
if ($fh && flock($fh, LOCK_EX)) {
  if ($new) { fwrite($fh, "\xEF\xBB\xBF"); fputcsv($fh, array_keys($row)); }
  /* stop spreadsheet formulas sneaking in through form text */
  fputcsv($fh, array_map(fn($v) => preg_match('/^[=+\-@\t\r]/', (string)$v) ? "'" . $v : $v, array_values($row)));
  flock($fh, LOCK_UN); fclose($fh);
}

/* email copy (saving already succeeded, so a mail failure doesn't fail the form) */
$to = $cfg['notify'][$type] ?? $cfg['notify_default'];
$clean = fn($s) => preg_replace('/[\r\n]+/', ' ', $s);
$subject = '[' . ($slug === 'careers' ? 'Career' : ($slug === 'quotes' ? 'Quote' : 'Website')) . '] ' . $clean($d['name']) . ($slug === 'careers' && $d['skills'] ? ' — ' . $clean($d['skills']) : '') . ($slug === 'quotes' ? ' — ' . $clean($d['services'] ?: $d['need']) . ($d['company'] ? ' (' . $clean($d['company']) . ')' : '') : '');
$lines = [];
foreach ($row as $k => $v) if ($v !== '' && $k !== 'ip') $lines[] = str_pad(ucfirst(preg_replace('/([A-Z])/', ' $1', $k)) . ':', 18) . ' ' . $v;
if ($resume) $lines[] = "\nResume saved on the hosting as files/$resume";
$headers = [
  'From: SmokyDuck website <' . $cfg['from'] . '>',
  'Reply-To: ' . $clean($d['name']) . ' <' . $d['email'] . '>',
  'Content-Type: text/plain; charset=UTF-8',
  'X-Mailer: smokyduck-form',
];
@mail($to, '=?UTF-8?B?' . base64_encode($subject) . '?=', implode("\n", $lines), implode("\r\n", $headers), '-f' . $cfg['from']);

out(200, ['ok' => true, 'id' => $id]);
