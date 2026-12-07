const ROUTE_STATUS_MAP = {
  agreements: "",
  "pending-approval": "pending_approval",
  renewals: "pending_renewal",
};

export function parseAgreementHash() {
  const raw = typeof window !== "undefined"
    ? window.location.hash.replace(/^#/, "") || "agreements"
    : "agreements";
  const [routePart, queryPart] = raw.split("?");
  const route = routePart.split("/")[0] || "agreements";
  const params = new URLSearchParams(queryPart || "");
  const statusFromQuery = params.get("status") || "";
  const searchFromQuery = params.get("search") || "";
  const statusFromRoute = ROUTE_STATUS_MAP[route];
  const status =
    statusFromQuery ||
    (statusFromRoute !== undefined ? statusFromRoute : "");

  return {
    route,
    status,
    search: searchFromQuery,
    params,
    renewFrom: params.get("renewFrom") || "",
  };
}

export function statusForNavRoute(route) {
  if (Object.prototype.hasOwnProperty.call(ROUTE_STATUS_MAP, route)) {
    return ROUTE_STATUS_MAP[route];
  }
  return "";
}

export function writeRegisterFilterToHash(route, { status = "", search = "" } = {}) {
  if (typeof window === "undefined") return;
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (search) params.set("search", search);
  const query = params.toString();
  const next = query ? `${route}?${query}` : route;
  if (window.location.hash.replace(/^#/, "") !== next) {
    window.location.hash = next;
  }
}

export { ROUTE_STATUS_MAP };