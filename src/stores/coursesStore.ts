import { createStore } from "zustand/vanilla";
import {
  persist,
  StateStorage,
  createJSONStorage,
  PersistOptions,
} from "zustand/middleware";
import { Plan } from "@/types";

export const localStorageKey = "coursesStatus";

type ModuleType = {
  isCompleted: boolean;
};

type CoursesStateType = {
  sections: Record<string, ModuleType[][]>;
};

export type CoursesActionsType = {
  // Reset all courses status
  reset: () => void;
  // Sets the current status for a module
  setModuleStatus: (
    sectionName: string,
    optionIndex: number,
    moduleIndex: number,
    status: boolean
  ) => void;
  // Gets the current status for a module
  getModuleStatus: (
    sectionName: string,
    optionIndex: number,
    moduleIndex: number
  ) => boolean;
  // Gets whether a Section has been started
  getIsSectionStarted: (sectionName: string) => boolean;
  // Gets whether any neighbour section has been started
  getIsNeighbourSectionOptionStarted: (
    sectionName: string,
    optionIndex: number
  ) => boolean;
  // Gets whether a section has been completed
  getIsSectionCompleted: (sectionName: string) => boolean;
  // Gets whether the plan has been completed
  getIsPlanCompleted: () => boolean;
};

const getUrlSearch = () => {
  return window.location.search.slice(1);
};

const persistentStorage: StateStorage = {
  getItem: (key): string => {
    // Check URL first, but only if it actually carries our parameter
    const storedValue = new URLSearchParams(getUrlSearch()).get(key);
    if (storedValue !== null) {
      return JSON.parse(storedValue);
    }
    // Otherwise, we should load from localstorage or alternative storage
    return JSON.parse(localStorage.getItem(key) as string);
  },
  setItem: (key, newValue): void => {
    if (getUrlSearch()) {
      const searchParams = new URLSearchParams(getUrlSearch());
      searchParams.set(key, JSON.stringify(newValue));
      window.history.replaceState(null, "", `?${searchParams.toString()}`);
    }

    localStorage.setItem(key, JSON.stringify(newValue));
  },
  removeItem: (key): void => {
    const searchParams = new URLSearchParams(getUrlSearch());
    searchParams.delete(key);
    window.location.search = searchParams.toString();
  },
};

export type CoursesStoreType = CoursesStateType & CoursesActionsType;

export const defaultInitState: CoursesStateType = {
  sections: {},
};

// Overlays saved progress onto the current plan's shape, so modules or
// options added to the plan since progress was saved still get a slot.
const mergeSections = (
  current: CoursesStateType["sections"],
  saved: CoursesStateType["sections"] | undefined
): CoursesStateType["sections"] => {
  const merged: CoursesStateType["sections"] = {};
  Object.entries(current).forEach(([sectionName, options]) => {
    merged[sectionName] = options.map((modules, optIdx) =>
      modules.map((module, modIdx) => ({
        ...module,
        isCompleted:
          saved?.[sectionName]?.[optIdx]?.[modIdx]?.isCompleted ??
          module.isCompleted,
      }))
    );
  });
  return merged;
};

const storageOptions: PersistOptions<CoursesStoreType> = {
  name: localStorageKey,
  storage: createJSONStorage<CoursesStoreType>(() => persistentStorage),
  merge: (persistedState, currentState) => ({
    ...currentState,
    sections: mergeSections(
      currentState.sections,
      (persistedState as Partial<CoursesStateType> | undefined)?.sections
    ),
  }),
};

export const convertPlanToStatus = (plan: Plan) => {
  const sections: Record<string, ModuleType[][]> = {};
  plan.sections.forEach((section) => {
    const options: ModuleType[][] = section.options.map((option) => {
      return option.modules.map(() => ({
        isCompleted: false,
      }));
    });
    sections[section.title] = options;
  });
  return sections;
};

export const initCounterStore = (plan: Plan): CoursesStateType => {
  return {
    sections: convertPlanToStatus(plan),
  };
};

export const createCoursesStore = (
  initState: CoursesStateType = defaultInitState
) => {
  return createStore(
    persist<CoursesStoreType>(
      (set, get) => ({
        ...initState,
        reset: () => {
          set(initState);
        },
        setModuleStatus: (sectionName, optionIndex, moduleIndex, status) => {
          set((state) => {
            if (!state.sections[sectionName]) return state;
            const newState = {
              ...state,
              sections: {
                ...state.sections,
                [sectionName]: state.sections[sectionName].map(
                  (option, optIdx) =>
                    optIdx === optionIndex
                      ? option.map((module, modIdx) =>
                          modIdx === moduleIndex
                            ? { ...module, isCompleted: status }
                            : module
                        )
                      : option
                ),
              },
            };
            return newState;
          });
        },
        getModuleStatus: (sectionName, optionIndex, moduleIndex) => {
          return (
            get().sections[sectionName]?.[optionIndex]?.[moduleIndex]
              ?.isCompleted || false
          );
        },
        getIsSectionStarted: (sectionName) => {
          const section = get().sections[sectionName];
          if (!section) return false;
          return section.some((option) =>
            option.some((module) => module.isCompleted)
          );
        },
        getIsNeighbourSectionOptionStarted: (sectionName, optionIndex) => {
          const section = get().sections[sectionName];
          if (!section) return false;
          return section.some((option, idx) =>
            idx !== optionIndex
              ? option.some((module) => module.isCompleted)
              : false
          );
        },
        getIsSectionCompleted: (sectionName) => {
          const section = get().sections[sectionName];
          if (!section) return false;

          return section.some((option) =>
            option.every((module) => module.isCompleted)
          );
        },
        getIsPlanCompleted: () => {
          // A section is done when any one of its options is fully completed
          return Object.keys(get().sections).every((sectionName) =>
            get().getIsSectionCompleted(sectionName)
          );
        },
      }),
      storageOptions
    )
  );
};
