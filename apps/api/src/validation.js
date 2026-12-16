const ALLOWED_STATES = new Set(["Andhra Pradesh", "Telangana"]);
const MAX_SEARCH_LENGTH = 100;

export function parseLocationFilters(query = {}) {
  const rawSearch = query.search ?? "";
  const rawState = query.state ?? "";

  if (typeof rawSearch !== "string" || typeof rawState !== "string") {
    return { error: "Search and state filters must be single text values." };
  }

  const search = rawSearch.trim();
  const state = rawState.trim();

  if (search.length > MAX_SEARCH_LENGTH) {
    return { error: `Search must be ${MAX_SEARCH_LENGTH} characters or fewer.` };
  }
  if (state && !ALLOWED_STATES.has(state)) {
    return { error: "State must be Andhra Pradesh or Telangana." };
  }

  return { search, state };
}

export { ALLOWED_STATES, MAX_SEARCH_LENGTH };
