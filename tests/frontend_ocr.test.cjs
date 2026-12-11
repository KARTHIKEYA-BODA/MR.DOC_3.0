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
  const loaded = normalizeRecord(input);
  assert.equal(loaded.secondaryOcrStatus, 'used');
  assert.equal(loaded.ocrReaders.length, 2);
  assert.ok(htmlData(loaded).secondaryOcrText.startsWith('&lt;script&gt;'));
});
