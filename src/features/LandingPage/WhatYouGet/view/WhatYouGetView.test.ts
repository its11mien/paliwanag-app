import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { WHAT_YOU_GET_CONSTANTS } from "@/features/LandingPage/WhatYouGet/model/constants/whatYouGetView.constants";
import { WhatYouGetView } from "./WhatYouGetView";

describe("WhatYouGetView", () => {
  it("renders the annotated output specimen and marginalia callouts", () => {
    render(createElement(WhatYouGetView));

    expect(
      screen.getByRole("heading", { name: WHAT_YOU_GET_CONSTANTS.HEADING }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(WHAT_YOU_GET_CONSTANTS.SPECIMEN.TOPIC_TITLE),
    ).toBeInTheDocument();
    expect(
      screen.getByText(WHAT_YOU_GET_CONSTANTS.SPECIMEN.EVIDENCE_PATH),
    ).toBeInTheDocument();
    expect(
      screen.getByText(WHAT_YOU_GET_CONSTANTS.SPECIMEN.QA_QUESTION),
    ).toBeInTheDocument();
  });
});
