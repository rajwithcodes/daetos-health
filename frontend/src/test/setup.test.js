import { createElement } from "react";

import { describe, expect, it } from "vitest";

import {
    render,
    screen,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

describe("Frontend testing infrastructure", () => {
    it("provides a browser-like DOM environment", () => {
        expect(window).toBeDefined();
        expect(document).toBeDefined();
        expect(document.body).toBeInTheDocument();
    });

    it("renders React elements successfully", () => {
        render(
            createElement("h1", null, "Daetos Health")
        );

        expect(
            screen.getByRole("heading", {
                name: "Daetos Health",
            })
        ).toBeInTheDocument();
    });

    it("supports extended DOM assertions", () => {
        render(
            createElement(
                "button",
                { disabled: true },
                "Disabled action"
            )
        );

        expect(
            screen.getByRole("button", {
                name: "Disabled action",
            })
        ).toBeDisabled();
    });

    it("cleans up rendered components between tests", () => {
        expect(
            screen.queryByRole("button", {
                name: "Disabled action",
            })
        ).not.toBeInTheDocument();
    });

    it("supports realistic keyboard interaction", async () => {
        const user = userEvent.setup();

        render(
            createElement("button", null, "Continue")
        );

        await user.tab();

        expect(
            screen.getByRole("button", {
                name: "Continue",
            })
        ).toHaveFocus();
    });
});