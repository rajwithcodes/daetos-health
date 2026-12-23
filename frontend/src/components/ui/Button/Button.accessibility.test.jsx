
import { describe, it } from "vitest";

import { render } from "@testing-library/react";

import { Plus, ArrowRight } from "lucide-react";

import Button from "./index.js";

import {
    expectNoAccessibilityViolations,
} from "../../../test/utils/accessibility.js";

describe("Button — automated accessibility", () => {
    it.each([
        "primary",
        "secondary",
        "soft",
        "ghost",
        "danger",
    ])("has no detected violations for the %s variant", async (variant) => {
        const { container } = render(
            <Button variant={variant}>
                Save patient
            </Button>
        );

        await expectNoAccessibilityViolations(
            container
        );
    });

    it("has no detected violations while disabled", async () => {
        const { container } = render(
            <Button disabled>
                Save patient
            </Button>
        );

        await expectNoAccessibilityViolations(
            container
        );
    });

    it("has no detected violations while loading", async () => {
        const { container } = render(
            <Button
                loading
                loadingText="Saving patient..."
            >
                Save patient
            </Button>
        );

        await expectNoAccessibilityViolations(
            container
        );
    });

    it("has no detected violations with decorative icons", async () => {
        const { container } = render(
            <Button
                leftIcon={<Plus />}
                rightIcon={<ArrowRight />}
            >
                Register patient
            </Button>
        );

        await expectNoAccessibilityViolations(
            container
        );
    });

    it("has no detected violations inside a form", async () => {
        const { container } = render(
            <form aria-label="Patient registration">
                <Button type="submit">
                    Register patient
                </Button>
            </form>
        );

        await expectNoAccessibilityViolations(
            container
        );
    });

    it("has no detected violations with a custom accessible name", async () => {
        const { container } = render(
            <Button aria-label="Save patient record">
                Save
            </Button>
        );

        await expectNoAccessibilityViolations(
            container
        );
    });
});
