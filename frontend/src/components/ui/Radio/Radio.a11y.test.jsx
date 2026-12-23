
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import Radio from "./Radio";

import {
    expectNoAccessibilityViolations,
} from "../../../test/utils/accessibility";

function AppointmentGroup() {
    return (
        <fieldset>
            <legend>Appointment type</legend>

            <Radio
                label="Walk-in"
                name="appointment"
                value="walk-in"
                defaultChecked
            />

            <Radio
                label="Scheduled"
                name="appointment"
                value="scheduled"
            />

            <Radio
                label="Unavailable"
                name="appointment"
                value="unavailable"
                disabled
            />
        </fieldset>
    );
}

describe("Radio accessibility", () => {
    it("has no violations with a visible label", async () => {
        const { container } = render(
            <Radio
                label="Walk-in"
                name="appointment"
                value="walk-in"
            />
        );

        expect(
            screen.getByRole("radio", {
                name: "Walk-in",
            })
        ).toBeInTheDocument();

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations with aria-label", async () => {
        const { container } = render(
            <Radio
                aria-label="Walk-in appointment"
                name="appointment"
                value="walk-in"
            />
        );

        await expectNoAccessibilityViolations(container);
    });

    it("supports aria-labelledby", async () => {
        const { container } = render(
            <>
                <span id="appointment-label">
                    Walk-in appointment
                </span>

                <Radio
                    aria-labelledby="appointment-label"
                    name="appointment"
                    value="walk-in"
                />
            </>
        );

        expect(
            screen.getByRole("radio")
        ).toHaveAccessibleName("Walk-in appointment");

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations in selected state", async () => {
        const { container } = render(
            <Radio
                label="Walk-in"
                name="appointment"
                defaultChecked
            />
        );

        expect(
            screen.getByRole("radio")
        ).toBeChecked();

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations in unselected state", async () => {
        const { container } = render(
            <Radio
                label="Walk-in"
                name="appointment"
            />
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations in disabled unselected state", async () => {
        const { container } = render(
            <Radio
                label="Walk-in"
                name="appointment"
                disabled
            />
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations in disabled selected state", async () => {
        const { container } = render(
            <Radio
                label="Walk-in"
                name="appointment"
                disabled
                defaultChecked
            />
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations in required state", async () => {
        const { container } = render(
            <fieldset>
                <legend>Appointment type</legend>

                <Radio
                    label="Walk-in"
                    name="appointment"
                    value="walk-in"
                    required
                />

                <Radio
                    label="Scheduled"
                    name="appointment"
                    value="scheduled"
                    required
                />
            </fieldset>
        );

        expect(
            screen.getByRole("radio", {
                name: "Walk-in",
            })
        ).toBeRequired();

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations in invalid group with error description", async () => {
        const { container } = render(
            <>
                <fieldset>
                    <legend>Payment method</legend>

                    <Radio
                        label="Cash"
                        name="payment"
                        value="cash"
                        invalid
                        aria-describedby="payment-error"
                    />

                    <Radio
                        label="UPI"
                        name="payment"
                        value="upi"
                        invalid
                        aria-describedby="payment-error"
                    />
                </fieldset>

                <p id="payment-error">
                    Select a payment method.
                </p>
            </>
        );

        for (const radio of screen.getAllByRole("radio")) {
            expect(radio).toHaveAttribute(
                "aria-invalid",
                "true"
            );

            expect(radio).toHaveAccessibleDescription(
                "Select a payment method."
            );
        }

        await expectNoAccessibilityViolations(container);
    });

    it.each(["sm", "md", "lg"])(
        "has no violations at size %s",
        async (size) => {
            const { container } = render(
                <Radio
                    label="Walk-in"
                    name="appointment"
                    size={size}
                />
            );

            await expectNoAccessibilityViolations(
                container
            );
        }
    );

    it("has no violations in a named radio group", async () => {
        const { container } = render(
            <AppointmentGroup />
        );

        expect(
            screen.getByRole("group", {
                name: "Appointment type",
            })
        ).toBeInTheDocument();

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations after changing selection", async () => {
        const user = userEvent.setup();

        const { container } = render(
            <AppointmentGroup />
        );

        await user.click(
            screen.getByRole("radio", {
                name: "Scheduled",
            })
        );

        expect(
            screen.getByRole("radio", {
                name: "Scheduled",
            })
        ).toBeChecked();

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations after keyboard navigation", async () => {
        const user = userEvent.setup();

        const { container } = render(
            <AppointmentGroup />
        );

        await user.tab();

        expect(
            screen.getByRole("radio", {
                name: "Walk-in",
            })
        ).toHaveFocus();

        await user.keyboard("{ArrowRight}");

        expect(
            screen.getByRole("radio", {
                name: "Scheduled",
            })
        ).toBeChecked();

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations in controlled mode", async () => {
        const { container } = render(
            <Radio
                label="Walk-in"
                name="appointment"
                checked
                onChange={vi.fn()}
            />
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations inside a disabled fieldset", async () => {
        const { container } = render(
            <fieldset disabled>
                <legend>Appointment type</legend>

                <Radio
                    label="Walk-in"
                    name="appointment"
                    defaultChecked
                />

                <Radio
                    label="Scheduled"
                    name="appointment"
                />
            </fieldset>
        );

        await expectNoAccessibilityViolations(container);
    });
});
