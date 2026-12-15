import {
  convertPlanToStatus,
  createCoursesStore,
  initCounterStore,
} from "./coursesStore";
import HCIPlan from "@/data/plan";
import { Plan } from "@/types";
import {
  basicPlan,
  planWithSingleOptionSections,
  planWithTwoSections,
} from "@/testUtils/plans";

const makeStore = (plan: Plan) => createCoursesStore(initCounterStore(plan));

// Checks every module of one option, the way a user would through the UI.
const completeOption = (
  store: ReturnType<typeof makeStore>,
  plan: Plan,
  sectionIndex: number,
  optionIndex: number
) => {
  const section = plan.sections[sectionIndex];
  section.options[optionIndex].modules.forEach((_, moduleIndex) => {
    store
      .getState()
      .setModuleStatus(section.title, optionIndex, moduleIndex, true);
  });
};

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("convertPlanToStatus", () => {
  it("creates one entry per section, one array per option and one status per module, in order", () => {
    expect(convertPlanToStatus(planWithTwoSections)).toEqual({
      Foundations: [[{ isCompleted: false }, { isCompleted: false }]],
      Electives: [
        [{ isCompleted: false }, { isCompleted: false }],
        [{ isCompleted: false }, { isCompleted: false }, { isCompleted: false }],
      ],
    });
  });

  it("keeps section order", () => {
    expect(Object.keys(convertPlanToStatus(HCIPlan))).toEqual(
      HCIPlan.sections.map((section) => section.title)
    );
  });
});

describe("setModuleStatus / getModuleStatus", () => {
  it("sets a module to true and back to false", () => {
    const store = makeStore(planWithTwoSections);
    expect(store.getState().getModuleStatus("Electives", 1, 2)).toBe(false);

    store.getState().setModuleStatus("Electives", 1, 2, true);
    expect(store.getState().getModuleStatus("Electives", 1, 2)).toBe(true);

    store.getState().setModuleStatus("Electives", 1, 2, false);
    expect(store.getState().getModuleStatus("Electives", 1, 2)).toBe(false);
  });

  it("only changes the targeted module", () => {
    const store = makeStore(planWithTwoSections);
    store.getState().setModuleStatus("Electives", 1, 1, true);

    const expected = convertPlanToStatus(planWithTwoSections);
    expected.Electives[1][1] = { isCompleted: true };
    expect(store.getState().sections).toEqual(expected);
  });

  it("updates immutably", () => {
    const store = makeStore(planWithTwoSections);
    const before = store.getState().sections;
    const beforeSnapshot = JSON.parse(JSON.stringify(before));

    store.getState().setModuleStatus("Electives", 0, 0, true);
    const after = store.getState().sections;

    expect(after).not.toBe(before);
    expect(before).toEqual(beforeSnapshot);
    expect(after.Electives).not.toBe(before.Electives);
    expect(after.Electives[0]).not.toBe(before.Electives[0]);
    // Untouched branches keep their identity (structural sharing).
    expect(after.Foundations).toBe(before.Foundations);
    expect(after.Electives[1]).toBe(before.Electives[1]);
  });

  it("getModuleStatus returns false for unknown sections and out-of-range indexes", () => {
    const store = makeStore(planWithTwoSections);
    const { getModuleStatus } = store.getState();
    expect(getModuleStatus("Unknown", 0, 0)).toBe(false);
    expect(getModuleStatus("Electives", 5, 0)).toBe(false);
    expect(getModuleStatus("Electives", -1, 0)).toBe(false);
    expect(getModuleStatus("Electives", 0, 9)).toBe(false);
  });

  // Bug: setModuleStatus calls state.sections[sectionName].map without a guard, so an unknown section throws "Cannot read properties of undefined".
  it.failing("ignores an unknown section name without throwing", () => {
    const store = makeStore(planWithTwoSections);
    const before = store.getState().sections;

    expect(() =>
      store.getState().setModuleStatus("Unknown", 0, 0, true)
    ).not.toThrow();
    expect(store.getState().sections).toEqual(before);
  });
});

describe("getIsSectionStarted", () => {
  it("is false initially", () => {
    const store = makeStore(planWithTwoSections);
    expect(store.getState().getIsSectionStarted("Electives")).toBe(false);
  });

  it.each([
    [0, 0],
    [0, 1],
    [1, 0],
    [1, 2],
  ])(
    "is true after checking option %i module %i, and false after unchecking it",
    (optionIndex, moduleIndex) => {
      const store = makeStore(planWithTwoSections);
      store
        .getState()
        .setModuleStatus("Electives", optionIndex, moduleIndex, true);
      expect(store.getState().getIsSectionStarted("Electives")).toBe(true);
      expect(store.getState().getIsSectionStarted("Foundations")).toBe(false);

      store
        .getState()
        .setModuleStatus("Electives", optionIndex, moduleIndex, false);
      expect(store.getState().getIsSectionStarted("Electives")).toBe(false);
    }
  );

  it("is false for an unknown section", () => {
    const store = makeStore(planWithTwoSections);
    expect(store.getState().getIsSectionStarted("Unknown")).toBe(false);
  });
});

