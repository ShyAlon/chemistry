// Installed-app navigation: remember the last viewed page and offer an in-app back step.
// The app keeps its place in the address hash, so the logic below works on hash routes only.
const KEY = 'spectra-last-view';
// Never persist a private homework page identifier in device-wide navigation state.
const stripPrivateHomework=route=>String(route).replace(/^\/?course\/([a-z0-9-]+)\/homework(?:\/[^/]+)?$/u,'course/$1/exercises');

export const isStandalone = () => {
  try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch { return false; }
};

// One level up from a route: topic page to its course, a course to the course picker.
export function parentRoute(route) {
  const parts = String(route).replace(/^[#/]+/, '').split('/').filter(Boolean);
  parts.pop();
  return parts.length <= 1 ? '' : parts.join('/');
}

// Track the pages visited in this session so the back button can use real history when there is some.
// A hash change to the page just below the top of the stack is a step back; anything else is a step forward.
export function stackStep(stack, route) {
  if (stack.length > 1 && stack[stack.length - 2] === route) return stack.slice(0, -1);
  if (stack[stack.length - 1] === route) return stack;
  return [...stack, route];
}

export function saveView(route, scrollY = 0, store = globalThis.localStorage) {
  try {
    if (!route) store.removeItem(KEY);
    else { const safe=stripPrivateHomework(route);store.setItem(KEY, JSON.stringify({route:safe, y:safe===route?Math.max(0, Math.round(scrollY)):0, at:Date.now()})); }
  } catch { /* storage unavailable: nothing to remember */ }
}

export function loadView(store = globalThis.localStorage) {
  try {
    const v = JSON.parse(store.getItem(KEY));
    if(!v||typeof v.route!=='string'||!v.route)return null;const safe=stripPrivateHomework(v.route);if(safe!==v.route){saveView(safe,0,store);return {route:safe,y:0};}return {route:v.route,y:Number(v.y)||0};
  } catch { return null; }
}

// Decide what the app opens on. A link that carries its own page (an address hash or a query) always wins.
// A remembered page is used only when the app opens on the bare address and the page still exists.
export function launchRoute({hash, search, view, standalone, isRestorable}) {
  const cur = String(hash || '').replace(/^#\/?/, '');
  if (cur || (search && search !== '?')) return {route: cur, restored: false};
  if (!standalone || !view || !isRestorable(view.route)) return {route: '', restored: false};
  return {route: view.route, restored: true, y: view.y};
}
