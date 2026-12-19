const { findLabel } = require("./controls/map");
const allowed =
  /^(?:next|back|previous|open reports|view report|show reports|show details|view details|download pdf|download report|download gstr-3b|preview|refresh|search|filter|अगला|पिछला|रिपोर्ट देखें|पीडीएफ डाउनलोड करें)$/iu;
function validateAuto(steps) {
  if (process.platform !== "win32") throw Error("Native replay needs Windows.");
  if (
    !steps.length ||
    steps.at(-1).kind !== "check" ||
    steps.some(
      (s) =>
        s.kind !== "check" && (s.kind !== "click" || !allowed.test(s.label)),
    )
  )
    throw Error(
      "Use reviewed Start for manual or unsupported steps. Automatic runs need a final visible label check.",
    );
}
function nativeRun(guard) {
  let windowId;
  return async (step, check) => {
    const { signal } = guard;
    const items = await guard.map();
    signal.throwIfAborted();
    await check();
    const item = findLabel(items, { label: step.label });
    if (
      !item ||
      item.name !== step.label ||
      !item.target.window ||
      item.role === "field"
    )
      throw Error("Expected one exact visible control. Check the target.");
    windowId ??= item.target.window;
    if (item.target.window !== windowId)
      throw Error("Window changed. Stopped.");
    if (step.kind === "click") {
      if (!allowed.test(step.label) || item.role !== "button")
        throw Error("Use reviewed Start for this control.");
      if (!(await guard.access.run("press", { ...item.target, check })))
        throw Error("Button activation unverified. Inspect the result.");
    } else if (
      step.kind !== "check" ||
      !(await guard.access.run("matches", item.target))
    )
      throw Error("Result changed. Check the active window.");
    signal.throwIfAborted();
    await check();
  };
}
module.exports = { nativeRun, validateAuto };
