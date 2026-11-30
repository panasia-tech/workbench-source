export const MIN_POLL_MS=3e3;
export const MAX_POLL_MS=864e5;
export const MIN_INTERVAL_SEC=3;
export const MAX_INTERVAL_SEC=86400;
const Ya=3e3;
const S7=/^([01]?\d|2[0-3]):([0-5]\d)$/;
export function normalizeTimeHM(e){const t=String(e??"").trim();if(!t)return null;const r=t.match(S7);if(!r)return null;const o=Number(r[1]),n=Number(r[2]);return`${String(o).padStart(2,"0")}:${String(n).padStart(2,"0")}`}

function Qa(e){const t=normalizeTimeHM(e);if(!t)return null;const[r,o]=t.split(":").map(Number);return r*60+o}
function C7(e,t,r){return!Number.isFinite(e)||!Number.isFinite(t)||e===t?!1:e<t?r>=e&&r<t:r>=e||r<t}

export function isScheduleEnabled(e){if(!(e?.schedule_enabled===!0||e?.schedule_enabled===1||e?.schedule_enabled==="1"))return!1;const r=Qa(e?.schedule_start),o=Qa(e?.schedule_stop);return r!=null&&o!=null&&r!==o}

function bl(e,t=new Date){if(!isScheduleEnabled(e))return!1;const r=Qa(e.schedule_start),o=Qa(e.schedule_stop),n=t.getHours()*60+t.getMinutes();return C7(r,o,n)}

export function isTaskCurrentlyEnabled(e,t=new Date){return e?.enabled===!0&&bl(e,t)}

export function resolveScheduleStart(e,t=new Date){if(!isScheduleEnabled(e))return null;const r=Qa(e.schedule_start),o=Qa(e.schedule_stop),i=bl(e,t)?o:r,a=new Date(t);a.setSeconds(0,0),a.setMilliseconds(0),a.setHours(Math.floor(i/60),i%60,0,0),a.getTime()<=t.getTime()&&a.setDate(a.getDate()+1);const s=a.getTime()-t.getTime();return s>0?s:6e4}

export function resolvePollIntervalMs(e){const t=Number(e?.poll_interval_ms);if(Number.isFinite(t)&&t>=MIN_POLL_MS)return Math.min(MAX_POLL_MS,Math.floor(t));const r=Number(e?.poll_interval_sec);if(Number.isFinite(r)&&r>=1)return Math.min(MAX_POLL_MS,Math.max(MIN_POLL_MS,Math.floor(r*1e3)));const o=Number(e?.interval_minutes);return Number.isFinite(o)&&o>=1?Math.min(MAX_POLL_MS,o*60*1e3):Ya}

export function clampPollIntervalMs(e){const t=Math.floor(Number(e));return Number.isFinite(t)?Math.min(MAX_POLL_MS,Math.max(MIN_POLL_MS,t)):Ya}

export function formatTimeRange(e,t){const r=normalizeTimeHM(e),o=normalizeTimeHM(t);return!r||!o||r===o?"":`${r}–${o}`}
