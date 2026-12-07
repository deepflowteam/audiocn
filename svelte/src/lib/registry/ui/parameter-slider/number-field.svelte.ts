/**
 * A headless number field: the behaviour of Base UI's NumberField that
 * audiocn relies on, which bits-ui has no counterpart for. The component
 * renders the elements and spreads the attributes and handlers from here.
 *
 * The same file sits next to every audiocn number field; keep the copies identical.
 *
 * The value is controlled: `value` is what the field shows, and
 * `onValueChange` proposes the next one.
 *
 * - Typing reports every parseable number, clamped to the range, and leaves
 *   the typed text alone until blur or Enter, which commit and reformat it.
 * - Arrow Up/Down step by `step` (Shift: `largeStep`, Alt: `smallStep`), Page
 *   Up/Down by `largeStep`, Home/End jump to `min`/`max`. Each commits.
 * - Characters that cannot be part of a number are refused.
 * - A scrub area changes the value by dragging.
 *
 * This file is shared verbatim by `parameter-slider` and `tempo-control`;
 * keep the two copies identical.
 */

export type NumberFieldChangeReason =
  "input-change" | "input-clear" | "input-blur" | "keyboard" | "scrub";

export interface NumberFieldChangeDetails {
  reason: NumberFieldChangeReason;
  event?: Event;
}

export interface NumberFieldOptions {
  /** The number shown, or null for an empty field. */
  value: number | null;
  min?: number;
  max?: number;
  /** Arrow keys. Default 1. */
  step?: number;
  /** Alt+arrow. Default 0.1. */
  smallStep?: number;
  /** Shift+arrow and Page Up/Down. Default 10. */
  largeStep?: number;
  /** Decimal formatting of the text; its fraction digits also round the value. */
  format?: Intl.NumberFormatOptions;
  locale?: Intl.LocalesArgument;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  onValueChange?: (
    value: number | null,
    details: NumberFieldChangeDetails
  ) => void;
  onValueCommitted?: (
    value: number | null,
    details: NumberFieldChangeDetails
  ) => void;
}

type InputEvent = Event & { currentTarget: HTMLInputElement };
type InputKeyboardEvent = KeyboardEvent & { currentTarget: HTMLInputElement };

export interface NumberField {
  /** The text in the input: the typed text while editing, else the formatted value. */
  readonly text: string;
  readonly scrubbing: boolean;
  /** `data-*` state attributes for the root, the group, the input and the scrub area. */
  readonly stateAttributes: Record<string, "" | undefined>;
  /** Attributes of the visible text input; add `value={field.text}`. */
  readonly inputAttributes: {
    autocomplete: "off";
    autocorrect: "off";
    spellcheck: false;
    inputmode: "numeric" | "decimal" | "text";
    type: "text";
    "aria-roledescription": string;
    disabled: boolean;
    readonly: boolean;
    required: boolean;
  };
  /** Attributes of the hidden `<input type="number">` that carries the form value. */
  readonly hiddenInputAttributes: {
    type: "number";
    value: number | "";
    min: number | undefined;
    max: number | undefined;
    step: number;
    disabled: boolean;
    readonly: boolean;
    required: boolean;
    "aria-hidden": "true";
    tabindex: -1;
    style: string;
  };
  /** Attributes of the scrub area. */
  readonly scrubAreaAttributes: { role: "presentation"; style: string };
  setInputElement: (element: HTMLInputElement | null) => void;
  handleInput: (event: InputEvent) => void;
  handleKeyDown: (event: InputKeyboardEvent) => void;
  handleBlur: (event: FocusEvent) => void;
  handleScrubPointerDown: (event: PointerEvent) => void;
}

