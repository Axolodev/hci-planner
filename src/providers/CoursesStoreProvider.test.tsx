import React, { useContext } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  CoursesStoreApi,
  CoursesStoreContext,
  CoursesStoreProvider,
  useCoursesStore,
} from "./CoursesStoreProvider";
import Module from "@/components/Module";
import { basicPlan } from "@/testUtils/plans";

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("useCoursesStore", () => {
  it("throws when used outside CoursesStoreProvider", () => {
    const Consumer = () => {
      useCoursesStore((state) => state.sections);
      return null;
    };
    // React logs the thrown error; keep the test output clean.
    jest.spyOn(console, "error").mockImplementation(() => {});

    expect(() => render(<Consumer />)).toThrow(
      "useCoursesStore must be used within CoursesStoreProvider"
    );

    jest.restoreAllMocks();
  });
});

describe("CoursesStoreProvider", () => {
  it("creates its store once and keeps checked state across rerenders", async () => {
    const seenStores: CoursesStoreApi[] = [];
    const StoreSpy = () => {
      seenStores.push(useContext(CoursesStoreContext)!);
      return null;
    };
    const tree = (label: string) => (
      <CoursesStoreProvider plan={basicPlan}>
        <StoreSpy />
        <span>{label}</span>
        <Module
          name="Module name"
          sectionTitle="Section title"
          optionIndex={0}
          moduleIndex={0}
          optionName="Option name"
          disabled={false}
        />
      </CoursesStoreProvider>
    );

    const { rerender } = render(tree("first"));
    const checkbox = screen.getByRole("checkbox", { name: "Module name" });
    await userEvent.click(checkbox);
    expect(checkbox).toBeChecked();

    rerender(tree("second"));
    rerender(tree("third"));

    expect(screen.getByText("third")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Module name" })).toBeChecked();
    expect(new Set(seenStores).size).toBe(1);
  });
});
