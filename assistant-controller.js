/* One request/execution lifecycle shared by chat, microphone and floating helper. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.MrDocAssistantController = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const draftTypes = new Set(["appointment", "profile", "family_member", "reminder", "abha", "progress", "delete"]);
  const clean = value => typeof value === "string" ? value.slice(0, 12000) : "";
  function normalizeState(value) {
    const drafts = Array.isArray(value?.drafts) ? value.drafts : [];
    return { version: 1, replyLanguage: clean(value?.replyLanguage).slice(0, 35), drafts: drafts.filter(item =>
      item && typeof item.id === "string" && draftTypes.has(item.type) && item.values && typeof item.values === "object" && !Array.isArray(item.values)
    ).slice(0, 12).map(item => ({ id: item.id.slice(0, 80), type: item.type,
      values: JSON.parse(JSON.stringify(item.values)), missing: Array.isArray(item.missing) ? item.missing.filter(x => typeof x === "string") : [],
      issues: Array.isArray(item.issues) ? item.issues.filter(x => typeof x === "string") : [] })) };
  }
  function create(deps) {
    let active = null;
    async function turn(message, options = {}) {
      if (active) throw new Error("The assistant is finishing your previous request. Please wait a moment.");
      const controller = new AbortController();
      const abort = () => controller.abort();
      options.signal?.addEventListener("abort", abort, { once: true });
      if (options.signal?.aborted) controller.abort();
      const run = { controller }; active = run;
      const check = () => {
        if (controller.signal.aborted || active !== run) throw new DOMException("Request cancelled", "AbortError");
        if (run.conversationId && !deps.isCurrent(run.conversationId)) throw new DOMException("Conversation changed", "AbortError");
      };
      try {
        await deps.beforeRequest?.(); check();
        const context = deps.getContext(); run.conversationId = context.conversationId;
        const plan = await deps.request({ ...context, message }, controller.signal); check();
        if (plan.version !== 1 || !Array.isArray(plan.actions) || plan.actions.length > 12 || !plan.state) throw new Error("The assistant returned an unreadable plan. Your saved information has not changed.");
        const state = normalizeState(plan.state);
        deps.setState(state, context.conversationId); check();
        const outcomes = (plan.errors || []).map(message => ({ action: "request", status: "failed", message: clean(message) }));
        if (plan.actions.length) await deps.beforeExecute?.(plan.actions);
        for (const action of plan.actions) {
          check();
          try {
            const result = await deps.execute(action, state);
            outcomes.push({ action: action.type, status: result.status || "opened", message: clean(result.message) });
          } catch (error) {
            outcomes.push({ action: action.type, status: "failed", message: clean(error.message) || "This step could not be completed." });
          }
        }
        check();
        deps.onResults?.(outcomes, context.conversationId);
        let reply = clean(plan.reply);
        const needsReportCall = outcomes.length > 0 && (
          !reply.trim() ||
          outcomes.some(item => item.status === "failed") ||
          plan.actions.some(action => action.type === "explain_record")
        );
        if (needsReportCall) {
          let report;
          try {
            report = await deps.request({ ...context, phase: "report", message, outcomes,
              replyLanguage: state.replyLanguage, question: clean(plan.question) }, controller.signal);
            check();
          } catch (error) {
            if (controller.signal.aborted) throw error;
            // Execution already happened. A narration outage must never repeat it.
            report = { reply: outcomes.map(item => item.message).filter(Boolean).join("\n") };
          }
          reply = [clean(plan.explanation), clean(report.reply)].filter(Boolean).join("\n\n");
        }
        if (plan.question && !reply.includes(plan.question)) reply += (reply ? "\n\n" : "") + clean(plan.question);
        if (!reply.trim()) reply = "Tell me what you would like to do, or review your pending changes.";
        return { reply, question: clean(plan.question), choices: Array.isArray(plan.choices) ? plan.choices.slice(0, 5) : [],
          uiCards: Array.isArray(plan.uiCards) ? plan.uiCards.slice(0, 4) : [],
          replyLanguage: state.replyLanguage, outcomes, handoff: plan.actions.some(action => !["cancel_draft", "explain_record"].includes(action.type)) };
      } finally {
        options.signal?.removeEventListener("abort", abort);
        if (active === run) active = null;
      }
    }
    function cancel() { active?.controller.abort(); active = null; }
    return { turn, cancel, isBusy: () => Boolean(active) };
  }
  return { create, normalizeState };
});
