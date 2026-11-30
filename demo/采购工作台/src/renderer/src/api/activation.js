import { http } from './client.js'

export function activateUserApi(e) {
  return http.post('/app/activation/activate', e)
}
export function queryActivationRecordApi(e) {
  return http.post('/app/activation/queryActivationRecord', e)
}
