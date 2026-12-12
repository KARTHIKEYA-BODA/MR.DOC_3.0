// Pure data-path checks using the actual app functions, without a browser/model.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
function section(start, end) {
  const a = source.indexOf(start);
  const b = source.indexOf(end, a);
  assert.ok(a >= 0 && b > a, `Missing app function section: ${start}`);
  return source.slice(a, b);
}
const context = vm.createContext({});
vm.runInContext([
  'const S = { records: [] };',
  section('const esc =', 'let statusTimer;'),
  section('function comparableLabNumber(', 'function renderLabTrendComparisons('),
  section('function applyReviewedLabValue(', 'function openOcrReview('),
  'globalThis.api = { normalizeRecord, htmlData, buildLabTrendGroups, applyReviewedLabValue, syncReviewedRecordBundle, readMedicineReview, clearEditedMedicineCheck };',
].join('\n'), context);
const { normalizeRecord, htmlData, buildLabTrendGroups, applyReviewedLabValue, syncReviewedRecordBundle } = context.api;

test('checking a name does not verify conflicting dose instructions after save and reload', () => {
  const sample = {
    name: 'ExampleMed', strength: '5 mg', dosage: '1 tablet', frequency: 'BD',
    ocrDifferences: { strength: { first: '5 mg', second: '50 mg' } },
  };
  const review = (values, checked) => ({
    querySelector(selector) {
      const field = selector.split('"')[1];
      return { value: values[field] || '', checked: checked.includes(field) };
    },
  });
  const input = record();
  input.medicines = [context.api.readMedicineReview(review({ ...sample, strength: '' }, ['name']), sample)];
  assert.equal(input.medicines[0].userVerified, false);
  const saved = normalizeRecord(input).medicines[0];
  assert.equal(saved.checkedFields.name, 'ExampleMed');
  assert.equal(saved.ocrDifferences.strength.second, '50 mg');
  assert.ok(saved.requiredReviewFields.includes('strength'));
  const corrected = { ...sample, strength: '10 mg', dosage: '2 tablets' };
  input.medicines = [context.api.readMedicineReview(review(corrected, ['name', 'strength', 'dosage', 'frequency']), saved)];
  assert.equal(input.medicines[0].userVerified, true);
  syncReviewedRecordBundle(input);
  assert.equal(input.fhirBundle.entry[1].resource.dosageInstruction[0].text, '10 mg · 2 tablets · BD');
});

test('editing a checked medicine field clears its checkbox', () => {
  const checkbox = { checked: true };
  context.api.clearEditedMedicineCheck({
    target: { matches: () => true, closest: () => ({ querySelector: () => checkbox }) },
  });
  assert.equal(checkbox.checked, false);
});

