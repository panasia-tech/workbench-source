import { watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import gsap from 'gsap'

export function useGsapTableBodyRows(u, t, e = {}) {
  const {
    skipWhen: i = () => !1,
    rowSelector: r = ".n-data-table-tbody .n-data-table-tr",
    y: n = 10,
    duration: s = .28,
    stagger: a = .036,
    ease: o = "power2.out"
  } = e
  function f() {
    if (i()) return
    const _ = u.value
    if (!_) return
    const c = _.querySelectorAll(r)
    c.length && (gsap.killTweensOf(c), gsap.fromTo(c, { opacity: 0, y: n }, { opacity: 1, y: 0, duration: s, stagger: a, ease: o, overwrite: "auto" }))
  }
  function h() {
    nextTick(() => {
      requestAnimationFrame(f)
    })
  }
  return watch(t, h, { flush: "post" }), onMounted(() => {
    h()
  }), onBeforeUnmount(() => {
    const _ = u.value
    if (!_) return
    const c = _.querySelectorAll(r)
    c.length && gsap.killTweensOf(c)
  }), { run: f, schedule: h }
}
