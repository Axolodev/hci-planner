import React from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Home from "@/pages/index";
import HCIPlan from "@/data/plan";
import { CoursesStoreProvider } from "@/providers/CoursesStoreProvider";
import { INDICATOR_TESTING_ID } from "@/components/Section";
import { TESTING_ID_PREFIX } from "@/components/SectionOption";

// MainLayout accepts isPlanCompleted but renders nothing for it, so wrap the
// real component and record the prop it receives.
const mainLayoutProps: Array<{ isPlanCompleted: boolean }> = [];
jest.mock("../../layout/MainLayout", () => {
  const Actual = jest.requireActual("../../layout/MainLayout").default;
  const Recorder = (props: { isPlanCompleted: boolean }) => {
    mainLayoutProps.push(props);
    return <Actual {...props} />;
  };
  return { __esModule: true, default: Recorder };
});

const renderHome = () =>
  render(
    <CoursesStoreProvider>
      <Home />
    </CoursesStoreProvider>
  );

// Module names repeat across a section's options (e.g. "Current Research 1"),
// so scope checkbox queries to one option of one section.
const getOption = (sectionTitle: string, optionIndex: number) => {
  const section = screen.getByRole("heading", { level: 2, name: sectionTitle })
    .parentElement as HTMLElement;
  return within(section).getByTestId(`${TESTING_ID_PREFIX}${optionIndex}`);
};

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  mainLayoutProps.length = 0;
});

describe("Home page", () => {
  it("renders every section title from the plan", () => {
    renderHome();
    HCIPlan.sections.forEach((section) => {
      expect(
        screen.getByRole("heading", { level: 2, name: section.title })
      ).toBeInTheDocument();
    });
  });

  it("renders a named checkbox for every module", () => {
    renderHome();
    const moduleCount = HCIPlan.sections
      .flatMap((section) => section.options)
      .flatMap((option) => option.modules).length;
    expect(screen.getAllByRole("checkbox")).toHaveLength(moduleCount);

    HCIPlan.sections.forEach((section) => {
      section.options.forEach((option, optionIndex) => {
        const optionEl = getOption(section.title, optionIndex);
        option.modules.forEach((mod) => {
          expect(
            within(optionEl).getByRole("checkbox", { name: mod.name })
          ).not.toBeChecked();
        });
      });
    });
  });

  describe("completing the plan through the UI", () => {
    const completeOnePerSection = async () => {
      const user = userEvent.setup();
      for (const section of HCIPlan.sections) {
        const optionEl = getOption(section.title, 0);
        for (const mod of section.options[0].modules) {
          await user.click(
            within(optionEl).getByRole("checkbox", { name: mod.name })
          );
        }
      }
    };

    it("marks every section as completed", async () => {
      renderHome();
      await completeOnePerSection();

      const indicators = screen.getAllByTestId(INDICATOR_TESTING_ID);
      expect(indicators).toHaveLength(HCIPlan.sections.length);
      indicators.forEach((indicator) =>
        expect(indicator).toHaveClass("swap-active")
      );
    });

    // Bug: getIsPlanCompleted requires every option of every section, so the plan never completes (MainLayout also ignores the prop).
    it.failing("tells MainLayout the plan is completed", async () => {
      renderHome();
      expect(mainLayoutProps.at(-1)?.isPlanCompleted).toBe(false);
      await completeOnePerSection();
      expect(mainLayoutProps.at(-1)?.isPlanCompleted).toBe(true);
    });
  });
});
