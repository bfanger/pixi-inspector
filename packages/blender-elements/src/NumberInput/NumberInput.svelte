<script lang="ts" module>
  /**
   * Inspired by Blender's Number field
   * https://docs.blender.org/manual/en/latest/interface/controls/buttons/fields.html
   */
  import Mexp from "math-expression-evaluator";
  import blurOnEnter from "../actions/blurOnEnter";
  import numberDrag from "../actions/numberDrag";
  import revertOnEscape from "../actions/revertOnEscape";

  const mexp = new Mexp();
</script>

<script lang="ts">
  type Props = {
    value: number | undefined;
    setValue?: (value: number) => void;
    suffix?: string;
    rounded?: "all" | "top" | "bottom" | "none";
    id?: string;
    step?: number;
    min?: number;
    max?: number;
  };
  let {
    value = $bindable(),
    suffix = "",
    rounded = "all",
    id,
    step,
    min,
    max,
    setValue,
  }: Props = $props();

  let el: HTMLInputElement;
  /** Shadow value to detect prop changes */
  let wanted = $state(value);
  let text = $state(format(value));
  let focused = $state(false);
  let active = $state(false);
  let previous = $state(value);

  $effect(() => {
    if (wanted !== value && document.activeElement !== el) {
      text = format(value);
      wanted = value;
    }
  });

  function format(val: number | undefined) {
    if (val === undefined || Number.isNaN(val)) {
      return "";
    }
    if (val > 1000000) {
      return Math.round(val).toString() + suffix;
    }
    return (
      val
        .toFixed(6)
        .toString()
        .substring(0, 7)
        .replace(/\.?0+$/, "") + suffix
    );
  }

  function onInput() {
    try {
      wanted = mexp.eval(el.value);
    } catch {
      return;
    }
    if (value !== wanted) {
      value = wanted;
    }
  }

  function onFocus() {
    previous = value;
    focused = true;
    if (suffix && text.endsWith(suffix)) {
      text = text.substring(0, text.length - suffix.length);
      el.value = text;
    }
    el.select();
  }

  function onBlur() {
    focused = false;
    if (wanted !== previous) {
      value = wanted;
      if (typeof value === "number") {
        setValue?.(value);
      }
    }
    text = format(value);
  }

  function onStepDown() {
    if (step && typeof value === "number") {
      value -= step;
      setValue?.(value);
    }
  }
  function onStepUp() {
    if (step && typeof value === "number") {
      value += step;
      setValue?.(value);
    }
  }

  function onChange(next: number) {
    value = next;
    setValue?.(value);
  }

  function onClick(e: MouseEvent) {
    const type = (e.target as HTMLElement).nodeName;
    if (type !== "BUTTON") {
      el.focus();
    }
  }

  function onDown() {
    active = true;
  }

  function onUp() {
    active = false;
  }
</script>

<div class={["number-input", { active, focused }]} data-rounded={rounded}>
  <input
    class="input"
    {id}
    {@attach blurOnEnter}
    {@attach revertOnEscape(() => previous?.toString() ?? "")}
    bind:this={el}
    bind:value={text}
    oninput={onInput}
    onfocus={onFocus}
    onblur={onBlur}
  />
  {#if !focused && step}
    <div
      class="drag"
      {@attach numberDrag(() => ({
        value,
        step,
        min,
        max,
        onChange,
        onClick,
        onDown,
        onUp,
      }))}
    >
      <button class="arrow left" onclick={onStepDown} aria-label="down"
      ></button>
      <button class="arrow right" onclick={onStepUp} aria-label="up"></button>
    </div>
  {/if}
</div>

<style>
  .number-input {
    user-select: none;
    position: relative;
    overflow: hidden;
    background: #545454;

    &:not(.focused, .active):hover {
      background-color: #656565;
    }

    &.active,
    &.focused {
      background-color: #222;
    }

    &[data-rounded="all"] {
      border-radius: 2px / 3px;
    }

    &[data-rounded="top"] {
      border-top-left-radius: 2px 3px;
      border-top-right-radius: 2px 3px;
    }

    &[data-rounded="bottom"] {
      border-bottom-right-radius: 2px 3px;
      border-bottom-left-radius: 2px 3px;
    }
  }

  .input {
    display: block;

    box-sizing: border-box;
    width: 100%;
    padding-top: 2px;
    padding-bottom: 2px;
    border: 0;

    font: inherit;
    color: #e5e5e5;
    text-align: center;
    text-shadow: 0 1px 2px #000c;

    background-color: transparent;
    outline: none;

    &::selection {
      background-color: #4570b5;
    }

    &:focus {
      color: #e5e5e5;
    }
  }

  :not(.focused, .active) .input:hover {
    color: #fcfcfc;
    background-color: #797979;
  }

  .drag {
    cursor: col-resize;
    position: absolute;
    inset: 0;
  }

  .arrow {
    cursor: pointer;

    position: absolute;
    top: 0;
    bottom: 0;

    display: none;

    width: 13px;
    border: none;

    color: white;

    background: none;
    background: #656565 no-repeat center center;

    &.left {
      left: 0;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 6' width='4' height='6'%3E%3Cpath d='M 3 1 L 1 3 L 3 5' fill='none' stroke='%23fff' stroke-width='1.2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
    }

    &.right {
      right: 0;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 6' width='4' height='6'%3E%3Cpath d='M 1 1 L 3 3 L 1 5' fill='none' stroke='%23fff' stroke-width='1.2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
    }
  }

  .number-input:hover .arrow {
    display: block;
  }

  /* stylelint-disable-next-line no-descending-specificity */
  .active .arrow {
    background-color: #222;
  }

  :not(.focused, .active) .arrow:hover {
    background-color: #797979;
  }
</style>
