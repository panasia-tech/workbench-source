<script>
import { openBlock as Ee, createElementBlock as et, createElementVNode as re } from 'vue'

// --- inlined: TL ---
const TL = ["stroke"];

// --- inlined: FL ---
const FL = ["stroke"];

// --- inlined: DL ---
const DL = ["stroke"];

// --- inlined: zL ---
const zL = ["stroke"];

// --- inlined: OL ---
const OL = ["stroke"];

// --- inlined: ML ---
const ML = ["stroke"];

// --- inlined: LL ---
const LL = ["fill"];

// --- inlined: NL ---
const NL = ["stroke"];

// --- inlined: HL ---
const HL = ["stroke"];

// --- inlined: jL ---
const jL = ["stroke"];

// --- inlined: RL ---
const RL = ["width", "height"];

export default {
  __name: "Sun",
  props: {
    size: {
      type: Number,
      default: 18
    },
    color: {
      type: String,
      default: "#333"
    }
  },
  setup(e) {
    const t = e;
    return (r, o) => (Ee(), et("svg", {
      width: t.size,
      height: t.size,
      viewBox: "0 0 48 48",
      fill: "none",
      xmlns: "http://www.w3.org/2000/svg"
    }, [re("path", {
      d: "M24.0205 35.3535C30.0956 35.3535 35.0205 30.4286 35.0205 24.3535C35.0205 18.2784 30.0956 13.3535 24.0205 13.3535C17.9454 13.3535 13.0205 18.2784 13.0205 24.3535C13.0205 30.4286 17.9454 35.3535 24.0205 35.3535Z",
      fill: "none",
      stroke: t.color,
      "stroke-width": "4",
      "stroke-linejoin": "round"
    }, null, 8, TL), re("path", {
      d: "M38.9603 9.00977L36.5 11.4842",
      stroke: t.color,
      "stroke-width": "4",
      "stroke-linecap": "round"
    }, null, 8, FL), re("path", {
      d: "M11.0674 36.7451L9.02051 38.8037",
      stroke: t.color,
      "stroke-width": "4",
      "stroke-linecap": "round"
    }, null, 8, DL), re("path", {
      d: "M24 41.3533L24 44.3533",
      stroke: t.color,
      "stroke-width": "4",
      "stroke-linecap": "round"
    }, null, 8, zL), re("path", {
      d: "M43.9998 23.3535L39.9998 23.3535",
      stroke: t.color,
      "stroke-width": "4",
      "stroke-linecap": "round"
    }, null, 8, OL), re("path", {
      d: "M37.5324 36.3361L39.9998 38.8035",
      stroke: t.color,
      "stroke-width": "4",
      "stroke-linecap": "round"
    }, null, 8, ML), re("path", {
      "fill-rule": "evenodd",
      "clip-rule": "evenodd",
      d: "M24.0205 17.3535C20.1545 17.3535 17.0205 20.4875 17.0205 24.3535C17.0205 28.2195 20.1545 31.3535 24.0205 31.3535",
      fill: t.color
    }, null, 8, LL), re("path", {
      d: "M4.00019 24.3535L8.00019 24.3535",
      stroke: t.color,
      "stroke-width": "4",
      "stroke-linecap": "round"
    }, null, 8, NL), re("path", {
      d: "M10.0444 9.00974L12.0972 11.0625",
      stroke: t.color,
      "stroke-width": "4",
      "stroke-linecap": "round"
    }, null, 8, HL), re("path", {
      d: "M24 3.35371L24 7.35371",
      stroke: t.color,
      "stroke-width": "4",
      "stroke-linecap": "round"
    }, null, 8, jL)], 8, RL));
  }
}
</script>
