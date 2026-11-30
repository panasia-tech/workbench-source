<script>
import { openBlock as Ee, createElementBlock as et, createElementVNode as re } from 'vue'

// --- inlined: qL ---
const qL = ["fill"];

// --- inlined: VL ---
const VL = ["width", "height"];

export default {
  __name: "Settings",
  props: {
    color: {
      type: String,
      default: "currentColor"
    },
    size: {
      type: [Number, String],
      default: 20
    }
  },
  setup(e) {
    return (t, r) => (Ee(), et("svg", {
      width: e.size,
      height: e.size,
      viewBox: "0 0 24 24",
      fill: "none",
      xmlns: "http://www.w3.org/2000/svg",
      "aria-hidden": "true"
    }, [re("path", {
      d: "M12 15.5A3.5 3.5 0 1 0 12 8.5a3.5 3.5 0 0 0 0 7Zm8.94-2.06a1.25 1.25 0 0 0 .26-1.38l-.8-1.38a1.25 1.25 0 0 0-1.14-.62h-.03a7.03 7.03 0 0 0-.76-.44v-.03a1.25 1.25 0 0 0 .12-1.45l.8-1.38a1.25 1.25 0 0 0-.26-1.38l-1.2-1.04a1.25 1.25 0 0 0-1.45-.12l-1.38.8a7.03 7.03 0 0 0-.44-.76v-.03a1.25 1.25 0 0 0-1.14-.62h-1.6a1.25 1.25 0 0 0-1.14.62v.03c-.26.25-.52.5-.76.76h-.03a1.25 1.25 0 0 0-1.45-.12l-1.38-.8a1.25 1.25 0 0 0-1.45.12l-1.2 1.04a1.25 1.25 0 0 0-.26 1.38l.8 1.38a1.25 1.25 0 0 0 .12 1.45v.03c-.15.25-.3.5-.44.76h-.03a1.25 1.25 0 0 0-1.14.62l-1.38.8a1.25 1.25 0 0 0-.12 1.45l1.04 1.2a1.25 1.25 0 0 0 1.38.26l1.38-.8a7.03 7.03 0 0 0 .76.44v.03a1.25 1.25 0 0 0 1.14.62h1.6a1.25 1.25 0 0 0 1.14-.62v-.03c.25-.26.5-.52.76-.76h.03a1.25 1.25 0 0 0 1.45.12l1.38.8a1.25 1.25 0 0 0 1.45-.12l1.2-1.04Z",
      fill: e.color
    }, null, 8, qL)], 8, VL));
  }
}
</script>
