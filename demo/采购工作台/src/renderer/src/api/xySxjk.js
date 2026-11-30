import { http } from './client.js'

export function getDivisionCascaderOptions(e) {
  return http.get('/app/xy-sxjk/divisionCascaderOptions', {}, e)
}
export function getImTestTarget(e) {
  return http.get('/app/xy-sxjk/imTestTarget', {}, e)
}
export function getAppConfig(e) {
  return http.get('/app/xy-sxjk/config', {}, e)
}
export function getSellerBlacklist(e = {}, t) {
  return http.get('/app/xy-sxjk/sellerBlacklist', e, t)
}
export function getGlobalGreeting(e = {}, t) {
  return http.get('/app/xy-sxjk/globalGreeting', e, t)
}
export function getGlobalKeywords(e) {
  return http.get('/app/xy-sxjk/globalKeywords', { _t: Date.now() }, e)
}
export function getPollIntervalGuide(e) {
  return http.get('/app/xy-sxjk/pollIntervalGuide', { _t: Date.now() }, e)
}
export function getDeviceListenPolicy(e) {
  return http.get('/app/xy-sxjk/deviceListenPolicy', { _t: Date.now() }, e)
}
export function getSellerBlacklistKeys(e) {
  return http.get('/app/xy-sxjk/sellerBlacklist/sellerKeys', {}, e)
}
export function replaceSellerBlacklist(e, t) {
  return http.post('/app/xy-sxjk/sellerBlacklist/replace', e, t)
}
export function addSellerBlacklist(e, t) {
  return http.post('/app/xy-sxjk/sellerBlacklist/add', e, t)
}
export function removeSellerBlacklist(e, t) {
  return http.post('/app/xy-sxjk/sellerBlacklist/remove', e, t)
}
export function prefetchGreetingSellerReportBatch(e, t) {
  return http.post('/app/xy-sxjk/greetingPrefetchSellerReportBatch', e ?? {}, t)
}
export function upsertPcAccount(e, t) {
  return http.post('/app/xy-sxjk/pcAccounts/upsert', e, t)
}
export function generateMatchKeywords(e, t) {
  return http.post('/app/xy-sxjk/generateMatchKeywords', e ?? {}, t)
}
export function addGlobalGreeting(e, t) {
  return http.post('/app/xy-sxjk/globalGreeting/add', e ?? {}, t)
}
export function updateGlobalGreeting(e, t) {
  return http.post('/app/xy-sxjk/globalGreeting/update', e ?? {}, t)
}
export function removeGlobalGreeting(e, t) {
  return http.post('/app/xy-sxjk/globalGreeting/remove', e ?? {}, t)
}