test('prescription translation follows the corrected source through cancel, retry and reload', async () => {
  const banner = { hidden: true, querySelector: () => spinner };
  const spinner = {};
  const label = {};
  const retry = {};
  const nodes = {
    '#prescription-demo-translating': banner,
    '#prescription-demo-translating-text': label,
    '#prescription-demo-translation-retry': retry,
  };
  const requests = [];
  const scope = vm.createContext({
    AbortController,
    $: (selector) => nodes[selector],
    requestJson: (_endpoint, payload, signal) => new Promise((resolve, reject) => {
      requests.push({ payload, signal, resolve, reject });
    }),
  });
  vm.runInContext([
    'const S = { records: [] }, CONFIG = {}, inflightRecordTranslations = new Map();',
    'const PRESCRIPTION_UI_I18N = {te:{translatingBanner:"Pending"}}, activeVoiceLang = () => "te";',
    'const save = () => true; let prescriptionDemo = null;',
    section('const esc =', 'let statusTimer;'),
    section('function isRecordFullyTranslated(', 'function buildRealPrescriptionData('),
    section('function renderPrescriptionTranslationStatus(', 'async function ensureRecordTranslations('),
    'globalThis.api = { S, normalizeRecord, currentRecordTranslation, translateSingleRecord, isRecordFullyTranslated, renderPrescriptionTranslationStatus, select: (view) => prescriptionDemo = view };',
  ].join('\n'), scope);
  const api = scope.api;
  const input = api.normalizeRecord({
    ...record(), recordType: 'Prescription', title: 'Synthetic prescription',
    medicines: [{ name: 'ExampleMed', strength: '5 mg', dosage: '1 tablet', frequency: 'once daily' }],
  });
  api.S.records.push(input);
  api.select({ isSample: true });
  api.renderPrescriptionTranslationStatus();
  assert.equal(banner.hidden, true);
  api.select({ isSample: false, recordId: input.id });

  const first = api.translateSingleRecord(input, 'te');
  assert.equal(spinner.hidden, false);
  const oldSchedule = { summary: 'తెలుగు సారాంశం', medicineSchedules: ['రోజుకు ఒకసారి'] };
  input.medicines[0].frequency = 'twice daily';
  requests[0].resolve({ translation: oldSchedule });
  assert.equal(await first, false);
  assert.equal(api.currentRecordTranslation(input, 'te'), undefined);
  assert.equal(spinner.hidden, true);
  assert.equal(retry.hidden, false);

  const oldSelection = new AbortController();
  const canceled = api.translateSingleRecord(input, 'te', oldSelection.signal);
  oldSelection.abort();
  const newest = api.translateSingleRecord(input, 'te', new AbortController().signal);
  requests[1].reject(new Error('Canceled'));
  assert.equal(await canceled, false);
  assert.equal(spinner.hidden, false);
  assert.equal(requests[2].payload.record.medicines[0].frequency, 'twice daily');

  requests[2].resolve({ translation: {
    summary: oldSchedule.summary, title: 'చీటీ', diagnoses: ['నమూనా'],
    followUp: '4 రోజుల తర్వాత', medicineSchedules: ['రోజుకు రెండుసార్లు'],
  } });
  assert.equal(await newest, true);
  assert.equal(banner.hidden, true);
  const reloaded = api.normalizeRecord(JSON.parse(JSON.stringify(input)));
  assert.equal(api.isRecordFullyTranslated(reloaded, 'te'), true);
  const cached = api.currentRecordTranslation(reloaded, 'te');
  assert.equal(cached.title, 'చీటీ');
  assert.equal(cached.followUp, '4 రోజుల తర్వాత');
  assert.equal(cached.diagnoses[0], 'నమూనా');
  assert.equal(cached.medicineSchedules[0], 'రోజుకు రెండుసార్లు');
  reloaded.medicines[0].frequency = 'once daily';
  assert.equal(api.currentRecordTranslation(reloaded, 'te'), undefined);
});

function record() {
  return {
    id: 'REC-OCR-SYNTHETIC', ocrVersion: 2, recordType: 'Lab Report', summary: 'Synthetic record',
    patientName: 'Fictional patient', date: '2026-01-01',
    labTests: [{ test: 'Example Marker', value: '140', unit: 'mg/dL', status: 'HIGH', interpretation: 'Original printed flag', needsReview: true }],
    medicines: [{ name: 'ExampleMed', strength: '10 mg' }],
    fhirBundle: { entry: [
      { resource: { resourceType: 'Observation', valueQuantity: { value: 140, unit: 'mg/dL' }, interpretation: [{ text: 'HIGH' }], note: [{ text: 'OCR value awaiting confirmation against the original report.' }] } },
      { resource: { resourceType: 'MedicationRequest', medicationCodeableConcept: { text: 'Old OCR name' } } },
    ] },
  };
}

test('Telugu medicine controls retain the source value and remove only an echoed heading', () => {
  const source = { name: 'ExampleMed', strength: '5 mg', frequency: 'once daily' };
  const scope = vm.createContext({ S: { lang: 'te' }, source });
  vm.runInContext([
    section('const esc =', 'let statusTimer;'),
    section('function cleanMedicineSchedule(', 'function clearEditedMedicineCheck('),
    'globalThis.result = renderMedicineReviewFields(source);',
    'globalThis.clean = cleanMedicineSchedule;',
  ].join('\n'), scope);
  assert.match(scope.result, /ఎన్నిసార్లు.*value="once daily"/);
  assert.equal(scope.clean('ExampleMed 5 mg · రోజుకు రెండుసార్లు', source), 'రోజుకు రెండుసార్లు');
  assert.equal(scope.clean('ExampleMed 5 mg రోజుకు రెండు సార్లు · 3 రోజుల పాటు', source), 'రోజుకు రెండు సార్లు · 3 రోజుల పాటు');
  assert.equal(scope.clean('ExampleMed 50 mg · రోజుకు రెండుసార్లు', source), 'ExampleMed 50 mg · రోజుకు రెండుసార్లు');
});

test('restoring an uploaded prescription selects the exact surviving record without narration', () => {
  const scope = vm.createContext({});
  vm.runInContext([
    'const S = {}; const personalRecords = () => [{id:"other"}, {id:"rx"}];',
    'const buildRealPrescriptionData = (record) => record;',
    'const renderPrescriptionCardView = (record, audio, restoring) => { globalThis.result = {id:record.id, audio, restoring}; };',
    section('function restorePrescriptionRoute(', 'function openPrescriptionDemo('),
    'globalThis.restored = restorePrescriptionRoute({mrdocPage:"prescription-demo", prescriptionRecordId:"rx"});',
    'globalThis.missing = restorePrescriptionRoute({mrdocPage:"prescription-demo", prescriptionRecordId:"missing"});',
  ].join('\n'), scope);
  assert.equal(scope.restored, true);
  assert.equal(scope.result.id, 'rx');
  assert.equal(scope.result.restoring, true);
  assert.equal(scope.missing, false);
});

