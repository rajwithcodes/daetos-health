
import { describe, it } from "vitest";

import { render } from "@testing-library/react";

import {
    Search,
    Pencil,
    Download,
    Trash2,
    Printer,
} from "lucide-react";

import IconButton from "./index.js";

import {
    expectNoAccessibilityViolations,
} from "../../../test/utils/accessibility.js";

describe("IconButton — automated accessibility", () => {
    it.each([
        "primary",
        "secondary",
        "soft",
        "ghost",
        "danger",
    ])("has no detected violations for the %s variant", async (variant) => {
        const { container } = render(
            <IconButton
                variant={variant}
                label="Search patients"
                icon={<Search />}
            />
        );

        await expectNoAccessibilityViolations(
            container
        );
    });

    it("has no detected violations while disabled", async () => {
        const { container } = render(
            <IconButton
                label="Edit patient"
                icon={<Pencil />}
                disabled
            />
        );

        await expectNoAccessibilityViolations(
            container
        );
    });

    it("has no detected violations while loading", async () => {
        const { container } = render(
            <IconButton
                label="Download report"
                icon={<Download />}
                loading
            />
        );

        await expectNoAccessibilityViolations(
            container
        );
    });

    it("has no detected violations for destructive actions", async () => {
        const { container } = render(
            <IconButton
                label="Delete record"
                icon={<Trash2 />}
                variant="danger"
            />
        );

        await expectNoAccessibilityViolations(
            container
        );
    });

    it("has no detected violations in an action group", async () => {
        const { container } = render(
            <div
                role="group"
                aria-label="Patient record actions"
            >
                <IconButton
                    label="Search patients"
                    icon={<Search />}
                />

                <IconButton
                    label="Edit patient"
                    icon={<Pencil />}
                />

                <IconButton
                    label="Print patient record"
                    icon={<Printer />}
                />

                <IconButton
                    label="Download patient record"
                    icon={<Download />}
                />

                <IconButton
                    label="Delete patient record"
                    icon={<Trash2 />}
                    variant="danger"
                />
            </div>
        );

        await expectNoAccessibilityViolations(
            container
        );
    });

    it("has no detected violations inside a form", async () => {
        const { container } = render(
            <form aria-label="Patient search">
                <IconButton
                    type="submit"
                    label="Search patients"
                    icon={<Search />}
                />
            </form>
        );

        await expectNoAccessibilityViolations(
            container
        );
    });
});
