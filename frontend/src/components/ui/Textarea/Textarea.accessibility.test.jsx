
import { describe, it } from "vitest";
import { render } from "@testing-library/react";

import Textarea from "./index.js";

import {
    expectNoAccessibilityViolations,
} from "../../../test/utils/accessibility.js";

describe("Textarea — automated accessibility", () => {
    it.each(["sm", "md", "lg", "xl"])(
        "has no detected violations for the %s size",
        async (size) => {
            const { container } = render(
                <Textarea
                    size={size}
                    aria-label="Clinical notes"
                />
            );

            await expectNoAccessibilityViolations(container);
        }
    );

    it("has no detected violations with an associated label", async () => {
        const { container } = render(
            <>
                <label htmlFor="clinical-notes">
                    Clinical notes
                </label>

                <Textarea id="clinical-notes" />
            </>
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no detected violations while disabled", async () => {
        const { container } = render(
            <Textarea
                disabled
                aria-label="Clinical notes"
                defaultValue="Editing unavailable."
            />
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no detected violations while read-only", async () => {
        const { container } = render(
            <Textarea
                readOnly
                aria-label="Clinical notes"
                defaultValue="Fictional clinical observations."
            />
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no detected violations while required", async () => {
        const { container } = render(
            <Textarea
                required
                aria-label="Reason for visit"
            />
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no detected violations with an associated error", async () => {
        const { container } = render(
            <>
                <label htmlFor="visit-reason">
                    Reason for visit
                </label>

                <Textarea
                    id="visit-reason"
                    invalid
                    aria-describedby="visit-reason-error"
                />

                <p id="visit-reason-error">
                    Reason for visit is required.
                </p>
            </>
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no detected violations with helper text", async () => {
        const { container } = render(
            <>
                <label htmlFor="patient-address">
                    Patient address
                </label>

                <Textarea
                    id="patient-address"
                    aria-describedby="address-hint"
                    maxLength={500}
                />

                <p id="address-hint">
                    Enter the complete residential address.
                    Maximum 500 characters.
                </p>
            </>
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no detected violations inside a form", async () => {
        const { container } = render(
            <form aria-label="Clinical encounter">
                <label htmlFor="encounter-notes">
                    Clinical notes
                </label>

                <Textarea
                    id="encounter-notes"
                    name="notes"
                    required
                />

                <button type="submit">
                    Save clinical notes
                </button>
            </form>
        );

        await expectNoAccessibilityViolations(container);
    });
});