test('reviewed low-confidence values remain reviewed after save/reload normalization', () => {
  const input = record();
  input.labTests[0] = { ...input.labTests[0], needsReview: false, userVerified: true, ocrConfidence: 40, sourceText: 'Example Marker 140 mg/dL' };
  input.medicines[0] = { ...input.medicines[0], userVerified: true, needsReview: false, ocrConfidence: 40, sourceText: 'ExampleMed 10 mg' };
  const loaded = normalizeRecord(input);
  assert.equal(loaded.labTests[0].needsReview, false);
  assert.equal(loaded.labTests[0].userVerified, true);
  assert.equal(loaded.medicines[0].needsReview, false);
});

test('unresolved results cannot become trend points', () => {
  const first = record();
  first.labTests[0].needsReview = false;
  const second = record();
  second.date = '2026-02-01';
  assert.equal(buildLabTrendGroups([first, second]).length, 0);
  second.labTests[0].needsReview = false;
  assert.equal(buildLabTrendGroups([first, second]).length, 1);
});

test('different people and different units do not form a comparison', () => {
  const first = record(); first.labTests[0].needsReview = false;
  const second = record(); second.labTests[0].needsReview = false; second.date = '2026-02-01';
  second.patientName = 'Another fictional patient';
  assert.equal(buildLabTrendGroups([first, second]).length, 0);
  second.patientName = first.patientName; second.labTests[0].unit = 'mmol/L';
  assert.equal(buildLabTrendGroups([first, second]).length, 0);
});

test('correcting a value clears the old clinical flag and updates exported numbers', () => {
  const input = record();
  assert.equal(applyReviewedLabValue(input, 'lab:0:value', '120'), 0);
  input.labTests[0].needsReview = false;
  syncReviewedRecordBundle(input);
  const exported = input.fhirBundle.entry[0].resource;
  assert.equal(exported.valueQuantity.value, 120);
  assert.equal(exported.status, 'final');
  assert.equal(exported.interpretation[0].text, 'UNKNOWN');
  assert.equal(input.labTests[0].interpretation, '');
  assert.equal(exported.note, undefined);
});

test('confirming an unchanged number retains its recorded flag', () => {
  const input = record();
  applyReviewedLabValue(input, 'lab:0:value', '140');
  assert.equal(input.labTests[0].status, 'HIGH');
});

test('blank or malformed corrections do not silently replace data', () => {
  const input = record();
  assert.equal(applyReviewedLabValue(input, 'lab:0:value', ''), null);
  assert.equal(applyReviewedLabValue(input, 'lab:9:value', '120'), null);
  assert.equal(applyReviewedLabValue(input, 'lab:0:status', 'NORMAL'), null);
  assert.equal(input.labTests[0].value, '140');
});

test('unresolved exports stay preliminary and medicine exports follow corrections', () => {
  const input = record();
  syncReviewedRecordBundle(input);
  assert.equal(input.fhirBundle.entry[0].resource.status, 'preliminary');
  assert.equal(input.fhirBundle.entry[0].resource.note.length, 1);
  assert.equal(input.fhirBundle.entry[1].resource.medicationCodeableConcept.text, 'ExampleMed');
  assert.equal(input.fhirBundle.entry[1].resource.dosageInstruction[0].text, '10 mg');
});

test('reader metadata survives normalization and transcript HTML remains escaped', () => {
  const input = record();
  input.secondaryOcrStatus = 'used';
  input.ocrReaders = ['Gemini Vision', 'Unlimited-OCR', 'unrecognized reader'];
  input.secondaryOcrText = '<script>not markup</script> నమూనా';
  input.keyFindings = [{ term: '<b>MODS</b>', meaning: 'Multiple organ strain' }];
  input.careGiven = ['<i>ICU care</i>'];
  const loaded = normalizeRecord(input);
  assert.equal(loaded.secondaryOcrStatus, 'used');
  assert.equal(loaded.ocrReaders.length, 2);
  assert.ok(htmlData(loaded).secondaryOcrText.startsWith('&lt;script&gt;'));
  assert.equal(htmlData(loaded).keyFindings[0].term, '&lt;b&gt;MODS&lt;/b&gt;');
  assert.equal(htmlData(loaded).careGiven[0], '&lt;i&gt;ICU care&lt;/i&gt;');
});

