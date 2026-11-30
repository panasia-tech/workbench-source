import { http } from './client.js'

export function getDingtalkSettings(e) {
  return http.get('/app/xy-sxjk/dingtalkSettings', { _t: Date.now() }, e)
}
export function replaceDingtalkSettings(e, t) {
  return http.post('/app/xy-sxjk/dingtalkSettings/replace', e ?? {}, t)
}
