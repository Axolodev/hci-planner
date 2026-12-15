# HCI Planner - README

[![Tests](https://github.com/Axolodev/hci-planner/actions/workflows/test.yml/badge.svg)](https://github.com/Axolodev/hci-planner/actions/workflows/test.yml)

## Introduction
The HCI Planner is a tool designed to help students plan their Human-Computer Interaction (HCI) coursework. It provides a structured way to track progress through various sections and modules required to complete the HCI program.

## Installation
To install and run the HCI Planner locally, follow these steps:

1. Clone the repository:
    ```sh
    git clone https://github.com/Axolodev/hci-planner.git
    ```
2. Navigate to the project directory:
    ```sh
    cd hci-planner
    ```
3. Install dependencies:
    ```sh
    npm install
    ```
4. Start the development server:
    ```sh
    npm run dev
    ```

## Usage
Once the development server is running, you can access the HCI Planner in your web browser at `http://localhost:3000`.

## Running the tests
The tests use Jest and React Testing Library.

- `npm test`: the fast run. It skips snapshot tests and prints a coverage report.
- `npm run test:full`: runs every test, snapshots included. CI runs this on every push to `main` and on every pull request.

What the suites cover:
- `src/stores/coursesStore.test.ts`: the store logic (checking modules, section and plan completion, reset).
- `src/stores/coursesStore.persistence.test.ts`: saving and restoring progress through `localStorage` and the URL.
- `src/providers/CoursesStoreProvider.test.tsx`: the React provider and the `useCoursesStore` hook.
- `src/components/*.test.tsx`: the `Module`, `Section` and `SectionOption` components.
- `src/__tests__/pages/index.test.tsx`: the home page with the real plan, including completing a section option in every section. It lives outside `src/pages` because Next.js would build any file there as a page.

Tests written with `it.failing` record known bugs: they pass while the bug exists. When a bug is fixed, Jest reports that test as failing; change it to a plain `it`.

## Data Structure
- The HCI plan has a series of Sections. 
- Each Section has a series of Options (SectionOption in the code) that you can complete to finish the Section. 
- Each SectionOption has a series of Modules that you can complete to finish the SectionOption. 
- If you complete all the Sections, you will have completed the HCI plan.

### Example Data Structure
```typescript
type Module = {
  name: string;
};

type Options = {
  modules: Module[];
};

type Section = {
  title: string;
  description: string;
  options?: Options | Options[];
};

type Modules = {
  title: string;
  sections: Section[];
};
```