const SHEET_NAME = 'Tracker';
const MODEL = 'claude-haiku-4-5-20251001';

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Job Tracker')
    .addItem('Add application', 'showSidebar')
    .addToUi();
}

function showSidebar() {
  const html = HtmlService.createHtmlOutputFromFile('Sidebar').setTitle('Add application');
  SpreadsheetApp.getUi().showSidebar(html);
}

function addApplication(jdText, link) {
  jdText = (jdText || '').trim();
  link = (link || '').trim();
  if (!jdText) return { ok: false, message: 'Please paste the job description first.' };

  let fields;
  try {
    fields = extractFields(jdText);
  } catch (e) {
    return { ok: false, message: 'Extraction failed: ' + e.message };
  }

  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) return { ok: false, message: 'No sheet named "' + SHEET_NAME + '" found.' };

  const today = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const values = [
    today,                  // A Date added
    fields.company || '',   // B Company
    fields.role || '',      // C Role / title
    fields.job_id || '',    // D Job ID
    fields.location || '',  // E Location
    fields.work_mode || '', // F Work mode
    fields.salary || '',    // G Salary
    link,                   // H Application link
    inferSource(link),      // I Source
    'Saved / to apply',     // J Status
    '', '', '',             // K Contact, L Resume version, M Next action
    jdText,                 // N Job description
    '', '', ''              // O Missing skills, P Resume suggestions, Q Notes
  ];
  sheet.appendRow(values);

  const newRow = sheet.getLastRow();
  const rowRange = sheet.getRange(newRow, 1, 1, 17);
  rowRange.setFontFamily('Arial').setFontSize(11);
  rowRange.setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP);
  sheet.setRowHeightsForced(newRow, 1, 21);

  return { ok: true, message: 'Added: ' + (fields.company || 'role') + (fields.role ? ' — ' + fields.role : '') };
}

function inferSource(link) {
  if (!link) return '';
  const l = link.toLowerCase();
  if (l.indexOf('linkedin.') !== -1) return 'LinkedIn';
  if (l.indexOf('indeed.') !== -1 || l.indexOf('glassdoor.') !== -1 ||
      l.indexOf('ziprecruiter.') !== -1 || l.indexOf('monster.') !== -1) return 'Job board';
  if (l.indexOf('http') === 0) return 'Company site';
  return '';
}

function extractFields(jdText) {
  const key = PropertiesService.getScriptProperties().getProperty('ANTHROPIC_API_KEY');
  if (!key) throw new Error('No API key in Script Properties.');

  const system =
    'You extract structured data from job descriptions. ' +
    'Return ONLY a JSON object, no markdown, no code fences, no commentary. ' +
    'Keys: company, role, job_id, location, work_mode, salary. ' +
    'For work_mode return exactly one of "Onsite", "Hybrid", "Remote" only if clearly stated, else "". ' +
    'For salary copy the stated pay range/figure as written, else "". ' +
    'For job_id use the requisition/job ID if present, else "". ' +
    'For any field not clearly present use an empty string. Do not guess.';

  const res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post',
    contentType: 'application/json',
    muteHttpExceptions: true,
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    payload: JSON.stringify({
      model: MODEL,
      max_tokens: 400,
      system: system,
      messages: [{ role: 'user', content: 'Job description:\n\n' + jdText }]
    })
  });

  const code = res.getResponseCode();
  const body = res.getContentText();
  if (code !== 200) throw new Error('API returned ' + code + ': ' + body.slice(0, 300));

  const data = JSON.parse(body);
  let text = (data.content || []).map(function (b) { return b.text || ''; }).join('');
  text = text.replace(/```json/gi, '').replace(/```/g, '').trim();

  try {
    return JSON.parse(text);
  } catch (e) {
    const m = text.match(/\{[\s\S]*\}/);
    if (m) return JSON.parse(m[0]);
    throw new Error('Could not read the model response as JSON.');
  }
}