test('chat record card preserves long summaries, explains jargon, hides ICU Remind-me buttons, and opens guided view for any report', () => {
  const makeNode = (tag = 'div') => ({
    tagName: tag.toUpperCase(),
    className: '',
    textContent: '',
    children: [],
    dataset: {},
    setAttribute() {},
    append(...nodes) {
      for (const node of nodes) {
        if (typeof node === 'string') this.children.push({ textContent: node, children: [] });
        else if (node) this.children.push(node);
      }
    },
    get textJoined() {
      const collect = (n) => [n.textContent || '', ...(n.children || []).map(collect)].join(' ');
      return collect(this);
    },
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        if (!n || typeof n !== 'object') return;
        if (sel === 'button' && n.tagName === 'BUTTON') out.push(n);
        if (sel.startsWith('.') && String(n.className || '').split(/\s+/).includes(sel.slice(1))) out.push(n);
        for (const c of n.children || []) walk(c);
      };
      walk(this);
      return out;
    },
  });
  let openedView = null;
  const scope = vm.createContext({
    S: { lang: 'en', voiceLang: 'en', records: [], curRecord: '' },
    document: {
      createElement: (tag) => makeNode(tag),
      createTextNode: (t) => ({ textContent: String(t), children: [] }),
    },
    isDemo: () => false,
    isUnavailable: () => false,
    activeVoiceLang: () => 'en',
    accountDisplayName: () => 'Patient',
    formatDisplayDate: (d) => d,
    dedupeConditions: (arr) => arr || [],
    cleanMedicineSchedule: (s) => s || '',
    clinicalToTeluguSpeech: (s) => s,
    clinicalToHindiSpeech: (s) => s,
    pUiLang: () => scope.PRESCRIPTION_UI_I18N.en,
    openUploadedPrescriptionView: (rec) => { openedView = rec; },
    speakText: () => Promise.resolve(),
    switchPage: () => {},
    save: () => true,
  });
  vm.runInContext([
    section('const esc =', 'let statusTimer;'),
    section('const RECORD_CARD_I18N =', 'function isMsgsNearBottom('),
    section('const PRESCRIPTION_UI_I18N =', 'function pUiLang('),
    section('function buildRealPrescriptionData(', 'function populatePrescriptionCardDom('),
    'globalThis.api = { recordCard, buildRealPrescriptionData };',
  ].join('\n'), scope);

  const longSummary =
    'This medical certificate states that the patient is currently admitted in the ICU under hospital care with severe sepsis, MODS, and suspected liver abscess, and is receiving close multi-organ monitoring with regular family updates on organ support and recovery progress.';
  assert.ok(longSummary.length > 260);
  const icuRecord = {
    id: 'REC-OCR-ICU01',
    recordType: 'Medical Certificate / Admission Note',
    title: 'Medical Certificate / Admission Note',
    facility: 'Apollo Institutes of Gastroenterology',
    doctorName: 'Dr. Naveen Polavarapu',
    patientName: 'Ch. Samuel',
    patientAge: '62 years',
    patientGender: 'male',
    vitalsOrMetrics: 'IP No: 367588 · ICU admission',
    date: '2021-08-24',
    summary: longSummary,
    diagnoses: ['severe sepsis', 'MODS', 'likely liver abscess'],
    documentedSeverity: 'serious',
    careGiven: ['Currently admitted in the ICU under Dr. Naveen Polavarapu'],
    selfCareTips: [
      'Please consult your treating clinician regarding dietary needs during and after your hospital stay.',
      'Ask the ICU team for daily updates on organ support and infection response.',
    ],
    doctorQuestions: ['What organ support is currently being provided?'],
  };

  const cardEl = scope.api.recordCard(icuRecord);
  const joinedText = cardEl.textJoined;
  assert.ok(joinedText.includes('recovery progress.'));
  assert.ok(!joinedText.includes('severe sep…'));
  assert.ok(joinedText.includes('Multi-Organ Dysfunction Syndrome'));
  const buttons = cardEl.querySelectorAll('button');
  assert.equal(buttons.some((b) => b.textContent === 'Remind me'), false);
  const openFullBtn = buttons.find((b) => b.textContent === 'Open full explanation');
  assert.ok(openFullBtn);
  openFullBtn.onclick();
  assert.equal(openedView.id, 'REC-OCR-ICU01');

  const viewData = scope.api.buildRealPrescriptionData(icuRecord);
  assert.equal(viewData.isPrescriptionReport, false);
  assert.ok(viewData.beats.some((b) => b.id === 'findings'));
  assert.ok(viewData.beats.some((b) => b.id === 'clinic'));
});