/** Pixels the pointer travels for one scrub step. */
const SCRUB_PIXEL_SENSITIVITY = 2;
const FLOAT_PRECISION = 15;
const MAX_FLOAT_CLEANUP = 1e-10;
const MINUS_SIGNS = /[-−－‒–—﹣]/gu;
const PLUS_SIGNS = /[+＋﹢]/gu;
const HAS_MINUS = /[-−－‒–—﹣]/u;
const HAS_PLUS = /[+＋﹢]/u;
const ANY_SIGN = /[-−－‒–—﹣+＋﹢]/u;
const DIGIT = /^\d$/u;
const SPACES = /\s/gu;
const TRAILING_SIGN = /([+-])$/u;
const LEADING_SIGN = /^([+-])/u;
const NAVIGATION_KEYS = new Set([
  "Backspace",
  "Delete",
  "ArrowLeft",
  "ArrowRight",
  "Tab",
  "Escape",
]);
const HIDDEN_STYLE =
  "clip-path: inset(50%); overflow: hidden; white-space: nowrap; border: 0; padding: 0; width: 1px; height: 1px; margin: -1px; position: fixed; top: 0; left: 0;";
const SCRUB_AREA_STYLE =
  "touch-action: none; -webkit-user-select: none; user-select: none;";

/** WebKit shifts the layout when it locks the pointer, so it scrubs without. */
const isWebKit = () =>
  typeof navigator !== "undefined" &&
  /AppleWebKit/u.test(navigator.userAgent) &&
  !/Chrom(?:e|ium)|Edg/u.test(navigator.userAgent);

const clampTo = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const hasRounding = (format: Intl.NumberFormatOptions | undefined) =>
  format?.maximumFractionDigits !== undefined ||
  format?.minimumFractionDigits !== undefined ||
  format?.maximumSignificantDigits !== undefined ||
  format?.minimumSignificantDigits !== undefined;

/** The decimal and group separators a locale and format print. */
const separatorsOf = (
  locale: Intl.LocalesArgument,
  format: Intl.NumberFormatOptions | undefined
) => {
  let decimal = ".";
  for (const part of new Intl.NumberFormat(locale).formatToParts(0.1)) {
    if (part.type === "decimal") {
      decimal = part.value;
    }
  }
  let group: string | null = null;
  for (const part of new Intl.NumberFormat(locale, format).formatToParts(
    11_111.1
  )) {
    if (part.type === "group") {
      group = part.value;
    }
  }
  return { decimal, group };
};

/** The number a typed or formatted text stands for, or null. */
export const parseNumber = (
  text: string,
  locale?: Intl.LocalesArgument,
  format?: Intl.NumberFormatOptions
): number | null => {
  let input = text
    .trim()
    .replaceAll(MINUS_SIGNS, "-")
    .replaceAll(PLUS_SIGNS, "+");
  let negative = false;
  const takeSign = (_match: string, sign: string) => {
    if (sign === "-") {
      negative = true;
    }
    return "";
  };
  input = input
    .replace(TRAILING_SIGN, takeSign)
    .replace(LEADING_SIGN, takeSign);
  const { decimal, group } = separatorsOf(locale, format);
  if (group) {
    input = input.replaceAll(group, "");
  }
  input = input.replaceAll(SPACES, "").replaceAll(decimal, ".");
  // Mixed separators: only the last dot is the decimal point.
  const lastDot = input.lastIndexOf(".");
  if (lastDot !== -1) {
    input = `${input.slice(0, lastDot).replaceAll(".", "")}.${input.slice(lastDot + 1)}`;
  }
  const parsed = Number.parseFloat(`${negative ? "-" : ""}${input}`);
  return Number.isFinite(parsed) ? parsed : null;
};

export const formatNumber = (
  value: number | null,
  locale?: Intl.LocalesArgument,
  format?: Intl.NumberFormatOptions
) =>
  value === null ? "" : new Intl.NumberFormat(locale, format).format(value);

/** Rounds to the format's digits, or cleans binary noise such as 0.1 + 0.2. */
const roundToFormat = (
  value: number,
  format: Intl.NumberFormatOptions | undefined
) => {
  if (!Number.isFinite(value)) {
    return value;
  }
  if (!hasRounding(format)) {
    const rounded = Number.parseFloat(value.toPrecision(FLOAT_PRECISION));
    const tolerance = Math.min(
      Number.EPSILON * Math.max(1, Math.abs(value)),
      MAX_FLOAT_CLEANUP
    );
    return Math.abs(rounded - value) <= tolerance ? rounded : value;
  }
  const rounded = Number.parseFloat(
    new Intl.NumberFormat("en-US", {
      maximumFractionDigits: format?.maximumFractionDigits,
      maximumSignificantDigits: format?.maximumSignificantDigits,
      minimumFractionDigits: format?.minimumFractionDigits,
      minimumSignificantDigits: format?.minimumSignificantDigits,
      useGrouping: false,
    }).format(value)
  );
  return Number.isFinite(rounded) ? rounded : value;
};

