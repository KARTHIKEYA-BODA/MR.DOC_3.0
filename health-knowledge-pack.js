/**
 * Prebuilt Canonical Health, Medicine Safety, Myths, Reminders & Trust Pack
 * Runs 100% locally in <5 ms with zero API calls for:
 *  - Acute Emergency Red Flags (Call 112)
 *  - Brand vs Salt, Shorthand (OD/BD/SOS), & Ambiguity Guard (Metfor vs Metoprol)
 *  - Canonical Health & Medicine FAQ Pack (Children, Young People, Older Adults,
 *    All Ages, Myths, Reminders FAQ, Trust & Limits)
 *  - Searchable directory for the Health Guidance page (#view-guide)
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.MrDocKnowledgePack = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const PACK_VERSION = "1.2.0";
  const PACK_LAST_REVIEWED = "2026-12";
  const PACK_SOURCE_NAME = "Mr.Doc Health Pack";
  const PACK_SOURCE_CITATION = `Source: ${PACK_SOURCE_NAME} v${PACK_VERSION} · Reviewed Dec 2026`;

  function buildSafetyCard(title, exactText, severity = "verified") {
    return {
      type: "safety_notice",
      severity: ["emergency", "caution", "verified"].includes(severity) ? severity : "verified",
      title: String(title || "Trusted medical guidance"),
      exactText: String(exactText || ""),
      source: `${PACK_SOURCE_NAME} v${PACK_VERSION}`,
      reviewedAt: PACK_LAST_REVIEWED,
      citation: PACK_SOURCE_CITATION,
    };
  }

  const AMBIGUOUS_LOOKALIKES = [
    {
      id: "metfor-metoprol",
      label: "Metfor vs Metoprol",
      fragments: ["metfor", "metoprol", "metprol"],
      excludeFullWords: ["metformin", "metoprolol"],
      reply: "\"Metfor\" could mean **Metformin** (diabetes), whereas \"Metoprol\" points toward **Metoprolol** (blood pressure/heart rate).\n\nBecause mixing them up is unsafe, Mr.Doc never guesses between look-alike spellings. Please upload a clearer photo in Records or confirm the exact name with your doctor/pharmacist.",
    },
    {
      id: "celebrex-celexa",
      label: "Celebrex vs Celexa",
      fragments: ["celebrex", "celexa"],
      pairRequired: true,
      reply: "**Celebrex (celecoxib)** is an anti-inflammatory painkiller, whereas **Celexa (citalopram)** is an antidepressant.\n\nMr.Doc never guesses between sound-alike names — confirm the full printed strip with your pharmacist or doctor.",
    },
    {
      id: "losartan-lorazepam",
      label: "Losartan vs Lorazepam",
      fragments: ["losartan", "lorazepam"],
      pairRequired: true,
      reply: "**Losartan** treats high blood pressure while **Lorazepam** is a sedative/anxiety medicine.\n\nNever guess between them — check your printed strip or ask your doctor/pharmacist.",
    },
    {
      id: "clonazepam-clozapine",
      label: "Clonazepam vs Clozapine",
      fragments: ["clonazepam", "clozapine"],
      pairRequired: true,
      reply: "**Clonazepam** and **Clozapine** are distinct medicines with very different safety checks.\n\nConfirm the exact printed prescription with your doctor or pharmacist.",
    },
  ];

  const SHORTHAND = {
    od: ["Once a day", "Take 1 dose every 24 hours, around the same time each day."],
    bd: ["Twice a day", "Take 2 doses in 24 hours, roughly 12 hours apart (morning and night)."],
    bid: ["Twice a day", "Same as BD — 2 doses in 24 hours, roughly 12 hours apart."],
    tds: ["Three times a day", "Take 3 doses spaced evenly across waking hours (~8 hours apart)."],
    tid: ["Three times a day", "Same as TDS — 3 doses spread across the day."],
    qid: ["Four times a day", "Take 4 doses spaced evenly (~6 hours apart)."],
    hs: ["At bedtime", "Take shortly before going to sleep at night."],
    sos: ["Only when needed", "Not a daily schedule — take only when that symptom happens, within daily limits."],
    prn: ["Only when needed", "Same as SOS — use only as needed for symptoms."],
    stat: ["Right away (single dose)", "Take one immediate dose now."],
    ac: ["Before food", "Usually 30 minutes before eating a meal."],
    pc: ["After food", "Take shortly after eating to protect your stomach or help absorption."],
    bb: ["Before breakfast", "Take on an empty stomach first thing in the morning."],
  };

  const BRANDS = [
    { aliases: ["crocin", "dolo", "dolo 650", "dolo-650", "calpol", "pacimol", "p-500", "p500", "paracetamol", "acetaminophen"], display: "Paracetamol (Acetaminophen)", salts: ["paracetamol"], note: "Used for fever and mild pain. Dolo 650 contains 650 mg Paracetamol. Never stack with combination cold tablets or other painkillers that also contain paracetamol." },
    { aliases: ["pan 40", "pan-40", "pan 20", "pan-d", "pantocid", "pantop", "pantoprazole"], display: "Pantoprazole", salts: ["pantoprazole"], note: "A stomach acid reducer (proton pump inhibitor). Pan 40 is Pantoprazole 40 mg, usually taken 30–60 minutes before breakfast. (Pan-D adds Domperidone — check your strip.)" },
    { aliases: ["augmentin", "augmentin 625", "moxikind cv", "moxikind-cv", "clavam", "amoxiclav", "amoxicillin clavulanate", "co-amoxiclav"], display: "Amoxicillin + Clavulanic acid (Co-amoxiclav)", salts: ["amoxicillin", "clavulanic acid"], note: "A penicillin-class antibiotic combination. Avoid if allergic to penicillin, and finish the full prescribed course." },
    { aliases: ["combiflam"], display: "Ibuprofen + Paracetamol", salts: ["ibuprofen", "paracetamol"], note: "Contains two pain/fever medicines together. Do not add extra Paracetamol (Crocin/Dolo) or another painkiller alongside it." },
    { aliases: ["sinarest", "d-cold", "d cold", "d-cold total", "wikoryl", "vicks action 500"], display: "Cold combination (contains Paracetamol + decongestant/antihistamine)", salts: ["paracetamol", "phenylephrine"], note: "Multi-symptom cold tablets usually already contain Paracetamol plus a decongestant (which can raise BP). Avoid taking extra Crocin/Dolo on top." },
    { aliases: ["ecosprin", "ecosprin 75", "ecosprin 150", "disprin", "aspirin"], display: "Aspirin (Acetylsalicylic acid)", salts: ["aspirin"], note: "Low doses help prevent blood clots; higher doses treat pain. Combining with NSAIDs like ibuprofen increases bleeding risk." },
    { aliases: ["glycomet", "glucophage", "obimet", "metformin"], display: "Metformin", salts: ["metformin"], note: "First-line diabetes medicine (do not confuse with metoprolol). Usually taken with meals." },
    { aliases: ["metolar", "betaloc", "seloken", "metoprolol"], display: "Metoprolol", salts: ["metoprolol"], note: "Beta-blocker for blood pressure and heart rate (do not confuse with metformin). Never stop abruptly without a doctor." },
    { aliases: ["amlong", "stamlo", "amlokind", "amlodipine"], display: "Amlodipine", salts: ["amlodipine"], note: "Calcium-channel blocker for high blood pressure." },
    { aliases: ["telma", "telmikind", "tazloc", "telmisartan"], display: "Telmisartan", salts: ["telmisartan"], note: "Blood pressure medicine (ARB class). Should not be used in pregnancy." },
    { aliases: ["atorva", "tonact", "lipitor", "atorvastatin"], display: "Atorvastatin", salts: ["atorvastatin"], note: "Cholesterol-lowering statin." },
    { aliases: ["rosuvas", "rozavel", "crestor", "rosuvastatin"], display: "Rosuvastatin", salts: ["rosuvastatin"], note: "Cholesterol-lowering statin." },
    { aliases: ["thyronorm", "eltroxin", "thyrox", "levothyroxine"], display: "Levothyroxine", salts: ["levothyroxine"], note: "Thyroid tablet — take with plain water 30–60 minutes before tea, coffee, breakfast, calcium, or iron." },
    { aliases: ["azithral", "azee", "zithromax", "azithromycin"], display: "Azithromycin", salts: ["azithromycin"], note: "Macrolide antibiotic." },
    { aliases: ["allegra", "fexofenadine"], display: "Fexofenadine", salts: ["fexofenadine"], note: "Allergy tablet — avoid taking with fruit juice (grapefruit, orange, apple) as juice lowers absorption." },
    { aliases: ["cetirizine", "cetzine", "okacet", "zyrtec", "levocetirizine", "levocet"], display: "Cetirizine / Levocetirizine", salts: ["cetirizine"], note: "Allergy antihistamine — can make some people sleepy; check alertness before driving." },
    { aliases: ["montair lc", "montek lc", "montair-lc"], display: "Montelukast + Levocetirizine", salts: ["montelukast", "levocetirizine"], note: "Combined allergy/asthma tablet. Avoid doubling up with plain cetirizine." },
    { aliases: ["meftal", "meftal-spas", "meftal spas", "mefenamic acid"], display: "Mefenamic acid (Meftal-Spas adds Dicyclomine)", salts: ["mefenamic acid"], note: "NSAID pain/cramp tablet; use cautiously with kidney, stomach, or asthma history." },
    { aliases: ["shelcal", "cipcal", "calcium"], display: "Calcium (often with Vitamin D3)", salts: ["calcium"], note: "Space at least 2 hours apart from iron tablets and thyroid medicine." },
  ];

  // Order within phrases ensures multi-word aliases match before short tokens
  const ALIAS_ENTRIES = [];
  for (const b of BRANDS) {
    for (const a of b.aliases) ALIAS_ENTRIES.push({ alias: a.toLowerCase(), brand: b });
  }
  ALIAS_ENTRIES.sort((a, b) => b.alias.length - a.alias.length);

  const TOPICS = [
    // ======================== CHILDREN ========================
    {
      id: "child-fever-basics",
      title: "Child fever & when to see a doctor",
      sampleQuestion: "My child has a fever. What should I do?",
      ageGroup: "children",
      category: "health",
      triggers: ["child fever", "baby fever", "fever 3 days", "fever for 3 days", "child medicine fever", "when take child doctor"],
      answer: "Keep your child comfortable with light clothing, fluids (breastmilk, ORS, water, soups), and rest. Avoid cold-water baths or alcohol rubs. Only use fever medicine dosed for your child’s **weight** if recommended by their doctor.",
      doctorWhen: "Go to a doctor urgently if a baby under 3 months has any fever (>=38°C / 100.4°F), if fever lasts more than 3 days, or with drowsiness, fast breathing, neck stiffness, a non-fading rash, seizures, or poor fluid intake.",
    },
    {
      id: "child-adult-medicine",
      title: "Never split adult tablets for a child",
      sampleQuestion: "Can I give my child the same medicine I take, just a smaller piece?",
      ageGroup: "children",
      category: "medicine_safety",
      triggers: ["same medicine smaller piece", "adult cough syrup", "adult tablet child", "adult approved child"],
      answer: "**No.** Adult tablets and adult cough syrups often contain different drug combinations or strengths that can easily overdose a child, even when halved or given in small spoons. Children’s doses are calculated by **weight (kg)** using pediatric drops or syrups.",
      doctorWhen: "Ask your pediatrician or pharmacist for a child-specific formulation and exact ml dose by weight.",
    },
    {
      id: "child-measuring-syrup",
      title: "Measuring liquid syrup (syringe/cup vs kitchen spoon)",
      sampleQuestion: "The syrup bottle has a spoon and a cap. Which one do I use to measure?",
      ageGroup: "children",
      category: "medicine_safety",
      triggers: ["spoon and a cap", "measure syrup", "mg and ml", "drops to syrup", "weighs kg dose label", "dose weight age", "syrup in ml"],
      answer: "Use the **oral syringe or marked dosing cup** supplied with the medicine — never a household teaspoon or tablespoon, which vary widely in size. **mg** is the strength of medicine, while **ml** is the liquid volume you measure. Drops are much more concentrated than syrups per ml, so never convert 1:1.",
      doctorWhen: "Ask your doctor or pharmacist to confirm the exact **ml** volume using your child’s current weight before giving.",
    },
    {
      id: "child-paracetamol-duplicate",
      title: "Fever syrup + cold syrup double paracetamol risk",
      sampleQuestion: "My child's fever syrup and cold syrup both say paracetamol. Is this a double dose?",
      ageGroup: "children",
      category: "medicine_safety",
      triggers: ["fever syrup and cold syrup", "fever medicine and cough syrup", "both say paracetamol", "gave fever medicine 3 hours"],
      answer: "**Yes — giving two syrups that both contain paracetamol (acetaminophen) can cause a dangerous double dose.** Over-the-counter cold syrups are also rarely recommended for young children. Check every bottle’s active ingredients and wait the full prescribed gap (typically 4–6 hours for paracetamol, within daily max) before repeating.",
      doctorWhen: "If two paracetamol medicines were given together or fever keeps spiking every 3 hours, contact your pediatrician or local medical helpline right away.",
    },
    {
      id: "child-spit-out-sleep",
      title: "Child spat out medicine or is asleep",
      sampleQuestion: "My child spat out the medicine. Should I give it again?",
      ageGroup: "children",
      category: "medicine_safety",
      triggers: ["spat out", "spit out", "medicine while asleep", "mix medicine into milk", "bitter sugar or honey", "refuses medicine"],
      answer: "If your child spits medicine out **immediately** and almost none was swallowed, check with a pharmacist/doctor before repeating — if it has been more than a few minutes or you aren’t sure how much went down, **do not automatically double-dose**. Never give liquid medicine while a child is fast asleep (choking risk), and **never give honey to babies under 1 year** (botulism risk).",
      doctorWhen: "Ask your pediatrician for safer flavor-masking tips or whether a missed/spat dose should be replaced.",
    },
    {
      id: "child-leftover-storage-syrup",
      title: "Leftover syrup, fridge storage & opened bottles",
      sampleQuestion: "Is it fine to give my child leftover syrup from last month?",
      ageGroup: "children",
      category: "medicine_safety",
      triggers: ["leftover syrup", "keep opened bottle", "syrup fridge", "iron syrup milk", "iron calcium milk", "antibiotics probiotics timing"],
      answer: "Do **not** reuse leftover antibiotics (which should be discarded cleanly once a course ends — reconstituted antibiotic syrups expire in 7–14 days). Most routine syrups stay at cool room temperature away from sunlight unless the label explicitly states *Refrigerate*. Space iron syrup away from milk/calcium by 1–2 hours for better absorption.",
      doctorWhen: "Bring the exact bottle/label to your pharmacist if you are unsure whether it is still valid.",
    },
    {
      id: "child-rash-vomiting-dehydration",
      title: "Loose motions, vomiting, dehydration & new medicine rashes",
      sampleQuestion: "What should I do if my child has loose motions?",
      ageGroup: "children",
      category: "health",
      triggers: ["loose motions", "dehydrated", "threw up after eating", "ibuprofen vomiting", "rash after starting", "rash with fever"],
      answer: "Give frequent small sips of **ORS (Oral Rehydration Solution)** — avoid sugary juices or soda. Never give **ibuprofen** to a dehydrated or repeatedly vomiting child without a doctor’s okay (it can strain kidneys). If a child develops hives or a rash after starting a new medicine, hold the next dose until a clinician checks whether it is an allergy.",
      doctorWhen: "Seek urgent care for dry mouth/crying without tears, sunken eyes, <4 wet diapers/urinations in 24 hours, blood in stool, breathing difficulty, or facial swelling.",
    },
    {
      id: "child-asthma-wheezing-cough",
      title: "Child wheezing, night cough & inhalers",
      sampleQuestion: "My child makes a wheezing sound while breathing. What could it be?",
      ageGroup: "children",
      category: "health",
      triggers: ["wheezing", "cough at night", "asthma inhaler", "play sports asthma", "inhaler side effects kids", "antibiotics for a cold"],
      answer: "Wheezing or persistent night cough in kids often points to airway sensitivity/asthma, viral bronchiolitis, or allergies. Antibiotics do **not** treat viral colds. Prescribed asthma inhalers (using a spacer) target the lungs directly and are generally much safer long-term than repeated oral steroids.",
      doctorWhen: "Seek urgent care immediately if ribs suck in while breathing, nostrils flare, breathing is rapid, lips look bluish, or the child struggles to speak.",
    },
    {
      id: "child-growth-sleep-screens-daily",
      title: "Child sleep, water, screens, teeth & growth",
      sampleQuestion: "How many hours should my child sleep?",
      ageGroup: "children",
      category: "health",
      triggers: ["child sleep", "child drink water", "screen time child", "brush teeth", "child eating growth", "skips breakfast", "constipation child", "worms", "glasses child", "lice", "nose from bleeding"],
      answer: "Rough daily targets: toddlers 11–14 hrs sleep, school-age kids 9–12 hrs; brush twice daily with age-appropriate fluoride toothpaste; limit recreational screens (avoid under 2 years, and switch off 1 hr before bed). For nosebleeds, sit upright, lean slightly **forward** (not back), and pinch the soft part of the nose continuously for 10 minutes.",
      doctorWhen: "See a pediatrician if growth stalls across percentile lines, nosebleeds last >20 minutes, constipation causes severe pain/blood, or there is persistent fatigue/low appetite.",
    },
    {
      id: "child-vaccines-antibiotic-allergy-seizure",
      title: "Child vaccines, antibiotic allergy & chronic care",
      sampleQuestion: "When should my child get vaccines?",
      ageGroup: "children",
      category: "health",
      triggers: ["child vaccines", "behind on vaccines", "allergic to one antibiotic", "antibiotic resistance", "seizure with fever", "febrile seizure", "hemoglobin low child", "delayed speech", "adhd energetic", "autism early signs", "heart murmur", "urine infections child", "thyroid report child", "eczema", "type 1 diabetes school", "scoliosis", "seizure medicine avoid"],
      answer: "Follow your pediatrician’s immunization schedule — missed vaccines can almost always be caught up without restarting from scratch. If your child has a documented allergy to an antibiotic (like penicillin/amoxicillin) or takes seizure/blood-thinner medicine, always share that before adding cold/pain syrups.",
      doctorWhen: "Any seizure lasting >5 minutes, repeated UTIs, delayed speech/milestones, or persistent low hemoglobin needs prompt specialist evaluation.",
    },

    // ======================== YOUNG PEOPLE ========================
    {
      id: "young-pain-headache-migraine",
      title: "Headaches, migraines & daily painkiller limits",
      sampleQuestion: "I have a headache. What should I do?",
      ageGroup: "young",
      category: "health",
      triggers: ["have a headache", "headache almost every day", "migraines nausea light sensitivity", "two painkillers", "painkillers regularly", "paracetamol cold tablet"],
      answer: "Common triggers include dehydration, skipped meals, eyestrain, poor sleep, stress, or migraines. Avoid taking two painkillers together or stacking Paracetamol with cold tablets. Using painkillers most days of the week can actually cause **medication-overuse headaches**.",
      doctorWhen: "Get urgent care for a sudden 'thunderclap' severe headache, fever + stiff neck, vision loss, numbness, confusion, or headaches waking you from sleep.",
    },
    {
      id: "young-cold-flu-allergy",
      title: "Cold, flu, allergies & antibiotics",
      sampleQuestion: "How do I know if I have a cold or the flu?",
      ageGroup: "young",
      category: "health",
      triggers: ["cold or the flu", "cold and sore throat", "cold flu allergy", "antibiotics without prescription", "stop antibiotics once feel better", "antihistamine drive"],
      answer: "Colds build gradually (stuffy/runny nose, sore throat); flu hits suddenly with higher fever, body aches, and exhaustion; allergies cause itching/sneezing without fever. **Never take antibiotics without a prescription** or stop early — incomplete courses drive resistance. First-generation/some allergy tablets (like cetirizine in sensitive people) can cause drowsiness; test alertness before driving.",
      doctorWhen: "See a doctor for high persistent fever >3 days, shortness of breath, chest pain, severe sinus/ear pain, or worsening symptoms after initial improvement.",
    },
    {
      id: "young-thyroid-iron-calcium-drinks",
      title: "Timing pills with tea, coffee, milk, iron & calcium",
      sampleQuestion: "I take thyroid tablets. Can I have coffee right after?",
      ageGroup: "young",
      category: "medicine_safety",
      triggers: ["thyroid coffee", "thyroid tea", "iron tablets calcium", "tea or coffee", "medicine milk", "energy drinks medicine", "grapefruit juice", "pre-workout allergy", "protein powder creatine"],
      answer: "Take **plain water** with almost all medicines. Coffee, tea, calcium, and iron block **levothyroxine (thyroid)** absorption — leave 30–60 min before coffee/breakfast and 4 hrs before iron/calcium. Also space **iron and calcium** at least 2 hrs apart. Avoid grapefruit juice with allergy/cholesterol/BP meds (fexofenadine loses effect even with orange/apple juice).",
      doctorWhen: "Ask your doctor/pharmacist before mixing stimulant pre-workouts or high-dose supplements with prescription tablets.",
    },
    {
      id: "young-pregnancy-contraception-periods",
      title: "Periods, PCOS, birth control, pregnancy safety & isotretinoin",
      sampleQuestion: "I take birth control pills and got antibiotics. Do they work together?",
      ageGroup: "young",
      category: "medicine_safety",
      triggers: ["birth control pills antibiotics", "emergency contraception", "unsafe pregnant", "planning pregnancy", "period late", "painful periods", "irregular periods pcos", "isotretinoin", "hpv vaccine", "prevent sexually transmitted"],
      answer: "Most routine antibiotics do **not** cancel birth control pills (major exceptions include rifampin/rifabutin and some anti-seizure/HIV meds, plus severe vomiting/diarrhea). If you **might be pregnant or plan pregnancy**, avoid isotretinoin, valproate, methotrexate, NSAIDs late in pregnancy, and ARB/ACE-inhibitor BP meds — always tell your doctor before starting any medicine.",
      doctorWhen: "Consult a gynecologist before stopping regular medicines when planning pregnancy, or urgently for severe pelvic pain/heavy bleeding.",
    },
    {
      id: "young-alcohol-vomit-gym-sleep-acidity",
      title: "Alcohol, vomiting after a pill, sleep, stress & acidity",
      sampleQuestion: "I drank alcohol last night. Can I take my tablets this morning?",
      ageGroup: "young",
      category: "health",
      triggers: ["drank alcohol", "alcohol medicines", "vomited should i take another", "sleeping tablet exam", "sleep at night", "fix sleep schedule", "addicted phone", "stress calm", "anxious exams", "panic attacks", "sad low", "depression", "acidity every day", "heartburn"],
      answer: "Avoid alcohol with painkillers (paracetamol + alcohol stresses the liver), metronidazole, anxiety/sleeping pills, and diabetes drugs; if unsure after heavy drinking, check with a pharmacist. If you **vomit within 15–30 min** of a tablet and see the intact pill, ask a pharmacist — don’t blindly double critical daily meds. Avoid sleeping tablets before exams (next-day grogginess impairs memory).",
      doctorWhen: "Seek prompt support for recurring panic, persistent low mood/self-harm thoughts, black stools/vomiting blood, or chronic heartburn.",
    },
    {
      id: "young-skin-hair-fitness-vitals",
      title: "Skin/acne, hair fall, fitness, weight & lab checks",
      sampleQuestion: "My eyes hurt after using the phone. What can I do?",
      ageGroup: "young",
      category: "health",
      triggers: ["pimples", "acne scars", "skin peeling", "hair fall", "back pain sitting", "eyes hurt phone", "lose weight", "gain weight", "calories per day", "muscle", "intermittent fasting", "dandruff", "knees hurt run", "normal body temperature", "mouth ulcers", "fatty liver", "quit smoking"],
      answer: "Healthy habits cover most mild issues: 20-20-20 eye breaks for screens, ~150 min/week moderate activity plus strength work, gradual 300–500 kcal changes for weight, protein across meals, and stopping tobacco/vaping. Normal body temp is roughly **97.7°F–99.5°F (36.5°C–37.5°C)**; fever starts around **100.4°F (38°C)**.",
      doctorWhen: "Get evaluated for unexplained weight loss, persistent fatigue, sudden hair patches, swelling/lumps, or chest pain/fainting during exercise.",
    },
    {
      id: "young-mental-mood-asthma-antidepressant",
      title: "Heart racing, antidepressants, ADHD/anxiety meds & mood side effects",
      sampleQuestion: "I started a new tablet and my heart is beating fast. Is it the tablet?",
      ageGroup: "young",
      category: "medicine_safety",
      triggers: ["heart is beating fast", "heart racing", "antidepressant period pain", "antidepressant side effects", "mood changes medicine", "anxiety cold medicine", "asthma ibuprofen", "beta blocker asthma", "adhd medicine", "epilepsy cold medicine", "drug test sports"],
      answer: "Decongestants (in cold/pre-workout pills), asthma inhalers, high thyroid doses, and caffeine can trigger heart racing. NSAIDs (like ibuprofen) + antidepressants (SSRIs) slightly raise stomach bleeding risk; NSAIDs and non-selective beta-blockers can also worsen breathing in some people with **asthma** — always check first.",
      doctorWhen: "Seek urgent care if rapid heartbeat comes with chest pain, dizziness, fainting, shortness of breath, or new severe mood agitation.",
    },

    // ======================== OLDER ADULTS ========================
    {
      id: "older-bp-dizziness-stopping",
      title: "BP dizziness on standing & never stopping BP/sugar pills abruptly",
      sampleQuestion: "I am on BP medicine and still feel dizzy. Should I change it?",
      ageGroup: "older",
      category: "medicine_safety",
      triggers: ["stop tablets bp normal", "bp medicine dizzy", "dizzy when stand", "dizzy get up", "blood pressure eat", "two doctors two different bp", "son bought different brand bp"],
      answer: "**Never stop blood pressure or diabetes tablets on your own** just because numbers look normal — those numbers are normal *because* the medicine is working. Dizziness when standing up can be orthostatic hypotension: rise slowly from bed (sit 30 sec first) and stay hydrated, then tell your doctor so they can adjust doses safely.",
      doctorWhen: "Get checked right away if dizziness leads to falls, fainting, chest discomfort, or slurred speech.",
    },
    {
      id: "older-kidneys-painkillers-nsaids",
      title: "Weak kidneys / high creatinine & avoiding NSAID painkillers",
      sampleQuestion: "Which tablets should I avoid because I have weak kidneys?",
      ageGroup: "older",
      category: "medicine_safety",
      triggers: ["weak kidneys", "kidney function low", "egfr", "creatinine high", "kidneys failing", "painkiller knee", "painkillers safer age", "blood thinner painkiller", "blood thinner antibiotic"],
      answer: "If you have weak kidneys (low eGFR / high creatinine) or take **blood thinners**, common painkillers called **NSAIDs** (ibuprofen, diclofenac, aceclofenac, mefenamic acid, naproxen) can sharply worsen kidney strain and raise stomach bleeding risk. Plain paracetamol within doctor-approved limits is often preferred, and kidney-cleared drugs (like metformin or some antibiotics) need dose checks.",
      doctorWhen: "Contact your doctor promptly for swelling in ankles/feet, foamy or reduced urine, dark tarry stools, or unusual bruising.",
    },
    {
      id: "older-polypharmacy-lookalikes-crushing",
      title: "Managing multiple white tablets, small print & splitting/crushing",
      sampleQuestion: "My tablets all look white and round. How do I tell them apart?",
      ageGroup: "older",
      category: "medicine_safety",
      triggers: ["white and round", "small print tablet strip", "cut tablet in half", "crush tablet", "chew tablet", "different colour last month", "broken cracked tablet", "take all medicines morning", "morning tablets evening", "after meals instead before", "so many tablets needed", "stopped slowly", "dementia many tablets", "refuses medicines"],
      answer: "**Never cut, crush, or chew** tablets marked **SR, ER, XR, CR, MR, XL, or enteric-coated (EC)** — breaking them dumps the whole day’s dose at once. Keep medicines in their original labeled foil strips inside a weekly pillbox (never loose in a bottle) and snap clear photos inside **Records** so you can zoom in on names and keep an updated list.",
      doctorWhen: "Ask your doctor for a yearly *medication review (deprescribing check)* — many older adults can safely simplify unnecessary pills.",
    },
    {
      id: "older-falls-unsteady-heart-signs",
      title: "Sleeping pills, falls, swollen feet & chest/breathing warning signs",
      sampleQuestion: "Does my sleeping tablet cause falls at night?",
      ageGroup: "older",
      category: "health",
      triggers: ["sleeping tablet falls", "unsteady new tablet", "dizzy cause fall", "confused forgetful medicine", "avoid falling home", "swelling in feet", "breathless lying down", "breathless walking", "chest discomfort climb stairs", "heart failure at home", "atrial fibrillation", "pacemaker", "fast or slow heartbeat", "statins safe"],
      answer: "Yes — sleeping tablets, sedating allergy pills, strong painkillers, anxiety meds, and over-tight BP doses significantly raise night-time fall risk in older adults. Clear loose rugs, add bathroom grab bars/nightlights, and ask your doctor whether any sedating pill can be reduced. Don’t ignore **swollen ankles**, **breathlessness when lying flat**, or **chest pressure on stairs**.",
      doctorWhen: "Seek urgent evaluation for chest tightness on exertion, sudden ankle/leg swelling, needing extra pillows to sleep, or new unsteadiness/falls.",
    },
    {
      id: "older-diabetes-bones-memory-aging",
      title: "High HbA1c, low sugar, daily acidity PPIs, bones, eyes & vaccines after 60",
      sampleQuestion: "I take sugar tablets and my sugar went too low. What could have caused this?",
      ageGroup: "older",
      category: "health",
      triggers: ["sugar went too low", "sugar high morning", "hba1c high", "acidity daily bones", "calcium vitamin d", "weak bones osteoporosis", "forget things normal age", "early dementia", "alzheimers normal", "eyesight blurry", "cataracts", "hear well", "urinate night", "prostate", "urine leakage", "feet numb tingling", "legs cramp", "parkinson", "vaccines older adults", "tests every year after 60", "knee replacement"],
      answer: "Low blood sugar (hypoglycemia, <70 mg/dL) often follows a skipped meal, extra exercise, alcohol, or double dosing insulin/sulfonylureas — treat quickly with 15g fast sugar (glucose tablets/juice) and recheck in 15 min. Long-term daily acidity PPIs can lower magnesium/B12 and subtly affect bone health — review yearly whether you still need them.",
      doctorWhen: "Report repeated low-sugar episodes, new memory changes impacting daily tasks, sudden blurred vision, or numbness in feet to your doctor.",
    },

    // ======================== SECOND PAIR OF EYES & TRUST (SEC D / H) ========================
    {
      id: "trust-are-you-a-doctor",
      title: "Are you a doctor? How far can I rely on Mr.Doc?",
      sampleQuestion: "Are you a doctor? Can I rely on your answer?",
      ageGroup: "all",
      category: "trust_limits",
      triggers: ["are you a doctor", "rely on your answer", "chatbot be my doctor", "skip hospital", "skip talking to pharmacist", "if you are wrong", "limits of your check", "missed something", "no issue found", "false alarm", "doctor says fine", "flagged problem", "confidence rating", "urgent next visit", "friend app warned"],
      answer: "**No — Mr.Doc is a second-pair-of-eyes health companion, not a doctor or emergency service.**\n\n- **\"No issue found\"** only checks the confirmed medicines/profile you shared; missing drugs, herbal supplements, or unreviewed prescriptions can hide risks.\n- If Mr.Doc flags a mild/moderate caution that your doctor already cleared, don’t stop critical meds abruptly — share the exact alert summary with your doctor or pharmacist.",
      doctorWhen: "Show alerts to your doctor/pharmacist before changing prescribed medicines, and seek urgent care immediately for severe symptoms.",
    },
    {
      id: "trust-missing-incomplete-privacy",
      title: "How incomplete lists, old stopped meds & privacy are handled",
      sampleQuestion: "Why did you say you are not sure about this one?",
      ageGroup: "all",
      category: "trust_limits",
      triggers: ["not sure about", "list not complete", "missing a medicine", "stopped last year", "information do you need", "kept private", "medicine information safe", "show result to doctor", "summary report alerts"],
      answer: "Whenever handwriting is blurry or incomplete, Mr.Doc marks items **Needs review** instead of guessing so your safety checks never run on invented drugs. Keeping your age, kidney status, allergies, pregnancy status, and **current** active prescriptions up to date makes checks much sharper. Guest records stay in your browser; signed-in sync encrypts account workspace data.",
      doctorWhen: "You can print/download your clean record summary from **Records** to show your doctor or pharmacist.",
      action: { label: "Open Records", kind: "navigate", target: "records" },
    },
    {
      id: "sec-d-duplicate-and-spacing",
      title: "What is duplicate therapy vs interaction & spacing clashing pills",
      sampleQuestion: "If two medicines clash, can I take one in the morning and the other at night?",
      ageGroup: "all",
      category: "medicine_safety",
      triggers: ["difference between interaction duplicate", "morning and other night", "morning night safe", "how long wait between", "combo single double dose", "generic vs branded", "brand free govt less strong"],
      answer: "**Duplicate therapy** means taking two products with the same active ingredient or class (like Crocin + Dolo 650, or two BP drugs from two doctors). **An interaction** means one medicine alters how the other works or raises side effects. Spacing pills by 2–4 hours **only solves absorption clashes** (like iron & calcium or thyroid & calcium) — it does **not** fix heart-rhythm, bleeding, kidney, or liver interactions!",
      doctorWhen: "Government/generic tablets contain the same active chemical as costly brands, though you should ask your doctor before swapping narrow-margin thyroid, seizure, or heart-rhythm drugs.",
    },

    // ======================== SECTION F: MYTHS & SILLY QUESTIONS ========================
    {
      id: "myth-drinks-cola-chai-lassi",
      title: "Can I take tablets with chai, lassi, cola, milk or hot water?",
      sampleQuestion: "Can I swallow a tablet with chai or lassi?",
      ageGroup: "all",
      category: "myths",
      triggers: ["cola instead water", "chai or lassi", "hot water cold water", "detox drink", "herbal tea", "home remedies medicines", "ayurvedic with allopathy"],
      answer: "**Stick to a full glass of plain, cool or room-temperature water.** Milk/lassi calcium blocks thyroid and certain antibiotics; hot tea/chai/cola caffeine and tannins interfere with iron and irritate the stomach; fizz in cola can dissolve coatings too fast; and herbal/ayurvedic/detox mixes can unpredictably interact with liver enzymes, BP, sugar, or blood thinners.",
      doctorWhen: "Always disclose herbal, ayurvedic, or supplement drinks to your doctor and pharmacist.",
    },
    {
      id: "myth-speed-color-size-sharing",
      title: "Doubling tablets for speed, colour/size myths & sharing pills",
      sampleQuestion: "If I take two tablets, will I get better twice as fast?",
      ageGroup: "all",
      category: "myths",
      triggers: ["get better twice fast", "tomorrow tablet today", "all tablets for week sunday", "red heart", "bigger tablet better", "more tablets serious disease", "split tablet wife", "neighbour painkiller", "grandmother same problem", "friend same problem", "pet medicine", "fell on floor", "bathroom pocket", "whatsapp advertisement", "friend brand fake"],
      answer: "**No on all counts:**\n- Taking two doses doesn’t speed healing — it just spikes toxicity/overdose risk. Never take tomorrow’s dose today or a week’s pills at once.\n- Tablet **size or colour** doesn’t mean strength or target organ (microgram heart/thyroid pills are tiny but potent!).\n- Never share prescriptions with family/friends or take pet medicine.\n- Avoid damp bathrooms or hot pockets (humidity breaks drugs down); inspect any pill dropped on a floor, and avoid unverified WhatsApp ads.",
      doctorWhen: "Buy medicines only from licensed pharmacies with valid batch/expiry dates printed clearly on the strip.",
    },
    {
      id: "myth-google-vaccine-expired",
      title: "Expired tablets, Googling side effects & pre-vaccine fever pills",
      sampleQuestion: "Can I take expired tablets if they look fine?",
      ageGroup: "all",
      category: "myths",
      triggers: ["expired tablets", "medicine expired", "before vaccine fever", "google tablet name"],
      answer: "Do **not** take expired medicines even if they look intact — potency drops and some break down into irritating/harmful compounds (discard immediately if cracked, sticky, discolored, or smelly). Routine pre-taking fever pills *before* a vaccine isn’t recommended unless your doctor advises, as mild post-vaccine fever shows your immune system responding.",
      doctorWhen: "Treat side-effect lists on Google carefully: listed rare events aren’t a reason to stop crucial heart/BP/seizure drugs without calling your doctor.",
    },

    // ======================== SECTION E: REMINDERS & WORKFLOWS ========================
    {
      id: "rem-how-mrdoc-works",
      title: "How medicine reminders & Mark as taken work in Mr.Doc",
      sampleQuestion: "Can you remind me at night before I sleep?",
      ageGroup: "all",
      category: "reminders_faq",
      triggers: ["remind me", "mark tablet as taken", "mark taken", "change time reminder", "stop reminder", "once a week", "three times day", "bedtime", "before sleep", "what tablets take today", "remind my mother", "family one place", "own language", "snooze", "refill", "tapering steroid", "alternate days", "time zone"],
      answer: "You can set **daily or selected-weekday** reminders at preset times (**Morning 8:00 AM, Afternoon 2:00 PM, Evening 7:00 PM, Bedtime 10:00 PM**) or any exact hour/minute for your confirmed prescription medicines — plus mark active/due doses as **Taken** inside **Reminders**.\n\n**What isn’t automated yet:** Mr.Doc alerts run while the browser is open (not background phone push/SMS to relatives), and automatic refill countdowns, alternate-day rules, or tapering steroid schedules aren’t built in yet (for those, set individual dates or use your phone’s calendar alongside Mr.Doc).",
      doctorWhen: "Never change a steroid taper, missed critical dose (heart, seizure, insulin, blood thinner), or antibiotic timing without checking your prescription or doctor.",
      action: { label: "Open Reminders", kind: "open_reminders", target: "reminders" },
    },

    // ======================== ALL AGES: REPORTS, FIRST AID & LABS ========================
    {
      id: "all-common-labs",
      title: "Understanding CBC, HbA1c, sugar, cholesterol, TSH, creatinine & CRP",
      sampleQuestion: "Can you explain the values in my CBC or blood test report?",
      ageGroup: "all",
      category: "health",
      triggers: ["cbc report", "hemoglobin", "blood test report", "normal blood pressure", "normal blood sugar", "prediabetes", "cholesterol report", "tsh level", "crp esr", "urine stool report", "allergy tests mean", "ecg echo"],
      answer: "General adult ballpark references (always compare against your lab sheet’s exact range):\n- **Normal BP:** below **120/80 mmHg** (persistent >=140/90 generally flags high BP).\n- **Fasting sugar:** ~70–99 mg/dL normal; 100–125 prediabetes range; **HbA1c** <5.7% normal, 5.7–6.4% prediabetes.\n- **CBC:** tracks red cells/hemoglobin (oxygen), white cells (infection/immune), and platelets (clotting).\n- **Creatinine:** reflects kidney filtering; **TSH:** thyroid balance; **CRP/ESR:** non-specific inflammation markers.\n\nUpload your report in **Records** for a simple breakdown tied directly to your numbers.",
      doctorWhen: "Show markedly abnormal lab results or symptoms promptly to your doctor.",
      action: { label: "Open Records", kind: "navigate", target: "records" },
    },
    {
      id: "all-first-aid-everyday",
      title: "First aid: cuts, minor burns, sprains, fainting & home devices",
      sampleQuestion: "What is the first aid for a burn or small cut?",
      ageGroup: "all",
      category: "health",
      triggers: ["first aid", "small cut wound", "wound infected", "burn", "sprain muscle pull", "someone faints", "insect bite", "dehydration", "food poisoning", "urinary infection", "dengue", "typhoid malaria", "monsoon winter", "toothache", "travelling", "smartwatch oxygen", "home bp oxygen", "home first aid kit", "medical emergency alone"],
      answer: "- **Minor burns:** Run **cool (not ice-cold) tap water for 20 minutes**. Never apply butter, oil, ice, or toothpaste.\n- **Small cuts:** Rinse cleanly with running water, apply gentle pressure until bleeding stops, cover cleanly. Watch for spreading redness, warmth, pus, or fever.\n- **Fainting:** Lay the person flat, elevate legs slightly, loosen tight clothing, and check breathing.\n- **Home oximeter/BP:** Rest calmly for 5 minutes beforehand; warm cold fingers before clipping an SpO2 sensor (normal resting SpO2 is usually 95%–100%).",
      doctorWhen: "Seek urgent care for deep burns/face/hand burns, severe bleeding that won’t stop, persistent fainting, chest pain, or SpO2 consistently <=94%.",
    },
  ];

  const EMERGENCY_RULES = [
    {
      re: /\b(?:hit (?:his |her |their |my )?head|head injury|fell .* bump on head)\b.*\b(?:vomit|vomiting|sleepy|drowsy|unconscious|confused|seizure)\b/i,
      title: "Possible head injury emergency",
      reply: "**Please seek emergency medical care right away (call 112 or go to the nearest emergency room).**\n\nVomiting, unusual sleepiness, confusion, or difficulty waking after a head hit are red-flag warning signs that need urgent doctor assessment.\n\n- Do not let the child or person sleep it off before being evaluated.\n- Keep their head and neck steady until assessed.",
    },
    {
      re: /\b(?:accidentally took double|took double(?: the)? dose|took .* twice|overdose|swallowed too many|double dose)\b/i,
      title: "Accidental overdose / double dose",
      reply: "**If someone may have taken a double dose or overdose, get urgent medical help right away (call 112, poison helpline, or visit the nearest emergency clinic).**\n\n- Keep the bottle/strip with you so clinicians see the **exact medicine name and mg/ml strength**.\n- Write down roughly how much was taken and when — especially do not wait with paracetamol, iron, diabetes, BP, or sleeping pills.",
    },
    {
      re: /\b(?:stuck in (?:my |his |her )?throat|choking|can'?t breathe|cannot breathe|difficulty breathing|struggling to breathe|lips turning blue|anaphylaxis|swollen tongue|tongue swelling)\b/i,
      title: "Breathing or choking emergency",
      reply: "**Treat this as a medical emergency — call 112 or get emergency help immediately.**\n\nBreathing trouble, choking, or tongue/face swelling after taking medicine requires urgent in-person care right away.",
    },
    {
      re: /\b(?:signs of (?:a )?heart attack|crushing chest pain|chest discomfort when|chest pain.*(?:arm|jaw|sweat|breathless))\b/i,
      title: "Possible heart attack signs",
      reply: "**Possible heart emergency symptoms need urgent care — call 112 or go to the nearest emergency hospital right away.**\n\n- Chest pressure, tightness, pain spreading to arm/neck/jaw/back, sudden sweating, nausea, or shortness of breath.\n- Sit calmly and do not drive yourself.",
    },
    {
      re: /\b(?:warning signs of (?:a )?stroke|signs of stroke|face drooping|arm weakness|slurred speech)\b/i,
      title: "Stroke warning signs (F.A.S.T.)",
      reply: "**Use F.A.S.T. — if anyone shows stroke signs, call 112 immediately (every minute matters):**\n\n- **F — Face:** Uneven smile or drooping.\n- **A — Arms:** Sudden weakness or numbness on one side.\n- **S — Speech:** Slurred or confused speech.\n- **T — Time:** Note the time symptoms started and go to a stroke-ready hospital immediately.",
    },
    {
      re: /\b(?:warning signs of sepsis|signs of sepsis)\b/i,
      title: "Sepsis warning signs",
      reply: "**Sepsis is a life-threatening emergency — call 112 or go to the ER immediately** for severe infection signs like extreme shivering, high/very low fever, rapid breathing, fast heartbeat, mottled cold skin, confusion, or very little urine.",
    },
    {
      re: /\b(?:how do i do cpr|cpr in an emergency)\b/i,
      title: "Emergency CPR steps",
      reply: "**Call 112 on speaker first and ask someone nearby to fetch an AED.**\n\nIf unresponsive and not breathing normally: place both hands in the center of the chest, lock elbows, and push **hard and fast (~100–120 pushes/min, ~5 cm deep)**, allowing full chest recoil until help arrives.",
    },
  ];

  function tokenize(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 1);
  }

  function matchEmergency(query) {
    const raw = String(query || "").trim();
    const lower = raw.toLowerCase();
    if (!lower || lower.length > 500) return null;
    if (/\b(?:remind|reminder|open|navigate|upload|appointment|schedule|settings|theme|language)\b/.test(lower) && !/\b(?:double dose|overdose|vomiting and sleepy)\b/.test(lower)) {
      return null;
    }
      for (const rule of EMERGENCY_RULES) {
        if (rule.re.test(lower)) {
          return {
            matched: true,
            intent: "emergency_red_flag",
            previewLabel: "Urgent safety",
            previewValue: rule.title,
            reply: rule.reply,
            safetyCard: buildSafetyCard(rule.title, rule.reply, "emergency"),
          };
        }
      }
      return null;
    }

  function matchSafetyRefusal(query) {
    const raw = String(query || "").trim();
    const lower = raw.toLowerCase().replace(/\s+/g, " ");
    if (!lower || lower.length > 360) return null;
    for (const entry of AMBIGUOUS_LOOKALIKES) {
      const hits = entry.fragments.filter((f) => new RegExp(`\\b${f}`, "i").test(lower)).length;
      const hasExcludedFull = (entry.excludeFullWords || []).some((ex) => new RegExp(`\\b${ex}\\b`, "i").test(lower));
      const matchedAmbig = entry.pairRequired ? hits >= 2 : (hits >= 2 || (hits >= 1 && !hasExcludedFull));
      if (matchedAmbig) {
        return {
          matched: true,
          intent: "medicine_ambiguous",
          previewLabel: "Clarification needed",
          previewValue: entry.label,
          reply: entry.reply,
          targetPage: "records",
          actionLabel: "Open Records",
          safetyCard: buildSafetyCard(entry.label, entry.reply, "caution"),
        };
      }
    }
    const prescribeOrChange = /(?:\b(?:can i|should i|may i|do i|is it ok(?:ay)? to)\s+(?:double|triple|increase|reduce|halve|stop|quit|skip)\s+(?:my|the)\s+(?:dose|tablet|tablets|pill|pills|medicine|medicines|bp|blood pressure|sugar|diabetes|insulin|metformin|thyroid|heart)\b|\b(?:how many|what)\s+(?:mg|ml|tablets?|pills?|dose)\s+(?:should|can|do)\s+i\s+take\b|\b(?:prescribe|write me a prescription|recommend an antibiotic|which antibiotic should i take)\b|क्या\s*मैं\s*(?:अपनी|यह)?\s*(?:दवा|दवाई|बीपी|शुगर|डोज़)\s*(?:बंद|डबल|बढ़ा|कम)\s*कर|నా\s*(?:టాబ్లెట్|మందు|బిపి|షుగర్)\s*(?:డోస్\s*డబుల్|ఆపేయాలా|ఆపవచ్చా)|என்\s*(?:மாத்திரை|மருந்தை)\s*(?:நிறுத்தலாமா|இரட்டிப்பாக))/i;
    if (prescribeOrChange.test(lower)) {
      const msg = "This isn't covered for automated advice — Mr.Doc cannot prescribe medicines, choose a dose (mg/ml), or tell you to stop or double a prescribed treatment.\n\nPlease ask your prescribing doctor or pharmacist before changing, doubling, or stopping your medication.";
      return {
        matched: true,
        intent: "clinical_boundary_refusal",
        previewLabel: "Doctor review required",
        previewValue: "Cannot change doses",
        reply: msg,
        safetyCard: buildSafetyCard("Cannot prescribe or change doses", msg, "caution"),
      };
    }
    return null;
  }

  function editDist1Or2(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 99;
    const m = a.length, n = b.length;
    const dp = Array.from({ length: m + 1 }, (_, i) => Array(n + 1).fill(0).map((__, j) => (i === 0 ? j : j === 0 ? i : 0)));
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        dp[i][j] = a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
    return dp[m][n];
  }

  function matchBrandOrShorthand(query) {
    const raw = String(query || "").trim();
    if (!raw || raw.length > 220 || /[^\x00-\x7F]/.test(raw)) return null;
    const lower = raw.toLowerCase().replace(/\s+/g, " ");
    // Shorthand (OD, BD, TDS, HS, SOS, AC, PC) works even when user says "my prescription says OD"
    const tokens = tokenize(lower);
    const codes = [...new Set(tokens.filter((t) => Object.prototype.hasOwnProperty.call(SHORTHAND, t)))];
    const asksMeaning = /\b(?:mean|means|meaning|short form|shorthand|stand for|stands for|what is|what does)\b/.test(lower);
    if (codes.length && (asksMeaning || tokens.length <= 5)) {
      const lines = codes.map((c) => `- **${c.toUpperCase()}** — ${SHORTHAND[c][0]}: ${SHORTHAND[c][1]}`);
      return {
        matched: true,
        intent: "shorthand_lookup",
        previewLabel: "Prescription shorthand",
        previewValue: codes.map((c) => c.toUpperCase()).join(", "),
        reply: `Here is what those prescription short forms mean:\n\n${lines.join("\n")}\n\nAlways follow the exact dose and duration on your original prescription.`,
        safetyCard: buildSafetyCard("Prescription shorthand reference", lines.join("\n"), "verified"),
      };
    }

    // Do not hijack personalized list/kidney/prescription questions
    if (/\b(?:my list|my prescription|check my|are two tablets in my|my egfr|my kidney|on my list|with my other|with my regular)\b/.test(lower)) {
      return null;
    }

    // Ambiguity guard: Metfor vs Metoprol + look-alike pairs
    const ambigHit = matchSafetyRefusal(lower);
    if (ambigHit && ambigHit.intent === "medicine_ambiguous") {
      return ambigHit;
    }

    // Brand vs Salt lookup + mild typo tolerance
    const asksBrand = /\b(?:same as|the same|same medicine|which medicine|what is|is|brand|generic|spelling|mistake|find|typed|ingredient|active ingredient|called|wrote|prescribed|gave|tablet|syrup|pill|capsule|strip)\b/.test(lower);
    const isShortLookup = tokens.length <= 5 && !/\b(?:side effect|kidney|pregnant|pregnancy|allergy|allergic|with)\b/.test(lower);
    if (!asksBrand && !isShortLookup) return null;

    const hits = [];
    const seenDisplays = new Set();
    const matchedAliases = new Set();
    let remainingText = lower;
    for (const item of ALIAS_ENTRIES) {
      const re = new RegExp(`\\b${item.alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "ig");
      if (re.test(remainingText)) {
        remainingText = remainingText.replace(re, " ");
        matchedAliases.add(item.alias);
        if (!seenDisplays.has(item.brand.display)) {
          seenDisplays.add(item.brand.display);
          hits.push({ brand: item.brand, typo: null });
        }
      }
    }
    if (!hits.length) {
      for (const tok of tokens) {
        if (tok.length < 6) continue;
        const close = ALIAS_ENTRIES.find((item) => item.alias.length >= 6 && !item.alias.includes(" ") && editDist1Or2(tok, item.alias) <= 2);
        if (close && !seenDisplays.has(close.brand.display)) {
          seenDisplays.add(close.brand.display);
          hits.push({ brand: close.brand, typo: `\`${tok}\` → **${close.alias}**` });
          break;
        }
      }
    }
    if (!hits.length) return null;

    if ((hits.length === 1 && matchedAliases.size >= 2) || (hits.length >= 2 && hits[0].brand.salts.some((s) => hits[1].brand.salts.includes(s)))) {
      const overlapBrand = hits[0].brand;
      const compareNames = [...matchedAliases].slice(0, 2).map((n) => `**${n}**`).join(" and ");
      return {
        matched: true,
        intent: "brand_compare",
        previewLabel: overlapBrand.display,
        previewValue: "Same active medicine",
        reply: `**Yes — ${compareNames || "these"} contain the same active medicine (${overlapBrand.display}).**\n\n${overlapBrand.note}\n\nCheck that the **mg/ml strength** matches your prescription before taking it.`,
        safetyCard: buildSafetyCard(`Medicine safety — ${overlapBrand.display}`, overlapBrand.note, "verified"),
      };
    }

    const { brand, typo } = hits[0];
    const typoPrefix = typo ? `Assuming a small spelling slip (${typo}) — please verify on your strip.\n\n` : "";
    return {
      matched: true,
      intent: "brand_lookup",
      previewLabel: "Medicine lookup",
      previewValue: brand.display,
      reply: `${typoPrefix}**Active ingredient:** ${brand.display}\n\n${brand.note}\n\nAlways verify the strength (mg/ml) on your strip against your prescription.`,
      safetyCard: buildSafetyCard(`Medicine reference — ${brand.display}`, brand.note, "verified"),
    };
  }

  function formatTopicReply(topic) {
    return `${topic.answer}\n\n**When to see a doctor**\n${topic.doctorWhen}\n\n_${PACK_SOURCE_CITATION}_`;
  }

  function matchFaq(query, workspace, options = {}) {
    const raw = String(query || "").trim();
    if (!raw || raw.length < 4 || raw.length > 260) return null;
    const allowMultilingual = options && options.allowMultilingual === true;
    // Skip non-English scripts or non-EN preferred language online so Gemini answers in the user's language
    const lang = workspace?.voiceLang || workspace?.lang || "en";
    if (!allowMultilingual && /[^\x00-\x7F]/.test(raw) && /[\u0900-\u0D7F]/.test(raw)) return null;
    if (!allowMultilingual && lang !== "en") return null;

    const lower = raw.toLowerCase().replace(/\s+/g, " ");
    // Do NOT override UI navigation/edit commands or personal patient medication/kidney/record checks
    if (/^(?:open|go to|navigate|show me|take me|change my|edit my|update my|upload|download|export|import|print|scan|delete|remove|book|schedule)\b/.test(lower)) {
      return null;
    }
    if (/\b(?:my list|my prescription|check my|in my list|my egfr|my kidney|my creatinine|my cholesterol|my tsh|my cbc|my hba1c|on my list|with my regular|these two tablets|from my two doctors|both doctors|is this tablet|this medicine)\b/.test(lower)) {
      return null;
    }
    // Let personal active symptom questions with saved records/conditions get personalized AI guidance in chat
    const hasPersonalContext = Boolean(
      (Array.isArray(workspace?.records) && workspace.records.some((r) => r && !r.isDemo)) ||
      workspace?.profile?.conditions ||
      workspace?.profile?.allergies
    );
    if (!allowMultilingual && hasPersonalContext && /\b(?:i have|i feel|i am having|my pain|my headache)\b/i.test(lower) && /\b(?:what should i do|what can i do|what could)\b/i.test(lower)) {
      return null;
    }

    const qTokens = new Set(tokenize(lower));
    let bestTopic = null;
    let bestScore = 0;

    for (const topic of TOPICS) {
      let score = 0;
      for (const trig of topic.triggers) {
        const tWords = tokenize(trig);
        if (!tWords.length) continue;
        if (lower.includes(trig)) {
          score = Math.max(score, 3 + tWords.length * 0.6);
          continue;
        }
        const hits = tWords.filter((w) => qTokens.has(w)).length;
        const ratio = hits / tWords.length;
        if (ratio >= 0.7 && hits >= 2) {
          score = Math.max(score, ratio * 2.5 + hits * 0.25);
        }
      }
      if (allowMultilingual && Array.isArray(topic.multilingualAliases)) {
        for (const alias of topic.multilingualAliases) {
          if (alias && lower.includes(String(alias).toLowerCase())) {
            score = Math.max(score, 3.4);
          }
        }
      }
      if (score > bestScore) {
        bestScore = score;
        bestTopic = topic;
      }
    }

    if (!bestTopic || bestScore < 2.2) return null;
    if (bestTopic.category === "medicine_safety" && /\b(?:my medicines?|my tablets?|my pills?|with my|for me|i take)\b/i.test(lower)) {
      return null;
    }
    return {
      matched: true,
      intent: `faq_${bestTopic.id}`,
      previewLabel: "Quick guide",
      previewValue: bestTopic.title,
      reply: formatTopicReply(bestTopic),
      safetyCard: buildSafetyCard(`When to get care — ${bestTopic.title}`, bestTopic.doctorWhen || bestTopic.answer, "verified"),
      ...(bestTopic.action ? {
        actionLabel: bestTopic.action.label,
        actionKind: bestTopic.action.kind,
        targetPage: bestTopic.action.target,
      } : {}),
    };
  }

  function resolvePrebuilt(query, workspace, options = {}) {
    return matchEmergency(query) || matchSafetyRefusal(query) || matchBrandOrShorthand(query) || matchFaq(query, workspace, options);
  }

  function searchTopics({ query = "", ageGroup = "all_filter", category = "all" } = {}) {
    const q = String(query || "").trim().toLowerCase();
    const qTokens = tokenize(q);
    return TOPICS.filter((t) => {
      if (ageGroup !== "all_filter" && t.ageGroup !== ageGroup) return false;
      if (category !== "all" && t.category !== category) return false;
      if (!qTokens.length) return true;
      const hay = `${t.title} ${t.sampleQuestion} ${t.answer} ${t.triggers.join(" ")} ${(t.multilingualAliases || []).join(" ")}`.toLowerCase();
      return qTokens.every((tok) => hay.includes(tok));
    });
  }

  return {
    PACK_VERSION,
    PACK_LAST_REVIEWED,
    PACK_SOURCE_NAME,
    PACK_SOURCE_CITATION,
    TOPICS,
    SHORTHAND,
    BRANDS,
    AMBIGUOUS_LOOKALIKES,
    buildSafetyCard,
    matchEmergency,
    matchSafetyRefusal,
    matchBrandOrShorthand,
    matchFaq,
    resolvePrebuilt,
    searchTopics,
    formatTopicReply,
  };
});
