import {
  convertPlanToStatus,
  createCoursesStore,
  initCounterStore,
  localStorageKey,
} from "./coursesStore";
import { Plan } from "@/types";
import {
  planWithTwoSections,
  stalePlanV1,
  stalePlanV2,
} from "@/testUtils/plans";

const makeStore = (plan: Plan) => createCoursesStore(initCounterStore(plan));

// Builds the query-string value the store itself writes: persist's JSON,
// stringified once more by persistentStorage.
const encodeForUrl = (sections: ReturnType<typeof convertPlanToStatus>) =>
  JSON.stringify(JSON.stringify({ state: { sections }, version: 0 }));

const setUrl = (search: string) =>
  window.history.replaceState(null, "", `/${search}`);

beforeEach(() => {
  localStorage.clear();
  setUrl("");
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("persistence", () => {
  it("restores progress from localStorage in a fresh store when the URL has no query string", async () => {
    const first = makeStore(planWithTwoSections);
    first.getState().setModuleStatus("Electives", 1, 2, true);
    expect(localStorage.getItem(localStorageKey)).not.toBeNull();

    const returning = makeStore(planWithTwoSections);
    await returning.persist.rehydrate();

    expect(returning.getState().getModuleStatus("Electives", 1, 2)).toBe(true);
    expect(returning.getState().getModuleStatus("Electives", 1, 1)).toBe(false);
  });

  it("loads progress from the coursesStatus URL parameter and writes changes to the URL and localStorage", async () => {
    const shared = convertPlanToStatus(planWithTwoSections);
    shared.Foundations[0][1] = { isCompleted: true };
    setUrl(
      `?${new URLSearchParams({ [localStorageKey]: encodeForUrl(shared) })}`
    );

    const store = makeStore(planWithTwoSections);
    await store.persist.rehydrate();
    expect(store.getState().getModuleStatus("Foundations", 0, 1)).toBe(true);

    const replaceState = jest.spyOn(window.history, "replaceState");
    store.getState().setModuleStatus("Electives", 0, 0, true);

    expect(replaceState).toHaveBeenCalled();
    const fromUrl = JSON.parse(
      JSON.parse(
        new URLSearchParams(window.location.search).get(localStorageKey)!
      )
    );
    expect(fromUrl.state.sections.Electives[0][0].isCompleted).toBe(true);
    expect(fromUrl.state.sections.Foundations[0][1].isCompleted).toBe(true);

    const fromLocalStorage = JSON.parse(
      JSON.parse(localStorage.getItem(localStorageKey)!)
    );
    expect(fromLocalStorage.state.sections).toEqual(fromUrl.state.sections);
  });

  // Bug: persistentStorage.getItem reads only from the URL whenever ANY query string exists, so ?utm_source=... hides localStorage progress.
  it.failing(
    "still loads localStorage progress when the URL has an unrelated query string",
    async () => {
      const first = makeStore(planWithTwoSections);
      first.getState().setModuleStatus("Electives", 1, 2, true);

      setUrl("?utm_source=linkedin");
      const returning = makeStore(planWithTwoSections);
      await returning.persist.rehydrate();

      expect(returning.getState().getModuleStatus("Electives", 1, 2)).toBe(
        true
      );
    }
  );

  it("falls back to defaults when the coursesStatus URL parameter is invalid JSON", async () => {
    // zustand's persist catches the JSON.parse error from getItem, so nothing throws.
    setUrl(`?${localStorageKey}=%7Bnot-json`);

    const store = makeStore(planWithTwoSections);
    await expect(store.persist.rehydrate()).resolves.toBeUndefined();

    expect(store.getState().sections).toEqual(
      convertPlanToStatus(planWithTwoSections)
    );

    // The next change overwrites the broken parameter with valid data.
    store.getState().setModuleStatus("Electives", 0, 0, true);
    const fromUrl = JSON.parse(
      JSON.parse(
        new URLSearchParams(window.location.search).get(localStorageKey)!
      )
    );
    expect(fromUrl.state.sections.Electives[0][0].isCompleted).toBe(true);
  });

  // Bug: persist's default shallow merge replaces `sections` with the saved (shorter) arrays, so a module added to the plan has no slot and can't be checked.
  it.failing(
    "lets a module added since progress was saved be checked",
    async () => {
      const old = makeStore(stalePlanV1);
      old.getState().setModuleStatus("Projects", 0, 0, true);

      const current = makeStore(stalePlanV2);
      await current.persist.rehydrate();
      expect(current.getState().getModuleStatus("Projects", 0, 0)).toBe(true);

      current.getState().setModuleStatus("Projects", 0, 2, true);
      expect(current.getState().getModuleStatus("Projects", 0, 2)).toBe(true);
    }
  );
});
