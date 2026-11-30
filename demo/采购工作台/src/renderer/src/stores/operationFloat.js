import { defineStore } from 'pinia'

export const useOperationFloatStore = defineStore('operationFloat', {
  state: () => ({ active: false, minimized: false, item: null }),
  actions: {
    dockFromHome(e) {
      e && ((this.item = { ...e }), (this.active = true), (this.minimized = false))
    },
    minimize() {
      this.active && (this.minimized = true)
    },
    expand() {
      this.minimized = false
    },
    close() {
      ;((this.active = false), (this.minimized = false), (this.item = null))
    }
  }
})
