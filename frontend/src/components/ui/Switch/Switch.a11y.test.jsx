
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import Switch from "./Switch";
import Select from "../Select/Select";
import Checkbox from "../Checkbox/Checkbox";
import Radio from "../Radio/Radio";

import {
    expectNoAccessibilityViolations,
} from "../../../test/utils/accessibility";

describe("Switch accessibility", () => {
    it("has no violations with a visible label", async () => {
        const { container } = render(
            <Switch label="Enable notifications" />
        );

        expect(
            screen.getByRole("switch", {
                name: "Enable notifications",
            })
        ).toBeInTheDocument();

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations with aria-label", async () => {
        const { container } = render(
            <Switch aria-label="Enable notifications" />
        );

        await expectNoAccessibilityViolations(container);
    });

    it("supports aria-labelledby", async () => {
        const { container } = render(
            <>
                <span id="notifications-label">
                    Enable notifications
                </span>

                <Switch
                    aria-labelledby="notifications-label"
                />
            </>
        );

        expect(
            screen.getByRole("switch")
        ).toHaveAccessibleName("Enable notifications");

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations in OFF state", async () => {
        const { container } = render(
            <Switch label="Enable notifications" />
        );

        expect(
            screen.getByRole("switch")
        ).not.toBeChecked();

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations in ON state", async () => {
        const { container } = render(
            <Switch
                label="Enable notifications"
                defaultChecked
            />
        );

        expect(
            screen.getByRole("switch")
        ).toBeChecked();

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations in disabled OFF state", async () => {
        const { container } = render(
            <Switch
                label="Enable notifications"
                disabled
            />
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations in disabled ON state", async () => {
        const { container } = render(
            <Switch
                label="Enable notifications"
                disabled
                defaultChecked
            />
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations in invalid OFF state", async () => {
        const { container } = render(
            <>
                <Switch
                    label="Enable notifications"
                    invalid
                    aria-describedby="notifications-error"
                />

                <p id="notifications-error">
                    Review notification settings.
                </p>
            </>
        );

        const control = screen.getByRole("switch");

        expect(control).toHaveAttribute(
            "aria-invalid",
            "true"
        );

        expect(control).toHaveAccessibleDescription(
            "Review notification settings."
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations in invalid ON state", async () => {
        const { container } = render(
            <>
                <Switch
                    label="Enable notifications"
                    defaultChecked
                    invalid
                    aria-describedby="notifications-error"
                />

                <p id="notifications-error">
                    Review notification settings.
                </p>
            </>
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations with native required validation", async () => {
        const { container } = render(
            <Switch
                label="Enable notifications"
                required
            />
        );

        expect(
            screen.getByRole("switch")
        ).toHaveAttribute("required");

        await expectNoAccessibilityViolations(container);
    });

    it.each(["sm", "md", "lg"])(
        "has no violations at size %s",
        async (size) => {
            const { container } = render(
                <Switch
                    label="Enable notifications"
                    size={size}
                />
            );

            await expectNoAccessibilityViolations(
                container
            );
        }
    );

    it("has no violations after toggling ON", async () => {
        const user = userEvent.setup();

        const { container } = render(
            <Switch label="Enable notifications" />
        );

        await user.click(
            screen.getByRole("switch")
        );

        expect(
            screen.getByRole("switch")
        ).toBeChecked();

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations after keyboard interaction", async () => {
        const user = userEvent.setup();

        const { container } = render(
            <Switch label="Enable notifications" />
        );

        await user.tab();

        expect(
            screen.getByRole("switch")
        ).toHaveFocus();

        await user.keyboard(" ");

        expect(
            screen.getByRole("switch")
        ).toBeChecked();

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations in controlled mode", async () => {
        const { container } = render(
            <Switch
                label="Enable notifications"
                checked
                onChange={vi.fn()}
            />
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations inside a disabled fieldset", async () => {
        const { container } = render(
            <fieldset disabled>
                <legend>Notification settings</legend>

                <Switch
                    label="Enable notifications"
                    defaultChecked
                />
            </fieldset>
        );

        await expectNoAccessibilityViolations(container);
    });

    it("has no violations in a combined selection controls form", async () => {
        const { container } = render(
            <form aria-label="Patient appointment form">
                <label htmlFor="department">
                    Department
                </label>

                <Select
                    id="department"
                    name="department"
                    placeholder="Select department"
                    options={[
                        {
                            value: "orthopedics",
                            label: "Orthopedics",
                        },
                        {
                            value: "radiology",
                            label: "Radiology",
                        },
                    ]}
                    required
                />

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
                </fieldset>

                <Checkbox
                    label="Patient consent"
                    name="consent"
                    required
                />

                <Switch
                    label="Enable appointment notifications"
                    name="notifications"
                />

                <button type="submit">
                    Register appointment
                </button>
            </form>
        );

        expect(
            screen.getByRole("combobox", {
                name: "Department",
            })
        ).toBeInTheDocument();

        expect(
            screen.getAllByRole("radio")
        ).toHaveLength(2);

        expect(
            screen.getByRole("checkbox", {
                name: "Patient consent",
            })
        ).toBeInTheDocument();

        expect(
            screen.getByRole("switch", {
                name: "Enable appointment notifications",
            })
        ).toBeInTheDocument();

        await expectNoAccessibilityViolations(container);
    });
});
