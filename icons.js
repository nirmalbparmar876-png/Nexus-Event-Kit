const paths={
 play:'<path fill="currentColor" d="M6 4a1 1 0 0 1 1.5-.85l13 8a1 1 0 0 1 0 1.7l-13 8A1 1 0 0 1 6 20Z"/>',
 pause:'<path stroke-width="4" d="M8 5v14M16 5v14"/>',
 users:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a6 5 0 0 1 6-5h2a6 5 0 0 1 6 5v1M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5q4 1 4 5.5"/>',
 qr:'<path d="M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM14 14h3v3h-3zM21 14v2M14 20v1M18 21h3v-2"/>',
 sound:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8q3.5 4 0 8M19 5q6 7 0 14"/>',
 mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
 full:'<path d="M3 9V4q0-1 1-1h5m6 0h5q1 0 1 1v5m0 6v5q0 1-1 1h-5m-6 0H4q-1 0-1-1v-5"/>',
 exit:'<path d="M3 9h6V3m6 0v6h6m0 6h-6v6m-6 0v-6H3"/>',
 hand:'<path d="M8.3 11.3v-7a1.65 1.65 0 0 1 3.3 0v6.3-8a1.65 1.65 0 0 1 3.3 0v8-6.2a1.65 1.65 0 0 1 3.3 0v7.3-4a1.6 1.6 0 0 1 3.2 0v6.5a7.8 7.8 0 0 1-7.8 7.8c-3.5 0-5.2-1.1-7.3-3.8L2 12.5c-1.4-2 .8-4 2.5-2.6l3.8 3.7Z"/>',
 keys:'<rect x="1.5" y="5" width="21" height="14" rx="2.5"/><path d="M5 9h.2m3.2 0h.2m3.3 0h.2m3.3 0h.2m3.2 0h.2M5 12h.2m3.2 0h.2m3.3 0h.2m3.3 0h.2m3.2 0h.2M8 15.25h8"/>',
 prev:'<path fill="currentColor" d="m19 5-11 7 11 7z"/><path stroke-width="2.4" d="M5 5v14"/>',
 next:'<path fill="currentColor" d="m5 5 11 7-11 7z"/><path stroke-width="2.4" d="M19 5v14"/>',
 replay:'<path d="M3 4v5h5M3 9a9 9 0 1 1 .5 7"/>',
 burst:'<path d="M12 2v5M12 17v5M2 12h5m10 0h5M5 5l3.5 3.5m7 7L19 19m0-14-3.5 3.5m-7 7L5 19"/><circle cx="12" cy="12" r="1"/>',
 x:'<path d="M6 6l12 12M6 18 18 6"/>',up:'<path d="m6 15 6-6 6 6"/>',down:'<path d="m6 9 6 6 6-6"/>',
 plus:'<path d="M4 12h16M12 4v16"/>',camera:'<path d="M4 6h3l2-3h6l2 3h3q2 0 2 2v11q0 2-2 2H4q-2 0-2-2V8q0-2 2-2Z"/><circle cx="12" cy="13" r="4"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5q0-2-2-2H5q-2 0-2 2v8q0 2 2 2"/>'
};
export const icon=n=>'<svg viewBox="0 0 24 24" class="ic" aria-hidden="true">'+paths[n]+'</svg>';
export function icons(){document.querySelectorAll('[data-i]').forEach(e=>e.outerHTML=icon(e.dataset.i))}