/**
 * Creates the state of one number field. Pass the options as a getter so they
 * stay live, and call it during component initialisation.
 */
export const createNumberField = (
  options: () => NumberFieldOptions
): NumberField => {
  // While the user types, the text is theirs; it follows the value otherwise.
  let editing = $state(false);
  let draft = $state("");
  let scrubbing = $state(false);
  let inputElement: HTMLInputElement | null = null;
  /** The value of the last change, which a commit reports. */
  let lastChanged: number | null = null;
  let pendingCommit = false;
  let stopScrub: (() => void) | null = null;

  const disabled = () => options().disabled ?? false;
  const readOnly = () => options().readOnly ?? false;
  const lowest = () => options().min ?? Number.MIN_SAFE_INTEGER;
  const highest = () => options().max ?? Number.MAX_SAFE_INTEGER;

  const formatted = $derived(
    formatNumber(options().value, options().locale, options().format)
  );
  const text = $derived(editing ? draft : formatted);

  const parse = (source: string) =>
    parseNumber(source, options().locale, options().format);

  const stepAmount = (event?: { altKey: boolean; shiftKey: boolean }) => {
    if (event?.altKey) {
      return options().smallStep ?? 0.1;
    }
    if (event?.shiftKey) {
      return options().largeStep ?? 10;
    }
    return options().step ?? 1;
  };

  const validate = (next: number | null, stepped: boolean) => {
    if (next === null) {
      return null;
    }
    const bounded = clampTo(next, lowest(), highest());
    const { format } = options();
    if (!(stepped || hasRounding(format))) {
      return bounded;
    }
    return clampTo(roundToFormat(bounded, format), lowest(), highest());
  };

  /** Proposes a value. Returns whether a change was reported. */
  const setValue = (
    next: number | null,
    details: NumberFieldChangeDetails,
    stepped = false
  ) => {
    const { value } = options();
    const validated = validate(next, stepped);
    const typed = details.reason.startsWith("input-");
    // Typed text reports even when it clamps to the current value.
    const changed =
      validated !== value || (typed && (next !== value || editing));
    if (changed) {
      options().onValueChange?.(validated, details);
      pendingCommit = true;
    }
    lastChanged = validated;
    return changed;
  };

  const commit = (value: number | null, details: NumberFieldChangeDetails) => {
    pendingCommit = false;
    options().onValueCommitted?.(value, details);
  };

  const stepBy = (
    amount: number,
    direction: 1 | -1,
    details: NumberFieldChangeDetails,
    from: number | null = null
  ) => {
    const previous = from ?? options().value;
    if (previous === null) {
      // An empty field starts from the in-range value nearest 0.
      return setValue(0, details);
    }
    return setValue(previous + amount * direction, details, true);
  };

  /** Commits the text: on blur, and on Enter. */
  const commitText = (event: Event) => {
    const current = text;
    const typed = editing;
    const pending = pendingCommit;
    const { value, format } = options();
    editing = false;
    if (current.trim() === "") {
      const details = { event, reason: "input-clear" } as const;
      setValue(null, details);
      if (typed || pending || value !== null) {
        commit(null, details);
      }
      return;
    }
    const parsed = parse(current);
    if (parsed === null) {
      return;
    }
    const rounds = hasRounding(format);
    let committed: number | null = parsed;
    if (rounds) {
      committed = roundToFormat(parsed, format);
    } else if (!typed) {
      // The text is only the formatted value: keep the value's own precision.
      committed = value;
    }
    const details = { event, reason: "input-blur" } as const;
    const update = value !== committed;
    if (update) {
      setValue(committed, details);
      committed = lastChanged;
    }
    if (typed || update || pending) {
      commit(committed, details);
    }
  };

  const allowedCharacters = () => {
    const { decimal, group } = separatorsOf(options().locale, options().format);
    const allowed = new Set([".", ",", decimal, "+", "＋", "﹢"]);
    if (group) {
      allowed.add(group);
      if (group.trim() === "") {
        allowed.add(" ");
      }
    }
    return { allowed, decimal };
  };

  const isAllowedText = (source: string) => {
    const { allowed } = allowedCharacters();
    const signed = lowest() < 0;
    return [...source].every(
      (character) =>
        DIGIT.test(character) ||
        allowed.has(character) ||
        (signed && HAS_MINUS.test(character))
    );
  };

  /** Whether a typed character may go in: one sign and one decimal point. */
  const isAllowedKey = (event: InputKeyboardEvent) => {
    const { key, currentTarget } = event;
    const { allowed, decimal } = allowedCharacters();
    const current = text;
    const start = currentTarget.selectionStart ?? 0;
    const end = currentTarget.selectionEnd ?? 0;
    const allSelected = start === 0 && end === current.length;
    const selected = (index: number) => index >= start && index < end;
    const isMinus = HAS_MINUS.test(key);
    if (isMinus || HAS_PLUS.test(key)) {
      if (isMinus && lowest() >= 0) {
        return false;
      }
      const existing = current.search(ANY_SIGN);
      return existing === -1 || allSelected || selected(existing);
    }
    if (key === decimal) {
      const existing = current.indexOf(decimal);
      return existing === -1 || allSelected || selected(existing);
    }
    return DIGIT.test(key) || allowed.has(key);
  };

  const handleInput = (event: InputEvent) => {
    if (event.defaultPrevented) {
      return;
    }
    const input = event.currentTarget;
    const typed = input.value;
    if (typed.trim() === "") {
      editing = true;
      draft = typed;
      setValue(null, { event, reason: "input-clear" });
      return;
    }
    if (!isAllowedText(typed)) {
      // Refused: put back the text the field holds.
      input.value = text;
      return;
    }
    editing = true;
    draft = typed;
    const parsed = parse(typed);
    if (parsed !== null) {
      setValue(parsed, { event, reason: "input-change" });
    }
  };

  const handleKeyDown = (event: InputKeyboardEvent) => {
    if (event.defaultPrevented || readOnly() || disabled()) {
      return;
    }
    const { key } = event;
    if (key === "Enter") {
      // Commit and reformat, and leave the key to submit a form.
      commitText(event);
      return;
    }
    const isStepKey = key === "ArrowUp" || key === "ArrowDown";
    const isPageKey = key === "PageUp" || key === "PageDown";
    if (
      event.isComposing ||
      (event.altKey && !isStepKey) ||
      event.ctrlKey ||
      event.metaKey ||
      NAVIGATION_KEYS.has(key) ||
      (key.length === 1 && isAllowedKey(event))
    ) {
      return;
    }
    const { min, max } = options();
    let boundary: number | null = null;
    if (key === "Home" && min !== undefined) {
      boundary = min;
    } else if (key === "End" && max !== undefined) {
      boundary = max;
    }
    if (key.length > 1 && !isStepKey && !isPageKey && boundary === null) {
      return;
    }
    // Keeps a refused character out, and the caret where it is.
    event.preventDefault();
    event.stopPropagation();
    if (key.length === 1) {
      return;
    }
    // Step from the typed text when it has unsaved edits.
    const from = editing ? parse(text) : null;
    const details = { event, reason: "keyboard" } as const;
    editing = false;
    let changed = false;
    if (isStepKey) {
      changed = stepBy(
        stepAmount(event),
        key === "ArrowUp" ? 1 : -1,
        details,
        from
      );
    } else if (isPageKey) {
      changed = stepBy(
        options().largeStep ?? 10,
        key === "PageUp" ? 1 : -1,
        details,
        from
      );
    } else {
      changed = setValue(boundary, details);
    }
    if (changed) {
      commit(lastChanged, details);
    }
  };

  const handleBlur = (event: FocusEvent) => {
    if (event.defaultPrevented || disabled() || readOnly()) {
      return;
    }
    commitText(event);
  };

  const focusInput = () => {
    if (!inputElement) {
      return;
    }
    const { length } = inputElement.value;
    inputElement.setSelectionRange(length, length);
    inputElement.focus();
  };

  const releasePointerLock = (owner: Document) => {
    try {
      owner.exitPointerLock();
    } catch {
      // The pointer was not locked.
    }
  };

  const lockPointer = async (owner: Document) => {
    try {
      await owner.body.requestPointerLock();
    } catch {
      // Denied: the drag still works until the pointer reaches the screen edge.
    }
    if (!scrubbing) {
      releasePointerLock(owner);
    }
  };

  const handleScrubPointerDown = (event: PointerEvent) => {
    if (event.defaultPrevented || readOnly() || disabled() || event.button) {
      return;
    }
    const area = event.currentTarget as HTMLElement;
    const owner = area.ownerDocument;
    const view = owner.defaultView;
    if (!view) {
      return;
    }
    if (event.pointerType === "mouse") {
      event.preventDefault();
      focusInput();
    }
    stopScrub?.();
    scrubbing = true;
    lastChanged = null;
    let travelled = 0;

    const move = (moved: PointerEvent) => {
      moved.preventDefault();
      travelled += moved.movementX;
      if (Math.abs(travelled) < SCRUB_PIXEL_SENSITIVITY) {
        return;
      }
      travelled = 0;
      const amount = moved.movementX * stepAmount(moved);
      if (amount !== 0) {
        editing = false;
        stepBy(Math.abs(amount), amount >= 0 ? 1 : -1, {
          event: moved,
          reason: "scrub",
        });
      }
    };
    const stop = () => {
      view.removeEventListener("pointermove", move, true);
      view.removeEventListener("pointerup", up, true);
      view.removeEventListener("pointercancel", up, true);
      releasePointerLock(owner);
      scrubbing = false;
      stopScrub = null;
    };
    const up = (released: PointerEvent) => {
      stop();
      commit(lastChanged ?? options().value, {
        event: released,
        reason: "scrub",
      });
    };
    view.addEventListener("pointermove", move, true);
    view.addEventListener("pointerup", up, true);
    view.addEventListener("pointercancel", up, true);
    stopScrub = stop;

    // A locked pointer scrubs past the edge of the screen. Touch has none.
    if (event.pointerType !== "touch" && !isWebKit()) {
      lockPointer(owner);
    }
  };

  // A scrub area that goes away mid-drag lets go of the pointer.
  $effect(() => () => stopScrub?.());

  return {
    handleBlur,
    handleInput,
    handleKeyDown,
    handleScrubPointerDown,
    get hiddenInputAttributes() {
      return {
        "aria-hidden": "true" as const,
        disabled: disabled(),
        max: options().max,
        min: options().min,
        readonly: readOnly(),
        required: options().required ?? false,
        step: options().step ?? 1,
        style: HIDDEN_STYLE,
        tabindex: -1 as const,
        type: "number" as const,
        value: options().value ?? ("" as const),
      };
    },
    get inputAttributes() {
      return {
        "aria-roledescription": "Number field",
        autocomplete: "off" as const,
        autocorrect: "off" as const,
        disabled: disabled(),
        inputmode: "numeric" as const,
        readonly: readOnly(),
        required: options().required ?? false,
        spellcheck: false as const,
        type: "text" as const,
      };
    },
    get scrubAreaAttributes() {
      return { role: "presentation" as const, style: SCRUB_AREA_STYLE };
    },
    get scrubbing() {
      return scrubbing;
    },
    setInputElement: (element) => {
      inputElement = element;
    },
    get stateAttributes() {
      return {
        "data-disabled": disabled() ? ("" as const) : undefined,
        "data-readonly": readOnly() ? ("" as const) : undefined,
        "data-required": options().required ? ("" as const) : undefined,
        "data-scrubbing": scrubbing ? ("" as const) : undefined,
      };
    },
    get text() {
      return text;
    },
  };
};
