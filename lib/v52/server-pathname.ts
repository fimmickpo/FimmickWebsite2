import { workAsyncStorage } from "next/dist/server/app-render/work-async-storage.external";
import { workUnitAsyncStorage } from "next/dist/server/app-render/work-unit-async-storage.external";

type ParamValue = string | string[];
type ParamMap = Record<string, ParamValue>;

type Slot = {
  params: ParamMap | null;
  resolve: (params: ParamMap) => void;
  promise: Promise<ParamMap>;
};

const slots = new WeakMap<object, Slot>();

function slot(store: object): Slot {
  let current = slots.get(store);
  if (!current) {
    let resolve!: (params: ParamMap) => void;
    const promise = new Promise<ParamMap>((done) => {
      resolve = done;
    });
    current = { params: null, resolve, promise };
    slots.set(store, current);
  }
  return current;
}

function workStore(): object | undefined {
  return workAsyncStorage.getStore();
}

/** Copy the page's params onto the render store the locale layout is already using. */
export function publishPageParams(params: object) {
  const store = workStore();
  if (!store) return;
  const plain: ParamMap = {};
  for (const key of Object.keys(params)) {
    const value = (params as Record<string, unknown>)[key];
    if (typeof value === "string") plain[key] = value;
    else if (Array.isArray(value) && value.every((item) => typeof item === "string")) plain[key] = value as string[];
  }
  const current = slot(store);
  if (current.params && Object.keys(plain).length < Object.keys(current.params).length) return;
  current.params = plain;
  current.resolve(plain);
}

/** Fill a Next route template (`/[locale]/products/[slug]`) from its params. */
export function pathnameFromRoute(route: string, params: Record<string, ParamValue | undefined>): string {
  let path = route.replace(/\[\[\.\.\.([^\]]+)\]\]/g, (_, key: string) => {
    const value = params[key];
    if (value == null || value === "") return "";
    const joined = Array.isArray(value) ? value.join("/") : value;
    return joined ? `/${joined}` : "";
  });
  path = path.replace(/\[\.\.\.([^\]]+)\]/g, (_, key: string) => {
    const value = params[key];
    if (value == null) return `[...${key}]`;
    return Array.isArray(value) ? value.join("/") : value;
  });
  path = path.replace(/\[([^\]]+)\]/g, (_, key: string) => {
    const value = params[key];
    if (value == null) return `[${key}]`;
    return Array.isArray(value) ? value.join("/") : value;
  });
  path = path.replace(/\/{2,}/g, "/");
  if (!path.startsWith("/")) path = `/${path}`;
  if (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
  return path;
}

function rootParams(): ParamMap {
  const unit = workUnitAsyncStorage.getStore();
  const root = unit && "rootParams" in unit ? (unit.rootParams as Record<string, unknown>) : {};
  const plain: ParamMap = {};
  for (const key of Object.keys(root)) {
    const value = root[key];
    if (typeof value === "string") plain[key] = value;
  }
  return plain;
}

/**
 * The locale layout's own params are only the locale during static prerender, and
 * its child slot is the router outlet, not the page element. The page publishes
 * the remaining params on the shared render store before this resolves.
 */
export async function serverPathname(): Promise<string> {
  const store = workStore();
  const route = store && "route" in store && typeof store.route === "string" ? store.route : "/[locale]";
  const base = rootParams();
  const needsPageParams = route.replace("[locale]", "").includes("[");
  let params: ParamMap = base;
  if (needsPageParams) {
    if (!store) throw new Error(`locale nav: no render store for ${route}`);
    const published = slot(store);
    const pageParams = published.params
      ? published.params
      : await new Promise<ParamMap>((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error(`locale nav: page params were not published for ${route}`)), 2000);
          published.promise.then((value) => {
            clearTimeout(timer);
            resolve(value);
          });
        });
    params = { ...base, ...pageParams };
  }
  const pathname = pathnameFromRoute(route, params);
  if (pathname.includes("[")) throw new Error(`locale nav unresolved: ${route} -> ${pathname}`);
  return pathname;
}
