/* A reviewed transcription of the supplied training prescription. The original
   image is kept out of the app so its patient and prescriber identifiers never ship. */
(function (root) {
  "use strict";
  function patientName(value) {
    return String(value || "").trim().replace(/\s+/g, " ").slice(0, 100) || "Demo patient";
  }

  function build(value) {
    const patient = patientName(value);
    return {
      patient,
      shortName: patient === "Demo patient" ? "" : patient.split(" ")[0],
      title: "Sample prescription for " + patient,
      sourceDetails: [
        ["Patient", patient],
        ["Visit date", "14 October 2026, 6:45 PM"],
        ["Diagnosis as written", "Incised wound / laceration of the right foot sole"],
      ],
      summary: "This sample describes a shallow cut on the bottom of the right foot. The clinic note says the cut was cleaned and dressed, and a tetanus injection was already given. The prescription lists three tablets, an ointment, dressing instructions, and a follow-up after two days.",
      beats: [
        {
          id: "visit",
          tag: "1 · Visit & Diagnosis",
          title: "Why this sample visit happened",
          items: [
            { label: "History", text: "14 October 2026, 6:45 PM · Stepped barefoot on a sharp blade around 6:00 PM." },
            { label: "Finding", text: "~2.5 cm shallow cut on the sole of the right foot; mild bleeding, nothing stuck inside." },
            { label: "Diagnosis", text: "Incised wound / laceration of the right foot sole." },
          ],
          lines: [
            "14 October 2026, 6:45 PM · Stepped barefoot on a sharp blade around 6:00 PM.",
            "~2.5 cm shallow cut on the sole of the right foot; mild bleeding, nothing stuck inside.",
            "Diagnosis: Incised wound / laceration of the right foot sole.",
          ],
          speech: "First, why this visit happened. On 14 October at 6:45 PM, the patient stepped barefoot on a sharp blade, leaving a shallow 2.5 centimeter cut on the sole of the right foot with mild bleeding and no object left inside.",
        },
        {
          id: "clinic",
          tag: "2 · Done at Clinic",
          title: "Treatment already given there",
          items: [
            { label: "Wound care", text: "The wound was cleaned and covered with a fresh dressing." },
            { label: "Tetanus", text: "TT 0.5 mL IM injection already given in clinic — not a dose to repeat at home." },
          ],
          lines: [
            "The wound was cleaned and covered with a fresh dressing.",
            "Tetanus shot (TT 0.5 mL IM) already given in clinic — not a dose to repeat at home.",
          ],
          speech: "Second, what was already done at the clinic. The wound was cleaned and dressed, and a tetanus injection was already given there, so that is already completed.",
        },
        {
          id: "medicines",
          tag: "3 · Medicines",
          title: "Medicines & daily schedule",
          items: [
            { label: "Amoxiclav 625 mg", text: "1 tablet twice daily (Morning & Night, 1-0-1) after food · 5 days." },
            { label: "Zerodol-P", text: "1 tablet twice daily (Morning & Night, 1-0-1) after food · 3 days (strength left blank)." },
            { label: "Pantocid 40 mg", text: "1 tablet once daily (Morning, 1-0-0) before breakfast · 5 days." },
            { label: "Mupirocin ointment", text: "Apply on wound daily (duration left blank)." },
          ],
          lines: [
            "Amoxiclav 625 mg · 1 tablet twice daily (morning & night, 1-0-1) after food · 5 days.",
            "Zerodol-P · 1 tablet twice daily (1-0-1) after food · 3 days (strength left blank).",
            "Pantocid 40 mg · 1 tablet once daily in the morning before breakfast (1-0-0) · 5 days.",
            "Mupirocin ointment · Apply on wound daily (duration left blank).",
          ],
          speech: "Third, the four medicines. Amoxiclav 625 mg and Zerodol-P are twice daily, morning and night after food, though Zerodol-P leaves strength blank. Pantocid 40 mg is one tablet before breakfast for five days. Mupirocin ointment is applied daily with the duration left blank.",
        },
        {
          id: "care",
          tag: "4 · Home Care",
          title: "Wound care & 2-day review",
          items: [
            { label: "Movement", text: "Keep the foot raised and avoid putting weight on it." },
            { label: "Dressing", text: "Keep the dressing dry." },
            { label: "Follow-up", text: "Return for review after 2 days." },
          ],
          lines: [
            "Keep the foot raised and avoid putting weight on it.",
            "Keep the dressing dry.",
            "Return for review after 2 days.",
          ],
          speech: "Fourth, home care and follow-up. Keep the foot raised, avoid putting weight on it, keep the dressing dry, and plan a review visit after two days.",
        },
        {
          id: "check",
          tag: "5 · What to Ask",
          title: "Quick checklist before leaving",
          items: [
            { label: "Clarify blanks", text: "Ask your doctor or pharmacist to confirm the blank Zerodol-P strength and ointment duration." },
            { label: "Next step", text: "Ask who should change the dressing and when to schedule the 2-day check." },
          ],
          lines: [
            "Ask your doctor or pharmacist to confirm the blank Zerodol-P strength and ointment duration.",
            "Ask who should change the dressing and when to schedule the 2-day check.",
          ],
          speech: "Finally, before leaving the pharmacy, ask to confirm any blank strength or duration, and check who will change the dressing.",
        },
      ],
      sections: [
        ["The visit", "The sample is dated 14 October 2026, at 6:45 PM. The history says the patient stepped barefoot on a sharp blade around 6 PM. The examination describes a shallow cut about 2.5 cm long on the sole, or underside, of the right foot. It notes mild bleeding and no object left in the wound."],
        ["What was done at the clinic", "The note records that the wound was cleaned and covered with a dressing. “TT 0.5 mL IM given” records a tetanus injection given into a muscle at the clinic. It belongs in the treatment already given section."],
        ["Medicines as written", "The sample lists Amoxiclav 625 mg, one tablet twice daily after food for five days. The next entry, Zerodol-P, says one tablet twice daily after food for three days, with strength left blank. Pantocid 40 mg is listed as one tablet once daily in the morning before breakfast for five days. The mupirocin ointment entry says to apply it daily and leaves the duration blank."],
        ["How to read the schedule", "The three positions in 1-0-1 show morning, midday and evening. In this sample, 1-0-1 indicates one tablet in the morning and one in the evening. The shorthand OD means once a day here. PC means after meals, and AM/BF means morning before breakfast. The sample gives these timings in relation to meals, without exact clock times."],
        ["Wound care and follow-up", "The care notes say to keep the foot raised, avoid putting weight on it, and keep the dressing dry. The instruction to review after two days is a follow-up relative to this sample visit."],
        ["What to check on a real prescription", "Compare medicine names, strengths and instructions with the original. If a strength or duration is missing, ask the pharmacist or prescriber. You can also ask who should change the dressing and when to return for a review."],
      ],
    };
  }
  const api = { build, patientName };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MrDocPrescriptionDemo = api;
})(globalThis);
