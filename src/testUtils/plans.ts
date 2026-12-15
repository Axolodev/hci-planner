import { Plan } from "@/types";

export const basicPlan = {
  sections: [
    {
      title: "Section title",
      options: [
        {
          name: "Option name",
          modules: [
            {
              name: "Module name",
            },
          ],
        },
      ],
      description: "",
    },
  ],
};

export const planWithMultipleSectionOptions: Plan = {
  sections: [
    {
      title: "Section title",
      options: [
        {
          name: "Option name",
          modules: [
            {
              name: "Module name",
            },
          ],
        },
        {
          name: "Another option",
          modules: [
            {
              name: "Another module",
            },
          ],
        },
      ],
      description: "",
    },
  ],
};

// Two sections. "Electives" has two alternative options of different lengths.
export const planWithTwoSections: Plan = {
  sections: [
    {
      title: "Foundations",
      description: "",
      options: [
        {
          name: "Core",
          modules: [{ name: "Core 1" }, { name: "Core 2" }],
        },
      ],
    },
    {
      title: "Electives",
      description: "",
      options: [
        {
          name: "Short track",
          modules: [{ name: "Short 1" }, { name: "Short 2" }],
        },
        {
          name: "Long track",
          modules: [{ name: "Long 1" }, { name: "Long 2" }, { name: "Long 3" }],
        },
      ],
    },
  ],
};

// Two sections, each with exactly one option.
export const planWithSingleOptionSections: Plan = {
  sections: [
    {
      title: "First",
      description: "",
      options: [{ name: "Only", modules: [{ name: "A" }, { name: "B" }] }],
    },
    {
      title: "Second",
      description: "",
      options: [{ name: "Only", modules: [{ name: "C" }] }],
    },
  ],
};

// An older version of a plan, and the current one where "Projects" gained a module.
export const stalePlanV1: Plan = {
  sections: [
    {
      title: "Projects",
      description: "",
      options: [
        { name: "Projects", modules: [{ name: "Project A" }, { name: "Project B" }] },
      ],
    },
  ],
};

export const stalePlanV2: Plan = {
  sections: [
    {
      title: "Projects",
      description: "",
      options: [
        {
          name: "Projects",
          modules: [
            { name: "Project A" },
            { name: "Project B" },
            { name: "Project C" },
          ],
        },
      ],
    },
  ],
};
