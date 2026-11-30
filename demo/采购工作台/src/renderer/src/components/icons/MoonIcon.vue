<script>
import { openBlock as Ee, createElementBlock as et, createElementVNode as re } from 'vue'

// --- inlined: WL ---
const WL = ["fill", "stroke"];

// --- inlined: UL ---
const UL = ["width", "height"];

export default {
  __name: "Moon",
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
      d: "M28.0527 4.41085C22.5828 5.83695 18.5455 10.8106 18.5455 16.7273C18.5455 23.7564 24.2436 29.4545 31.2727 29.4545C37.1894 29.4545 42.1631 25.4172 43.5891 19.9473C43.8585 21.256 44 22.6115 44 24C44 35.0457 35.0457 44 24 44C12.9543 44 4 35.0457 4 24C4 12.9543 12.9543 4 24 4C25.3885 4 26.744 4.14149 28.0527 4.41085Z",
      fill: t.color,
      stroke: t.color,
      "stroke-width": "4",
      "stroke-linejoin": "round"
    }, null, 8, WL)], 8, UL));
  }
}
</script>
