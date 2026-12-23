
import { describe, it } from "vitest";
import { render } from "@testing-library/react";
import { Search, Mail, Check } from "lucide-react";

import Input from "./index.js";

import {
    expectNoAccessibilityViolations,
} from "../../../test/utils/accessibility.js";

describe("Input — automated accessibility", () => {
    it.each(["sm", "md", "lg", "xl"])(
        "has no detected violations for the %s size",
        async (size) => {
            const { container } = render(
                <Input
                    size={size}
                    aria-label="Patient name"
                />
            );

            await expectNoAccessibilityViolations(container);
        }
    );

    it("has no detected violations with an associated label", async () => {
        const { container } = render(
            <>
                <label htmlFor="patient-name">
                    Patient name
                </label>

                <Input id="patient-name" />
            </>
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no detected violations while disabled", async () => {
        const { container } = render(
            <Input
                disabled
                aria-label="Patient name"
                defaultValue="Demo Patient"
            />
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no detected violations while read-only", async () => {
        const { container } = render(
            <Input
                readOnly
                aria-label="Patient UHID"
                defaultValue="DH-000001"
            />
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no detected violations while required", async () => {
        const { container } = render(
            <Input
                required
                aria-label="Patient name"
            />
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no detected violations with an associated error", async () => {
        const { container } = render(
            <>
                <label htmlFor="patient-email">
                    Email address
                </label>

                <Input
                    id="patient-email"
                    type="email"
                    invalid
                    aria-describedby="patient-email-error"
                />

                <p id="patient-email-error">
                    Enter a valid email address.
                </p>
            </>
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no detected violations with decorative icons", async () => {
        const { container } = render(
            <Input
                type="email"
                aria-label="Email address"
                leftIcon={<Mail />}
                rightIcon={<Check />}
            />
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no detected violations with an interactive right action", async () => {
        const { container } = render(
            <Input
                aria-label="Search patients"
                leftIcon={<Search />}
                rightAction={
                    <button
                        type="button"
                        aria-label="Clear search"
                    >
                        Clear
                    </button>
                }
            />
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no detected violations inside a form", async () => {
        const { container } = render(
            <form aria-label="Patient registration">
                <label htmlFor="registration-name">
                    Patient name
                </label>

                <Input
                    id="registration-name"
                    name="patientName"
                    required
                />

                <button type="submit">
                    Register patient
                </button>
            </form>
        );

        await expectNoAccessibilityViolations(container);
    });
});
