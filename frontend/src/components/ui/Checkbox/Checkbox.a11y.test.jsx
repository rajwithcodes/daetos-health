
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import Checkbox from "./Checkbox";

import {
    expectNoAccessibilityViolations,
} from "../../../test/utils/accessibility";

describe("Checkbox accessibility", () => {
    it("has no violations with a visible label", async () => {
        const { container } = render(
            <Checkbox label="Patient consent" />
        );

        expect(
            screen.getByRole("checkbox", {
                name: "Patient consent",
            })
        ).toBeInTheDocument();

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations with aria-label", async () => {
        const { container } = render(
            <Checkbox aria-label="Confirm consent" />
        );

        await expectNoAccessibilityViolations(container);
    });

    it("supports aria-labelledby", async () => {
        const { container } = render(
            <>
                <span id="consent-label">
                    Patient consent
                </span>

                <Checkbox
                    aria-labelledby="consent-label"
                />
            </>
        );

        expect(
            screen.getByRole("checkbox")
        ).toHaveAccessibleName("Patient consent");

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations in checked state", async () => {
        const { container } = render(
            <Checkbox
                label="Patient consent"
                defaultChecked
            />
        );

        expect(
            screen.getByRole("checkbox")
        ).toBeChecked();

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations in unchecked state", async () => {
        const { container } = render(
            <Checkbox label="Patient consent" />
        );

        expect(
            screen.getByRole("checkbox")
        ).not.toBeChecked();

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations in indeterminate state", async () => {
        const { container } = render(
            <Checkbox
                label="Select all departments"
                indeterminate
            />
        );

        expect(
            screen.getByRole("checkbox")
        ).toBePartiallyChecked();

        await expectNoAccessibilityViolations(container);
    });

    it("preserves accessible mixed state after interaction", async () => {
        const user = userEvent.setup();

        const { container } = render(
            <Checkbox
                label="Select all departments"
                indeterminate
            />
        );

        await user.click(
            screen.getByRole("checkbox")
        );

        expect(
            screen.getByRole("checkbox")
        ).toBePartiallyChecked();

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations in disabled unchecked state", async () => {
        const { container } = render(
            <Checkbox
                label="Patient consent"
                disabled
            />
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations in disabled checked state", async () => {
        const { container } = render(
            <Checkbox
                label="Patient consent"
                disabled
                defaultChecked
            />
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations in disabled indeterminate state", async () => {
        const { container } = render(
            <Checkbox
                label="Select all departments"
                disabled
                indeterminate
            />
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations in required state", async () => {
        const { container } = render(
            <Checkbox
                label="Patient consent"
                required
            />
        );

        expect(
            screen.getByRole("checkbox")
        ).toBeRequired();

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations in invalid state with error description", async () => {
        const { container } = render(
            <>
                <Checkbox
                    label="Patient consent"
                    invalid
                    aria-describedby="consent-error"
                />

                <p id="consent-error">
                    Consent is required.
                </p>
            </>
        );

        const checkbox = screen.getByRole("checkbox");

        expect(checkbox).toHaveAttribute(
            "aria-invalid",
            "true"
        );

        expect(checkbox).toHaveAccessibleDescription(
            "Consent is required."
        );

        await expectNoAccessibilityViolations(container);
    });

    it.each(["sm", "md", "lg"])(
        "has no violations at size %s",
        async (size) => {
            const { container } = render(
                <Checkbox
                    label="Patient consent"
                    size={size}
                />
            );

            await expectNoAccessibilityViolations(
                container
            );
        }
    );

    it("has no violations in controlled mode", async () => {
        const { container } = render(
            <Checkbox
                label="Patient consent"
                checked
                onChange={vi.fn()}
            />
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations in a grouped checkbox fieldset", async () => {
        const { container } = render(
            <fieldset>
                <legend>Available departments</legend>

                <Checkbox
                    label="Orthopedics"
                    name="departments"
                    value="orthopedics"
                    defaultChecked
                />

                <Checkbox
                    label="Radiology"
                    name="departments"
                    value="radiology"
                />

                <Checkbox
                    label="Pharmacy"
                    name="departments"
                    value="pharmacy"
                    disabled
                />
            </fieldset>
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations inside a disabled fieldset", async () => {
        const { container } = render(
            <fieldset disabled>
                <legend>Patient consent</legend>

                <Checkbox label="Confirm consent" />
            </fieldset>
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations after keyboard interaction", async () => {
        const user = userEvent.setup();

        const { container } = render(
            <Checkbox label="Patient consent" />
        );

        await user.tab();

        expect(
            screen.getByRole("checkbox")
        ).toHaveFocus();

        await user.keyboard(" ");

        expect(
            screen.getByRole("checkbox")
        ).toBeChecked();

        await expectNoAccessibilityViolations(container);
    });
});