describe("getIsNeighbourSectionOptionStarted", () => {
  it("is false when only the given option has progress", () => {
    const store = makeStore(planWithTwoSections);
    store.getState().setModuleStatus("Electives", 0, 0, true);
    expect(
      store.getState().getIsNeighbourSectionOptionStarted("Electives", 0)
    ).toBe(false);
  });

  it("is true when a different option in the same section has progress", () => {
    const store = makeStore(planWithTwoSections);
    store.getState().setModuleStatus("Electives", 0, 0, true);
    expect(
      store.getState().getIsNeighbourSectionOptionStarted("Electives", 1)
    ).toBe(true);
  });

  it("ignores progress in other sections", () => {
    const store = makeStore(planWithTwoSections);
    store.getState().setModuleStatus("Foundations", 0, 0, true);
    expect(
      store.getState().getIsNeighbourSectionOptionStarted("Electives", 1)
    ).toBe(false);
  });

  it("is false for an unknown section", () => {
    const store = makeStore(planWithTwoSections);
    expect(
      store.getState().getIsNeighbourSectionOptionStarted("Unknown", 0)
    ).toBe(false);
  });
});

describe("getIsSectionCompleted", () => {
  it.each([0, 1])(
    "is true when every module of option %i is done",
    (optionIndex) => {
      const store = makeStore(planWithTwoSections);
      completeOption(store, planWithTwoSections, 1, optionIndex);
      expect(store.getState().getIsSectionCompleted("Electives")).toBe(true);
    }
  );

  it("is false when modules are done across two options but neither option is complete", () => {
    const store = makeStore(planWithTwoSections);
    store.getState().setModuleStatus("Electives", 0, 0, true);
    store.getState().setModuleStatus("Electives", 1, 0, true);
    store.getState().setModuleStatus("Electives", 1, 1, true);
    expect(store.getState().getIsSectionCompleted("Electives")).toBe(false);
  });

  it("is false for an unknown section", () => {
    const store = makeStore(planWithTwoSections);
    expect(store.getState().getIsSectionCompleted("Unknown")).toBe(false);
  });
});

describe("getIsPlanCompleted", () => {
  it("is false initially", () => {
    const store = makeStore(planWithSingleOptionSections);
    expect(store.getState().getIsPlanCompleted()).toBe(false);
  });

  it("is true when every section has one completed option (single-option sections)", () => {
    const store = makeStore(planWithSingleOptionSections);
    completeOption(store, planWithSingleOptionSections, 0, 0);
    expect(store.getState().getIsPlanCompleted()).toBe(false);
    completeOption(store, planWithSingleOptionSections, 1, 0);
    expect(store.getState().getIsPlanCompleted()).toBe(true);
  });

  // Bug: getIsPlanCompleted requires EVERY option of every section to be complete, instead of one option per section.
  it.failing(
    "is true when one option per section is completed (section with two options)",
    () => {
      const store = makeStore(planWithTwoSections);
      completeOption(store, planWithTwoSections, 0, 0);
      completeOption(store, planWithTwoSections, 1, 1);
      expect(store.getState().getIsPlanCompleted()).toBe(true);
    }
  );

  // Bug: same as above; the real plan has several sections with two options, so it can never be completed through the UI.
  it.failing(
    "is true when one option per section of the real HCI plan is completed",
    () => {
      const store = makeStore(HCIPlan);
      HCIPlan.sections.forEach((_, sectionIndex) =>
        completeOption(store, HCIPlan, sectionIndex, 0)
      );
      expect(store.getState().getIsPlanCompleted()).toBe(true);
    }
  );
});

describe("reset", () => {
  it("returns every module to false", () => {
    const store = makeStore(planWithTwoSections);
    completeOption(store, planWithTwoSections, 0, 0);
    store.getState().setModuleStatus("Electives", 1, 2, true);

    store.getState().reset();

    expect(store.getState().sections).toEqual(
      convertPlanToStatus(planWithTwoSections)
    );
  });

  it("works on the basic fixture", () => {
    const store = makeStore(basicPlan);
    store.getState().setModuleStatus("Section title", 0, 0, true);
    store.getState().reset();
    expect(store.getState().getModuleStatus("Section title", 0, 0)).toBe(
      false
    );
  });
});
